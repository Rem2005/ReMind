# Pre-Release Checklist — HACKOPOTAMUS (`ReMind`)

**Review Date:** 2026-12-27  
**Branch / Working Tree:** `main` (uncommitted working tree, up to date with `origin/main`)  
**Scope:** Final verification of working tree cleanliness, secret exclusion, quality & security gates, README alignment, dependency advisories, deployment prerequisites, and proposed commit plan prior to commit/push.

---

## 1. Final Repository Review

### Working Tree & Diff Summary
- **Staged changes:** None (`no changes added to commit`).
- **Unstaged tracked changes (`42` files):**
  - Core hardening, architecture, formatting, build, and documentation updates (`5,429 insertions`, `34,924 deletions` across `.gitignore`, `README.md`, `package.json`, `package-lock.json`, `server/package.json`, `server/package-lock.json`, `server/index.js`, `eslint.config.js`, `tsconfig*.json`, `vite.config.ts`, `src/` pages/components).
  - Verified intentional deletions: legacy prototype/dead components (`src/components/{Chat,Groupchat,NavBar,Resources}.tsx`, `src/utils/i18n.tsx`, `src/App.css`, `src/assets/react.svg`), relocated files (`src/firebase.ts`, `src/hooks/userPresence.ts`, `src/pages/CounsellorDashboard.tsx`), unreferenced starter assets (`public/index.html`, `public/vite.svg`), and unreferenced `public/pdfs/*` (`~65.51 MB`).
- **Untracked non-ignored files (`66` files prior to adding this checklist):**
  - Security & infra configs: `.env.example`, `server/.env.example`, `.github/workflows/ci.yml`, `firestore.rules`, `database.rules.json`, `firebase.json`.
  - Server modules, provisioning CLI, & tests: `server/src/{app,config,firebaseAdmin}.js`, `server/scripts/provision-counselor.js`, `server/tests/{token,provision-counselor}.test.js`.
  - Layered frontend modules & tests: `src/config/env.ts`, `src/lib/firebase.ts`, `src/types/domain.ts`, `src/contexts/*`, `src/hooks/*`, `src/services/*`, `src/components/{ChatRoom,DashboardLayout,ErrorBoundary,ResponsiveBackground,RouteFallback,VideoCallPanel}.tsx`, `src/utils/lazyWithRetry.ts`, `src/vite-env.d.ts`, `src/pages/CounselorDashboard.tsx`, `src/tests/*`, `vitest.config.ts`.
  - E2E, rules tests, assets, & performance budget: `playwright.config.ts`, `e2e/app.spec.ts`, `tests/firebase-rules.test.mjs`, `scripts/check-bundle-budget.mjs`, `public/{bg,bg-1280,bgblur}.webp`.
  - Tooling & reports: `.prettierrc.json`, `.prettierignore`, `docs/architecture-audit/*`, `docs/firebase-production-security-report.md`, `docs/phase-{0,1,2,3}-implementation-report.md`, `docs/FINAL_RELEASE_READINESS_REPORT.md`.

### Secret & Credential Exclusion Verification
- `.gitignore` excludes `.env`, `.env.*` (`!.env.example`), `server/.env`, `server/.env.*` (`!server/.env.example`), `*serviceAccount*.json`, `*firebase-adminsdk*.json`, `.firebase/`, `*-debug.log`, `dist/`, `node_modules/`, `playwright-report/`, and `test-results/`.
- Ignored local files confirmed excluded from Git: `server/.env`, `server/firebase-adminsdk-serviceAccount.json`, `dist/`, `node_modules/`, `server/node_modules/`, `test-results/`, `firestore-debug.log`, `database-debug.log`.
- Regex secret scans across all tracked and untracked non-ignored files confirmed **0** private keys, **0** service account JSON key fields, **0** hardcoded Agora App Certificates, and **0** real tokens.

