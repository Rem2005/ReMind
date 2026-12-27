# Security Audit — HACKOPOTAMUS

**Note on Secret Handling:** All credential and key values discovered during inspection are **redacted** in this report; only file paths, line numbers, and risk descriptions are cited.

---

## 1. Risk Summary (Updated Through Phase 4)

| ID | Finding | Severity | Status | Primary Evidence |
|---|---|---|---|---|
| SEC-01 | Agora App Certificate committed in plaintext in git (`d1e7fda`) | **Critical (P0)** | **Resolved in Active Code & Rotated** — Secret removed from HEAD (`server/src/config.js`, `.env.example`, `.gitignore`), rotated by project owner in Agora Console (legacy `d1e7fda` git commit remains in historical history unless purged with `git filter-repo`) | `server/src/config.js`, `.gitignore`, `.env.example`, `server/.env.example`, `docs/firebase-production-security-report.md` |
| SEC-02 | Unauthenticated Agora RTC token-minting endpoint | **Critical (P0)** | **Resolved** — Replaced `GET /api/token` with `POST /api/token` verifying Firebase ID tokens (`firebase-admin`) and `chats/{channelName}.participants`, migrating to `agora-token` | `server/src/app.js`, `server/tests/token.test.js`, `src/pages/{User,Counselor}ChatInterface.tsx` |
| SEC-03 | Self-assigned `counselor` role with zero verification | **High (P0)** | **Resolved** — Public signup locked to `'user'`; counselor access requires server-set Firebase Auth custom claim (`role: 'counselor'`) | `src/pages/Signup.tsx`, `src/pages/Login.tsx`, `server/scripts/provision-counselor.js`, `firestore.rules` |
| SEC-04 | Permissive wildcard CORS on token server | **High (P0)** | **Resolved** — Explicit origin allowlist (`CORS_ALLOWED_ORIGINS`), rejecting wildcard `*` and disallowed origins (`403`) | `server/src/config.js`, `server/src/app.js` |
| SEC-05 | Missing Firestore/RTDB security rules in repo & client-only role guards | **High (P1)** | **Resolved & Deployed** — Added `firestore.rules`, `database.rules.json`, `firebase.json` (deployed to `hackopotamus-2a6fe`, verified via Firebase Emulator Suite); `ProtectedRoute` enforces `allowedRoles` | `firestore.rules`, `database.rules.json`, `firebase.json`, `src/components/ProtectedRoute.tsx`, `tests/firebase-rules.test.mjs` |
| SEC-06 | Cleartext HTTP token endpoint hardcoded (`http://localhost:3001`) | **High (P1)** | **Resolved** — Frontend reads `import.meta.env.VITE_TOKEN_SERVER_URL` (`https://...` required in production deployment) | `src/config/env.ts`, `src/services/tokenService.ts`, `.env.example` |
| SEC-07 | Known CVEs in direct & transitive npm dependencies | **High (P1)** | **Partially Resolved (Deferred Major Upgrades)** — Server: `0 critical, 0 high, 8 moderate` (`uuid` via `firebase-admin@13.x`); Root prod: `0 critical, 4 high, 0 moderate` (`@grpc/grpc-js` via `firebase@12.x`; `i18next` moderate advisory eliminated in Phase 4 by removing unused `i18n`) | `package.json`, `package-lock.json`, `server/package.json`, `server/package-lock.json`, `docs/FINAL_RELEASE_READINESS_REPORT.md` |
| SEC-08 | Public exposure of counselor email & PII in console logs | **Medium (P2)** | **Resolved** — Removed `email` from public `counselors/{uid}` writes (enforced in `firestore.rules`), removed `console.log` PII, removed error-object logging, and deleted dead `Groupchat.tsx` | `src/pages/CounselorProfileForm.tsx`, `src/pages/CounselorListComponent.tsx`, `firestore.rules` |
| SEC-09 | Missing HTTP security headers & request validation on Express server | **Medium (P2)** | **Resolved** — Added `helmet()`, `express-rate-limit`, `CHANNEL_NAME_RE`, JSON body limit (`16kb`), and safe error handler | `server/src/app.js`, `server/tests/token.test.js` |
| SEC-10 | Hardcoded Firebase client config & `rel="noopener"` missing `noreferrer` | **Low (P3)** | **Resolved** — Moved Firebase web config overrides to `src/config/env.ts` (`VITE_FIREBASE_*`) and added `rel="noopener noreferrer"` to external links in `ResourcesPage.tsx` | `src/config/env.ts`, `src/pages/ResourcesPage.tsx` |

