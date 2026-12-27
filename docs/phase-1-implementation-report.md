# Phase 1 Implementation Report — Architecture & Codebase Structure

**Date:** 2026-12-09  
**Scope:** Internal architecture, module boundaries, Firebase data-access centralization, component deduplication, confirmed dead-code cleanup, regression testing, and documentation updates (preserving React 19, Vite, MUI v7, Firebase, Agora, and Express).

---

## 1. Initial Architecture Findings (Post-Phase 0 Baseline)

Reassessment of the codebase after Phase 0 identified the following structural issues:
1. **Scattered Firebase SDK Calls:** 11 UI files imported `auth`, `db`, and `rtdb` directly from `src/firebase.ts`, embedding Firestore queries, mutations, and `onSnapshot` subscriptions without standardized error callbacks.
2. **Fragmented Authentication State:** `ProtectedRoute.tsx` relied on unmaintained `react-firebase-hooks@5.1.1` while 7 pages read `auth.currentUser` imperatively inside `useEffect`.
3. **Duplicated Chat & Video Call Implementation:** `UserChatInterface.tsx` and `CounselorChatInterface.tsx` duplicated ~240 lines of `CallComponent` and chat UI, with asymmetric metadata updates (`UserChatInterface` omitted `lastMessage`, `counselorUnreadCount`, and `userUnreadCount` resets) and inline video `<video ref={...}>` callbacks that re-invoked `track.play()` on every render.
4. **Duplicated Dashboard Shell & Inconsistent Naming:** `UserDashboard.tsx` and `CounsellorDashboard.tsx` duplicated the `AppBar` + `Drawer` chrome (`CounsellorDashboard.tsx` also used inconsistent British spelling, and `userPresence.ts` did not match `usePresence`).
5. **Unused Dependencies & Dead Files:** `agora-rtc-react`, `@mui/system`, `axios` (used for 1 `POST` call), `react-firebase-hooks`, and `@fontsource/playfair-display` (in `server/package.json`) were unnecessary/overlapping, and 5 dead files (`App.css`, `assets/react.svg`, `Chat.tsx`, `NavBar.tsx`, `Resources.tsx`) sat unreachable from `main.tsx`.

---

## 2. Before / After Architecture Overview

### Before (Page-Centric Monolithic Coupling)
Pages directly imported Firebase SDKs, AgoraRTC, Axios, and layout primitives, duplicating auth reads, Firestore queries, and video call state.

### After (Layered Feature-Friendly SPA)

```mermaid
flowchart TB
    App["src/App.tsx (ErrorBoundary + AuthProvider + Routes)"]
    Pages["Pages (Thin Route Views & Dashboards)"]
    Shared["Shared UI (DashboardLayout, ChatRoom, VideoCallPanel, ProtectedRoute)"]
    Hooks["Hooks (useAuth, usePresence, useAgoraCall)"]
    Services["Services (authService, counselorService, chatService, presenceService, tokenService)"]
    Infra["src/lib/firebase.ts + src/config/env.ts"]

    App --> Pages
    Pages --> Shared
    Pages --> Hooks
    Shared --> Hooks
    Pages --> Services
    Shared --> Services
    Hooks --> Services
    Services --> Infra
```

---

## 3. New Module Boundaries

- **`src/config/env.ts`:** Centralized typed configuration (`env.tokenServerUrl`, `env.agoraAppId`, `env.firebase`) with `VITE_*` environment overrides.
- **`src/types/domain.ts`:** Shared strict domain interfaces (`AppRole`, `UserProfile`, `Counselor`, `ChatThread`, `ChatListItem`, `PendingChatSummary`, `ChatMessage`, `AgoraTokenResponse`).
- **`src/lib/firebase.ts`:** Single guarded Firebase initialization exporting only used services (`auth`, `db`, `rtdb`); removed unused `getStorage(app)` and eager module-level `getAnalytics(app)`.
- **`src/contexts/authContextInstance.ts`, `src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts`:** Single `onAuthStateChanged` subscriber resolving user, custom-claim `role`, and `users/{uid}` profile.
- **`src/services/`:**
  - `authService.ts` — `loginWithEmail`, `signupUser` (with Auth rollback if Firestore profile creation fails), `logoutUser`, `fetchUserProfile`, `mapAuthError`.
  - `counselorService.ts` — `listListedCounselors`, `saveCounselorProfile`, `subscribeCounselorProfile`, `subscribeCounselorClientCount` (with error callbacks).
  - `chatService.ts` — `buildChatId`, `ensureCounselorChat`, `subscribeChatThread`, `subscribeChatMessages`, `sendChatMessage` (symmetric `lastMessage` and recipient unread counter), `markChatRead`, `activateChat`, `subscribeCounselorChats`.
  - `presenceService.ts` — `startPresenceTracking`, `subscribeUserPresence`.
  - `tokenService.ts` — `fetchAgoraToken` using native `fetch` + `AbortController` + Bearer ID token.
