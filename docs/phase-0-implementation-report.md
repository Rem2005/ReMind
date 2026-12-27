# Phase 0 Implementation Report — HACKOPOTAMUS

**Date:** 2026-12-09  
**Scope:** Stages 0A–0E (Security Hardening, Firebase Rules & Role Lockdown, Build/Lint Restoration, and Compatible Dependency Patching)  
**Overall Phase 0 Status:** **Code & Verification Gates Complete — Credential Rotation Pending Manual Owner Action (Blocked by External Agora Console Access)**

---

## 1. Files Changed

### Created Files
- `.env.example` — Frontend environment variable placeholders (`VITE_TOKEN_SERVER_URL`, `VITE_AGORA_APP_ID`).
- `server/.env.example` — Backend environment variable placeholders (`PORT`, `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, `AGORA_TOKEN_TTL_SECONDS`, `CORS_ALLOWED_ORIGINS`, `FIREBASE_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS`).
- `server/src/config.js` — Strict environment validation (`AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, TTL bounds `60..86400`, explicit non-wildcard CORS allowlist).
- `server/src/firebaseAdmin.js` — `firebase-admin` singleton initialization for Auth and Firestore.
- `server/src/app.js` — Hardened Express application factory (`helmet`, strict `cors`, `express.json({ limit: '16kb' })`, `express-rate-limit`, `POST /api/token` with Firebase ID token verification, Firestore participant check, and `agora-token` minting).
- `server/scripts/provision-counselor.js` — Trusted Admin CLI script to grant/revoke `role: 'counselor'` Firebase Auth custom claims and sync `users/{uid}`.
- `server/tests/token.test.js` — 11 automated tests for config validation, 401/400/403/429 handling, CORS/Helmet headers, and `AccessToken2` cryptographic verification.
- `firestore.rules` — Version-controlled Cloud Firestore security rules.
- `database.rules.json` — Version-controlled Firebase Realtime Database security rules.
- `firebase.json` — Firebase rules and emulator configuration (`firestore: 8080`, `database: 9000`).
- `tests/firebase-rules.test.mjs` — 6 automated Firebase Emulator Suite tests covering positive and negative authorization boundaries.
- `src/vite-env.d.ts` — Vite `ImportMetaEnv` TypeScript declarations.
- `docs/phase-0-implementation-report.md` — This report.

