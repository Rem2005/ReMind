# Executive Summary — HACKOPOTAMUS Engineering Audit

**Audit Date:** 2026-12-09  
**Repository:** `hackopotamus` (https://github.com/Rem2005/HACKOPOTAMUS)  
**Scope:** Full read-only architecture, dependency, code quality, security, testing, and performance audit across frontend (`src/`), backend (`server/`), static assets (`public/`), and build/tooling manifests.

---

## 1. Overall Engineering Assessment

**HACKOPOTAMUS is an early hackathon prototype ("ReMind"), not a production-grade or engineering-team-ready codebase.**

While the core product idea (connecting disaster-impacted users with counselors via real-time text chat and WebRTC video calls backed by Firebase and Agora) is sound and the high-level technology choice (React SPA + Firebase BaaS + lightweight Node token service) fits the problem size, the current implementation exhibits critical security exposures, broken compilation and linting checks, significant runtime bugs, dead/unintegrated code, and zero automated tests.

### Key Measured Baseline Metrics
- **TypeScript Build (`npx tsc -p tsconfig.app.json --noEmit`):** **FAILS** (exit code `2`; 14+ compilation errors across 8 files, blocking `npm run build`).
- **ESLint (`npx eslint .`):** **FAILS** (exit code `1`; 28 issues: 26 errors, 2 warnings, including 4 `react-hooks/rules-of-hooks` violations).
- **Automated Tests:** **0 tests** (no test framework, no unit/integration/E2E tests, no CI/CD pipeline).
- **Security Audit (`npm audit`):**
  - Frontend production dependencies (`--omit=dev`): **13 vulnerabilities** (3 critical, 6 high, 4 moderate); all dependencies: **29 vulnerabilities** (4 critical, 17 high, 7 moderate, 1 low).
  - Server dependencies (`server/`): **5 vulnerabilities** (1 critical, 3 high, 1 moderate).
- **Source Hygiene:** 6 of 24 files in `src/` (25%) are dead/unreachable from `src/main.tsx`, and ~65.5 MB of unreferenced PDFs are committed in `public/pdfs/`.

---

## 2. Maturity, Portfolio Readiness, and Production Readiness

| Dimension | Rating | Justification |
|---|---|---|
| **Architectural Maturity** | **Level 1 — Ad-hoc Prototype** | UI pages directly embed Firebase queries, Agora WebRTC lifecycle, auth checks, and inline styling with no service/data-access layer, shared hooks, or configuration management. |
| **Portfolio-Ready?** | **Not Yet** | Fails `npm run build` and `npm run lint`; README claims Tailwind CSS, group chat, self-condition reports, donations, and multilingual support that are either unimplemented, dead code, or broken. |
| **Production-Ready?** | **No (Blocked by P0 Issues)** | Hardcoded Agora App Certificate committed to git, unauthenticated token-minting endpoint, open CORS, self-assigned counselor roles with zero verification, no committed Firestore/RTDB security rules, and runtime React hook crashes. |

---

## 3. Most Important Architectural & Engineering Concerns

1. **Critical Security & Access Control Gaps (P0):**
   - `server/index.js` hardcodes the Agora App Certificate in source control and exposes an unauthenticated `GET /api/token` endpoint with wildcard CORS (`cors()`), allowing anyone to mint RTC publisher tokens for any private counseling channel.
   - `src/pages/Signup.tsx` allows any user to self-select `role: 'counselor'` and list themselves publicly via `src/pages/CounselorProfileForm.tsx` with no credential verification.
   - `ProtectedRoute.tsx` checks only authentication, not role authorization, and no `firestore.rules` or `database.rules.json` exist in the repository.

2. **Broken Build & Rules-of-Hooks Runtime Crashes (P0/P1):**
   - `package.json` uses `@mui/material@^7.3.2`, where `<Grid item>` was removed in favor of `<Grid size={...}>`, causing `tsc -b` / `npm run build` to fail across 7 files.
   - Unstaged local edits in `src/pages/CounsellorDashboard.tsx` import `@mui/styles` (a deprecated MUI v4 package not even installed in `package.json`).
   - `src/pages/UserChatInterface.tsx` and `src/pages/CounselorChatInterface.tsx` execute `useEffect` hooks *after* an early `return` statement, violating React's Rules of Hooks.

3. **Severe Duplication & Missing Domain Abstractions (P1):**
   - `UserChatInterface.tsx` and `CounselorChatInterface.tsx` duplicate ~135 lines of `CallComponent` and ~100 lines of chat UI/Firestore messaging logic almost verbatim, while diverging subtly in correctness (`UserChatInterface` omits updating `lastMessage` and `counselorUnreadCount`).
   - A third chat component (`src/components/Chat.tsx`) and an unused group chat component (`src/components/Groupchat.tsx`) sit unreferenced in `src/components/`.

4. **Broken Core Features & Misleading Documentation (P1/P2):**
   - `usePresence` (`src/hooks/userPresence.ts`) reads `auth.currentUser` once on app mount (`[]` dependency array), when auth has not resolved, so presence tracking never activates.
   - Agora media tracks and Firestore listeners leak in `CallComponent` (no unmount cleanup) and `CounsellorDashboard.tsx` (nested `onSnapshot` subscriptions created inside another `onSnapshot` callback).
   - `README.md` describes Tailwind CSS, group support, i18n, mood tracking, and donations—none of which are active in the running application.

5. **Outdated/Deprecated/Unnecessary Dependencies & Repository Bloat (P1/P2):**
   - Server uses deprecated `agora-access-token@2.0.4` (deprecated in favor of `agora-token`).
   - Frontend uses `axios` (carrying high/moderate CVEs) for a single `GET` call, unmaintained `react-firebase-hooks@5.1.1` (last updated Nov 2022) for a single `useAuthState` call, unused `agora-rtc-react`, and `@mui/system` added unnecessarily.
   - `server/package.json` includes `@fontsource/playfair-display` (a frontend font package).
   - `public/pdfs/` adds ~65.52 MB of unreferenced binary PDFs to git.

---

## 4. Biggest Opportunities for Improvement

1. **Secure the token server and auth boundary** (rotate and externalize Agora secrets, verify Firebase ID tokens via `firebase-admin` on `/api/token`, verify chat participant membership, restrict CORS, and commit strict Firestore/RTDB security rules).
2. **Fix compilation and React lifecycle bugs** (migrate MUI `<Grid item>` to v7 `size` prop, remove `@mui/styles`, fix conditional `useEffect` placement, fix `usePresence` with `onAuthStateChanged`, and add unmount cleanup for Agora tracks and Firestore listeners).
3. **Consolidate duplicated chat/video logic** into one shared `CallPanel` / `ChatRoom` module backed by thin service modules (`src/services/`) and a centralized `AuthContext`.
4. **Prune dead code, oversized repo assets, and unnecessary dependencies** (remove the 6 dead `src/` files and ~65.5 MB unreferenced PDFs, replace `agora-access-token` with `agora-token`, replace `axios` with `fetch`, replace `react-firebase-hooks` with a 15-line hook, and remove unused packages).
5. **Establish a minimal CI quality gate** (`tsc`, `eslint`, `vite build`, `vitest` unit tests for critical chat/auth/token logic, and Express endpoint tests with `supertest`).
