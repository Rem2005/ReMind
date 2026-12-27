// server/scripts/provision-counselor.js
// Trusted admin CLI script to grant or revoke counselor privileges via Firebase Auth Custom Claims.
// Usage: node server/scripts/provision-counselor.js <uid> [grant|revoke]
const fs = require('fs');
const path = require('path');
const { getFirebaseServices } = require('../src/firebaseAdmin');

async function provisionCounselor({ uid, action = 'grant', adminAuth, firestore }) {
  if (!uid || typeof uid !== 'string' || !uid.trim()) {
    throw new Error('uid is required');
  }
  if (action !== 'grant' && action !== 'revoke') {
    throw new Error('action must be "grant" or "revoke"');
  }

  const trimmedUid = uid.trim();
  const userRecord = await adminAuth.getUser(trimmedUid);
  const existingClaims = userRecord.customClaims || {};

  if (action === 'grant') {
    await adminAuth.setCustomUserClaims(trimmedUid, { ...existingClaims, role: 'counselor' });
    await firestore.collection('users').doc(trimmedUid).set({ role: 'counselor' }, { merge: true });
    return { uid: trimmedUid, role: 'counselor' };
  }

  const nextClaims = { ...existingClaims };
  delete nextClaims.role;
  await adminAuth.setCustomUserClaims(trimmedUid, nextClaims);
  await firestore.collection('users').doc(trimmedUid).set({ role: 'user' }, { merge: true });
  await firestore
    .collection('counselors')
    .doc(trimmedUid)
    .set({ isListed: false }, { merge: true });
  return { uid: trimmedUid, role: 'user' };
}

async function main() {
  const envFile = path.resolve(__dirname, '..', '.env');
  if (typeof process.loadEnvFile === 'function' && fs.existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }

  const [, , uid, action = 'grant'] = process.argv;
  if (!uid || (action !== 'grant' && action !== 'revoke')) {
    console.error('Usage: node server/scripts/provision-counselor.js <uid> [grant|revoke]');
    process.exit(1);
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim() || undefined;
  const { adminAuth, firestore } = getFirebaseServices(projectId);
  const result = await provisionCounselor({ uid, action, adminAuth, firestore });
  console.log(
    result.role === 'counselor'
      ? `Granted counselor role to UID: ${result.uid}`
      : `Revoked counselor role from UID: ${result.uid}`
  );
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Failed to provision counselor:', err.message);
    process.exit(1);
  });
}

module.exports = { provisionCounselor };
