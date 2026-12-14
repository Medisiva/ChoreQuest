# ChoreQuest — Dual-Store Release & Automation Checklist (Android + iOS)

> Branch: `integration/release` · Version: `1.0.4` · Android Package & iOS Bundle ID: **`com.medisiva.chorequest`** (App Store Connect ID `6833080969`)
> EAS Org / Project: `medisivateam` / `chorequest` (`a130f2f3-ac0b-47e1-97cd-09a324ccdff8`)
> Firebase Project: `chorequest-prod`

---

## 1. Pre-Release Automated Verification Gate

Run before every store build or submission:

```bash
# From repo root (Node 22 recommended per .nvmrc)
npm run app:typecheck
npm run functions:build
npm test
cd app && npx expo export --platform android --output-dir ../work/verify-export-android
cd app && npx expo export --platform ios --output-dir ../work/verify-export-ios
```

Additional backend / emulator checks (requires Java 21+ for Firebase emulators):
```bash
npm run test:integration
```

---

## 2. Google Play Store (Android) — Step-by-Step

| Step | Owner | Status | Notes |
| --- | --- | --- | --- |
| Signed production AAB (`v1.0.4`, code `2`, build `cda45cc8`) | EAS (`medisivateam`) | Done & verified locally (`2026-12-14`) | Built for **`com.medisiva.chorequest`** (`com.chorequest.app` was already taken on Play). Downloaded to `work/store-upload-kit/google-play/ChoreQuest-1.0.4-code2-com.medisiva.chorequest.aab` (80.2 MB, ZIP OK); new upload keystore cert SHA-256 `B9:D4:9D:59:CA:29:A6:C8:E1:E0:3F:7A:F3:E2:EE:2D:D0:DF:91:D3:BA:40:4A:61:C2:02:3F:F8:63:94:C1:1A` (**never rotate** once uploaded to Play); file SHA-256 `fc645b9ca02495cdf740270739629b7de91f9059ffd80b5cc92096160236b70d` |
| Privacy policy & account deletion pages live | Firebase Hosting | Done (`cleanUrls: true` deployed `2026-12-11`) | Verified HTTP `200` on `/`, `/privacy`, `/privacy.html`, `/delete-account`, and `/delete-account.html` |
| Play Store copy, Data Safety, Content Rating, Families notes | Repo (`store/`) | Done | [play-store-listing.md](./play-store-listing.md) |
| App icon `512×512` PNG | Repo (`store/assets/`) | Ready | `store/assets/play-store-icon-512.png` (generated from `app/assets/icon.png`, no alpha) |
| Feature graphic `1024×500` PNG | Repo (`store/assets/`) | Ready | `store/assets/play-store-feature-graphic-1024x500.png` (`1024×500`, no alpha) |
| Phone screenshots (6) | Repo (`store/screenshots/play-phone/`) | Ready | 6 verified `1080×1920` PNGs captured from real app (`demo-chorequest`, synthetic Starlight Family) |
| Create app & Internal testers in Play Console | Play Console | Done (`App ID 4972479350476607917`) | App `ChoreQuest: Family Chores` (`com.medisiva.chorequest`) created; `Family Internal Testers` (`sivaprasad.i2@gmail.com`) saved; opt-in URL `https://play.google.com/apps/internaltest/4701314150444728389`. Drag-and-drop `ChoreQuest-1.0.4-code2-com.medisiva.chorequest.aab` into Internal testing release to activate. |
| Create dedicated Store Reviewer demo family (`chorequest-prod`) | Firebase / App | Done & verified live (`2026-12-12`) | Synthetic `Starlight Review Family` (`wScPyZesFTfMMz0PJg8e`) verified live on `chorequest-prod` (Alex 10★, Mia 25★, Leo 15★, pending approval/reward/request); private credentials saved at ignored `0600` `work/store-reviewer-credentials.private.md` (never commit) |
| Complete App Content forms (Privacy, Ads=No, Rating, Families, Data Safety) | Play Console | 8/10 Saved, Data Safety drafted, Target Audience awaiting user COPPA/GDPR checkbox | Privacy, Ads, Advertising ID, Government, Financial, Health, Content Rating (Everyone/PEGI 3), and App Access SAVED; Data Safety 100% filled & saved as draft; Target Audience paused at COPPA/GDPR legal certification for Account Holder approval. |
| Internal testing on physical Android device(s) | QA / Family | Pending | Verify install, relaunch persistence, camera/gallery proof, notifications, offline recovery |
| Promote Internal → Closed testing (if personal account requires 12 testers / 14 days) → Production | Play Console | Pending | Personal Play accounts created after Nov 2023 require 12 opted-in closed testers for 14 continuous days |