- **`src/hooks/`:** `useAuth.ts`, `usePresence.ts`, `useAgoraCall.ts` (single Agora client per mount, clean track/channel teardown on unmount).
- **`src/components/`:** `ErrorBoundary.tsx`, `ProtectedRoute.tsx`, `DashboardLayout.tsx`, `VideoCallPanel.tsx` (with `VideoTrackPlayer` mounting `track.play()` in `useEffect`), `ChatRoom.tsx`.

---

## 4. Firebase Integration Changes

- Removed all direct `firebase/*` imports from UI pages (`Login`, `Signup`, `UserDashboard`, `CounselorDashboard`, `CounselorProfileForm`, `CounselorListComponent`, `CounselorChatList`, `UserChatInterface`, `CounselorChatInterface`) and `ProtectedRoute`.
- Standardized `onSnapshot` error callbacks across counselor profile, client count, counselor chat list, thread metadata, and message streams, surfacing `Alert` banners instead of silent failures.
- Fixed asymmetric chat updates: both `user` and `counselor` messages now update `chats/{chatId}.lastMessage` and increment the recipient's unread counter (`counselorUnreadCount` / `userUnreadCount`), and opening a chat resets the reader's unread counter symmetrically.
- Preserved all Phase 0 security boundaries: custom-claim `role` verification in `AuthContext` + `ProtectedRoute`, server-verified token requests, and strict Firestore/RTDB security rules.

---

## 5. Dead Code & Dependency Cleanup

### Removed Confirmed Dead / Superseded Files
- `src/App.css`, `src/assets/react.svg` — unused Vite starter files.
- `src/components/Chat.tsx` — abandoned Tailwind prototype superseded by `src/components/ChatRoom.tsx`.
- `src/components/NavBar.tsx` — abandoned Tailwind prototype with broken `/login` link (`to="/"`), superseded by `DashboardLayout.tsx`.
- `src/components/Resources.tsx` — abandoned Firestore resource component superseded by `src/pages/ResourcesPage.tsx`.
- Relocated/renamed files removed: `src/firebase.ts` → `src/lib/firebase.ts`, `src/hooks/userPresence.ts` → `src/hooks/usePresence.ts`, `src/pages/CounsellorDashboard.tsx` → `src/pages/CounselorDashboard.tsx`.

### Retained Intentionally (Not Active in Navigation)
- `src/components/Groupchat.tsx` (import updated to `../lib/firebase`) and `public/pdfs/*` — retained per Phase 1 rule against deleting unintegrated features or assets solely because they are absent from main navigation.

### Dependency Changes
- **Root `package.json`:** Removed `agora-rtc-react`, `@mui/system`, `react-firebase-hooks`, and `axios`; moved `concurrently` to `devDependencies`; added `vitest@^5.1.2`, `@testing-library/react@^16.3.3`, `@testing-library/jest-dom@^6.6.3`, and `jsdom@^26.1.0` to `devDependencies`; added `"test": "vitest run"`.
- **Server `server/package.json`:** Removed misplaced `@fontsource/playfair-display`.

---

## 6. Important Design Decisions

