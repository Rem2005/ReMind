# Phase 3 Implementation Report — Performance & Runtime Reliability

## 1. Objective & Scope

Phase 3 improved initial load performance, asset delivery, Firestore chat data efficiency, Firebase listener lifecycle stability, React rendering behavior, and performance regression protection while preserving all Phase 0 security controls, Phase 1 layered module boundaries, and existing UI behavior.

---

## 2. Baseline Performance Measurements (Before Phase 3)

Measured prior to Phase 3 changes via `npm run build` and `public/` asset inspection:

| Metric | Baseline Measurement |
|---|---|
| Monolithic JS bundle (`dist/assets/index-zU2UMzEj.js`) | `2,492.88 kB` (`722.65 kB` gzip) |
| Initial route (`/`) JS download | `2,492.88 kB` (`722.65 kB` gzip; eagerly included `agora-rtc-sdk-ng`, Firebase, MUI, and all routes) |
| `public/bg.png` | `3,715.86 KB` (`1920x1080`) |
| `public/bgblur.png` | `407.56 KB` (`1920x1080`) |
| `public/icon.png` | `15.05 KB` (`512x512`) |
| `public/pdfs/*` (5 PDF files) | `67,081.96 KB` total (lazy-opened only from User Dashboard cards; not fetched on `/`) |
| Firestore chat history reads | Unbounded `onSnapshot` over the entire `chats/{chatId}/messages` subcollection on mount |
| `CounselorChatList` RTDB listeners | Re-subscribed all client `/status/{uid}` RTDB listeners whenever any chat metadata/unread count changed |

---

## 3. Bundle Splitting & Route-Level Code Splitting

### Changes
- **`src/utils/lazyWithRetry.ts`**: Added `lazyWithRetry`, wrapping `React.lazy` with one automatic retry on transient dynamic-import failure before delegating persistent chunk errors to the root `ErrorBoundary`.
- **`src/components/RouteFallback.tsx`**: Added a lightweight centered `CircularProgress` fallback for route `<Suspense>` transitions.
- **`src/App.tsx`**: Kept `HomePage` eager for immediate landing-page render and converted `Login`, `Signup`, `UserDashboard`, `CounselorDashboard`, `UserChatInterface`, and `CounselorChatInterface` to `lazyWithRetry` inside `<Suspense fallback={<RouteFallback />}>`. Protected routes (`ProtectedRoute`) remain enforced around dashboard and chat routes.
- **`vite.config.ts`**: Configured `build.rollupOptions.output.manualChunks` to split stable vendor layers:
  - `vendor-react` (`react`, `react-dom`, `react-router-dom`)
  - `vendor-mui` (`@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`)
  - `vendor-firebase` (`firebase`)
  - `vendor-agora` (`agora-rtc-sdk-ng`)

### Before / After Bundle Comparison

| Metric / Chunk | Before Phase 3 | After Phase 3 | Change |
|---|---|---|---|
| App entry chunk (`index-*.js`) | `2,492.88 kB` | `230.14 kB` (`73.97 kB` gzip) | `-90.8%` |
| Initial JS downloaded on `/` (`index` + preloaded vendor chunks) | `2,492.88 kB` (`722.65 kB` gzip) | `1,206.78 kB` (`~370.15 kB` gzip) | `-51.6%` raw (`-48.8%` gzip) |
| `vendor-react` (initial preload) | bundled | `50.53 kB` (`17.91 kB` gzip) | Cacheable vendor chunk |
| `vendor-mui` (initial preload) | bundled | `234.96 kB` (`72.05 kB` gzip) | Cacheable vendor chunk |
| `vendor-firebase` (initial preload) | bundled | `691.15 kB` (`206.16 kB` gzip) | Cacheable vendor chunk |
| `vendor-agora` (deferred, NOT preloaded on `/`) | Eager in `index` | `1,246.66 kB` (`340.91 kB` gzip) | Loaded only on chat routes |
| Lazy route chunks (`Login`, `Signup`, `UserDashboard`, `CounselorDashboard`, `ChatRoom`, etc.) | Eager in `index` | `0.42 kB` – `6.71 kB` each | Loaded on navigation |

`dist/index.html` (`0.71 kB`) preloads only `vendor-react`, `vendor-mui`, and `vendor-firebase`, confirming `vendor-agora` is excluded from initial page load.

---

## 4. Static Asset Optimization

### Changes
- Generated WebP variants from the original artwork using headless Chromium canvas rendering and visually verified quality:
  - `public/bg.webp` (`1920x1080`): `532.88 KB` vs `public/bg.png` `3,715.86 KB` (`-85.7%`)
  - `public/bg-1280.webp` (`1280x720` responsive breakpoint): `181.33 KB` (`-95.1%` vs `bg.png`)
  - `public/bgblur.webp` (`1920x1080`): `14.49 KB` vs `public/bgblur.png` `407.56 KB` (`-96.4%`)
