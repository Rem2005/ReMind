// server/index.js
const fs = require('fs');
const path = require('path');
const { loadConfig } = require('./src/config');
const { getFirebaseServices } = require('./src/firebaseAdmin');
const { createApp } = require('./src/app');

const envFile = path.join(__dirname, '.env');
if (
  !process.env.SKIP_DOTENV &&
  typeof process.loadEnvFile === 'function' &&
  fs.existsSync(envFile)
) {
  process.loadEnvFile(envFile);
}

const config = loadConfig();
const { adminAuth, firestore } = getFirebaseServices(config.firebaseProjectId);
const app = createApp({ config, adminAuth, firestore });

app.listen(config.port, () => {
  console.log(`Token server listening on port ${config.port}`);
});
