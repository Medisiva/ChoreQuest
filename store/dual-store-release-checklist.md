# ChoreQuest — Dual-Store Release & Automation Checklist (Android + iOS)

> Branch: `integration/release` · Version: `1.0.4` · Bundle / Package ID: `com.chorequest.app`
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
| Signed production AAB (`v1.0.4`, code `9`, build `c1b199e9`) | EAS (`medisivateam`) | Done (per handoff) | Keystore `38IjlgZubJ` — **never rotate** |
| Privacy policy & account deletion pages live | Firebase Hosting | Done | Use `.html` URLs: `https://chorequest-prod.web.app/privacy.html` and `https://chorequest-prod.web.app/delete-account.html` |
| Play Store copy, Data Safety, Content Rating, Families notes | Repo (`store/`) | Done | [play-store-listing.md](./play-store-listing.md) |
| App icon `512×512` PNG | Repo (`store/assets/`) | Ready | `store/assets/play-store-icon-512.png` (generated from `app/assets/icon.png`, no alpha) |
| Feature graphic `1024×500` PNG | Repo (`store/assets/`) | Ready | `store/assets/play-store-feature-graphic-1024x500.png` (`1024×500`, no alpha) |
| Phone screenshots (2–8) | Store assets | Pending capture | Spec in [graphic-assets-plan.md](./graphic-assets-plan.md) |
| Create app & first manual upload of AAB to **Internal testing** | Play Console | Pending | Required once manually before `eas submit` API works |
| Create dedicated Store Reviewer demo family (`chorequest-prod`) | Firebase / App | Pending | Keep credentials out of Git; paste into Play Console App Access only |
| Complete App Content forms (Privacy, Ads=No, Rating, Families, Data Safety) | Play Console | Pending | Exact answers in [play-store-listing.md](./play-store-listing.md) |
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
| Confirm paid **Apple Developer Program** enrollment | Account owner | Pending | Required for App Store Connect, TestFlight, and signed IPA builds |
| Create app record in **App Store Connect** (`com.chorequest.app`) | Account owner | Pending | Note the numeric **Apple ID (`ascAppId`)** and **Team ID (`appleTeamId`)** |
| First signed production iOS build on EAS | EAS (`medisivateam`) | Pending | `cd app && npx eas-cli build --platform ios --profile production` |
| Configure `submit.production.ios` in `app/eas.json` | Repo | Ready to fill | Add `ascAppId` and `appleTeamId` once App Store Connect app exists (never commit passwords or `.p8` keys) |
| Capture iPhone 6.9" + iPad 13" screenshots | Xcode Simulator | Pending | Required because `supportsTablet: true` |
| TestFlight external/internal test on physical iPhone & iPad | QA / Family | Pending | Verify real camera capture, cold-launch Auth persistence, safe areas, notifications |
| Submit for App Store Review | App Store Connect | Pending | Include dedicated reviewer demo account & parental gate notes |

---

## 4. Live Hosting & Backend Smoke Check

Before any store submission, verify public legal endpoints return HTTP `200` and anonymous protected callables return `401`:
```bash
node scripts/check-live-endpoints.cjs
```
