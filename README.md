# HACKOPOTAMUS (`ReMind`) — Psychological Assistance & Disaster Counseling Platform

`ReMind` (HACKOPOTAMUS) is a web application connecting individuals impacted by disasters with verified counselors for 1:1 text chat, voice/video sessions, and curated trauma recovery resources.

Demo Video: https://youtu.be/XDCsCPjKPaY

---

## Implemented Core Functionality

- **Role-Based Authentication & Access Control:** Firebase Authentication with Email/Password signup (`user` role) and server-provisioned custom claims (`role: 'counselor'`) enforced across React Router (`ProtectedRoute`), Firestore rules, RTDB rules, and the token server.
- **User Dashboard (`/user-dashboard`):** Overview hub with welcome banner and active conversations summary, verified counselor directory, two-pane `Messages` workspace (`subscribeUserChats`), and curated trauma recovery guides (`Resources`).
- **Counselor Dashboard (`/counselor-dashboard`):** First-time counselor profile listing onboarding (`CounselorProfileForm`), active client count, pending chat requests, and unified chat inbox with unread message badges and real-time online status indicators.
- **Real-Time 1:1 Chat & Video Calls (`/chat/:chatId`, `/counselor-chat/:chatId`):** Cursor-paginated Firestore messaging (`CHAT_PAGE_SIZE = 25`), symmetric unread counters, and Agora WebRTC audio/video calling with mic/camera mute toggles and leave-room confirmation backed by authenticated Firebase ID token verification.
- **Theming & Accessibility:** Centralized light and dark theme tokens (`Plus Jakarta Sans` + `Inter` self-hosted fonts), `AppThemeProvider` persistence (`localStorage` + `<meta name="theme-color">`), responsive mobile navigation, and reduced-motion CSS support.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Material UI (`@mui/material` v7), React Router v7
- **Backend / BaaS:** Firebase Authentication, Cloud Firestore, Firebase Realtime Database (presence tracking)
- **Video / Voice:** Agora WebRTC (`agora-rtc-sdk-ng`)
- **Token Service (`server/`):** Node.js, Express 4, `firebase-admin`, `agora-token`, `helmet`, `cors`, `express-rate-limit`
- **Quality & Testing:** ESLint, Prettier, TypeScript, Vitest, Testing Library, Node `node --test`, Supertest, `@firebase/rules-unit-testing`, Playwright, GitHub Actions CI

---

## Architecture Overview

```mermaid
flowchart TB
    Browser["React 19 + MUI v7 SPA (Vite)"]
    Auth["Firebase Auth (ID Tokens + Custom Claims)"]
    Firestore["Cloud Firestore (users, counselors, chats, messages)"]
    RTDB["Firebase RTDB (/status/{uid} online presence)"]
    TokenAPI["Express Token Service (POST /api/token)"]
    Agora["Agora Cloud RTC"]

    Browser -->|Sign in / ID token| Auth
    Browser -->|Chat, counselor & user queries| Firestore
    Browser -->|Presence heartbeat & status| RTDB
    Browser -->|Bearer Firebase ID token + channelName| TokenAPI
    TokenAPI -->|verifyIdToken + participant check| Auth
    TokenAPI -->|Verify chats/channelName membership| Firestore
    TokenAPI -->|Signed RTC 007 token| Browser
    Browser -->|Media stream via RTC token| Agora
```

### Frontend Module Structure (`src/`)
- `config/env.ts` & `lib/firebase.ts` — Typed environment config and Firebase initialization (with optional emulator mode).
- `theme/` — Centralized light/dark color tokens, typography scale, motion timings (`tokens.ts`), and MUI theme factory (`createAppTheme.ts`).
- `contexts/` — `AuthContext.tsx` (Auth user, custom claims, user profile) and `ThemeContext.tsx` (`AppThemeProvider` syncing `data-theme`, `colorScheme`, and `<meta name="theme-color">`).
- `services/` — Centralized Firebase and HTTP access (`authService`, `counselorService`, `chatService`, `presenceService`, `tokenService`).
- `hooks/` — `useAuth`, `usePresence`, `useAgoraCall` (Agora WebRTC room state + mic/camera track toggles + token retry), and `useThemeMode`.
- `components/` — Shared layout, routing, branding, and media UI (`DashboardLayout`, `ProtectedRoute`, `ErrorBoundary`, `RouteFallback`, `BrandMark`, `SupportArtworkCard`, `ThemeToggleButton`, `ChatRoom`, `VideoCallPanel`).
- `utils/` — Pure helpers (`initials.ts`, `lazyWithRetry.ts`).
- `pages/` — Route-level views (`HomePage`, `Login`, `Signup`, `UserDashboard`, `CounselorDashboard`, `CounselorListComponent`, `CounselorChatList`, `CounselorProfileForm`, `ResourcesPage`, `UserChatInterface`, `CounselorChatInterface`).

---

