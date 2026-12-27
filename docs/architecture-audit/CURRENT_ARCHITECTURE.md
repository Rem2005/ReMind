# Current Architecture — HACKOPOTAMUS

> [!NOTE]
> **Post-Phase 1 Update (2026-12-09):** This document captures the initial audit baseline. The codebase has since been refactored in Phase 1 into `config/`, `lib/`, `types/`, `contexts/`, `services/`, `hooks/`, `components/`, and thin `pages/`, with dead prototype files removed. See [phase-1-implementation-report.md](../phase-1-implementation-report.md) for the live post-Phase 1 architecture.

This document describes the **verified** implementation of the repository as found in source code, independent of claims in `README.md`.

---

## 1. Repository & Directory Map

```text
hackopotamus/
├── index.html                  # Vite SPA entry HTML (title: "ReMind")
├── package.json                # Frontend + concurrently scripts (type: module)
├── package-lock.json
├── eslint.config.js            # ESLint 9 flat config (TS + react-hooks + react-refresh)
├── tsconfig.json               # Project references (tsconfig.app.json, tsconfig.node.json)
├── tsconfig.app.json           # Strict TS config for src/
├── tsconfig.node.json          # Strict TS config for vite.config.ts
├── vite.config.ts              # Default Vite + @vitejs/plugin-react config
├── README.md                   # Outdated project overview (references Tailwind, donations, etc.)
├── public/
│   ├── bg.png                  # 3.63 MB hero background
│   ├── bgblur.png              # 0.40 MB login/signup background
│   ├── icon.png                # 15.4 KB app icon
│   ├── index.html              # 0-byte empty artifact
│   ├── vite.svg                # Unused Vite template SVG
│   └── pdfs/                   # 5 unreferenced PDFs (~65.52 MB total)
├── server/
│   ├── index.js                # 43-line Express server minting Agora RTC tokens
│   ├── package.json            # Express, cors, agora-access-token, @fontsource/playfair-display
│   └── package-lock.json
└── src/
    ├── main.tsx                # ReactDOM root + i18n side-effect import
    ├── App.tsx                 # ErrorBoundary, BrowserRouter, Routes, usePresence()
    ├── firebase.ts             # Hardcoded Firebase app + auth/db/storage/analytics/rtdb exports
    ├── index.css               # Global body/#root CSS
    ├── App.css                 # DEAD: unused Vite template CSS
    ├── assets/react.svg        # DEAD: unused Vite template SVG
    ├── hooks/
    │   └── userPresence.ts     # Exports usePresence (RTDB online/offline status)
    ├── utils/
    │   └── i18n.tsx            # i18next setup (en, hi) — unused in active routes
    ├── components/
    │   ├── ProtectedRoute.tsx  # Auth guard using react-firebase-hooks
    │   ├── Chat.tsx            # DEAD: unused Tailwind chat component
    │   ├── Groupchat.tsx       # DEAD: unused Tailwind group chat component
    │   ├── NavBar.tsx          # DEAD: unused Tailwind navbar component
    │   └── Resources.tsx       # DEAD: unused MUI + i18n Firestore resource loader
    └── pages/
        ├── HomePage.tsx              # Public landing page
        ├── Login.tsx                 # Email/password login + role-based redirect
        ├── Signup.tsx                # Signup + user-selected role ('user' | 'counselor')
        ├── UserDashboard.tsx         # User shell: home stub, counselor list, report stub, resources
        ├── CounsellorDashboard.tsx   # Counselor shell: profile gate, pending requests, chat list
        ├── CounselorProfileForm.tsx  # Creates counselors/{uid} profile
        ├── CounselorListComponent.tsx# Lists counselors + initializes chats/{chatId}
        ├── CounselorChatList.tsx     # Subscribes to counselor chats + RTDB presence
        ├── UserChatInterface.tsx     # 1:1 user chat + Agora video call
        ├── CounselorChatInterface.tsx# 1:1 counselor chat + Agora video call
        └── ResourcesPage.tsx         # Hardcoded external links for books, videos, articles
```

---

## 2. Actual Architectural Pattern

The codebase implements a **Two-Tier Client-Heavy BaaS Architecture** with a single-purpose **Token-Minting Sidecar**:

