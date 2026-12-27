# Testing, Reliability & Performance Audit — HACKOPOTAMUS

---

## 1. Current Testing Architecture

| Test Layer | Status | Evidence |
|---|---|---|
| **Unit Tests** | **None (0 files)** | No `*.test.*` or `*.spec.*` files exist anywhere in `src/` or `server/`. |
| **Integration Tests** | **None** | No component-to-service or Express route tests; `server/package.json` `"test"` exits with code `1` (`"Error: no test specified"`). |
| **End-to-End Tests** | **None** | No Playwright/Cypress configuration or Firebase Emulator Suite test setup. |
| **CI/CD Automation** | **None** | No `.github/workflows` or other CI config exists. |
| **Static Gates** | **Failing** | `npx tsc -p tsconfig.app.json --noEmit` exits `2` (14 errors); `npx eslint .` exits `1` (26 errors, 2 warnings). |

---

## 2. High-Risk Untested Workflows

Based on architectural risk rather than arbitrary coverage percentages, the following critical paths currently lack verification and contain verified defects:

1. **Token Minting & Call Authorization (`server/index.js`):** No validation of auth tokens, participant membership, `channelName` length/charset, or Agora token structure.
2. **Auth & Role Routing (`Login.tsx`, `Signup.tsx`, `ProtectedRoute.tsx`):**
   - `Login.tsx:48` handles `auth/user-not-found` / `auth/wrong-password` but misses `auth/invalid-credential` used by modern Firebase Auth.
   - `Signup.tsx:30-32` can leave an Auth user orphaned without a `users/{uid}` Firestore record if `setDoc` fails.
3. **1:1 Chat & Video Lifecycle (`UserChatInterface.tsx`, `CounselorChatInterface.tsx`):**
   - `useEffect` called after conditional `return` (Rules of Hooks violation).
   - No test verifying that sending a message updates `lastMessage` and unread counters consistently for *both* user and counselor.
   - No test verifying camera/microphone tracks and Agora client leave cleanly on unmount.
4. **Presence Tracking (`src/hooks/userPresence.ts`, `CounselorChatList.tsx`):**
   - `usePresence` fails silently when `auth.currentUser` is `null` on mount.
5. **Counselor Dashboard Listeners (`CounsellorDashboard.tsx`):**
   - Nested `onSnapshot` listeners leak subscriptions on profile updates.

---

## 3. Reliability Assessment

- **Error Boundaries:** `src/App.tsx:25-44` defines a React `ErrorBoundary`, which is a good defensive baseline, though it renders unstyled plain error text with no recovery action ("Reload" / "Go Home").
- **Async Listener Resilience:** Firestore `onSnapshot` listeners across `CounsellorDashboard.tsx`, `CounselorChatList.tsx`, `UserChatInterface.tsx`, and `CounselorChatInterface.tsx` omit error handlers (`(error) => ...`), leaving permission errors or network drops silent in the UI.
- **Presence & Offline Handling:** Disaster counseling users often operate on unreliable networks. Currently, `UserChatInterface` / `CounselorChatInterface` lack send-failure feedback, retry states, or offline connection banners, and Agora token fetching has no retry or refresh mechanism before the 1-hour (`3600s`) token expiry.

---

## 4. Performance & Scalability Analysis

Distinguishing **measured/verified** issues from **theoretical** concerns:

### Verified Performance & Bundle Issues
1. **Unreferenced 65.52 MB Binary Bloat in `public/pdfs/`:**
   - Five PDFs (`33.78 MB`, `13.89 MB`, `11.98 MB`, `3.59 MB`, `2.28 MB`) sit in `public/pdfs/` with zero references in source code (`ResourcesPage.tsx` uses external URLs). Vite copies all of `public/` verbatim into `dist/` on build, needlessly bloating deployments by >65 MB.
2. **Uncompressed 3.63 MB Hero Image (`public/bg.png`):**
   - Loaded on `HomePage.tsx:52` as a CSS background with continuous `kenBurnsEffect` 30s animation; converting to compressed WebP/AVIF would cut initial landing page payload significantly.
3. **Full Bundle Shipped Upfront (`src/App.tsx`):**
   - `App.tsx` eagerly imports every page (`HomePage`, `UserDashboard`, `CounsellorDashboard`, `UserChatInterface`, `CounselorChatInterface`, etc.), bundling `agora-rtc-sdk-ng`, `@mui/material`, and `firebase` into the initial load even for unauthenticated visitors on `/`. Route-level `React.lazy` + `Suspense` would keep the landing bundle lean.
4. **Render-Loop Overhead in `CallComponent` (`UserChatInterface.tsx` / `CounselorChatInterface.tsx`):**
   - `useRef(AgoraRTC.createClient(...))` instantiates a new Agora client object on every render before discarding it.
   - Inline `ref={(node) => { if (node && track) track.play(node); }}` re-invokes Agora `.play()` on every component re-render (e.g., every keystroke in the message input box `newMessage`? Wait: `CallComponent` is a child of `UserChatInterface`, so typing in `newMessage` re-renders `UserChatInterface`, which re-renders `CallComponent` because `CallComponent` is not memoized and re-creates the inline ref callback!).
5. **Listener Multiplication in `CounsellorDashboard.tsx`:**
   - Nested `onSnapshot` subscriptions accumulate duplicate Firestore listeners on every counselor profile change.

### Theoretical / Scale-Dependent Concerns (Do Not Over-Engineer Yet)
- **Full Chat Message History Load:** `query(collection(db, 'chats', chatId, 'messages'), orderBy('timestamp'))` loads all historical messages without `limitToLast(N)` pagination. Acceptable for short sessions; add pagination (`limitToLast(50)`) once long-lived chats grow.
- **RTDB Per-Chat Presence Listeners (`CounselorChatList.tsx:60`):** Opens 1 `onValue` listener per chat thread. Fine for tens of chats per counselor; at hundreds of threads, paginate or subscribe only to visible items.
- **No Microservices/Caching Tier Needed:** Firebase Firestore/Auth and a stateless Node token endpoint scale horizontally without introducing Redis, message queues, or microservices for this workload.