1. **Auth Context + `useAuth` Split (`authContextInstance.ts` + `AuthContext.tsx` + `useAuth.ts`):** Avoided mixing non-component exports in a component file so `eslint-plugin-react-refresh` passes cleanly with zero ESLint suppressions, and avoided Windows case-collision between `authContext.ts` and `AuthContext.tsx`.
2. **Native `fetch` over `axios`:** Replaced `axios` with `fetch` + `AbortController` in `tokenService.ts` because the app makes a single JSON `POST` call; reduced client bundle (`998` vs `1049` transformed modules; `2,492.87 kB` vs `2,587.86 kB` bundle size).
3. **Component-Scoped `VideoTrackPlayer`:** Bound `track.play(videoNode)` in `useEffect(..., [track])` rather than inline JSX ref callbacks so typing in the chat input no longer re-triggers Agora DOM attachment.

---

## 7. Files and Directories Changed

- **Created:** `vitest.config.ts`, `src/config/env.ts`, `src/types/domain.ts`, `src/lib/firebase.ts`, `src/contexts/authContextInstance.ts`, `src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts`, `src/hooks/usePresence.ts`, `src/hooks/useAgoraCall.ts`, `src/services/{authService,counselorService,chatService,presenceService,tokenService}.ts`, `src/components/{ErrorBoundary,DashboardLayout,VideoCallPanel,ChatRoom}.tsx`, `src/pages/CounselorDashboard.tsx`, `src/tests/{setup.ts,tokenService.test.ts,authAndRoutes.test.tsx,chatAndAgora.test.tsx}`, `docs/phase-1-implementation-report.md`.
- **Modified:** `package.json`, `package-lock.json`, `server/package.json`, `server/package-lock.json`, `src/App.tsx`, `src/vite-env.d.ts`, `src/components/{ProtectedRoute,Groupchat}.tsx`, `src/pages/{Login,Signup,UserDashboard,CounselorProfileForm,CounselorListComponent,CounselorChatList,UserChatInterface,CounselorChatInterface}.tsx`, and `docs/architecture-audit/{CURRENT_ARCHITECTURE,DEPENDENCY_AUDIT,IMPROVEMENT_ROADMAP}.md`.
- **Deleted:** `src/firebase.ts`, `src/hooks/userPresence.ts`, `src/pages/CounsellorDashboard.tsx`, `src/App.css`, `src/assets/react.svg`, `src/components/{Chat,NavBar,Resources}.tsx`.

---

## 8. Verification Results (Compared Against Phase 0 Baseline)

| Check | Phase 0 Baseline | Phase 1 Result | Exit Code |
|---|---|---|---|
| Formatting check | Not configured | Not configured (no Prettier in repo; style checked via ESLint) | N/A |
| `npx tsc -p tsconfig.app.json --noEmit` | Passed (0 errors) | Passed (0 errors) | `0` |
| `npx tsc -p tsconfig.node.json --noEmit` | Passed (0 errors) | Passed (0 errors) | `0` |
| `npx eslint .` | Passed (0 errors, 0 warnings) | Passed (0 errors, 0 warnings) | `0` |
| Frontend unit/component tests (`npm test` / Vitest) | 0 tests | **3 files, 11/11 tests passed** | `0` |
| Server syntax & token tests (`server/ npm test`) | 11/11 passed | **11/11 passed** | `0` |
| Firebase Emulator security-rule tests | 6/6 passed | **6/6 passed** | `0` |
| Production build (`npm run build`) | Passed (`1049` modules, `2,587.86 kB`) | Passed (`998` modules, `2,492.87 kB`) | `0` |
| E2E tests | Not configured | Not configured | N/A |

---

## 9. Deferred Improvements & Reasons

- **Route-level `React.lazy` splitting & image compression (`P3-1`):** Deferred to Phase 2/3 (performance optimization) so Phase 1 stays focused on architecture without UI/loading-fallback churn.
- **Chat message pagination (`P3-2`):** Deferred to Phase 3; current sessions are small and pagination should be added carefully with scroll preservation.
- **Unintegrated README features (`Groupchat.tsx`, `i18n`, mood logs, `public/pdfs/*`, `P4`):** Retained untouched per Phase 1 scope; requires product decision in a future phase.
- **Formatter setup (Prettier) & Playwright E2E:** Not added in Phase 1 to avoid unnecessary toolchain expansion.
