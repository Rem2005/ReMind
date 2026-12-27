// server/tests/token.test.js
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { AccessToken2 } = require('agora-token/src/AccessToken2');
const { loadConfig } = require('../src/config');
const { createApp } = require('../src/app');

// Synthetic 32-char hex test-only values (not real Agora credentials)
const TEST_APP_ID = '00000000000000000000000000000001';
const TEST_APP_CERT = '00000000000000000000000000000002';

function makeConfig(overrides = {}) {
  return {
    nodeEnv: 'test',
    port: 3001,
    agoraAppId: TEST_APP_ID,
    agoraAppCertificate: TEST_APP_CERT,
    agoraTokenTtlSeconds: 3600,
    corsAllowedOrigins: ['http://localhost:5173'],
    firebaseProjectId: 'test-project',
    ...overrides,
  };
}

function makeMockFirebase({ tokens = {}, chats = {} } = {}) {
  const adminAuth = {
    async verifyIdToken(idToken) {
      if (!tokens[idToken]) {
        throw new Error('Invalid ID token');
      }
      return tokens[idToken];
    },
  };

  const firestore = {
    collection(name) {
      assert.equal(name, 'chats');
      return {
        doc(docId) {
          return {
            async get() {
              const data = chats[docId];
              return {
                exists: Boolean(data),
                data: () => data,
              };
            },
          };
        },
      };
    },
  };

  return { adminAuth, firestore };
}

describe('loadConfig validation', () => {
  it('rejects missing Agora credentials', () => {
    assert.throws(() => loadConfig({}), /AGORA_APP_ID/);
    assert.throws(() => loadConfig({ AGORA_APP_ID: TEST_APP_ID }), /AGORA_APP_CERTIFICATE/);
  });

  it('rejects wildcard CORS origins and missing production origins', () => {
    assert.throws(
      () =>
        loadConfig({
          AGORA_APP_ID: TEST_APP_ID,
          AGORA_APP_CERTIFICATE: TEST_APP_CERT,
          CORS_ALLOWED_ORIGINS: '*',
        }),
      /wildcard/
    );

    assert.throws(
      () =>
        loadConfig({
          NODE_ENV: 'production',
          AGORA_APP_ID: TEST_APP_ID,
          AGORA_APP_CERTIFICATE: TEST_APP_CERT,
        }),
      /CORS_ALLOWED_ORIGINS/
    );
  });

  it('rejects out-of-range token TTL', () => {
    assert.throws(
      () =>
        loadConfig({
          AGORA_APP_ID: TEST_APP_ID,
          AGORA_APP_CERTIFICATE: TEST_APP_CERT,
          AGORA_TOKEN_TTL_SECONDS: '10',
        }),
      /AGORA_TOKEN_TTL_SECONDS/
    );
  });
});

