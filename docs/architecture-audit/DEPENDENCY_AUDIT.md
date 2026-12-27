# Dependency & Library Audit — HACKOPOTAMUS

> [!NOTE]
> **Post-Phase 0–4 Update (2026-12-27):** `agora-access-token` has been replaced with `agora-token`, deprecated/unused/unnecessary packages (`axios`, `react-firebase-hooks`, `agora-rtc-react`, `@mui/system`, unused `i18next`/`react-i18next`, and server `@fontsource/playfair-display`) have been removed, `concurrently` was moved to `devDependencies`, and Vitest, Testing Library, Prettier, and Playwright were added to `devDependencies`. Root production `npm audit --omit=dev` stands at `4 high, 0 moderate, 0 critical` (`@grpc/grpc-js` via `firebase@12.x`) and server at `8 moderate, 0 high, 0 critical` (`uuid` via `firebase-admin@13.x`). See [FINAL_RELEASE_READINESS_REPORT.md](../FINAL_RELEASE_READINESS_REPORT.md).

**Audit Basis:** Direct inspection of `package.json`, `package-lock.json`, `server/package.json`, `server/package-lock.json`, `npm audit`, `npm ls`, npm registry metadata, and actual source imports across `src/` and `server/`.

---

## 1. Summary of Dependency Health

| Scope | Total Direct Deps | Unused / Misplaced | Deprecated / Unmaintained | Vulnerable Packages (`npm audit`) |
|---|---|---|---|---|
| **Root (`package.json`)** | 16 runtime + 11 dev | 3 runtime unused (`agora-rtc-react`, `@mui/system`, `@emotion/styled` indirect only); `concurrently` misplaced in `dependencies` | 1 unmaintained (`react-firebase-hooks@5.1.1`) | **13 prod** (3 critical, 6 high, 4 mod); **29 total** (4 critical, 17 high, 7 mod, 1 low) |
| **Server (`server/package.json`)** | 4 runtime | 1 misplaced (`@fontsource/playfair-display`) | 1 deprecated (`agora-access-token@2.0.4`) | **5 total** (1 critical, 3 high, 1 mod) |

---

## 2. Frontend Runtime Dependencies (`package.json`)

| Package | Spec (Resolved) | Actual Purpose in Repo | Ecosystem Status | Assessment & Recommendation |
|---|---|---|---|---|
| `react` / `react-dom` | `^19.1.1` (`19.1.1`) | Core UI runtime (`src/main.tsx`, all components) | Industry standard, active | **Keep.** Watch React 19 peer compatibility with older third-party libraries. |
| `react-router-dom` | `^7.9.1` (`7.9.1`) | SPA routing (`BrowserRouter`, `Routes`, `useNavigate`, `useParams`, `Navigate`) | Industry standard, active (latest `7.18.7`) | **Keep & Patch.** `npm audit` reports high/moderate XSS, DoS, and open-redirect advisories in `react-router@7.9.1`. Upgrade to latest `7.x`. |
| `@mui/material` | `^7.3.2` (`7.3.2`) | Primary UI component library across all active pages | Established, active (latest v7/v9) | **Keep, but Fix Usage.** Code uses removed v5/v6 `<Grid item>` API, causing 13 TS errors. Also `CounsellorDashboard.tsx` attempts to import uninstalled `@mui/styles` (v4). Migrate to MUI v7 `<Grid size={{ ... }}>` and `sx` prop. |
| `@mui/icons-material` | `^7.3.2` (`7.3.2`) | UI icons (`DashboardIcon`, `SendIcon`, `VideoCallIcon`, etc.) | Established, active | **Keep.** Matches `@mui/material` major version. |
| `@emotion/react` | `^11.14.0` (`11.14.0`) | Peer dep for MUI + `keyframes` in `HomePage.tsx` | Established, active | **Keep.** Required by `@mui/material`. |
| `@emotion/styled` | `^11.14.1` (`11.14.1`) | Peer dep required by `@mui/material` styled engine (no direct imports in `src/`) | Established, active | **Keep.** Required peer dependency of `@mui/material`. |
| `@mui/system` | `^7.3.2` (`7.3.2`) | **Unused directly** (unstaged addition in `package.json`) | Transitive via `@mui/material` | **Remove from direct `dependencies`.** `@mui/material` already bundles/re-exports `@mui/system`. |
| `@fontsource/playfair-display` | `^5.2.8` (`5.2.8`) | Self-hosted display font imported in `HomePage.tsx:7` | Established, active | **Keep.** Good practice over external Google Fonts requests. |
| `firebase` | `^12.3.0` (`12.3.0`) | Auth, Firestore, RTDB (plus unused Storage & Analytics) | Official SDK, active (latest `13.4.0`) | **Keep & Patch.** Update within v12 (or evaluate v13) to address transitive `@grpc/grpc-js` (high), `protobufjs` (critical), and `websocket-driver` (critical) advisories; remove unused `getAnalytics`/`getStorage` calls. |
| `react-firebase-hooks` | `^5.1.1` (`5.1.1`) | Used **once** in `ProtectedRoute.tsx:4` for `useAuthState(auth)` | **Unmaintained** (last modified Nov 2022) | **Remove & Replace with Custom Hook.** Wrapping `onAuthStateChanged` in an `AuthContext` takes ~15 lines of standard React/Firebase code and eliminates a stale 2022 dependency. |
| `agora-rtc-sdk-ng` | `^4.24.0` (`4.24.0`) | WebRTC audio/video client in `UserChatInterface.tsx` & `CounselorChatInterface.tsx` | Official Agora SDK, active (latest `4.24.10`) | **Keep.** Standard SDK for Agora video calls; fix lifecycle leaks and strict typing. |
| `agora-rtc-react` | `^2.5.0` (`2.5.0`) | **Completely unused** anywhere in `src/` | Official React wrapper (latest `2.5.1`) | **Remove** (since code uses `agora-rtc-sdk-ng` directly via a single shared hook/component) OR deliberately adopt it to replace manual client/track boilerplate. Do not keep both unused. |
| `axios` | `^1.12.2` (`1.12.2`) | Used **only** for one `GET /api/token` call in two duplicated chat files | Popular, but over-scoped here (latest `1.22.0`) | **Remove & Replace with native `fetch`.** `axios@1.12.2` brings `form-data` and 30+ high/moderate npm audit advisories (SSRF, prototype pollution, ReDoS, DoS) for a single JSON `GET` request. Standard `fetch` + `AbortController` is zero-dependency and built-in. |
| `i18next` / `react-i18next` | `^25.5.2` / `^15.7.3` | Initialized in `src/utils/i18n.tsx` (`en`, `hi`), but `useTranslation()` is **only called in dead `src/components/Resources.tsx`** | Industry standard (latest `27.x` / `18.x`) | **Conditional Keep or Remove.** `i18next@25.5.2` has a moderate DoS advisory (`deepExtend`). If multilingual disaster support is a core requirement, upgrade and wire `useTranslation()` into active pages; otherwise remove to reduce bundle/maintenance surface. |
| `concurrently` | `^8.0.0` (`8.2.2`) | Used only in `npm run start-all` dev script | Established CLI utility | **Move to `devDependencies`** (currently in `dependencies`, pulling `lodash@4.17.21` and `shell-quote@1.8.3` critical/high CVEs into production metadata). |

