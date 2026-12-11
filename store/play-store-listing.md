# ChoreQuest — Google Play Store Listing & Submission Kit

> Target release: **v1.0.4 (versionCode 9)** — Production AAB (`com.chorequest.app`)
> EAS Build ID: `c1b199e9-ef6d-4f19-be99-f8458c182b6d` (org `medisivateam`, EAS keystore `38IjlgZubJ`)
> Privacy Policy URL: `https://chorequest-prod.web.app/privacy.html`
> Account Deletion URL: `https://chorequest-prod.web.app/delete-account.html`
> Support Email: `sivaprasad.i2@gmail.com`

---

## 1. Main Store Listing Copy

### App Name (max 30 characters)
```text
ChoreQuest: Family Chores
```
*(25 characters. Alternative if you prefer the short name: `ChoreQuest` — 10 characters.)*

### Short Description (max 80 characters)
```text
Turn family chores into quests! Kids earn stars, parents approve, families win.
```
*(79 characters)*

### Full Description (max 4,000 characters)
```text
Turn everyday chores, study habits, and life skills into a family adventure.

ChoreQuest is a family chore and reward app built for parents and kids to use together on a shared or personal device. Kids pick quests, submit proof when finished, earn stars, and redeem family rewards—and they can even send helpful requests to parents so everyone plays on the same Family Leaderboard.

HOW IT WORKS
• Create your family in minutes: A parent registers with email and password, sets up child profiles with nicknames and 4-digit PINs, and chooses starting quests and rewards.
• Kid-friendly Quest Board: Children sign into their own profile with their PIN, pick quests across Household, Learning, Life Skills, and Hobbies, and track weekly and monthly star goals.
• Photo Proof & Multi-Step Milestones: Require an optional photo for chores like tidying a room, or break big goals into step-by-step milestone quests.
• Parent Review & Instant Star Awards: Parents review completed quests, approve or send back with feedback, and stars are awarded reliably.
• Family Reward Store: Kids spend earned stars on real-world rewards you configure—extra story time, movie night, screen time, or custom treats—with parent approval before redemption.
• Two-Way Family Requests: Kids can request help or a special activity from parents, and parents earn stars too when kids confirm completion.
• Accountability, Streaks & Leaderboard: Track weekly streaks, friendly consequences for missed goals, and an optional Family Leaderboard celebrating everyone's progress.
• Co-Parent Support: Invite a second parent with a private one-time code so both parents can manage quests, approve rewards, and stay in sync.

BUILT FOR FAMILY PRIVACY & SAFETY
• No ads, no third-party analytics, and no tracking.
• No social chat or contact with anyone outside your family.
• Children never create accounts or share email addresses—parents manage every child profile and PIN.
• Parent controls are protected behind the parent's password.
• Export your family data or delete your account and family data anytime in Settings.
```

### Categorization & Contact Details
- **App or game**: App
- **Category**: Parenting *(recommended primary; alternative: Lifestyle or Productivity)*
- **Tags**: Parenting, Family, Chores, Kids, Productivity
- **Email**: `sivaprasad.i2@gmail.com`
- **Website**: `https://chorequest-prod.web.app/`
- **Privacy Policy URL**: `https://chorequest-prod.web.app/privacy.html`
  > Note: Use `.html` explicitly — Firebase Hosting in [firebase.json](../firebase.json) serves `privacy.html` and `delete-account.html` directly without `cleanUrls`.

---

## 2. Data Safety Form (Google Play Console)

Use these exact answers — verified against [site/privacy.html](../site/privacy.html), [app/app.json](../app/app.json), and the Firebase backend.

### Overview
- **Does your app collect or share any of the required user data types?** → **Yes** (collects data needed for core functionality; **does not share** with third parties for advertising or marketing).
- **Is all of the user data collected by your app encrypted in transit?** → **Yes** (HTTPS/TLS via Firebase).
- **Do you provide a way for users to request that their data is deleted?** → **Yes**
  - **Delete account URL**: `https://chorequest-prod.web.app/delete-account.html`
  - **In-app deletion supported**: Yes (`Settings → Delete my account` and `Delete family data`).
- **Independent security review badge**: No.
- **Google Sign-In / OAuth account linking**: **No** (email/password auth only).

### Data Types Collected (Not Shared)

| Category | Data type | Collected? | Shared? | Required / Optional | Purpose |
| --- | --- | --- | --- | --- | --- |
| **Personal info** | Name (parent display name, child nickname) | Yes | No | Required | App functionality |
| **Personal info** | Email address (parent only) | Yes | No | Required | App functionality, Account management |
| **Personal info** | User IDs (Firebase Auth UID, family/profile IDs) | Yes | No | Required | App functionality, Account management |
| **Photos and videos** | Photos (optional quest proof photos) | Yes | No | Optional (only when a quest requests photo proof) | App functionality |
| **App activity** | Other user-generated content (quests, completions, star ledger, rewards, requests, badges) | Yes | No | Required | App functionality |
| **App info and performance** | Diagnostics / basic Firebase request logs (IP / server request metadata handled by Firebase infrastructure) | Yes *(check if declaring infrastructure logs; Firebase Auth/Functions automatically process request IP)* | No | Required | App functionality, Fraud prevention, security, and compliance |

### Data Types NOT Collected (Answer **No**)
- Location (approximate or precise)
- Financial info / Payment info / Purchase history
- Health and fitness
- Messages (emails, SMS, in-app chat)
- Audio / Microphone (`RECORD_AUDIO` is explicitly blocked in [app/app.json](../app/app.json))
- Contacts
- Calendar
- Device or other IDs (no Advertising ID / AAID — declare **No** for Advertising ID declaration)
- Web browsing / Search history

