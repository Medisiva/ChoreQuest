# ChoreQuest — Store Graphic Assets & Screenshot Plan

> Applies to both **Google Play Console** (Android) and **App Store Connect** (iOS).
> Visual theme: **Dark Arcade** (see [ARCADE_DESIGN.md](../ARCADE_DESIGN.md) and [tokens.ts](../app/src/constants/tokens.ts)).

---

## 1. Brand Visual Palette (From `app/src/constants/tokens.ts`)

| Role | Token | Hex |
| --- | --- | --- |
| App background | `background` | `#060609` |
| Card surface | `surface` / `surfaceRaised` | `#121219` / `#1B1B26` |
| Hero banner purple | `hero` | `#382153` |
| Primary lime accent | `lime` | `#CDFF65` |
| On-accent dark ink | `onAccent` | `#17200C` |
| Star gold | `starGold` | `#FFE177` |
| Avatar ring coral/pink | `coral` | `#FF76C5` |
| Cyan highlight / parent CTA | `skyBlue` | `#65F3FF` |
| Soft purple | `softPurple` | `#B7A1FF` |
| Primary text | `ink950` | `#F7F5FF` |
| Secondary text | `ink600` | `#C0BDCF` |

Typography:
- **Child / headline display**: `Nunito` (ExtraBold / Bold)
- **Parent / body copy**: `Inter` (Bold / SemiBold / Regular)

---

## 2. Required Store Assets Checklist

### Google Play Store (Android)
| Asset | Required? | Exact Dimensions / Spec | Current Status |
| --- | --- | --- | --- |
| **App icon** | Required | `512 × 512 px`, 32-bit PNG (no alpha shadow baking; Play rounds corners) | **Ready** at [play-store-icon-512.png](./assets/play-store-icon-512.png) (`512×512`, `hasAlpha: no`, generated from [app/assets/icon.png](../app/assets/icon.png)) |
| **Feature graphic** | Required | `1024 × 500 px`, PNG or JPEG (no alpha), max 15 MB | **Ready** at [play-store-feature-graphic-1024x500.png](./assets/play-store-feature-graphic-1024x500.png) (`1024×500`, `hasAlpha: no`) |
| **Phone screenshots** | Required (2–8) | 9:16 portrait recommended (`1080 × 1920 px`), PNG/JPEG, min side ≥ 320 px, max 8 MB each | **Ready** — 6 PNGs in `store/screenshots/play-phone/` (`1080×1920 px`, captured from real app on `demo-chorequest` emulators, synthetic Starlight Family) |
| **7-inch & 10-inch tablet screenshots** | Optional (recommended for Families) | 16:9 or 9:16, min side ≥ 1080 px | **Ready** — can reuse the 6 tablet PNGs in `store/screenshots/ipad-13/` (`2064×2752 px`) |

### Apple App Store (iOS)
| Asset | Required? | Exact Dimensions / Spec | Current Status |
| --- | --- | --- | --- |
| **App icon** | Bundled in IPA | `1024 × 1024 px` PNG (no transparency) | Bundled via [app/assets/icon.png](../app/assets/icon.png) (`1024×1024`, `hasAlpha: no`) |
| **iPhone 6.9" display screenshots** | Required (1–10; recommend 6) | `1320 × 2868 px` | **Ready** — 6 PNGs in `store/screenshots/ios-6.9/` (`1320×2868 px`) |
| **iPad 13" display screenshots** | Required because `supportsTablet: true` in [app/app.json](../app/app.json) | `2064 × 2752 px` portrait | **Ready** — 6 PNGs in `store/screenshots/ipad-13/` (`2064×2752 px`) |

---

## 3. Feature Graphic Design Spec (`1024 × 500 px`)

- **Canvas**: Dark arcade gradient background from `#060609` (edges) to `#382153` (center-right glow), subtle star sparkles in `#FFE177` and `#65F3FF`.
- **Safe margin**: Keep all text and focal graphics inside the central `880 × 380 px` safe zone (Play crops edges on some surfaces).
- **Left side (60%)**:
  - **ChoreQuest** wordmark in bold white (`#F7F5FF`) with gold star emblem (`#FFE177`).
  - Short tagline in crisp `#CDFF65` / `#F7F5FF`: *"Turn family chores into quests."*
  - 3 small pill badges: `Quests` (`#65F3FF`), `Star Rewards` (`#FFE177`), `No Ads` (`#CDFF65`).
- **Right side (40%)**:
  - Angled phone mockup frame showing the **Child Adventure Hub** (purple hero card, gold star counter, lime CTA) with floating vector badges/stars.

---

## 4. Recommended 6-Screenshot Storyboard (Phone & Tablet)

Capture against a clean **synthetic demo family** (never a real family, never showing real emails or PINs). Suggested fictional family: **"The Starlight Family"** with kids **Mia (7)** and **Leo (10)**.

| # | Screen | Route | Framing Headline (optional store frame) | What to Show |
| --- | --- | --- | --- | --- |
| **1** | **Child Adventure Hub** | `/(child)/home` | *"Turn chores into daily quests"* | Purple character hero, star balance, weekly goal bar, active streak, featured mission |
| **2** | **Quest Board** | `/(child)/tasks` | *"Pick quests across 4 categories"* | Populated Household, Learning, Life Skills, and Hobbies quest cards with star values |
| **3** | **Treasure Shop (Rewards)** | `/(child)/rewards` | *"Spend stars on real family rewards"* | Reward cards (e.g., Movie Night, Extra Story Time, Park Trip) with star prices |
| **4** | **Parent Dashboard** | `/(parent)/dashboard` | *"Approve quests & rewards in seconds"* | Pending quest review card, pending reward request, weekly star summary |
| **5** | **Family Leaderboard & Streaks** | `/(child)/leaderboard` or `/(parent)/leaderboard` | *"Everyone plays on one leaderboard"* | Parents + kids ranked by weekly stars earned |
| **6** | **Kid-to-Parent Requests & Accountability** | `/(parent)/accountability` or `/(child)/requests` | *"Build lasting habits together"* | Weekly accountability grid + two-way family request cards |

---

## 5. Screenshot Capture & Privacy Hygiene

1. **Zero personal data**: Use synthetic names (`Starlight Family`, `Mia`, `Leo`, `Alex`) and never capture the Login/Settings screens showing a real email address.
2. **Clean status bar on iOS Simulator** before capturing:
   ```bash
   xcrun simctl status_bar booted override --time "9:41" --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularBars 4
   xcrun simctl io booted screenshot store/screenshots/ios-01-child-home.png
   ```
3. **Never commit raw personal/test-family credentials** alongside screenshots. Keep only sanitized final PNGs in `store/screenshots/` (or a release folder outside Git if large).
4. **Verify contrast and safe areas**: Ensure the bottom tab bar clears the home indicator and no text is clipped at default or slightly larger font scale.