---

## 3. Frontend DevDependencies (`package.json`)

| Package | Spec (Resolved) | Assessment |
|---|---|---|
| `vite` (`^7.1.7`), `@vitejs/plugin-react` (`^5.0.3`) | Standard build toolchain. **Action:** Update `vite` to patched `7.x` to resolve Windows `server.fs.deny` / `.map` path-traversal / WebSocket arbitrary file read advisories (`npm audit` flags high/moderate). |
| `typescript` (`~5.8.3`), `@types/react` (`^19.1.13`), `@types/react-dom` (`^19.1.9`) | Appropriate and current. |
| `eslint` (`^9.36.0`), `@eslint/js` (`^9.36.0`), `typescript-eslint` (`^8.44.0` -> `8.44.1`), `eslint-plugin-react-hooks` (`^5.2.0`), `eslint-plugin-react-refresh` (`^0.4.20` -> `0.4.21`), `globals` (`^16.4.0`) | Good ESLint 9 flat config setup; currently bypassed/unfixed in `src/`. |

---

## 4. Server Dependencies (`server/package.json`)

| Package | Spec (Resolved) | Actual Purpose | Ecosystem Status | Assessment & Recommendation |
|---|---|---|---|---|
| `agora-access-token` | `^2.0.4` (`2.0.4`) | Generates Agora RTC tokens in `server/index.js:3` | **DEPRECATED** (`npm view` confirms: *"The package has been deprecated. Please use 'agora-token' instead"*, last modified Mar 2023) | **Replace with `agora-token` (`^2.0.7`).** Note: in `agora-token`, `RtcTokenBuilder.buildTokenWithUid` requires a numeric `uid` (`uint32`), whereas `buildTokenWithUserAccount` accepts string Firebase UIDs—update call accordingly. |
| `express` | `^4.17.1` (`4.21.2`) | HTTP server in `server/index.js` | Industry standard (latest `5.3.0`) | **Upgrade.** `4.21.2` carries 1 critical (`proxy-addr` IP spoofing) and 3 high (`body-parser`, `path-to-regexp`) + 1 moderate (`qs`) vulnerabilities. Upgrade to patched Express `4.22+` or `5.x`. |
| `cors` | `^2.8.5` (`2.8.5`) | Enables CORS on token server | Industry standard (latest `2.8.6`) | **Keep & Restrict.** Configure explicit `origin` allowlist via env var rather than wildcard `app.use(cors())`. |
| `@fontsource/playfair-display` | `^5.2.8` (`5.2.8`) | **Unused** in `server/` | Frontend CSS font package | **Remove immediately.** Accidentally installed in the Node backend manifest. |

### Missing Server Dependencies Needed for Production
- **`firebase-admin`**: Required to verify Firebase Auth ID tokens (`Authorization: Bearer <idToken>`) and check Firestore chat participant membership before issuing Agora tokens.
- **`helmet`**: Recommended lightweight Express middleware for standard HTTP security headers.
- **Environment config**: Node v22 (`process.loadEnvFile` / `--env-file`) or `dotenv` for `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, `PORT`, and `ALLOWED_ORIGINS`.

---

## 5. Custom Implementations vs. Standard Ecosystem Packages

- **Good — No unnecessary reinvention of complex protocols:** The project rightly uses `firebase` for Auth/DB, `agora-rtc-sdk-ng` for WebRTC, and `@mui/material` for UI primitives.
- **Bad — Reinvented/broken auth state boilerplate:** Instead of one clean React Context wrapping `onAuthStateChanged`, 6 separate files query `auth.currentUser` imperatively while `ProtectedRoute.tsx` uses unmaintained `react-firebase-hooks`.
- **Bad — Missing `vitest` / `@testing-library/react` / `supertest`:** No testing dependencies exist at all.
- **Bad — Missing validation library (`zod`) on backend:** Request parameters (`channelName`, `uid`) are minimally checked with `if (!channelName)` without format/length validation (Agora channel names have a 64-byte ASCII constraint).