---

## 3. Content Rating (IARC) Questionnaire

Target rating: **Everyone (ESRB) / PEGI 3 / USK 0**.
- Category: **Utility, Productivity, Communication, or Other**
- Violence / Fear / Sexual content / Gambling / Profanity / Controlled substances: **No** to all.
- **Does the app natively allow users to interact or exchange content with other users?** → **No** public/stranger interaction. *(Note: Only members of the same private parent-created family share quests/proof photos; there is no open chat, friend search, or external communication.)*
- **Does the app share user's current physical location with other users?** → **No**
- **Does the app allow users to purchase digital goods?** → **No** (stars are earned only via chores, never bought with real money).

---

## 4. Target Audience & Designed for Families Compliance

Because ChoreQuest is designed for parents and children together, pay close attention to Play Console's **Target audience and content** section:

- **Target age group**: Select **Parents & Families** — if targeting children directly (e.g., **5 and under**, **6–8**, **9–12**, **13–15**, **16–17**, **18 and over**), Google Play automatically enrolls the app in the **Families Policy** review.
  - Recommended selection if kids use the app directly on the device: include children's age brackets (`6–8`, `9–12`, `13–15`, `16–17`, `18 and over`, plus `5 and under` if preschool profiles are advertised) and opt into **Designed for Families** (or clearly position as a mixed-audience family app — Play still enforces Families Policy whenever any under-13 group is selected).
- **Families Policy checks (all compliant in v1.0.4)**:
  - **Ads**: **No ads** (select "No, my app does not contain ads").
  - **Third-party SDKs / Analytics**: Only Firebase (Auth, Firestore, Storage, Functions) and Expo core modules. No ad SDKs, no Firebase Analytics/Crashlytics ad-ID collection.
  - **Personal information from children**: Children never enter an email or register; parents create child profiles and consent under the Privacy Policy ([site/privacy.html](../site/privacy.html)).
  - **Neutral / parent-gated controls**: Parent routes require parent password unlock; settings/deletion/external privacy link are inside parent mode.
  - **Permissions justification**:
    - `CAMERA` — optional photo proof of completed quests.
    - `READ_EXTERNAL_STORAGE` — selecting an existing photo from the gallery as quest proof (note: `WRITE_EXTERNAL_STORAGE`, `RECORD_AUDIO`, and `SYSTEM_ALERT_WINDOW` are explicitly blocked, and `allowBackup` is `false`).
    - No location, contacts, microphone, or background location permissions.

---

## 5. App Access / Reviewer Demo Account Instructions

Because ChoreQuest is behind a login wall, Google Play requires working demo credentials under **App content → App access → All or some functionality is restricted**.

> **Important**: Create a dedicated, disposable **Store Reviewer** family in `chorequest-prod` (do **not** reuse your personal family or the internal five-member QA family). Keep passwords/PINs out of Git — paste them directly into Play Console only.

Suggested Reviewer Instructions text to paste into Play Console:
```text
ChoreQuest requires a parent email/password account to access the family workspace, and a 4-digit PIN to enter child mode.

1. Sign in as Parent using the provided email and password.
2. Explore Parent Dashboard, Quests (including 80+ task library), Approvals, Rewards, Accountability, Leaderboard, and Settings (including "Delete my account" and "Export family data").
3. To test Child Mode: tap Switch Profile (or sign in to a child profile) and enter the 4-digit child PIN provided in the credentials notes.
4. In Child Mode, claim a quest, submit completion (with or without photo proof), request a reward, or send a request to the parent.
5. Returning to Parent Mode requires entering the parent's password.

Note: Please do not use "Delete my account" or "Delete family data" on the shared reviewer account unless testing deletion last; if deleted, a new account can be registered directly from the Create Account screen.
```

---

## 6. First Upload to Google Play Internal Testing (v1.0.4)

1. Download the signed production AAB from EAS (see [PROJECT_DETAILS.local.md](../PROJECT_DETAILS.local.md) for the artifact URL, or run `cd app && npx eas-cli build:view c1b199e9-ef6d-4f19-be99-f8458c182b6d`).
2. In **Google Play Console** → **Create app**:
   - App name: `ChoreQuest: Family Chores` (or `ChoreQuest`)
   - Default language: `English (United States)`
   - App or game: `App` · Free or paid: `Free`
3. Complete the **App content** declarations (Privacy Policy, Ads = No, App Access demo instructions, Content Rating, Target Audience, Data Safety, Government Apps = No, Financial Features = No, Health = No).
4. Complete **Main store listing** (copy above + 512×512 icon, 1024×500 feature graphic, and 2–8 phone screenshots per [graphic-assets-plan.md](./graphic-assets-plan.md)).
5. Go to **Testing → Internal testing → Create new release**:
   - Let Google Play enroll in **Play App Signing** (EAS keystore `38IjlgZubJ` becomes your upload key — **never rotate it**).
   - Upload the v1.0.4 AAB (`versionCode 9`).
   - Add release notes:
     ```text
     Initial internal testing release of ChoreQuest (v1.0.4):
     - Parent & child family profiles with PIN-protected child mode
     - Quest board, 80+ curated chore templates, milestones, and optional photo proof
     - Star wallet, Family Reward Store, and two-way Kid-to-Parent requests
     - Weekly/monthly accountability tracking, streaks, and Family Leaderboard
     - In-app data export and self-service account/family deletion
     ```
   - Add internal tester emails and roll out to Internal Testing.
6. *(After first manual upload)* Configure a Google Play Service Account JSON to enable `eas submit --platform android --profile production` (see [dual-store-release-checklist.md](./dual-store-release-checklist.md)).