---

## 2. Detailed Findings & Remediation

### SEC-01: Hardcoded Agora App Certificate in Source Control (Critical — P0)
- **Evidence:** `server/index.js:11-12` defines `APP_ID` (`[REDACTED]`) and `APP_CERTIFICATE` (`[REDACTED]`) in plaintext and is committed in git history (`d1e7fda`).
- **Impact:** Anyone with read access to the repository can sign valid Agora RTC tokens for any channel name and user ID, impersonate counselors/clients, eavesdrop on private sessions, and consume Agora billing quota.
- **Remediation:**
  1. **Immediately rotate/regenerate** the Agora App Certificate in the Agora Console.
  2. Read `process.env.AGORA_APP_ID` and `process.env.AGORA_APP_CERTIFICATE` from server environment variables; fail fast at startup if missing.
  3. Purge the leaked secret from git history (`git filter-repo`) if the repository remains public.

### SEC-02: Unauthenticated Agora Token Endpoint (Critical — P0)
- **Evidence:** `server/index.js:14-35` exposes `GET /api/token` accepting arbitrary `channelName` and `uid` query parameters with zero authentication, authorization, or rate limiting, always minting a `RtcRole.PUBLISHER` token valid for `3600` seconds.
- **Impact:** Any anonymous caller can mint a publisher token for any active `chatId` (Note: `chatId` is deterministic: `[userId, counselorId].sort().join('_')` in `CounselorListComponent.tsx:67`) and join private psychological counseling audio/video calls.
- **Remediation:**
  1. Require `Authorization: Bearer <firebaseIdToken>` (or `POST /api/token` with body + Bearer header).
  2. Verify the Firebase ID token using `firebase-admin` (`getAuth().verifyIdToken(token)`).
  3. Verify the authenticated `uid` is listed in `chats/{channelName}.participants` in Firestore via Admin SDK before minting a token.
  4. Derive the Agora user account strictly from the verified `decodedToken.uid`, never from untrusted query parameters.
  5. Add rate limiting (e.g., `express-rate-limit`).

### SEC-03: Unverified Self-Assigned Counselor Role (High — P0)
- **Evidence:** `src/pages/Signup.tsx:67-70` provides a client-side radio selector (`user` vs `counselor`) and writes `role` directly to `users/{uid}` (`Signup.tsx:32`). `src/pages/CounselorProfileForm.tsx:32-39` then immediately sets `isListed: true` in `counselors/{uid}`.
- **Impact:** For a platform offering psychological support to disaster trauma survivors, any unvetted user can register as a counselor and immediately receive private chats and video calls from vulnerable individuals.
- **Remediation:**
  1. Restrict self-signup to `'user'` role by default (and enforce via Firestore Security Rules that clients cannot set or escalate `role: 'counselor'`).
  2. Gate counselor listing behind an admin verification workflow (`isVerified: false` by default) and Firebase Auth Custom Claims (`role: 'counselor'`) provisioned by a trusted server/Admin SDK.

### SEC-04: Wildcard CORS Configuration (High — P0)
- **Evidence:** `server/index.js:9` invokes `app.use(cors())` with no options, allowing any third-party website to make cross-origin requests to `/api/token`.
- **Remediation:** Restrict `cors({ origin: allowedOrigins, methods: ['POST'], allowedHeaders: ['Content-Type', 'Authorization'] })` using an explicit allowlist from environment configuration.

### SEC-05: Missing Database Security Rules & Client-Only Role Guards (High — P1)
- **Evidence:**
  - No `firestore.rules`, `database.rules.json`, or `firebase.json` exist in the repo, making server-side access control unverified and non-reproducible.
  - `src/components/ProtectedRoute.tsx:13-36` checks only whether `user` is signed in, not `userData.role`. Any authenticated `'user'` can navigate directly to `/counselor-dashboard` or `/counselor-chat/:chatId`.
  - `src/pages/CounselorListComponent.tsx:74-88` performs cross-user writes (`chats/{chatId}` and `counselors/{counselorId}/clients/{userId}`) directly from the client.
