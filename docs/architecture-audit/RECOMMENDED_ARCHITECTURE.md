# Recommended Architecture & Industry Standard Comparison — HACKOPOTAMUS

---

## 1. Industry Standard Comparison (Classified Findings)

| Area | Current State | Classification | Standard / Reference |
|---|---|---|---|
| **Backend Choice (Firebase + Token Sidecar)** | React SPA + Firebase Auth/Firestore/RTDB + small Node/Express Agora token server | **Acceptable engineering trade-off** | Appropriate BaaS architecture for a small real-time counseling app without over-engineering microservices. |
| **ESLint 9 Flat Config + Strict TS (`tsconfig.app.json`)** | Configured with `strict: true`, `noUnusedLocals`, `react-hooks` rules | **Industry-standard practice** | Matches modern Vite + React + TypeScript conventions (though currently unpassing). |
| **ErrorBoundary + Self-Hosted Font (`@fontsource`)** | Root `ErrorBoundary` in `App.tsx`; local `@fontsource/playfair-display` | **Industry-standard practice** | Avoids external font CDN tracking and catches unhandled UI tree crashes. |
| **Hardcoded App Certificate & Open Token Endpoint** | Secrets in `server/index.js`, no auth on `/api/token`, `cors()` wildcard | **Architectural anti-pattern** | Violates OWASP API2/API5 (Broken Authentication / Broken Object Level Authorization) and secret management standards. |
| **Self-Assigned Counselor Role & Missing DB Rules** | Client sets `role: 'counselor'` at signup; no `firestore.rules` in repo | **Architectural anti-pattern** | Violates OWASP A01 (Broken Access Control); authorization cannot live solely in client UI. |
| **Business/BaaS/WebRTC Logic Inside UI Pages** | Raw Firestore/Agora calls + duplicated `CallComponent` in page files | **Below-standard implementation** | Violates Separation of Concerns and DRY; drifts message metadata behavior. |
| **Rules-of-Hooks Violations & MUI v7 `<Grid item>`** | `useEffect` after early `return`; removed v5/v6 `Grid` props + missing `@mui/styles` | **Below-standard implementation** | Breaks `tsc` build and violates React Hook invariants. |
| **Broken Presence Hook & Listener Leaks** | `usePresence` checks `auth.currentUser` once on mount; nested `onSnapshot` leaks | **Below-standard implementation** | Ignores async Firebase Auth initialization and subscription lifecycle management. |
| **Local Dashboard State vs Nested Routes** | `activeView` state in `UserDashboard` / `CounsellorDashboard` | **Context-dependent decision** | Acceptable for 2–4 simple tabs, though nested routes (`/dashboard/chats`, `/dashboard/resources`) improve deep-linking and browser history. |

---

## 2. Target Architecture (Pragmatic Modular Monolith SPA + Authenticated Token Service)

**Guiding Principle:** Do **not** rewrite the app or introduce Clean Architecture boilerplate, Redux, or microservices. Keep the React + Vite + MUI + Firebase + Agora stack, and introduce **clear module boundaries**:

1. **Config & Firebase Bootstrap (`src/config/`, `src/lib/firebase.ts`):** Centralize `import.meta.env.VITE_*` validation and initialize only used Firebase services (`auth`, `db`, `rtdb`).
2. **Auth Context & Role-Aware Routing (`src/contexts/AuthContext.tsx`, `src/components/ProtectedRoute.tsx`):** Single `onAuthStateChanged` subscriber providing `{ user, profile, loading }` to the entire app, replacing `react-firebase-hooks` and scattered `auth.currentUser` reads.
3. **Thin Service Layer (`src/services/`):** Encapsulate Firestore/RTDB operations (`authService.ts`, `chatService.ts`, `counselorService.ts`, `presenceService.ts`, `tokenService.ts`) with strict TypeScript domain types (`src/types/`). UI components never import `firebase/firestore` directly.
4. **Shared Feature Components & Hooks (`src/features/` or `src/components/`):**
   - Consolidate `UserChatInterface` and `CounselorChatInterface` into **one** `ChatRoom` component + one `VideoCallPanel` (or `useAgoraCall` hook) parameterized by role/behavior (updating `lastMessage` and unread counts symmetrically).
   - Fix `usePresence(user?.uid)` to react to authenticated `user.uid`.
   - Extract shared `DashboardLayout` shell (`AppBar` + `Drawer`).
5. **Hardened Express Token Server (`server/`):**
   - Verify Firebase ID tokens via `firebase-admin`.
   - Verify Firestore `chats/{channelName}.participants` contains the caller's `uid`.
   - Mint tokens using `agora-token` (`buildTokenWithUserAccount` for string UIDs).
   - Configure `helmet`, strict `cors`, env var config, and rate limiting.
6. **Version-Controlled Firebase Rules (`firebase.json`, `firestore.rules`, `database.rules.json`):** Enforce server-side authorization rules alongside the code.

---

## 3. Proposed Folder Structure