- Preserved `public/bg.png`, `public/bgblur.png`, and `public/pdfs/*` so fallbacks and existing dashboard resources remain intact.
- Created **`src/components/ResponsiveBackground.tsx`** rendering `<picture>` with `<source type="image/webp" srcSet=... sizes="100vw" />`, explicit `width={1920}` / `height={1080}`, `decoding="async"`, configurable `fetchPriority`, and PNG `fallbackSrc`.
- Updated **`src/pages/HomePage.tsx`** (`bg-1280.webp 1280w, bg.webp 1920w`, `fetchPriority="high"`, `isolation: 'isolate'`, `willChange: 'transform'` on `kenBurnsEffect`), **`src/pages/Login.tsx`**, and **`src/pages/Signup.tsx`** (`bgblur.webp 1920w` with `bgblur.png` fallback).

---

## 5. Cursor-Based Firestore Chat Pagination

### Design (`src/services/chatService.ts` & `src/components/ChatRoom.tsx`)
- Added `CHAT_PAGE_SIZE = 25` to cap initial live reads to the 25 most recent messages instead of reading full conversation history.
- **`subscribeRecentChatMessages(chatId, onMessages, onError, pageSize = CHAT_PAGE_SIZE)`**: Queries `orderBy('timestamp', 'desc'), limit(pageSize)`, reverses snapshots into chronological ascending order, and provides `oldestDoc` cursor plus `hasMore` indicator (`snapshot.docs.length >= pageSize`).
- **`fetchOlderChatMessages(chatId, cursorDoc, pageSize = CHAT_PAGE_SIZE)`**: Queries `orderBy('timestamp', 'desc'), startAfter(cursorDoc), limit(pageSize + 1)` to determine exact `hasMore` without over-fetching, reversing the batch to chronological order and returning the updated `oldestDoc` cursor.
- **`mergeChatMessages(existing, incoming)`**: Merges live snapshots and older historical batches, deduplicating by message `id`, preferring fresher incoming copies (e.g., resolved `serverTimestamp()` values), and sorting deterministically by `(timestampMs, id)`.
- **Concurrent Arrival & Cursor Stability (`src/components/ChatRoom.tsx`)**:
  - `oldestCursorRef` is initialized once from the first live snapshot and advanced only by `loadOlderMessages`, preventing newly arriving live messages from shifting the pagination window or leaving gaps between older and newer pages.
  - All pagination state and cursors reset cleanly when `chatId` changes.
  - Failed pagination requests surface a dismissible alert without clearing already-loaded messages (`"Load older messages"` remains retryable).
  - Auto-scroll triggers only when the newest message ID changes so loading older messages does not yank scroll position back to the bottom.
- Firestore security rules (`firestore.rules`) required no schema changes or weakening: queries read the same `chats/{chatId}/messages` collection protected by participant access rules.

---

## 6. Firebase & React Runtime Optimizations & Reliability

- **`src/pages/CounselorChatList.tsx`**: Replaced whole-list teardown/re-subscription of RTDB `/status/{uid}` listeners on every `chats` array update with incremental diffing stored in `presenceUnsubsRef` (`Map<string, () => void>`). Only newly added client IDs subscribe and removed client IDs unsubscribe, while unchanged online states skip state updates (`prev[clientId] === isOnline ? prev : ...`). All active subscriptions are cleaned up on unmount.
- **`src/contexts/AuthContext.tsx`**: Wrapped the context value in `useMemo` (`[user, userRole, loading, refreshUserRole]`) so consumers do not re-render when `AuthProvider` parent renders without auth state changes.
- **`src/components/VideoCallPanel.tsx`**: Wrapped default export in `React.memo` so typing in `ChatRoom` message input does not re-render the Agora call UI.
- **`src/hooks/useAgoraCall.ts`**: Added `joiningRef` concurrency guard to prevent duplicate `client.join()` calls on rapid clicks, and ensured failed joins close local tracks and invoke `client.leave().catch(() => undefined)`.

---

## 7. Performance Regression Protection

- Created **`scripts/check-bundle-budget.mjs`** (wired into `package.json` as `"check:budget"` and executed in `.github/workflows/ci.yml` after `npm run build`).
- **Configured Budgets & Rationale**:
  - `entryChunkMaxBytes = 300 * 1000` (`300 kB`): Current measured entry chunk is `230.14 kB`; guards against accidentally re-importing heavy routes or SDKs directly into the main bundle with ~30% headroom for legitimate UI code growth.
  - `initialTotalJsMaxBytes = 1400 * 1000` (`1,400 kB`): Current measured `/` JS across `index` + `vendor-react` + `vendor-mui` + `vendor-firebase` is `1,206.78 kB`; catches large accidental eager vendor additions.
  - Structural invariants: fails if `AgoraRTC` appears inside the entry JS chunk or if `vendor-agora` appears in `dist/index.html` preloads.
  - Image budgets: `public/bg.webp <= 600 KB` (measured `532.88 KB`), `public/bg-1280.webp <= 250 KB` (measured `181.33 KB`), `public/bgblur.webp <= 50 KB` (measured `14.49 KB`).
