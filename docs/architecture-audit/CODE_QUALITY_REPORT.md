# Code Quality & Implementation Review — HACKOPOTAMUS

All findings below were directly observed in source code and verified with `npx eslint .` and `npx tsc -p tsconfig.app.json --noEmit`.

---

## 1. Static Analysis Results (Baseline)

### 1.1 TypeScript (`npx tsc -p tsconfig.app.json --noEmit`) — Exit Code `2`
`tsconfig.app.json` enables `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true`, yet `tsc` fails with **14 errors**:
- **Missing module `@mui/styles` (`TS2307`):** `src/pages/CounsellorDashboard.tsx:29` imports `{ StylesProvider, makeStyles } from '@mui/styles'`, which is neither installed nor React 19 compatible.
- **MUI v7 `<Grid item>` incompatibility (`TS2769`, 13 occurrences):**
  - `src/components/Resources.tsx:75`
  - `src/pages/CounsellorDashboard.tsx:111,121,131`
  - `src/pages/CounselorListComponent.tsx:110`
  - `src/pages/HomePage.tsx:100,111`
  - `src/pages/Login.tsx:95`
  - `src/pages/Signup.tsx:77`
  - `src/pages/UserDashboard.tsx:30`
- **Agora SDK strict callback typing (`TS2769`, 2 occurrences):**
  - `src/pages/CounselorChatInterface.tsx:56` (`mediaType: string` passed to `client.subscribe(user, mediaType)` expecting `'audio' | 'video'`)
  - `src/pages/UserChatInterface.tsx:56` (same duplicated bug)

### 1.2 ESLint (`npx eslint .`) — Exit Code `1` (26 Errors, 2 Warnings)
- **4 × `react-hooks/rules-of-hooks` (Critical Runtime Risk):**
  - `src/pages/UserChatInterface.tsx:172, 181` — `useEffect` called *after* early `if (!user || !chatId) return ...`.
  - `src/pages/CounselorChatInterface.tsx:171, 200` — `useEffect` called *after* early `if (!user || !chatId) return ...`.
- **20 × `@typescript-eslint/no-explicit-any`:**
  - `src/components/Chat.tsx:18`, `src/components/Groupchat.tsx:21`
  - `src/pages/CounsellorDashboard.tsx:42`
  - `src/pages/CounselorChatInterface.tsx:16,23,26,27,55,62`
  - `src/pages/UserChatInterface.tsx:16,23,26,27,55,62`
  - `src/pages/CounselorChatList.tsx:28`
  - `src/pages/CounselorListComponent.tsx:27,28`
  - `src/pages/Login.tsx:47`, `src/pages/Signup.tsx:35`
  - `src/pages/UserDashboard.tsx:24,57`
- **2 × `react-hooks/exhaustive-deps` warnings:**
  - `src/pages/CounselorChatList.tsx:77` — complex expression `[chats.map(c => c.id).join(',')]` and missing `chats` dependency.

---

## 2. Severe Code Duplication

1. **Duplicated Video Call Component (`CallComponent`):**
   - `src/pages/UserChatInterface.tsx:19-153` and `src/pages/CounselorChatInterface.tsx:19-153` are line-for-line duplicates (135 lines each) implementing Agora token fetching, `clientRef`, event listeners, `joinChannel`, `leaveChannel`, and `<video>` rendering.
2. **Duplicated Chat Room UI & Firestore Messaging:**
   - `src/pages/UserChatInterface.tsx:155-252` and `src/pages/CounselorChatInterface.tsx:155-278` duplicate the chat layout, `onSnapshot` query, scroll-to-bottom effect, and `addDoc` send handler.
   - Because they were copy-pasted rather than shared, they drifted out of sync: `CounselorChatInterface.tsx:216-219` updates `lastMessage` and increments `userUnreadCount`, while `UserChatInterface.tsx:190-194` forgets to update `lastMessage` and `counselorUnreadCount`.
3. **Duplicated Dashboard Chrome:**
   - `UserDashboard.tsx` and `CounsellorDashboard.tsx` duplicate the fixed `AppBar` + permanent `Drawer` (`drawerWidth = 240`) layout, logout button, and local `activeView` switch statement.

---

## 3. Resource Leaks, React Anti-Patterns & Logic Bugs

