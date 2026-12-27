// server/src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { RtcTokenBuilder, RtcRole } = require('agora-token');

// Agora channel names must be <= 64 bytes; chatId values are Firebase UIDs joined by "_".
const CHANNEL_NAME_RE = /^[a-zA-Z0-9_-]{1,64}$/;

function createCorsOptions(allowedOrigins) {
  return {
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.status = 403;
      return callback(err);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
  };
}

function extractBearerToken(authHeader) {
  if (typeof authHeader !== 'string') return null;
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return null;
  }
  return parts[1];
}

function createApp({ config, adminAuth, firestore, rateLimitOptions = {} }) {
  if (!config || !adminAuth || !firestore) {
    throw new Error('createApp requires config, adminAuth, and firestore');
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors(createCorsOptions(config.corsAllowedOrigins)));
  app.use(express.json({ limit: '16kb' }));

  const tokenLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many token requests. Please try again later.' },
    ...rateLimitOptions,
  });

  app.get('/', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/token', tokenLimiter, async (req, res, next) => {
    try {
      const idToken = extractBearerToken(req.headers.authorization);
      if (!idToken) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      let decodedToken;
      try {
        decodedToken = await adminAuth.verifyIdToken(idToken, true);
      } catch {
        return res.status(401).json({ error: 'Invalid or expired authentication token' });
      }

      const uid = decodedToken && decodedToken.uid;
      if (typeof uid !== 'string' || !uid) {
        return res.status(401).json({ error: 'Invalid authentication token' });
      }

      const channelName =
        req.body && typeof req.body.channelName === 'string' ? req.body.channelName.trim() : '';

      if (!CHANNEL_NAME_RE.test(channelName)) {
        return res.status(400).json({ error: 'Invalid channelName' });
      }

      const chatDoc = await firestore.collection('chats').doc(channelName).get();
      if (!chatDoc.exists) {
        return res.status(403).json({ error: 'Not authorized for this chat channel' });
      }

      const chatData = chatDoc.data();
      const participants =
        chatData && Array.isArray(chatData.participants) ? chatData.participants : [];

      if (!participants.includes(uid)) {
        return res.status(403).json({ error: 'Not authorized for this chat channel' });
      }

      const token = RtcTokenBuilder.buildTokenWithUserAccount(
        config.agoraAppId,
        config.agoraAppCertificate,
        channelName,
        uid,
        RtcRole.PUBLISHER,
        config.agoraTokenTtlSeconds,
        config.agoraTokenTtlSeconds
      );

      if (!token) {
        return res.status(500).json({ error: 'Failed to generate call token' });
      }

      return res.status(200).json({
        token,
        appId: config.agoraAppId,
        uid,
        expiresIn: config.agoraTokenTtlSeconds,
      });
    } catch (err) {
      return next(err);
    }
  });

  app.use((err, _req, res, _next) => {
    const status = typeof err.status === 'number' ? err.status : 500;
    const message = status >= 500 ? 'Internal server error' : err.message;
    if (status >= 500) {
      console.error('Server error:', err.message);
    }
    res.status(status).json({ error: message });
  });

  return app;
}

module.exports = { createApp, CHANNEL_NAME_RE };