### Modified Files
- `.gitignore` — Added `.env`, `.env.*` (with `!.env.example`), `server/.env*`, service account JSON patterns, and Firebase emulator debug logs.
- `README.md` — Documented frontend/backend environment variables, Firebase rules files, and counselor provisioning workflow.
- `server/index.js` — Replaced hardcoded Agora secrets and open `GET /api/token` server with `loadConfig()`, `getFirebaseServices()`, and `createApp()`.
- `server/package.json` & `server/package-lock.json` — Replaced `agora-access-token` with `agora-token`; added `firebase-admin`, `helmet`, `express-rate-limit`, and devDependency `supertest`; updated `express`, `cors`, and `proxy-addr`; set `"test": "node --test tests/*.test.js"`.
- `package.json` & `package-lock.json` — Updated compatible dependency versions (`axios`, `react-router-dom`, `firebase`, `i18next`, `vite`, and transitive lockfile fixes); added `@firebase/rules-unit-testing@^5.0.2` devDependency. (Preserved existing unstaged `@mui/system` entry without altering unrelated packages.)
- `src/App.tsx` — Added `allowedRoles` enforcement on dashboard and chat routes.
- `src/components/ProtectedRoute.tsx` — Added server-trusted Firebase Auth custom claim (`role`) verification and redirect logic.
- `src/hooks/userPresence.ts` — Fixed presence tracking to subscribe via `onAuthStateChanged` instead of reading `auth.currentUser` once on mount.
- `src/pages/Signup.tsx` — Removed client-selectable `'counselor'` role radio option; hardcoded `role: 'user'` for public signup; fixed MUI v7 `<Grid>` and `FirebaseError` typing.
- `src/pages/Login.tsx` — Switched counselor authorization check to `user.getIdTokenResult(true)` custom claim (`role === 'counselor'`); added `auth/invalid-credential` handling; removed `any` and error-object `console.error`; fixed MUI v7 `<Grid>`.
- `src/pages/CounselorProfileForm.tsx` — Removed `email` field from public `counselors/{uid}` writes.
- `src/pages/UserChatInterface.tsx` — Switched token call to authenticated `POST /api/token` with Bearer ID token and `VITE_TOKEN_SERVER_URL`; removed hardcoded Agora App ID; moved conditional return below `useEffect` hooks; typed Agora callbacks/tracks and added unmount cleanup.
- `src/pages/CounselorChatInterface.tsx` — Same security, Rules-of-Hooks, typing, and cleanup fixes as `UserChatInterface.tsx`.
- `src/pages/CounsellorDashboard.tsx` — Removed uninstalled `@mui/styles` (`makeStyles`/`StylesProvider`), migrated `<Grid item>` to MUI v7 `<Grid size={...}>`, fixed double `marginLeft` offset, separated nested `onSnapshot` subscriptions to eliminate listener leaks, and removed `window.location.reload()`.
- `src/pages/CounselorChatList.tsx` — Replaced `any[]` with `ChatListItem[]` and separated `onlineByUserId` state to resolve `react-hooks/exhaustive-deps` warnings.
- `src/pages/CounselorListComponent.tsx` — Replaced `any` in `cleanData`, removed PII `console.log`, and migrated `<Grid item>` to MUI v7 `<Grid size={...}>`.
- `src/pages/UserDashboard.tsx`, `src/pages/HomePage.tsx`, `src/components/Resources.tsx`, `src/components/Chat.tsx`, `src/components/Groupchat.tsx` — Fixed MUI v7 `<Grid size={...}>` syntax and replaced `any` types with strict TypeScript types.
- `docs/architecture-audit/SECURITY_AUDIT.md` & `docs/architecture-audit/IMPROVEMENT_ROADMAP.md` — Updated remediation statuses.

---

## 2. Security Issues Resolved (In Code)

1. **Removed Hardcoded Secrets from Active Code (`server/index.js`, `UserChatInterface.tsx`, `CounselorChatInterface.tsx`):** Agora `APP_ID` and `APP_CERTIFICATE` are no longer in source files; server reads and validates env vars at startup (`server/src/config.js`).
2. **Authenticated & Authorized Token Endpoint (`server/src/app.js`):** Replaced unauthenticated `GET /api/token` with `POST /api/token`, requiring a valid Firebase ID token (`verifyIdToken(..., true)`), verifying `decodedToken.uid` is listed in `chats/{channelName}.participants`, validating `channelName` (`^[a-zA-Z0-9_-]{1,64}$`), and ignoring any client-supplied `uid` or `role`.
3. **Migrated Deprecated Token Library (`agora-access-token` → `agora-token`):** Verified `agora-token@^2.0.7` `RtcTokenBuilder.buildTokenWithUserAccount` produces valid `'007'` tokens compatible with `agora-rtc-sdk-ng@4.24.0` string UIDs and passes cryptographic HMAC verification (`AccessToken2.verifySignature`).
4. **Hardened HTTP Transport & CORS (`server/src/app.js`):** Added `helmet()`, strict `cors()` origin allowlist (blocking `*` and unknown origins), `express-rate-limit`, `16kb` JSON body limit, and safe error handling.
5. **Prevented Client Self-Assignment of Counselor Role (`Signup.tsx`, `Login.tsx`, `ProtectedRoute.tsx`, `firestore.rules`):** Removed counselor radio button from signup, gated counselor UI and Firestore writes behind server-provisioned Auth custom claims (`role: 'counselor'`), and added `server/scripts/provision-counselor.js`.
6. **Database & Presence Authorization Rules (`firestore.rules`, `database.rules.json`):** Enforced strict ownership, participant-only chat/message access, immutable `role`/`email` on user profiles, no public counselor `email` storage, and counselor/owner-only presence reads in RTDB.
7. **Eliminated Client PII Leaks:** Removed `email` from public `counselors` writes and removed debug `console.log` printing UIDs/names in `CounselorListComponent.tsx`.

---

## 3. Security Issues Requiring Manual Action

