import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'node server/index.js',
      url: 'http://127.0.0.1:3001/',
      reuseExistingServer: false,
      env: {
        SKIP_DOTENV: '1',
        PORT: '3001',
        NODE_ENV: 'test',
        AGORA_APP_ID: '00000000000000000000000000000001',
        AGORA_APP_CERTIFICATE: '00000000000000000000000000000002',
        AGORA_TOKEN_TTL_SECONDS: '3600',
        CORS_ALLOWED_ORIGINS: 'http://127.0.0.1:4173',
        FIREBASE_PROJECT_ID: 'hackopotamus-e2e',
        FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
        FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
      },
    },
    {
      command: 'npx vite --port 4173 --host 127.0.0.1',
      url: 'http://127.0.0.1:4173/',
      reuseExistingServer: false,
      env: {
        VITE_USE_FIREBASE_EMULATORS: 'true',
        VITE_TOKEN_SERVER_URL: 'http://127.0.0.1:3001',
        VITE_AGORA_APP_ID: '00000000000000000000000000000001',
        VITE_FIREBASE_PROJECT_ID: 'hackopotamus-e2e',
      },
    },
  ],
});
