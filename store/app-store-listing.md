# ChoreQuest — Apple App Store Listing & Submission Kit

> Target release: **v1.0.4** (`com.medisiva.chorequest`, App Store Connect ID `6833080969`, `supportsTablet: true`, `iOS 15.1+`)
> EAS Project: `medisivateam/chorequest` (`a130f2f3-ac0b-47e1-97cd-09a324ccdff8`)
> Latest Signed Production iOS Build: **`46371e93-5837-4223-bdf5-afd4a3be712b`** (`FINISHED` `2026-12-13T12:11:15Z`, `v1.0.4` build `3`, commit `3d5cca9`, includes `ITSAppUsesNonExemptEncryption: false`) — TestFlight auto-submission **`ce045c56-d965-4e55-b097-2a33b43ee14c`** **`FINISHED`** (`2026-12-13T12:11:29Z`, `ascAppId: 6833080969`); prior Build 2 (`b37ce8bf` / `a6ec172c`) and Build 1 (`4ae4866e` / `96a0c2ca`) also delivered
> Privacy Policy URL: `https://chorequest-prod.web.app/privacy.html`
> Support URL: `https://chorequest-prod.web.app/`
> Support Email: `sivaprasad.i2@gmail.com`

---

## 1. App Store Connect Metadata

### App Name (max 30 characters)
```text
ChoreQuest: Family Chores
```
*(25 characters)*

### Subtitle (max 30 characters)
```text
Quests, Stars & Kid Rewards
```
*(27 characters)*

### Promotional Text (max 170 characters — editable without new build)
```text
Turn daily chores, reading, and life skills into exciting quests. Kids earn stars, parents review and approve, and the whole family celebrates together—completely ad-free.
```
*(170 characters)*

### Keywords (max 100 characters, comma-separated, no spaces after commas)
```text
chores,kids,family,rewards,stars,chart,allowance,tasks,parenting,habits,routine,quests,tracker
```
*(94 characters)*

### Description (max 4,000 characters)
Use the same Full Description copy from [play-store-listing.md](./play-store-listing.md#full-description-max-4000-characters).

### Categories & Age Rating
- **Primary Category**: Lifestyle *(or Productivity)*
- **Secondary Category**: Education *(optional)*
- **Made for Kids checkbox**: Carefully decide whether to opt into the **Kids Category** (see Section 3 below).
- **Age Rating**: **4+** (answer "None" to all objectionable content questions; no gambling, no unrestricted web access, no ads).
- **Pricing**: Free (no In-App Purchases).

---

## 2. App Privacy ("Nutrition Label") — Mirrors Play Data Safety

- **Privacy Policy URL**: `https://chorequest-prod.web.app/privacy.html`
- **Do you or your third-party partners collect data from this app?** → **Yes**

| Data Type | Linked to User? | Used for Tracking? | Purpose |
| --- | --- | --- | --- |
| **Contact Info → Email Address** (parent only) | Yes | No | App Functionality |
| **Contact Info → Name** (parent display name, child nickname) | Yes | No | App Functionality |
| **User Content → Photos or Videos** (optional quest photo proof) | Yes | No | App Functionality |
| **User Content → Other User Content** (quests, stars, rewards, requests) | Yes | No | App Functionality |
| **Identifiers → User ID** (Firebase Auth UID / profile ID) | Yes | No | App Functionality |

- **Tracking**: **No** (no ATT prompt required; no IDFA, no third-party ad or analytics SDKs).

---

## 3. Apple Kids & Family Compliance Notes (App Review Guideline 1.3 & 5.1.4)

- **No third-party ads or behavioral analytics**: Compliant (none installed).
- **No external links exposed to children**:
  - Verify that the Privacy Policy / Delete Account external web links are **only** reachable inside Parent Settings (which requires parent password authentication to unlock from Child Mode).
  - Child Mode has no external links, no webviews, no social sharing, and no purchase flows.
- **Parental Gate**: Switching from Child Mode back to Parent Mode requires the parent's password (`app/app/parent-unlock.tsx`). This acts as a strong parental gate protecting settings, external links, and account management.
- **Account Deletion (Guideline 5.1.1(v))**: Supported directly in-app (`Settings → Delete my account` and `Delete family data`) plus web instructions at `https://chorequest-prod.web.app/delete-account.html`.
- **Sign in with Apple (Guideline 4.8)**: **Not required** because ChoreQuest uses email/password only and offers no third-party social login in the UI.
- **iPad Support (`supportsTablet: true`)**: Because `app/app.json` declares `supportsTablet: true`, App Store Connect requires **iPad 13" screenshots** and Apple reviewers will inspect the app on iPad. Verify iPad layout in Simulator before submitting.

---

## 4. App Review Information & Demo Account

- **Sign-in required**: **Yes** — provide a dedicated disposable App Store Reviewer email, parent password, and child 4-digit PIN (never a real family account; store credentials outside Git).
- **App Review Notes**:
  ```text
  ChoreQuest is a family chore and reward app with separate Parent and Child modes.
  - Parent Mode: Sign in with the provided email and password to manage quests, approve completions/rewards, view accountability/leaderboard, export family data, or delete an account.
  - Child Mode: Switch to a child profile and enter the provided 4-digit PIN to claim quests, submit completion (with optional photo proof), request rewards, or send a request to a parent.
  - Returning from Child Mode to Parent Mode requires entering the parent password (parental gate).
  - Camera and Photo Library permissions are requested only when a user chooses to attach photo proof to a quest.
  - No third-party login, ads, or in-app purchases are present.
  ```

---

## 5. Build, TestFlight & Submission Commands (Once Apple Developer Enrollment Is Confirmed)

```bash
cd app

# 1. Build signed iOS IPA on EAS (first run interactively links Apple Developer account & provisioning)
npx eas-cli build --platform ios --profile production

# 2. Submit to TestFlight / App Store Connect (configure ascAppId & appleTeamId in app/eas.json first)
npx eas-cli submit --platform ios --profile production
```