## Authentication & Role Model

1. **Public Signup (`/signup`):** Creates a Firebase Auth user and `users/{uid}` document strictly with `role: 'user'`. Firestore rules reject client attempts to self-assign `'counselor'` or mutate `role`/`email`.
2. **Counselor Provisioning:** Trusted administrators grant or revoke counselor privileges server-side via `server/scripts/provision-counselor.js` (`role: 'counselor'` Firebase Auth custom claim).
3. **Authorization Enforcement:**
   - **Firestore (`firestore.rules`):** Enforces ownership on `users/{uid}`, custom-claim verification on counselor writes, participant-only chat/message reads and writes, and forbids `email` on public `counselors/{uid}` profiles.
   - **RTDB (`database.rules.json`):** Restricts `/status/{uid}` writes to `auth.uid === $uid` and reads to the owner or verified counselors.
   - **Token Server (`server/src/app.js`):** Verifies `Authorization: Bearer <idToken>` with `adminAuth.verifyIdToken(idToken, true)`, confirms `decodedToken.uid` is in `chats/{channelName}.participants`, and ignores client-supplied UIDs or roles when minting Agora tokens.

---

## Environment Variables & Local Setup

### Prerequisites
- Node.js 22+ and npm
- Java (required only when running local Firebase Emulators)
- Chromium via `npx playwright install chromium` (required only for E2E tests)

### 1. Frontend Configuration (`.env.local` or `.env`)
Copy `.env.example` to `.env.local`:
- `VITE_TOKEN_SERVER_URL` — Token server base URL (e.g., `http://localhost:3001` locally, `https://...` in production).
- `VITE_AGORA_APP_ID` — Agora Application ID (public client identifier; must match `AGORA_APP_ID` on the server).

Optional Firebase client overrides (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`, `VITE_USE_FIREBASE_EMULATORS`) are read by `src/config/env.ts` if pointing to a separate Firebase project or local emulators.

### 2. Token Server Configuration (`server/.env`)
Copy `server/.env.example` to `server/.env`:
- `PORT` — HTTP port (default: `3001`).
- `AGORA_APP_ID` — 32-character hex Agora App ID.
- `AGORA_APP_CERTIFICATE` — 32-character hex Agora App Certificate (server-only secret; **never** commit or expose).
- `AGORA_TOKEN_TTL_SECONDS` — Token TTL in seconds (`60`–`86400`, default: `3600`).
- `CORS_ALLOWED_ORIGINS` — Comma-separated allowed frontend origins (required in production; wildcard `*` rejected; defaults to Vite localhost origins in development).
- `FIREBASE_PROJECT_ID` — Firebase project ID used by `firebase-admin`.
- `GOOGLE_APPLICATION_CREDENTIALS` — Path to a Firebase service account JSON file (never commit credentials) or Application Default Credentials in hosted environments.

### 3. Install & Run Locally
```bash
npm ci
npm --prefix server ci
npm run start-all
```
Or run frontend and server separately:
```bash
npm run dev
npm --prefix server start
```

### 4. Counselor Provisioning
```bash
node server/scripts/provision-counselor.js <firebase-uid> grant
# To revoke:
node server/scripts/provision-counselor.js <firebase-uid> revoke
```

---

## Verification, Build & Emulator Testing

All quality checks match `.github/workflows/ci.yml`:

```bash
npm run format:check
npm run typecheck
npm run lint
npm test
npm --prefix server test
npm run build
npm run check:budget
```

Emulator-backed tests (using local Firebase Emulators with zero production data):

```bash
npm run test:rules
npm run test:e2e
```

---

## Deployment Prerequisites

The repository separates the static frontend (`npm run build` → `dist/`) and Node token server (`server/`):
1. Deploy Firebase rules cleanly using Firebase CLI (`firebase deploy --only firestore:rules,database --project <project-id>`).
2. Host `server/index.js` on an HTTPS Node 22+ environment with `NODE_ENV=production`, `CORS_ALLOWED_ORIGINS` restricted to the exact deployed frontend origin(s), Agora secrets, and `firebase-admin` credentials.
3. Build and host `dist/` on a static SPA host configured with SPA fallback routing to `index.html`, passing `VITE_TOKEN_SERVER_URL` (`https://...`) and `VITE_AGORA_APP_ID`.

---

## Known Limitations

- **Self-Condition / Mood Tracking:** The dashboard displays a placeholder notice; daily mood logging and progress charts are not yet implemented.
- **Language Support:** The UI is currently English-only (`i18n` scaffolding was removed as unused).
- **Group Support & Donations:** Community group chats and donation workflows are not implemented in this release.
- **Automated WebRTC E2E Coverage:** Headless Playwright E2E tests verify emulator auth, counselor provisioning, security rules, live chat messaging, and real server Agora token retrieval; live camera/microphone media streaming against Agora Cloud requires manual testing with real media devices and Agora credentials.