describe('POST /api/token security & authorization', () => {
  const chatId = 'counselorUid1_userUid1';
  const { adminAuth, firestore } = makeMockFirebase({
    tokens: {
      'user-token': { uid: 'userUid1' },
      'counselor-token': { uid: 'counselorUid1', role: 'counselor' },
      'outsider-token': { uid: 'outsiderUid9' },
    },
    chats: {
      [chatId]: {
        participants: ['userUid1', 'counselorUid1'],
        status: 'active',
      },
    },
  });

  it('rejects unauthenticated requests with 401', async () => {
    const app = createApp({ config: makeConfig(), adminAuth, firestore });

    const missingAuth = await request(app).post('/api/token').send({ channelName: chatId });
    assert.equal(missingAuth.status, 401);

    const badScheme = await request(app)
      .post('/api/token')
      .set('Authorization', 'Basic abc123')
      .send({ channelName: chatId });
    assert.equal(badScheme.status, 401);

    const invalidToken = await request(app)
      .post('/api/token')
      .set('Authorization', 'Bearer forged-token')
      .send({ channelName: chatId });
    assert.equal(invalidToken.status, 401);
  });

  it('validates channelName parameters and blocks path traversal with 400', async () => {
    const app = createApp({ config: makeConfig(), adminAuth, firestore });

    for (const badChannel of ['', '   ', '../secret', 'a/b', 'x'.repeat(65)]) {
      const res = await request(app)
        .post('/api/token')
        .set('Authorization', 'Bearer user-token')
        .send({ channelName: badChannel });
      assert.equal(res.status, 400, `Expected 400 for "${badChannel}"`);
    }
  });

  it('rejects non-participants and unknown channels with 403', async () => {
    const app = createApp({ config: makeConfig(), adminAuth, firestore });

    const outsiderRes = await request(app)
      .post('/api/token')
      .set('Authorization', 'Bearer outsider-token')
      .send({ channelName: chatId });
    assert.equal(outsiderRes.status, 403);

    const unknownChatRes = await request(app)
      .post('/api/token')
      .set('Authorization', 'Bearer user-token')
      .send({ channelName: 'nonexistent_channel' });
    assert.equal(unknownChatRes.status, 403);
  });

  it('mints a cryptographically valid 007 Agora token bound to verified UID and ignores spoofed body uid', async () => {
    const app = createApp({ config: makeConfig(), adminAuth, firestore });

    const res = await request(app)
      .post('/api/token')
      .set('Authorization', 'Bearer user-token')
      .send({ channelName: chatId, uid: 'spoofedCounselorUid' });

    assert.equal(res.status, 200);
    assert.equal(res.body.uid, 'userUid1');
    assert.equal(res.body.appId, TEST_APP_ID);
    assert.equal(res.body.expiresIn, 3600);
    assert.ok(typeof res.body.token === 'string' && res.body.token.startsWith('007'));

    const parsed = new AccessToken2();
    assert.equal(parsed.from_string(res.body.token), true);
    assert.equal(parsed.verifySignature(TEST_APP_CERT), true);
    assert.equal(Buffer.from(parsed.appId).toString('utf8'), TEST_APP_ID);
    assert.equal(parsed.expire, 3600);
    assert.equal(Buffer.from(parsed.services[0].__channel_name).toString('utf8'), chatId);
    assert.equal(Buffer.from(parsed.services[0].__uid).toString('utf8'), 'userUid1');
  });

  it('allows authorized counselor participant to mint token', async () => {
    const app = createApp({ config: makeConfig(), adminAuth, firestore });

    const res = await request(app)
      .post('/api/token')
      .set('Authorization', 'Bearer counselor-token')
      .send({ channelName: chatId });

    assert.equal(res.status, 200);
    assert.equal(res.body.uid, 'counselorUid1');
  });

  it('does not expose legacy unauthenticated GET /api/token', async () => {
    const app = createApp({ config: makeConfig(), adminAuth, firestore });
    const res = await request(app).get(`/api/token?channelName=${chatId}`);
    assert.equal(res.status, 404);
  });

  it('enforces CORS allowlist and sets Helmet security headers', async () => {
    const app = createApp({ config: makeConfig(), adminAuth, firestore });

    const allowed = await request(app)
      .post('/api/token')
      .set('Origin', 'http://localhost:5173')
      .set('Authorization', 'Bearer user-token')
      .send({ channelName: chatId });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(allowed.headers['x-content-type-options'], 'nosniff');
    assert.equal(allowed.headers['x-powered-by'], undefined);

    const disallowed = await request(app)
      .post('/api/token')
      .set('Origin', 'https://evil.example')
      .set('Authorization', 'Bearer user-token')
      .send({ channelName: chatId });
    assert.equal(disallowed.status, 403);
  });

  it('enforces rate limiting on /api/token', async () => {
    const app = createApp({
      config: makeConfig(),
      adminAuth,
      firestore,
      rateLimitOptions: { max: 2, windowMs: 60_000 },
    });

    const r1 = await request(app)
      .post('/api/token')
      .set('Authorization', 'Bearer user-token')
      .send({ channelName: chatId });
    const r2 = await request(app)
      .post('/api/token')
      .set('Authorization', 'Bearer user-token')
      .send({ channelName: chatId });
    const r3 = await request(app)
      .post('/api/token')
      .set('Authorization', 'Bearer user-token')
      .send({ channelName: chatId });

    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    assert.equal(r3.status, 429);
  });
});
