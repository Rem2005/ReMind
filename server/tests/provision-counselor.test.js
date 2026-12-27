// server/tests/provision-counselor.test.js
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { provisionCounselor } = require('../scripts/provision-counselor');

function makeAdminMocks(initialClaims = {}) {
  const calls = { setClaims: [], writes: [] };

  const adminAuth = {
    async getUser(uid) {
      return { uid, customClaims: initialClaims };
    },
    async setCustomUserClaims(uid, claims) {
      calls.setClaims.push({ uid, claims });
    },
  };

  const firestore = {
    collection(col) {
      return {
        doc(docId) {
          return {
            async set(data, options) {
              calls.writes.push({ col, docId, data, options });
            },
          };
        },
      };
    },
  };

  return { adminAuth, firestore, calls };
}

describe('provisionCounselor safeguards', () => {
  it('grants counselor custom claim while preserving existing claims and updating users/{uid}', async () => {
    const { adminAuth, firestore, calls } = makeAdminMocks({ verifiedEmail: true });

    const res = await provisionCounselor({
      uid: 'counselor123',
      action: 'grant',
      adminAuth,
      firestore,
    });

    assert.deepEqual(res, { uid: 'counselor123', role: 'counselor' });
    assert.deepEqual(calls.setClaims, [
      { uid: 'counselor123', claims: { verifiedEmail: true, role: 'counselor' } },
    ]);
    assert.deepEqual(calls.writes, [
      {
        col: 'users',
        docId: 'counselor123',
        data: { role: 'counselor' },
        options: { merge: true },
      },
    ]);
  });

  it('revokes counselor custom claim, resets role to user, and unlists counselor profile', async () => {
    const { adminAuth, firestore, calls } = makeAdminMocks({
      verifiedEmail: true,
      role: 'counselor',
    });

    const res = await provisionCounselor({
      uid: 'counselor123',
      action: 'revoke',
      adminAuth,
      firestore,
    });

    assert.deepEqual(res, { uid: 'counselor123', role: 'user' });
    assert.deepEqual(calls.setClaims, [{ uid: 'counselor123', claims: { verifiedEmail: true } }]);
    assert.deepEqual(calls.writes, [
      {
        col: 'users',
        docId: 'counselor123',
        data: { role: 'user' },
        options: { merge: true },
      },
      {
        col: 'counselors',
        docId: 'counselor123',
        data: { isListed: false },
        options: { merge: true },
      },
    ]);
  });

  it('rejects empty UID or unsupported actions', async () => {
    const { adminAuth, firestore } = makeAdminMocks();
    await assert.rejects(
      () => provisionCounselor({ uid: '', action: 'grant', adminAuth, firestore }),
      /uid is required/
    );
    await assert.rejects(
      () => provisionCounselor({ uid: 'u1', action: 'admin', adminAuth, firestore }),
      /action must be/
    );
  });
});
