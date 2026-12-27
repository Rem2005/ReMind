// src/config/env.ts

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export const env = {
  tokenServerUrl: (import.meta.env.VITE_TOKEN_SERVER_URL || 'http://localhost:3001').replace(
    /\/+$/,
    ''
  ),
  agoraAppId: (import.meta.env.VITE_AGORA_APP_ID || '').trim() || null,
  useFirebaseEmulators: import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true',
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDzDwxq-KAD9PlWV40yiFMy9dk1LALApZk',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'hackopotamus-2a6fe.firebaseapp.com',
    databaseURL:
      import.meta.env.VITE_FIREBASE_DATABASE_URL ||
      'https://hackopotamus-2a6fe-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'hackopotamus-2a6fe',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'hackopotamus-2a6fe.appspot.com',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '126681131268',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:126681131268:web:16fa85cd863bc3c6fec851',
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-2QZZXR3D86',
  } satisfies FirebaseClientConfig,
} as const;