### Setting Up Automated `eas submit` for Android (After First Manual Upload)
1. In **Google Cloud Console** (linked to Play Console), create a Service Account (e.g., `eas-submit@chorequest-prod.iam.gserviceaccount.com`) and download its JSON key.
2. In **Google Play Console → Users and permissions**, invite that service account email and grant **Release manager** (or Releases + App info) permissions for ChoreQuest.
3. Save the JSON key **outside Git** (e.g., `app/google-play-service-account.json` — already excluded via `.gitignore` / `.easignore`, or upload directly via `npx eas-cli credentials -p android` → Google Service Account Key).
4. Once uploaded to EAS or referenced via `serviceAccountKeyPath`, run:
   ```bash
   cd app && npx eas-cli submit --platform android --profile production
   ```

---

## 3. Apple App Store (iOS) — Step-by-Step

| Step | Owner | Status | Notes |
| --- | --- | --- | --- |
| iOS safe-area & native notification permission readiness | Codebase | Done | See [IOS_READINESS.md](../IOS_READINESS.md) |
| Local Xcode Simulator native compile & startup check | Local Mac (Xcode 26.4) | Verified (partial) | Release `arm64` simulator build compiled cleanly (113 pods, Hermes bundle, `PrivacyInfo.xcprivacy`); clean launch verified on iPhone 17 Pro & iPad Pro 13" (iOS 26.4). Full signed-in interactive matrix pending Java 21+ (`demo-chorequest` emulators) or disposable family |
| App Store listing copy, App Privacy & Review notes | Repo (`store/`) | Done | [app-store-listing.md](./app-store-listing.md) |
| Confirm paid **Apple Developer Program** enrollment | Account owner | Done (verified via EAS) | Signed TestFlight build `4ae4866e` (`com.medisiva.chorequest`) already built and submitted |
| Create app record in **App Store Connect** (`com.medisiva.chorequest`) | Account owner | Done (verified via EAS) | App Store Connect ID **`6833080969`** |
| Signed production iOS build on EAS | EAS (`medisivateam`) | **Build 3 FINISHED & AUTO-SUBMITTED TO TESTFLIGHT** (`2026-12-13`) | Build **`46371e93-5837-4223-bdf5-afd4a3be712b`** (`v1.0.4`, build `3`, commit `3d5cca9`, `com.medisiva.chorequest`, includes `ITSAppUsesNonExemptEncryption: false`). Auto-submission **`ce045c56-d965-4e55-b097-2a33b43ee14c`** **`FINISHED`** (`2026-12-13T12:11:29Z`, `ascAppId: 6833080969`). |
| Configure `submit.production.ios` in `app/eas.json` | Repo | Done | `ascAppId: "6833080969"` added to `app/eas.json` |
| Capture iPhone 6.9" + iPad 13" screenshots | Repo (`store/screenshots/`) | Ready | 6 `1320×2868` (`ios-6.9/`) + 6 `2064×2752` (`ipad-13/`) PNGs captured from real app (`demo-chorequest`, synthetic Starlight Family) |
| TestFlight external/internal test on physical iPhone & iPad | QA / Family | Pending | Verify real camera capture, cold-launch Auth persistence, safe areas, notifications |
| Submit for App Store Review | App Store Connect | Pending | Include dedicated reviewer demo account & parental gate notes |

---

## 4. Live Hosting & Backend Smoke Check

Before any store submission, verify public legal endpoints return HTTP `200` and anonymous protected callables return `401`:
```bash
node scripts/check-live-endpoints.cjs
```
