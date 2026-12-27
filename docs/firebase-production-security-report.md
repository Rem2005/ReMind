# Firebase Production Security & Deployment Report — HACKOPOTAMUS

**Date:** 2026-12-09  
**Target Firebase Project:** `hackopotamus-2a6fe` (Project Number: `126681131268`, Display Name: `hackopotamus`)

---

## 1. Project Identity

- **Project ID:** `hackopotamus-2a6fe` (verified in `src/firebase.ts` and `firebase-tools projects:list --json`)
- **Project Number:** `126681131268`
- **State:** `ACTIVE` (`firebase: enabled`)
- **Firestore Database:** `projects/hackopotamus-2a6fe/databases/(default)` (`FIRESTORE_NATIVE`, region `asia-south1`, created `2025-09-23T17:44:34Z`)
- **Realtime Database Instance:** `projects/126681131268/locations/asia-southeast1/instances/hackopotamus-2a6fe-default-rtdb` (`DEFAULT_DATABASE`, state `ACTIVE`, `databaseURL`: `https://hackopotamus-2a6fe-default-rtdb.asia-southeast1.firebasedatabase.app`, configured in `src/firebase.ts`)

---

## 2. Authentication & Credentials Configured

- **Firebase CLI Authentication:** Interactive PKCE OAuth login (`npx -y firebase-tools login`) authenticated as `roshanmondal44@gmail.com`.
- **Firebase Admin SDK Credentials:** Created service account key (`key id: e3c158f8e79f23aab2c9cb839fa7413492a03944`) for `firebase-adminsdk-fbsvc@hackopotamus-2a6fe.iam.gserviceaccount.com`, stored locally in gitignored `server/firebase-adminsdk-serviceAccount.json` and referenced via `GOOGLE_APPLICATION_CREDENTIALS=./firebase-adminsdk-serviceAccount.json` in gitignored `server/.env` (resolved cleanly from any working directory in `server/src/firebaseAdmin.js`).
- **Agora Credential Status:** Confirmed rotated by the project owner and configured in gitignored `server/.env`.

---

## 3. Emulator Security Rules Validation (`Stage 3`)

- **Command:** `npx -y firebase-tools emulators:exec --project hackopotamus-2a6fe --only firestore,database "node --test tests/firebase-rules.test.mjs"`
- **Exit Code:** `0`
- **Result:** **6/6 subtests passed** (0 failures, 0 skipped).

---

## 4. Firestore Deployment Status (`Stage 4`)

- **Prior Live State:** Expired default test-mode rule (`allow read, write: if request.time < timestamp.date(2025, 10, 23);`, ruleset `e88356d3-6526-470d-8a61-719b742c01b2`).
- **Deployment Command:** `npx -y firebase-tools deploy --only firestore:rules --project hackopotamus-2a6fe --non-interactive`
- **Exit Code:** `0`
- **Outcome:** `firestore.rules` compiled successfully and was released to `cloud.firestore`.

---

## 5. Realtime Database Provisioning & Deployment Status

- **Provisioning:** Created default RTDB instance `hackopotamus-2a6fe-default-rtdb` in `asia-southeast1` via `firebasedatabase.googleapis.com/v1beta` (`HTTP 200`, state `ACTIVE`) and added `databaseURL` to `src/firebase.ts`.
- **Deployment Command:** `npx -y firebase-tools deploy --only database --project hackopotamus-2a6fe --non-interactive`
- **Exit Code:** `0`
- **Outcome:** `database.rules.json` validated and released to `hackopotamus-2a6fe-default-rtdb`.

---

## 6. Live Deployment Verification (`Stage 5`)

- **Firestore Live Ruleset (`firebaserules.googleapis.com/v1/projects/hackopotamus-2a6fe/releases/cloud.firestore`):**
  - **Active Ruleset:** `projects/hackopotamus-2a6fe/rulesets/d944adce-0535-4f3c-9147-e82e690169e4`
  - **Updated At:** `2026-12-09T09:56:20.999974Z`
  - **Match Check:** `EXACT_MATCH: true` (`5930` bytes, identical to local `firestore.rules`).
- **Realtime Database Live Rules (`https://hackopotamus-2a6fe-default-rtdb.asia-southeast1.firebasedatabase.app/.settings/rules.json`):**
  - **Match Check:** `RTDB_RULES_EXACT_MATCH: true` (identical to local `database.rules.json`).

---

## 7. Counselor Provisioning Status (`Stage 6`)

- **Script Audited & Executed:** `node server/scripts/provision-counselor.js iAn18WMZOmcGUogjGGjO5OUY67l1 grant` (`PROVISION_EXIT=0`).
- **Live Firebase Auth Verification (`firebase auth:export` & `firebase-admin` `getUser`):**
  - `iAn18WMZOmcGUogjGGjO5OUY67l1` (listed counselor "Zohair Patel" in `counselors/`): `customClaims: {"role":"counselor"}`
  - `mBL6PdojEYOeazsJhKvQVBwJyhM2` (standard user in `users/`): `customClaims: {}`

---

## 8. Remaining Blockers

**None.** All Firestore and Realtime Database rules, RTDB instance configuration, Admin SDK credentials, and active counselor custom claims are provisioned, deployed, and verified on `hackopotamus-2a6fe`.