| Category | Location | Finding |
|---|---|---|
| **Firestore Listener Leak** | `src/pages/CounsellorDashboard.tsx:188-226` | `chatsUnsub` and `clientsUnsub` are registered *inside* the `profileUnsub` `onSnapshot` callback without unsubscribing prior listeners when the counselor document updates. Earlier listeners leak for the lifetime of the session. |
| **RTDB Listener Churn** | `src/pages/CounselorChatList.tsx:57-77` | `chats.forEach` opens one `onValue` listener per chat and updates state via `setChats(prev => ...)` inside each callback. |
| **Agora Media & Client Leaks** | `src/pages/UserChatInterface.tsx:25,96-135` & `CounselorChatInterface.tsx:25,96-135` | (1) `useRef(AgoraRTC.createClient(...))` creates a new client instance on *every* render (argument is eagerly evaluated before `useRef` discards it). (2) No unmount cleanup closes microphone/camera tracks or calls `client.leave()` if the user navigates back during a call. (3) Inline ref callback `ref={(node) => { if (node && track) track.play(node); }}` re-invokes `.play(node)` on every state re-render. |
| **Broken Presence Hook** | `src/hooks/userPresence.ts:6-36` & `src/App.tsx:48` | `usePresence()` runs `useEffect(..., [])` at app root when `auth.currentUser` is `null`. It never subscribes to `onAuthStateChanged`, so presence is never written to RTDB `/status/{uid}`. |
| **Full Page Reload for State Transition** | `src/pages/CounsellorDashboard.tsx:273` | `<CounselorProfileForm onProfileComplete={() => window.location.reload()} />` forces a full browser reload even though `CounsellorDashboard` already has a live `onSnapshot` listener on `counselors/{uid}`. |
| **Broken Layout Margin** | `src/pages/CounsellorDashboard.tsx:53-59,313` | `classes.content` sets `marginLeft: drawerWidth` while already inside `Box sx={{ display: 'flex' }}` next to a `Drawer` of `width: drawerWidth`, shifting main content right by `480px` instead of `240px`. |
| **Auth Error Code Drift** | `src/pages/Login.tsx:48` | Checks only `auth/user-not-found` and `auth/wrong-password`. Modern Firebase Auth (Email Enumeration Protection enabled by default) returns `auth/invalid-credential`, causing valid wrong-password attempts to display *"An unexpected error occurred."* |
| **Non-atomic Signup** | `src/pages/Signup.tsx:30-32` | If `createUserWithEmailAndPassword` succeeds and `setDoc(doc(db, 'users', user.uid), ...)` fails, the user exists in Firebase Auth with no Firestore profile, causing `Login.tsx:44` to immediately sign them back out with *"User data not found in database."* |
| **Silent Error Swallowing** | `UserChatInterface.tsx`, `CounselorChatInterface.tsx`, `CounselorChatList.tsx`, `CounsellorDashboard.tsx` | All Firestore `onSnapshot` calls lack `(error)` error callbacks; `CounsellorDashboard.tsx:105` `updateDoc` lacks `try/catch`. |
| **Wrong File/Type Naming** | Multiple | `CounsellorDashboard.tsx` (British spelling) vs `Counselor*` (American); `src/hooks/userPresence.ts` exports `usePresence`; `NavBar.tsx` links `Login` to `/` instead of `/login`. |

---

## 4. Dead Code & Repository Bloat

### 4.1 Unreachable Files in `src/` (25% of `src/` files)
Verified via import graph traversal from `src/main.tsx`:
- `src/App.css` (Vite template CSS)
- `src/assets/react.svg` (Vite template logo)
- `src/components/Chat.tsx` (unused Tailwind-styled chat component)
- `src/components/Groupchat.tsx` (unused Tailwind-styled group chat component)
- `src/components/NavBar.tsx` (unused Tailwind-styled navbar with broken `/login` link)
- `src/components/Resources.tsx` (unused Firestore-backed resources component; sole caller of `useTranslation()`)

### 4.2 Unused / Oversized Static Assets (`public/`)
- `public/pdfs/` contains **5 PDFs totaling 65.52 MB** (`33.78 MB` + `13.89 MB` + `11.98 MB` + `3.59 MB` + `2.28 MB`) that are **never referenced anywhere in code** (`ResourcesPage.tsx` uses external URLs instead). All 65.52 MB are copied into `dist/` on every Vite build.
- `public/bg.png` is **3.63 MB** uncompressed PNG.
- `public/index.html` is **0 bytes** (dead leftover alongside root `index.html`).
- `public/vite.svg` is an unused Vite template asset.

---

## 5. Hardcoded Configuration & Magic Strings

- Token server URL `http://localhost:3001/api/token` hardcoded in `src/pages/UserChatInterface.tsx:32` and `src/pages/CounselorChatInterface.tsx:32`.
- Agora App ID hardcoded in 3 files (`server/index.js:11`, `src/pages/UserChatInterface.tsx:81`, `src/pages/CounselorChatInterface.tsx:81`).
- Agora App Certificate hardcoded in `server/index.js:12`.
- Firebase config hardcoded in `src/firebase.ts:12-20` (no `import.meta.env.VITE_*`).
- Magic constants: `port = 3001`, `expirationTimeInSeconds = 3600` (`server/index.js`), `drawerWidth = 240` (`UserDashboard.tsx`, `CounsellorDashboard.tsx`), `password.length < 6` (`Signup.tsx:28`).