### README Setup & Script Accuracy Check
- Verified every command in [README.md](../README.md) against `package.json` and `server/package.json` (`npm ci`, `npm --prefix server ci`, `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm test`, `npm --prefix server test`, `npm run build`, `npm run check:budget`, `npm run test:rules`, `npm run test:e2e`, `npm run start-all`, `node server/scripts/provision-counselor.js`).
- Verified `.env.example` and `server/.env.example` match `src/config/env.ts` and `server/src/config.js` (`VITE_TOKEN_SERVER_URL`, `VITE_AGORA_APP_ID`, `PORT`, `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, `AGORA_TOKEN_TTL_SECONDS`, `CORS_ALLOWED_ORIGINS`, `FIREBASE_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS`).

---

## 2. Checks Performed & Actual Results

Executed directly against the current uncommitted working tree:

| Check | Command | Exit Code | Result Summary |
|---|---|---|---|
| Formatting check | `npm run format:check` | `0` | All matched files pass Prettier check |
| TypeScript check | `npm run typecheck` | `0` | `tsconfig.app.json` + `tsconfig.node.json` passed (`0` errors) |
| ESLint | `npm run lint` | `0` | `0` errors, `0` warnings |
| Frontend tests | `npm test` (`vitest run`) | `0` | **7 files, 39/39 passed** |
| Server syntax check | `node --check server/index.js server/src/*.js server/scripts/provision-counselor.js` | `0` | Passed |
| Server tests | `npm --prefix server test` | `0` | **3 suites, 14/14 passed** |
| Production build | `npm run build` (`tsc -b && vite build`) | `0` | Passed (`984` modules, `33.75s`) |
| Bundle & asset budget | `npm run check:budget` | `0` | Entry `183.95 kB`, initial `/` JS `1160.77 kB`, all budgets passed |
| Firebase security rules | `firebase-tools emulators:exec --project hackopotamus-rules-test --only firestore,database "node --test tests/firebase-rules.test.mjs"` | `0` | **6/6 passed** (`0` failed, `0` skipped) |
| Playwright E2E | `firebase-tools emulators:exec --project hackopotamus-e2e --only auth,firestore,database "npx playwright test"` | `0` | **4/4 passed** (`30.8s`) |
| Secret pattern scan | `git grep` + untracked file pattern scan | Clean | Zero credentials or private keys in tracked/unignored files |

### Dependency Advisory Review (Preserved Deferred-Upgrade Decisions)
- **Root Production (`npm audit --omit=dev`):** `4 high, 0 moderate, 0 critical` — all trace to `@grpc/grpc-js <=1.13.5` inside `firebase@12.19.0`. Browser client uses WebChannel/Fetch transport; major upgrade to `firebase@13.5.1` (`--force`) remains intentionally deferred.
- **Root All (`npm audit`):** `7 high, 0 moderate, 0 critical` — adds `3 high` dev-only `parse5 7.0.0–8.1.0` advisories under `jsdom@27.0.0` (used only in Vitest; major upgrade to `jsdom@29.1.1` deferred).
- **Server (`npm --prefix server audit`):** `8 moderate, 0 high, 0 critical` — transitive `uuid <11.1.1` inside `firebase-admin@13.10.0`. Token server does not call `uuid.v3/v5/v6` on untrusted buffers; major upgrade to `firebase-admin@14.7.0` deferred.

---

## 3. Files Requiring Special Attention Before Commit

1. **`package-lock.json` & `server/package-lock.json`:** Large lockfile diffs resulting from Phases 0–4 security updates and package removals (`i18next`, `react-i18next`, `axios`, `agora-rtc-react`, `react-firebase-hooks`, `agora-access-token` → `agora-token`, plus `vitest`, `@playwright/test`, `prettier`, `firebase-admin`, `helmet`, `express-rate-limit`). Verify CI runs cleanly with `npm ci` and `npm --prefix server ci`.
2. **Deleted `public/pdfs/*` (`~65.51 MB`):** Intentional Phase 4 cleanup of unreferenced binaries/textbooks; ensure downstream static hosts replace `dist/` rather than merging over stale deployed artifacts.
3. **`.gitignore`:** Critical gate keeping local `server/.env` and `server/firebase-adminsdk-serviceAccount.json` untracked. Always inspect `git status` after staging (`git add`) before committing.
4. **Windows Line-Ending (`LF` / `CRLF`) Git Warnings:** Git noted `LF will be replaced by CRLF` on several modified `.ts`/`.tsx`/`.json` files under current Windows `core.autocrlf` settings; Prettier runs cleanly regardless, and reviewers may inspect with `git diff -w` if needed.

---

## 4. Deployment Prerequisites

- **No changes were pushed, deployed to live hosting/Firebase during this review, or tested with real live Agora WebRTC calls.**
- Prior Phase 0 infrastructure deployment deployed `firestore.rules`, `database.rules.json`, and custom claims for `hackopotamus-2a6fe` (see [docs/firebase-production-security-report.md](firebase-production-security-report.md)); confirm no further Firebase config changes are required before rollout.
- Host `server/` behind HTTPS (`NODE_ENV=production`, explicit `CORS_ALLOWED_ORIGINS`, rotated `AGORA_APP_ID` / `AGORA_APP_CERTIFICATE`, `FIREBASE_PROJECT_ID`, and Admin SDK credentials).
- Build and deploy `dist/` with production `VITE_TOKEN_SERVER_URL` (`https://...`) and `VITE_AGORA_APP_ID`, enabling SPA fallback rewrites to `/index.html`.
- After pushing `main`, verify [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) completes with green status on GitHub Actions.

---

## 5. Remaining Risks

- **Legacy Git History (`d1e7fda`):** Superseded initial Agora secret string exists in historical git commit history (already rotated by owner; purge via `git filter-repo` if repository policy requires zero historical artifacts).
- **Untested Live Cloud Media Session:** End-to-end tests verify token minting and button readiness against Firebase Emulators, not real two-party camera/microphone WebRTC streaming over Agora Cloud. Run one manual two-browser HTTPS call check after deployment.
- **GitHub Actions Unverified Remotely:** `.github/workflows/ci.yml` has not yet executed on GitHub runners until pushed.
- **In-Memory Rate Limiting:** `express-rate-limit` uses default in-memory storage suitable for single-instance hosting of `server/`.

---

## 6. Proposed Commit Sequence

Group the uncommitted changes into clean, reviewable commits (run commands manually only after review):

1. **`chore(security): harden token server, firebase rules, and env config (Phase 0)`**
   - `.gitignore`, `.env.example`, `server/.env.example`, `firebase.json`, `firestore.rules`, `database.rules.json`, `server/index.js`, `server/src/*`, `server/scripts/provision-counselor.js`, `server/package.json`, `server/package-lock.json`, `server/tests/*`, `tests/firebase-rules.test.mjs`, `src/vite-env.d.ts`.
2. **`refactor(frontend): establish layered services, auth context, shared chat/video, and responsive polish (Phases 1 & 4)`**
   - `src/config/env.ts`, `src/lib/firebase.ts`, `src/types/domain.ts`, `src/contexts/*`, `src/hooks/*`, `src/services/*`, `src/components/*`, `src/pages/*`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, and intentional deletions of legacy prototype/dead `src/` files.
3. **`perf(assets,routing): add route splitting, WebP backgrounds, chat pagination, and bundle budgets (Phase 3)`**
   - `vite.config.ts`, `src/utils/lazyWithRetry.ts`, `public/*.webp`, `scripts/check-bundle-budget.mjs`, and deletions of unreferenced `public/pdfs/*`, `public/index.html`, `public/vite.svg`.
4. **`test,ci(quality): add Vitest/Playwright suites, Prettier formatting, and GitHub Actions CI (Phase 2)`**
   - `package.json`, `package-lock.json`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `tsconfig*.json`, `vitest.config.ts`, `playwright.config.ts`, `src/tests/*`, `e2e/app.spec.ts`, `.github/workflows/ci.yml`.
5. **`docs(release): update README, architecture audits, phase reports, and pre-release checklist`**
   - `README.md`, `docs/*`.