1. **Frontend Monolithic SPA (`src/`):** Uses direct Firebase Web SDK calls (`firebase/auth`, `firebase/firestore`, `firebase/database`) directly inside React page components. No service layer, repository layer, domain layer, or centralized state store exists.
2. **Backend Token Sidecar (`server/index.js`):** A stateless Express HTTP server listening on port `3001` whose sole active responsibility is generating Agora RTC tokens via `GET /api/token`.
3. **Managed Cloud Services:**
   - **Firebase Authentication:** Email/password identity.
   - **Cloud Firestore:** Stores `users`, `counselors`, `counselors/{id}/clients`, and `chats/{chatId}/messages`.
   - **Firebase Realtime Database (RTDB):** Intended for `/status/{uid}` online/offline presence.
   - **Agora RTC:** Real-time audio/video transport initiated from the browser using tokens from `server/index.js`.

**Evaluation of Pattern Fit:** For an early counseling app, a React SPA + Firebase BaaS + minimal token server is an **appropriate, pragmatic architectural choice** (full custom backends or microservices would add unnecessary complexity). However, inside the React SPA, mixing UI rendering, navigation, Firestore queries, and Agora WebRTC state inside page files creates tight coupling and widespread duplication.

---

## 3. System Architecture & Component Communication

```mermaid
flowchart LR
    Browser["Browser (React 19 + Vite SPA)"]
    FBAuth["Firebase Auth"]
    Firestore["Cloud Firestore"]
    RTDB["Firebase RTDB"]
    TokenSrv["Express Token Server (:3001)"]
    Agora["Agora RTC Cloud"]

    Browser -->|"Email/Password Auth"| FBAuth
    Browser -->|"Direct SDK Queries & Listeners"| Firestore
    Browser -->|"Presence Read / Write (/status/:uid)"| RTDB
    Browser -->|"GET /api/token?channelName&uid (HTTP, no auth)"| TokenSrv
    Browser -->|"join() + publish/subscribe A/V tracks"| Agora
```

### Data Stores & Collections Observed in Code

| Store | Path / Collection | Written By | Read By |
|---|---|---|---|
| **Firestore** | `users/{uid}` | `Signup.tsx` (`name`, `email`, `role`, `createdAt`) | `Login.tsx`, `UserDashboard.tsx`, `CounselorProfileForm.tsx`, `CounselorListComponent.tsx` |
| **Firestore** | `counselors/{uid}` | `CounselorProfileForm.tsx` (`name`, `email`, `specialization`, `bio`, `isListed`, `createdAt`) | `CounsellorDashboard.tsx`, `CounselorListComponent.tsx` (`where('isListed', '==', true)`) |
| **Firestore** | `counselors/{counselorId}/clients/{userId}` | `CounselorListComponent.tsx` (`clientId`, `startedAt`) | `CounsellorDashboard.tsx` (snapshot size for `clientCount`) |
| **Firestore** | `chats/{sortedUid1_sortedUid2}` | `CounselorListComponent.tsx`, `CounsellorDashboard.tsx`, `CounselorChatInterface.tsx` | `CounsellorDashboard.tsx`, `CounselorChatList.tsx`, `CounselorChatInterface.tsx` |
| **Firestore** | `chats/{chatId}/messages/{msgId}` | `UserChatInterface.tsx`, `CounselorChatInterface.tsx` | `UserChatInterface.tsx`, `CounselorChatInterface.tsx` |
| **Firestore** | `resources` | *(Not written in repo)* | *(Only read in dead `src/components/Resources.tsx`)* |
| **RTDB** | `/status/{uid}` | `src/hooks/userPresence.ts` *(broken at runtime)* | `CounselorChatList.tsx` |

---

## 4. End-to-End Execution Flows

### 4.1 Startup & Routing (`src/main.tsx`, `src/App.tsx`)
1. `src/main.tsx` imports `index.css`, initializes `i18next` (`src/utils/i18n.tsx`), and renders `<App />` inside `React.StrictMode`.
2. `App.tsx` immediately calls `usePresence()` (which checks `auth.currentUser` once on mount; since Auth has not resolved yet, it exits early without attaching listeners).
3. `BrowserRouter` routes:
   - `/` → `HomePage`
   - `/login` → `Login`
   - `/signup` → `Signup`
   - `/user-dashboard` → `ProtectedRoute` → `UserDashboard`
   - `/counselor-dashboard` → `ProtectedRoute` → `CounsellorDashboard`
   - `/chat/:chatId` → `ProtectedRoute` → `UserChatInterface`
   - `/counselor-chat/:chatId` → `ProtectedRoute` → `CounselorChatInterface`
   - `*` → `404: Page Not Found`