```text
hackopotamus/
├── firebase.json
├── firestore.rules
├── database.rules.json
├── .env.example
├── .github/workflows/ci.yml
├── public/
│   ├── bg.webp                 # Compressed hero image (replacing 3.63 MB PNG)
│   ├── bgblur.webp             # Compressed auth background
│   └── icon.png
├── server/
│   ├── package.json            # express (patched), cors, helmet, express-rate-limit, agora-token, firebase-admin
│   ├── .env.example
│   ├── src/
│   │   ├── app.js              # Express app factory (testable with supertest)
│   │   ├── index.js            # Server entrypoint (env validation + listen)
│   │   ├── middleware/
│   │   │   ├── auth.js         # Firebase ID token verification
│   │   │   └── validate.js     # Request param validation
│   │   └── routes/
│   │       └── token.js        # POST /api/token (participant check + agora-token)
│   └── tests/
│       └── token.test.js
└── src/
    ├── main.tsx
    ├── App.tsx                 # AuthProvider + lazy routes + ErrorBoundary
    ├── config/
    │   └── env.ts              # Validated VITE_* env vars
    ├── lib/
    │   └── firebase.ts         # Single Firebase app, auth, db, rtdb init
    ├── types/
    │   └── domain.ts           # UserProfile, Counselor, ChatThread, ChatMessage
    ├── contexts/
    │   └── AuthContext.tsx     # onAuthStateChanged + user profile subscription
    ├── hooks/
    │   ├── usePresence.ts      # Reactive RTDB presence tied to AuthContext user
    │   └── useAgoraCall.ts     # Encapsulated Agora client, track lifecycle & unmount cleanup
    ├── services/
    │   ├── authService.ts      # Login, atomic signup, error mapping
    │   ├── counselorService.ts # Counselor profile & listing queries
    │   ├── chatService.ts      # Chat creation, symmetric message send & unread reset
    │   └── tokenService.ts     # fetch() with Bearer ID token + AbortController
    ├── components/
    │   ├── ProtectedRoute.tsx  # Auth + optional allowedRoles guard
    │   ├── DashboardLayout.tsx # Shared AppBar + responsive Drawer shell
    │   ├── VideoCallPanel.tsx  # Shared Agora video UI (replaces duplicated CallComponent)
    │   └── ChatRoom.tsx        # Shared 1:1 chat UI used by both user & counselor routes
    ├── pages/
    │   ├── HomePage.tsx
    │   ├── LoginPage.tsx
    │   ├── SignupPage.tsx
    │   ├── UserDashboardPage.tsx
    │   ├── CounselorDashboardPage.tsx
    │   ├── CounselorListPage.tsx
    │   ├── CounselorProfileForm.tsx
    │   ├── CounselorChatList.tsx
    │   └── ResourcesPage.tsx
    └── tests/                  # Vitest + React Testing Library unit/component tests
```

---

## 4. Target Data Flow & API Boundaries

```mermaid
flowchart TB
    subgraph Client["React SPA (src/)"]
        UI["Pages & Shared Components (ChatRoom, VideoCallPanel)"]
        CTX["AuthContext (onAuthStateChanged)"]
        SVC["Services (authService, chatService, tokenService)"]
        HOOK["useAgoraCall / usePresence"]
    end

    subgraph Server["Token Server (server/)"]
        AUTHMW["verifyFirebaseIdToken (firebase-admin)"]
        PARTCHK["Verify uid in chats/{channelName}.participants"]
        MINT["agora-token RtcTokenBuilder"]
    end

    subgraph Firebase["Firebase (with firestore.rules & database.rules.json)"]
        FBA["Firebase Auth + Custom Claims"]
        FS["Cloud Firestore"]
        RTDB["Firebase RTDB"]
    end

    UI --> CTX
    UI --> SVC
    UI --> HOOK
    SVC -->|"SDK + Security Rules"| FBA
    SVC -->|"SDK + Security Rules"| FS
    HOOK -->|"SDK + Security Rules"| RTDB
    SVC -->|"POST /api/token + Bearer ID Token"| AUTHMW
    AUTHMW --> PARTCHK
    PARTCHK -->|"Firestore Admin Read"| FS
    PARTCHK --> MINT
```

### Target Error Handling & Testing Strategy
- **Error Handling:**
  - Map Firebase Auth error codes (`auth/invalid-credential`, `auth/email-already-in-use`, `auth/too-many-requests`) in `authService.ts` rather than inside JSX pages.
  - Attach `(error)` callbacks to all `onSnapshot` listeners and surface recoverable `<Alert>` banners in UI.
  - Express server uses centralized error middleware returning `{ error: string }` without internal stack traces.
- **Testing Strategy:**
  - **Frontend:** `vitest` + `@testing-library/react` for `ProtectedRoute` (role guards), `authService` error mapping, `chatService` message/unread updates, `useAgoraCall` cleanup on unmount, and `ChatRoom`.
  - **Backend:** `vitest` (or `node --test`) + `supertest` mocking `firebase-admin` to verify `401` on missing/invalid tokens, `403` when caller is not a chat participant, `400` on invalid `channelName`, and `200` on valid authorized requests.
  - **CI:** GitHub Actions running `npm ci`, `tsc -b --noEmit`, `eslint`, unit/API tests, and `vite build` on every PR.