1. **CRITICAL — Rotate Exposed Agora App Certificate (Unresolved until Confirmed):**
   - **Why:** Commit `d1e7fda519e28f016d649c50c200f6f9b94b8b3f` committed the original Agora App ID and App Certificate to Git history. Removing them from HEAD does not revoke them.
   - **Required Action:** Project owner must log into the Agora Console, regenerate/rotate the App Certificate for the project, update `server/.env` (and production secret store) with the new certificate, and optionally purge git history (`git filter-repo`) if the repository is public.
2. **Deploy Firebase Security Rules & Provision Counselors:**
   - Run `firebase deploy --only firestore:rules,database` against the live Firebase project.
   - Provision existing/authorized counselor accounts via `node server/scripts/provision-counselor.js <uid> grant`.
3. **Configure Production Environment Variables:**
   - Set `VITE_TOKEN_SERVER_URL` to an `https://` endpoint and `CORS_ALLOWED_ORIGINS` to the deployed frontend `https://` origin(s) before deploying.

---

## 4. Dependency Changes (Before vs. After Security Audit)

### Server (`server/package.json`)
- **Removed:** `agora-access-token@^2.0.4` (deprecated on npm).
- **Added:** `agora-token@^2.0.7`, `firebase-admin@^13.10.0`, `helmet@^8.3.1`, `express-rate-limit@^8.7.5`, and `supertest@^7.3.2` (`devDependencies`).
- **Upgraded:** `express` (`^4.17.1` resolved `4.21.2` → `^4.22.3`), `cors` (`^2.8.5` → `^2.8.6`), `proxy-addr` (`2.0.7` → `2.0.8`).
- **Server `npm audit` Before:** **5 total** (`1 critical` `proxy-addr`, `3 high` `express`/`body-parser`/`path-to-regexp`, `1 moderate` `qs`).
- **Server `npm audit` After:** **8 total** (**`0 critical`, `0 high`**, `8 moderate` — all transitive `uuid` advisories inside `firebase-admin` / `@google-cloud/*` with no non-breaking upstream patch).

### Root Frontend (`package.json`)
- **Upgraded (same major versions, no `--force`):** `axios` (`^1.12.2` → `^1.22.0`), `react-router-dom` (`^7.9.1` → `^7.18.7`), `firebase` (`^12.3.0` → `^12.19.0`), `i18next` (`^25.5.2` → `^25.10.10`), `vite` (`^7.1.7` → `^7.3.8`), plus transitive lockfile patches via `npm audit fix`.
- **Added (`devDependencies`):** `@firebase/rules-unit-testing@^5.0.2`.
- **Root `npm audit --omit=dev` (Production) Before:** **13 total** (`3 critical`, `6 high`, `4 moderate`).
- **Root `npm audit --omit=dev` (Production) After:** **5 total** (**`0 critical`**, `4 high`, `1 moderate` — remaining 4 high are `@grpc/grpc-js <=1.13.5` inside `firebase`, whose `--force` suggestion would downgrade to `firebase@9.14.0`; remaining 1 moderate is `i18next <26.3.4`, which requires a major upgrade to `27.x`).
- **Root `npm audit` (All) Before → After:** **29 total** (`4 critical, 17 high, 7 moderate, 1 low`) → **13 total** (**`0 critical`**, `5 high`, `8 moderate`, `0 low`).

---

## 5. Database Rules Changes

- **`firestore.rules`:**
  - `users/{userId}`: owner-only `get`, `list: false`, `create` restricted to `role: 'user'` with validated fields, `update` forbids changing `role` or `email`, `delete: false`.
  - `counselors/{counselorId}`: authenticated reads only when `isListed == true` or owner; `create`/`update` restricted to `isOwner(counselorId) && isCounselor()` (`request.auth.token.get('role', '') == 'counselor'`) with `!('email' in request.resource.data)`.
  - `counselors/{counselorId}/clients/{clientId}`: `get`/`list` restricted to counselor or that client; `create` restricted to `isOwner(clientId)` for an existing listed counselor.
  - `chats/{chatId}`: `get` restricted to participants (or pre-create deterministic ID check including caller); `list` restricted to `request.auth.uid in resource.data.participants`; `create` requires 2 distinct participants including caller and a listed counselor with `status == 'pending'`; `update` forbids modifying `participants` and restricts `status` transitions to verified counselors.
  - `chats/{chatId}/messages/{messageId}`: `get`/`list`/`create` restricted to parent chat participants; `create` enforces `senderId == request.auth.uid` and `text` size `1..4000`.
