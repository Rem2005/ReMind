# Prioritized Improvement Roadmap — HACKOPOTAMUS

Priority legend:
- **P0:** Critical security or correctness problems (blockers before any public deployment)
- **P1:** Major architectural, build, or dependency problems
- **P2:** Maintainability, testing, and reliability improvements
- **P3:** Performance and optimization
- **P4:** Optional product enhancements (matching unimplemented README features)

---

## P0 — Critical Security & Correctness Blockers (Phase 0 Status)

### P0-1. Rotate & Externalize Agora Credentials — **[CODE COMPLETE / ROTATION PENDING MANUAL ACTION]**
- **Phase 0 Outcome:** Removed hardcoded Agora `APP_ID` and `APP_CERTIFICATE` from `server/index.js`, `UserChatInterface.tsx`, and `CounselorChatInterface.tsx`; added validated server env loading (`server/src/config.js`), `.env.example`, `server/.env.example`, updated `.gitignore`, and documented env setup in `README.md`.
- **Remaining Manual Blocker:** Commit `d1e7fda` still contains the old Agora App Certificate in git history. The project owner **must manually regenerate/rotate the App Certificate in Agora Console** (and purge git history if desired) before production launch.

### P0-2. Authenticate & Authorize `/api/token` and Restrict CORS — **[COMPLETED]**
- **Phase 0 Outcome:** Implemented `POST /api/token` in `server/src/app.js` using `firebase-admin` `verifyIdToken(idToken, true)`, Firestore `chats/{channelName}.participants` membership checks, strict `CHANNEL_NAME_RE` validation, `agora-token` (`RtcTokenBuilder.buildTokenWithUserAccount`), `helmet()`, `express-rate-limit`, and allowlist `cors()`. Verified via 11 passing tests in `server/tests/token.test.js`.

### P0-3. Lock Down Role Assignment & Add Firebase Security Rules — **[COMPLETED IN REPO / DEPLOYMENT PENDING]**
- **Phase 0 Outcome:** Removed `'counselor'` self-selection in `src/pages/Signup.tsx`; added `server/scripts/provision-counselor.js` for trusted Firebase Auth custom claim provisioning; added role checks in `src/components/ProtectedRoute.tsx` and `src/App.tsx`; fixed `src/hooks/userPresence.ts`; authored `firestore.rules`, `database.rules.json`, and `firebase.json`. Validated via 6/6 passing Firebase Emulator Suite tests in `tests/firebase-rules.test.mjs`. Deployment (`firebase deploy --only firestore:rules,database`) to live project remains an operator step.

### P0-4. Fix Rules-of-Hooks Crashes & Build-Breaking TypeScript Errors — **[COMPLETED]**
- **Phase 0 Outcome:** Moved conditional returns after `useEffect` hooks in `UserChatInterface.tsx` and `CounselorChatInterface.tsx`; migrated MUI v7 `<Grid item>` to `size={...}`; removed uninstalled `@mui/styles` in `CounsellorDashboard.tsx` (also fixing double `marginLeft` and nested `onSnapshot` leaks); typed Agora `mediaType` and removed all `any` errors; added `src/vite-env.d.ts`. `tsc`, `eslint`, and `vite build` all exit `0`.

---

## P1 — Major Architectural & Dependency Problems (Phase 1 Status)

### P1-1. Centralize Auth State (`AuthContext`) & Fix `usePresence` — **[COMPLETED IN PHASE 1]**
- **Phase 1 Outcome:** Added `src/contexts/AuthContext.tsx` + `src/hooks/useAuth.ts` subscribing once to `onAuthStateChanged`, custom-claim `role`, and `users/{uid}`; removed `react-firebase-hooks`; updated `ProtectedRoute` and all dashboards/pages to consume `useAuth()`; relocated `usePresence` to `src/hooks/usePresence.ts` bound to `user?.uid`.

### P1-2. Deduplicate Chat UI & Video Call Logic (`ChatRoom` + `useAgoraCall`) — **[COMPLETED IN PHASE 1]**
- **Phase 1 Outcome:** Consolidated `UserChatInterface.tsx` and `CounselorChatInterface.tsx` onto shared `src/components/ChatRoom.tsx`, `src/components/VideoCallPanel.tsx`, `src/hooks/useAgoraCall.ts`, and `src/services/chatService.ts`, fixing Agora track/client unmount leaks, `VideoTrackPlayer` mount binding, and symmetric `lastMessage`/unread updates.