### 4.2 Signup & Login Flow
- **Signup (`src/pages/Signup.tsx`):** Calls `createUserWithEmailAndPassword`, writes `{ name, email, role, createdAt }` to `users/{uid}` (role `'user'` or `'counselor'` is chosen by the client radio button), and navigates directly to `/user-dashboard` or `/counselor-dashboard`.
- **Login (`src/pages/Login.tsx`):** Calls `signInWithEmailAndPassword`, reads `users/{uid}`, and routes by `userData.role`. If `role` is missing/unknown or the Firestore document doesn't exist, signs the user back out.

### 4.3 Counselor Onboarding & User Discovery Flow
- **Counselor (`CounsellorDashboard.tsx` → `CounselorProfileForm.tsx`):** Subscribes to `counselors/{uid}`. If missing or `!isListed`, renders `CounselorProfileForm`, which writes `counselors/{uid}` with `isListed: true` and runs `window.location.reload()`. Once listed, subscribes to `chats` (`participants array-contains uid`) and `counselors/{uid}/clients`.
- **User (`UserDashboard.tsx` → `CounselorListComponent.tsx`):** Loads all `counselors` where `isListed == true`. Clicking **Start Chat** deterministically computes `chatId = [userId, counselorId].sort().join('_')`, creates `chats/{chatId}` (`status: 'pending'`) and `counselors/{counselorId}/clients/{userId}` if absent, and navigates to `/chat/${chatId}`.

### 4.4 Real-Time Chat & Video Call Flow (`UserChatInterface.tsx` / `CounselorChatInterface.tsx`)

```mermaid
sequenceDiagram
    participant U as UserChatInterface
    participant C as CounselorChatInterface
    participant FS as Firestore
    participant TS as Express Token Server
    participant AG as Agora RTC

    U->>FS: addDoc(chats/{chatId}/messages)
    FS-->>C: onSnapshot(messages)
    C->>FS: updateDoc(chats/{chatId}, { status: 'active', counselorUnreadCount: 0 })
    C->>FS: addDoc(chats/{chatId}/messages) + updateDoc(lastMessage, userUnreadCount + 1)
    U->>TS: GET /api/token?channelName={chatId}&uid={uid}
    TS-->>U: { token }
    C->>TS: GET /api/token?channelName={chatId}&uid={uid}
    TS-->>C: { token }
    U->>AG: client.join(APP_ID, chatId, token, uid) + publish(mic, cam)
    C->>AG: client.join(APP_ID, chatId, token, uid) + publish(mic, cam)
    AG-->>U: user-published -> subscribe -> video.play()
    AG-->>C: user-published -> subscribe -> video.play()
```

---

## 5. README Claims vs. Verified Code Reality

| README Claim | Actual Implementation Status | Evidence |
|---|---|---|
| Frontend: React + Tailwind CSS | **False** — Uses Material UI (`@mui/material` v7) and Emotion; Tailwind is not installed. Only 3 dead components contain Tailwind classes. | `package.json`, `src/components/{Chat,Groupchat,NavBar}.tsx` |
| Online Support Groups | **Not Integrated** — `Groupchat.tsx` exists as dead code; no route or UI creates/joins groups. | `src/components/Groupchat.tsx`, `src/App.tsx` |
| Multilingual Support (i18n) | **Not Active** — `i18n.tsx` is initialized in `main.tsx`, but `useTranslation()` is only called in dead `Resources.tsx`. Active pages are hardcoded English. | `src/utils/i18n.tsx`, `src/components/Resources.tsx` |
| Self-Condition Reports | **Stub Only** — Static card with non-functional "Log Today's Mood" button and placeholder text. | `src/pages/UserDashboard.tsx:33-54` |
| Donations | **Absent** — No donation UI, logic, or payment integration exists. | Full `src/` & `server/` search |
| Firebase Storage | **Unused** — `getStorage(app)` is exported in `src/firebase.ts:28` and never imported. | `src/firebase.ts:28` |
