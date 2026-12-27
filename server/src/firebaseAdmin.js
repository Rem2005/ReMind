// server/src/firebaseAdmin.js
const fs = require('fs');
const path = require('path');
const { initializeApp, getApps, getApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

function resolveCredentialsEnv() {
  const raw = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!raw || path.isAbsolute(raw) || fs.existsSync(raw)) {
    return;
  }
  const serverRelative = path.resolve(__dirname, '..', raw);
  if (fs.existsSync(serverRelative)) {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = serverRelative;
  }
}

function initFirebaseAdmin(projectId) {
  if (getApps().length > 0) {
    return getApp();
  }
  resolveCredentialsEnv();
  const options = projectId ? { projectId } : {};
  return initializeApp(options);
}

function getFirebaseServices(projectId) {
  const app = initFirebaseAdmin(projectId);
  return {
    adminAuth: getAuth(app),
    firestore: getFirestore(app),
  };
}

module.exports = { initFirebaseAdmin, getFirebaseServices };