- Added **`src/tests/phase3Performance.test.tsx`** covering deterministic behavior without timing flakiness:
  - `mergeChatMessages` deduplication, timestamp ordering, and resolved-timestamp updates.
  - `subscribeRecentChatMessages` descending limit query reversed to chronological ascending order.
  - `fetchOlderChatMessages` cursor (`startAfter`) ordering and `hasMore` detection.
  - `ChatRoom` older-page loading, concurrency cursor preservation, and failed-page error recovery preserving loaded messages.
  - `CounselorChatList` RTDB presence listener reuse across chat metadata updates and full cleanup on unmount.
  - `lazyWithRetry` single retry on transient failure and `ErrorBoundary` fallback on persistent import failure.
- Updated **`src/tests/chatAndAgora.test.tsx`** mocks to include Firestore `limit` and `startAfter`.
- Updated **`README.md`** to document `npm run check:budget`.

---

## 8. Verification Results

All checks below ran after all Phase 3 source, test, and formatting edits:

| Check | Command | Exit Code | Result / Observed Output |
|---|---|---|---|
| Formatting check | `npm run format:check` | `0` | All matched files pass Prettier formatting |
| TypeScript (app & Node) | `npm run typecheck` | `0` | `tsc -p tsconfig.app.json --noEmit` & `tsc -p tsconfig.node.json --noEmit` passed |
| ESLint | `npm run lint` | `0` | Zero errors, zero warnings |
| Frontend unit/integration tests | `npm test` | `0` | 7 test files, `36/36` tests passed (`src/tests/phase3Performance.test.tsx` 7/7) |
| Server unit/API tests | `cd server && npm test` | `0` | 3 suites, `14/14` tests passed |
| Production build | `npm run build` | `0` | `1002` modules transformed in `32.51s` |
| Bundle & asset budget | `npm run check:budget` | `0` | Entry `230.14 kB`, Total initial JS `1206.78 kB`, WebP assets verified |
| Firebase Emulator security rules | `firebase-tools emulators:exec --project hackopotamus-rules-test --only firestore,database "node --test tests/firebase-rules.test.mjs"` | `0` | `6/6` passed (`0` failed, `0` skipped) |
| Playwright E2E suite | `firebase-tools emulators:exec --project hackopotamus-e2e --only auth,firestore,database "npx playwright test"` | `0` | `4/4` passed (`32.4s`) |

---

## 9. Files Created & Modified in Phase 3

### Created
- [src/utils/lazyWithRetry.ts](file:///c:/Users/rosha/Downloads/hackopotamus/src/utils/lazyWithRetry.ts)
- [src/components/RouteFallback.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/components/RouteFallback.tsx)
- [src/components/ResponsiveBackground.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/components/ResponsiveBackground.tsx)
- [scripts/check-bundle-budget.mjs](file:///c:/Users/rosha/Downloads/hackopotamus/scripts/check-bundle-budget.mjs)
- [src/tests/phase3Performance.test.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/tests/phase3Performance.test.tsx)
- `public/bg.webp`, `public/bg-1280.webp`, `public/bgblur.webp`
- [docs/phase-3-implementation-report.md](file:///c:/Users/rosha/Downloads/hackopotamus/docs/phase-3-implementation-report.md)

### Modified
- [vite.config.ts](file:///c:/Users/rosha/Downloads/hackopotamus/vite.config.ts)
- [src/App.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/App.tsx)
- [src/pages/HomePage.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/pages/HomePage.tsx)
- [src/pages/Login.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/pages/Login.tsx)
- [src/pages/Signup.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/pages/Signup.tsx)
- [src/services/chatService.ts](file:///c:/Users/rosha/Downloads/hackopotamus/src/services/chatService.ts)
- [src/components/ChatRoom.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/components/ChatRoom.tsx)
- [src/pages/CounselorChatList.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/pages/CounselorChatList.tsx)
- [src/components/VideoCallPanel.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/components/VideoCallPanel.tsx)
- [src/hooks/useAgoraCall.ts](file:///c:/Users/rosha/Downloads/hackopotamus/src/hooks/useAgoraCall.ts)
- [src/contexts/AuthContext.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/contexts/AuthContext.tsx)
- [src/tests/chatAndAgora.test.tsx](file:///c:/Users/rosha/Downloads/hackopotamus/src/tests/chatAndAgora.test.tsx)
- [package.json](file:///c:/Users/rosha/Downloads/hackopotamus/package.json)
- [.github/workflows/ci.yml](file:///c:/Users/rosha/Downloads/hackopotamus/.github/workflows/ci.yml)
- [README.md](file:///c:/Users/rosha/Downloads/hackopotamus/README.md)

---

## 10. Deferred / Remaining Considerations

- **Vendor Firebase size (`691.15 kB`)**: Auth, Firestore, and RTDB remain eagerly grouped in `vendor-firebase` because authentication/role resolution (`AuthContext`) and presence tracking (`usePresence`) initialize at the root; further sub-splitting Firestore/RTDB dynamically can be evaluated later if `UserDashboard` / `HomePage` presence tracking is decoupled.
- **Agora SDK size (`1,246.66 kB`)**: Isolated to chat routes via `vendor-agora` + lazy chat components; only downloaded when navigating to a chat route.
- **Static resource PDFs (`public/pdfs/*`)**: Left intact per project requirements; only loaded on explicit user action from `UserDashboard`.