- **Remediation:**
  1. Add and deploy `firestore.rules` and `database.rules.json` in the repository:
     - `users/{uid}`: readable/writable only by `request.auth.uid == uid` (immutable `role` field on update; only `'user'` allowed on self-create).
     - `counselors/{uid}`: readable by authenticated users (`isListed == true && isVerified == true`), writable only by verified counselors/admins.
     - `chats/{chatId}` and `messages`: readable/writable **only** if `request.auth.uid in resource.data.participants` (and validated on create).
     - RTDB `/status/{uid}`: writable only if `auth.uid == $uid`, readable by authenticated users.
  2. Extend `ProtectedRoute` to accept `allowedRoles?: Role[]` and enforce role separation in UI routing (as defense-in-depth alongside Firestore rules).

### SEC-06: Cleartext HTTP Backend URL (High — P1)
- **Evidence:** `src/pages/UserChatInterface.tsx:32` and `src/pages/CounselorChatInterface.tsx:32` hardcode `http://localhost:3001/api/token`.
- **Impact:** Fails in HTTPS production deployments due to browser mixed-content blocking and exposes tokens/ID tokens if ever pointed to a non-TLS host.
- **Remediation:** Use `import.meta.env.VITE_TOKEN_SERVER_URL` configured with `https://` in production (and Vite dev proxy `/api` in local development).

### SEC-07: Vulnerable Dependencies (High — P1)
- **Evidence:**
  - `server/` (`npm audit`): **5 vulnerabilities** — `proxy-addr` (critical: IP spoofing), `express` / `body-parser` / `path-to-regexp` (high: DoS/ReDoS), `qs` (moderate: DoS).
  - Root prod (`npm audit --omit=dev`): **13 vulnerabilities** — `protobufjs` (critical: RCE/DoS via `@grpc/proto-loader` under `firebase`), `websocket-driver` (critical: message corruption/DoS via `faye-websocket` under `@firebase/database`), `shell-quote` (critical via `concurrently`), `axios` (high: SSRF, prototype pollution, DoS), `form-data` (high), `react-router` / `react-router-dom` (high: open redirect/XSS/DoS), `@grpc/grpc-js` (high), `lodash` (high via `concurrently`), `i18next` (moderate).
- **Remediation:** Remove `axios`, move `concurrently` to `devDependencies`, upgrade `express`, `react-router-dom`, `firebase`, `vite`, and `i18next` (if kept) to patched versions, and run `npm audit` in CI.

### SEC-08: PII Exposure & Console Logging (Medium — P2)
- **Evidence:**
  - `src/pages/CounselorProfileForm.tsx:34` stores `email` in `counselors/{uid}`, which is queried publicly by any user in `CounselorListComponent.tsx:38`.
  - `src/pages/CounselorListComponent.tsx:70` logs `{ userId, userName, counselorId, counselorName, chatId }` via `console.log`.
  - `src/components/Groupchat.tsx:46` exposes users' email local-parts (`email.split('@')[0]`) as `authorName` in group messages.
  - `src/pages/Login.tsx:53` logs raw error objects to console.
- **Remediation:** Omit `email` from public `counselors` documents, remove debug `console.log` statements with user identifiers, and use `name` (never email) as display name.

### SEC-09: Missing Server Headers & Input Validation (Medium — P2)
- **Evidence:** `server/index.js` lacks `helmet`, request size/query validation (`channelName` is only truthiness-checked; Agora requires `< 64` bytes from a restricted character set), and error handling middleware.
- **Remediation:** Add `helmet()`, validate `channelName` regex/length, and add centralized JSON error middleware without leaking stack traces.

### SEC-10: Hardcoded Firebase Web Config & Link Hardening (Low — P3)
- **Evidence:** `src/firebase.ts:12-20` hardcodes Firebase project identifiers (`apiKey: "[REDACTED]"`). While Firebase web API keys are public client identifiers (not secret credentials), hardcoding prevents dev/staging/prod isolation. Also `src/pages/ResourcesPage.tsx:74,89,104` uses `target="_blank" rel="noopener"` without `noreferrer`.
- **Remediation:** Move Firebase config to `import.meta.env.VITE_FIREBASE_*` and restrict the API key by HTTP referrer in Google Cloud Console; add `rel="noopener noreferrer"` to external links.