- **`database.rules.json`:**
  - Default deny (`.read: false`, `.write: false`).
  - `/status/{uid}`: `.read` restricted to owner or verified counselor (`auth.token.role === 'counselor'`); `.write` restricted to owner (`auth.uid === $uid`) with schema validation (`state` in `'online' | 'offline'`, numeric `last_changed`).
- **`firebase.json`:** Configured rules paths and Firestore/RTDB emulator ports.

---

## 6. Build and Lint Results

| Check | Command | Exit Code | Result |
|---|---|---|---|
| TypeScript check | `npx tsc -p tsconfig.app.json --noEmit` | `0` | Passed (0 errors) |
| ESLint check | `npx eslint .` | `0` | Passed (0 errors, 0 warnings) |
| Production build | `npm run build` (`tsc -b && vite build`) | `0` | Passed (`1049 modules transformed`, built in `27.15s`) |
| Server syntax check | `node --check` on `index.js`, `src/*.js`, `scripts/provision-counselor.js` | `0` | Passed |

---

## 7. Tests Executed and Results

| Suite | Command | Exit Code | Result |
|---|---|---|---|
| Token Endpoint Auth & Authz (`server/tests/token.test.js`) | `npm test` (in `server/`) | `0` | **11/11 passed** (config validation, 401 missing/bad/invalid Bearer tokens, 400 invalid/traversal channelName, 403 non-participant/unknown chat, 200 user & counselor `007` token verified via `AccessToken2.verifySignature`, UID spoof ignored, GET `/api/token` returns 404, CORS allowlist + Helmet headers, 429 rate limit) |
| Firebase Security Rules (`tests/firebase-rules.test.mjs`) | `npx -y firebase-tools emulators:exec --project hackopotamus-rules-test --only firestore,database "node --test tests/firebase-rules.test.mjs"` | `0` | **6/6 passed** (unauthenticated deny, user self-escalation to counselor deny, ordinary user counselor actions deny, non-participant chat/message access deny, unauthorized RTDB presence read/write deny + owner/counselor allow, legitimate user/counselor chat flow allow) |

---

## 8. Remaining Risks

1. **Unrotated Agora App Certificate in Git History (Critical):** Must be rotated manually in Agora Console.
2. **Transitive Vulnerability in `firebase` (`@grpc/grpc-js` high):** Cannot be patched within `firebase@12.x` without major/breaking change; re-evaluate upgrading `firebase` to `13.x` in Phase 1.
3. **`i18next` Moderate Advisory & Dead Code:** `i18next` remains at `25.10.10` (moderate advisory fixed in `26.3.4`/`27.x`) and is unused in active pages; slated for Phase 1 cleanup/upgrade.
4. **Deferred Phase 1+ Structural Items:** Code duplication between `UserChatInterface.tsx` and `CounselorChatInterface.tsx`, asymmetric `lastMessage` / unread counter updates from user messages, `UserChatInterface` / `CounsellorDashboard` lacking `AuthContext`, 6 dead files in `src/`, and 65.52 MB unreferenced PDFs in `public/pdfs/` remain intentionally deferred to Phase 1.

---

## 9. Deviations from Original Roadmap

- **Kept `axios` and `react-firebase-hooks` in `package.json`:** Per Phase 0 rule *"Remove no unrelated packages during this phase"*, `axios` was upgraded to `^1.22.0` and `react-firebase-hooks` was retained alongside role-claim verification in `ProtectedRoute.tsx`; full removal/replacement with `fetch` and `AuthContext` remains in Phase 1.
- **Included `src/hooks/userPresence.ts` and `CounsellorDashboard.tsx` listener-leak fixes in Phase 0:** Required so RTDB presence and counselor dashboard behavior work correctly under the newly enforced security rules and strict ESLint/TypeScript baseline.
- **Added `dist/` build verification artifact:** Running `npm run build` as required by the verification gate generated the gitignored `dist/` output directory.
