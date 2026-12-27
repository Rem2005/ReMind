// server/src/config.js

const AGORA_HEX_32_RE = /^[0-9a-fA-F]{32}$/;

function parsePositiveInt(rawValue, fallback, min, max, name) {
  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return parsed;
}

function parseAllowedOrigins(rawOrigins, nodeEnv) {
  if (!rawOrigins || !rawOrigins.trim()) {
    if (nodeEnv === 'production') {
      throw new Error('CORS_ALLOWED_ORIGINS must be configured in production');
    }
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }

  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.includes('*')) {
    throw new Error('CORS_ALLOWED_ORIGINS must not contain wildcard "*"');
  }
  if (origins.length === 0) {
    throw new Error('CORS_ALLOWED_ORIGINS must include at least one origin');
  }
  return origins;
}

function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const port = parsePositiveInt(env.PORT, 3001, 1, 65535, 'PORT');
  const agoraAppId = (env.AGORA_APP_ID || '').trim();
  const agoraAppCertificate = (env.AGORA_APP_CERTIFICATE || '').trim();

  if (!AGORA_HEX_32_RE.test(agoraAppId)) {
    throw new Error('AGORA_APP_ID is missing or invalid (expected 32-character hex string)');
  }
  if (!AGORA_HEX_32_RE.test(agoraAppCertificate)) {
    throw new Error(
      'AGORA_APP_CERTIFICATE is missing or invalid (expected 32-character hex string)'
    );
  }

  const agoraTokenTtlSeconds = parsePositiveInt(
    env.AGORA_TOKEN_TTL_SECONDS,
    3600,
    60,
    86400,
    'AGORA_TOKEN_TTL_SECONDS'
  );

  const corsAllowedOrigins = parseAllowedOrigins(env.CORS_ALLOWED_ORIGINS, nodeEnv);
  const firebaseProjectId = (env.FIREBASE_PROJECT_ID || '').trim() || undefined;

  return Object.freeze({
    nodeEnv,
    port,
    agoraAppId,
    agoraAppCertificate,
    agoraTokenTtlSeconds,
    corsAllowedOrigins,
    firebaseProjectId,
  });
}

module.exports = { loadConfig };