### P1-3. Upgrade Vulnerable & Remove Unnecessary/Deprecated Dependencies — **[COMPLETED IN PHASE 1]**
- **Phase 1 Outcome:** Replaced `axios` with native `fetch` in `src/services/tokenService.ts`; removed `agora-rtc-react`, `@mui/system`, `react-firebase-hooks`; moved `concurrently` to `devDependencies`; removed `@fontsource/playfair-display` from `server/package.json`. Remaining `firebase` (`@grpc/grpc-js`) and `i18next` advisories require major-version upgrades.

### P1-4. Fix Listener Leaks & Layout Bugs in `CounsellorDashboard` — **[COMPLETED IN PHASE 1]**
- **Phase 1 Outcome:** Renamed `CounsellorDashboard.tsx` to `src/pages/CounselorDashboard.tsx`, extracted shared `src/components/DashboardLayout.tsx`, moved Firestore access into `counselorService.ts` / `chatService.ts`, and standardized `onSnapshot` error handling.

---

## P2 — Maintainability, Testing & Reliability

### P2-1. Remove Dead Code & Unreferenced 65.5 MB PDFs — **[COMPLETED IN PHASES 1 & 4]**
- **Outcome:** Removed 5 dead `src/` files in Phase 1 (`App.css`, `assets/react.svg`, `components/Chat.tsx`, `components/NavBar.tsx`, `components/Resources.tsx`), and removed obsolete `Groupchat.tsx`, unused `i18n.tsx` (`i18next`/`react-i18next`), `public/index.html`, `public/vite.svg`, and unreferenced `public/pdfs/*` (65.51 MB) in Phase 4.

### P2-2. Introduce Automated Tests & GitHub Actions CI — **[COMPLETED IN PHASES 1–3]**
- **Outcome:** Added `vitest` + Testing Library suite (`src/tests/`), server tests (`server/tests/`), Firebase Emulator security-rule tests (`tests/firebase-rules.test.mjs`), Playwright E2E (`e2e/app.spec.ts`), Prettier, and `.github/workflows/ci.yml`.

### P2-3. Eliminate `any` Types, Hardcoded URLs & Auth Edge-Case Bugs — **[COMPLETED IN PHASES 0–2]**
- **Outcome:** Strict domain types (`src/types/domain.ts`), `src/config/env.ts` overrides, auth error mapping, Auth signup rollback, and counselor email PII removal completed with zero lint/TS errors.

---

## P3 — Performance & Optimization

### P3-1. Route-Level Code Splitting & Asset Optimization — **[COMPLETED IN PHASE 3]**
- **Outcome:** Added `lazyWithRetry` + `Suspense` route splitting, Vite `manualChunks` (`vendor-react`, `vendor-mui`, `vendor-firebase`, `vendor-agora`), `VideoTrackPlayer` mount binding, WebP responsive backgrounds (`ResponsiveBackground.tsx`), and `scripts/check-bundle-budget.mjs`.

### P3-2. Paginate Chat Message Streams — **[COMPLETED IN PHASE 3]**
- **Outcome:** Added cursor-based `subscribeRecentChatMessages` (`CHAT_PAGE_SIZE = 25`), `fetchOlderChatMessages` (`startAfter`), and deterministic `mergeChatMessages`.

---

## P4 — Optional Product Enhancements (README Alignment)

### P4-1. Complete or Re-scope Advertised Features & Update `README.md` — **[ALIGNED IN PHASE 4]**
- **Outcome:** Removed dead `Groupchat.tsx` and unused `i18n.tsx` (`i18next`/`react-i18next`), replaced the inert `"Log Today's Mood"` button in `UserDashboard.tsx` with an honest `"Mood Tracking Coming Soon"` disabled notice, added a Back-to-Dashboard control in `ChatRoom.tsx`, made `DashboardLayout` responsive on mobile, and updated `README.md` to accurately reflect implemented features and limitations.
