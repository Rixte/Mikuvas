# Store Publishing Guide — Chrome Web Store & Firefox Add-ons (AMO)

Everything you need to package, submit, and publish **Hextech Canvas — LoL Champion Gallery** on both the **Chrome Web Store** and **Mozilla Firefox Add-ons (AMO)**.

---

## Step 0: Generate Store-Ready ZIP Archives

Before uploading to either store, run:

```bash
npm run package
npm test
```

This builds and validates both Manifest V3 packages and generates two clean, store-compliant ZIP archives (with POSIX `/` internal paths required by Firefox AMO):
- `dist/hextech-canvas-chrome-v1.4.4.zip` → Upload to **Chrome Web Store**
- `dist/hextech-canvas-firefox-v1.4.4.zip` → Upload to **Firefox Add-ons (AMO)**

---

## Ready-to-Paste Store Listing Copy

Use the exact copy below for both stores so your listing is clear, compelling, and reviewer-friendly.

### Extension Name
```text
Hextech Canvas — LoL Champion Gallery
```

### Short Description / Summary (under 132 characters for Chrome, under 250 for Firefox)
```text
Transform Canvas LMS into a League of Legends Champion Gallery with dark Hextech theming, custom skins, LoL cursor & UI icons.
```

### Detailed Description
```text
Turn your Canvas LMS dashboard into a League of Legends Champion Gallery—without losing a single native Canvas feature.

Hextech Canvas enhances your existing Canvas interface in place with a sleek dark-navy & antique-gold Hextech theme, face-centered League of Legends champion artwork for every course, and zero bright-white flashes on page load.

KEY FEATURES
• Zero Lost Functionality: Native Canvas course links, drag-and-drop card reordering, Course Options (nickname, color, move), quick-action shortcuts with unread badges, To-Do sidebars, and Rich Content Editors all continue working normally.
• Champion & Skin Select: Click the Champion Select crest on any course card to pick from the full live League of Legends roster and every available skin (powered by Riot Data Dragon & CommunityDragon).
• Togglable Champion Mastery Grades: Map your live Canvas course grades to League Champion Mastery crests (M2–M7) right on your course cards—all computed locally in your browser.
• Togglable League of Legends Cursor: Swap your mouse pointer on Canvas to a faceted metallic gold & Hextech cyan LoL arrowhead cursor.
• Togglable League UI Icons: Replace Canvas sidebar and course shortcut icons with matching League-inspired Hextech emblems (instantly reversible).
• Full-Canvas Dark Mode & Zero White Flash: Darkens Dashboard, Courses, Calendar, Inbox, Modules, Assignments, Discussions, Quizzes, Grades, Syllabus, and Files from frame 0 with a reversible Contrast Guard for instructor-styled content.
• Adjustable Card Sizes & Saved Presets: Match Canvas's exact default 262×262 card size, or switch to Compact or Tall Portrait views, and save/load custom champion roster presets.
• Custom University Domains: Works out of the box on *.instructure.com and lets you enable custom HTTPS university Canvas domains (e.g., canvas.school.edu) directly from the popup.
• 100% Private: Zero tracking, zero telemetry, zero external servers—everything stays locally in your browser.

DISCLAIMER
Hextech Canvas isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. Not affiliated with Instructure / Canvas LMS.
```

### Category & Language
- **Category**: `Productivity` (Chrome Web Store) / `Appearance` + `Productivity` (Firefox AMO)
- **Language**: `English`

### Publicity Assets Included in `docs/images/`
| Asset | File | Exact Size & Format | Recommended Store Slot |
| :--- | :--- | :--- | :--- |
| Extension Icon | `assets/icons/icon128.png` | `128×128` PNG | Store Icon (Chrome & Firefox) |
| Marquee Promo Banner | `docs/images/banner-marquee.png` | `1400×560` 24-bit RGB PNG | Chrome Marquee Promo Tile & README Hero |
| Small Promo Tile | `docs/images/promo-tile.png` | `440×280` 24-bit RGB PNG | Chrome Small Promo Tile |
| Dashboard Screenshot | `docs/images/screenshot-dashboard.png` | `1280×800` 24-bit RGB PNG | Screenshot #1 (Chrome & Firefox) |
| Champion Select Screenshot | `docs/images/screenshot-picker.png` | `1280×800` 24-bit RGB PNG | Screenshot #2 (Chrome & Firefox) |
| Popup Controls Screenshot | `docs/images/screenshot-popup.png` | `1280×800` 24-bit RGB PNG | Screenshot #3 (Chrome & Firefox) |

> **Ready to Upload:** All screenshots and promo tiles are already exact Chrome Web Store dimensions and saved as 24-bit RGB PNGs (no alpha channel), captured directly from the live extension running in headless Chrome against Riot Data Dragon (`Patch 16.23.1`) with zero personal student data.

---

## Part 1: Publishing on the Chrome Web Store

### Prerequisites
- A Google account registered on the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) (one-time **$5 USD** developer registration fee).
- A public URL to `PRIVACY.md` (for example, your GitHub repo link: `https://github.com/<your-username>/<your-repo>/blob/main/PRIVACY.md`).

### Click-by-Click Submission Steps

1. **Open the Developer Console**
   - Go to `https://chrome.google.com/webstore/devconsole`.
   - Click **+ New Item** (top right).

2. **Upload Your Extension Package**
   - Click **Choose file** and select `dist/hextech-canvas-chrome-v1.4.4.zip`.
   - Wait for validation to finish (you will be redirected to the item draft page).

3. **Fill Out the "Store Listing" Tab** (left sidebar → **Store listing**)
   - **Title**: `Hextech Canvas — LoL Champion Gallery`
   - **Summary**: Paste the *Short Description* above.
   - **Description**: Paste the *Detailed Description* above (include the Riot Games disclaimer!).
   - **Category**: Select **Workflow & Planning** (or **Make Chrome Yours / Appearance**).
   - **Language**: Select **English**.
   - **Graphic Assets**:
     - **Store icon**: Upload `assets/icons/icon128.png`.
     - **Screenshots**: Upload `docs/images/screenshot-dashboard.png`, `docs/images/screenshot-picker.png`, and `docs/images/screenshot-popup.png` (already `1280×800` 24-bit RGB PNG).
     - **Small promo tile**: Upload `docs/images/promo-tile.png` (`440×280`).
     - **Marquee promo tile** *(optional)*: Upload `docs/images/banner-marquee.png` (`1400×560`).
   - Click **Save draft**.

4. **Fill Out the "Privacy Practices" Tab** (left sidebar → **Privacy**)
   - **Single purpose description**:
     ```text
     Transforms Canvas LMS into a dark Hextech League of Legends Champion Gallery while preserving all native Canvas features.
     ```
   - **Permission Justifications** (paste each into its matching field):
     - **`storage`**: `Stores user theme toggles, course-to-champion artwork mappings, saved custom presets, custom Canvas domain list, and a 24-hour cache of public Riot Data Dragon champion metadata locally on the device.`
     - **`scripting`**: `Dynamically registers and injects the extension's theme CSS and content scripts onto custom HTTPS university Canvas domains explicitly authorized by the user.`
     - **`activeTab`**: `Reads the hostname of the active tab only when the user opens the popup, enabling the one-click "Enable on <current site>" button for non-instructure.com Canvas domains.`
     - **Host permissions (`*.instructure.com`, `ddragon.leagueoflegends.com`, `raw.communitydragon.org`, optional `https://*/*`)**: `Applies the Hextech Champion Gallery theme on Canvas LMS pages (*.instructure.com and user-approved custom school Canvas domains) and fetches public, unauthenticated League of Legends champion/skin JSON and artwork from Riot Data Dragon and CommunityDragon.`
   - **Remote Code**: Select **"No, I am not using remote code"** (all JS/CSS is packaged inside the ZIP; only static JSON and images are fetched).
   - **Data Usage Certification**:
     - Leave all data-collection checkboxes **unchecked** (no user data is collected or transmitted).
     - Check all three compliance certification boxes at the bottom.
   - **Privacy Policy URL**: Paste your public GitHub URL to `PRIVACY.md`.
   - Click **Save draft**.

5. **Distribution & Submit** (left sidebar → **Distribution**)
   - **Visibility**: Select **Public**.
   - **Regions**: Select **All regions** (or your preferred countries).
   - Click **Submit for review** (top right). Typical Chrome Web Store review takes **1–3 business days**.

---

## Part 2: Publishing on Firefox Add-ons (AMO)

### Prerequisites
- A free Mozilla account on the [Firefox Add-ons Developer Hub](https://addons.mozilla.org/developers/) (**$0 — completely free**).

### Click-by-Click Submission Steps

1. **Open the Add-ons Developer Hub**
   - Go to `https://addons.mozilla.org/developers/` and click **Submit a New Add-on**.
   - Choose **On this site** (public listing on addons.mozilla.org) and click **Continue**.

2. **Upload Your Firefox MV3 Package**
   - Click **Select a file...** and upload `dist/hextech-canvas-firefox-v1.4.4.zip`.
   - Wait for Mozilla's automated linter check to pass (green checkmarks; note that `browser_specific_settings.gecko` with `id` and `strict_min_version: "128.0"` is already configured!).
   - Under **Compatibility**, confirm **Firefox** (desktop) is checked and click **Continue**.

3. **Source Code Prompt**
   - Mozilla asks: *"Do You Need to Submit Source Code?"*
   - Select **No** (all JS/CSS in the ZIP is clean, unminified, human-readable Vanilla JS/CSS with zero obfuscation or bundler minification). Click **Continue**.

4. **Version Details & Reviewer Notes**
   - **Release Notes**: `Initial release featuring Hextech dark mode across all Canvas tabs, Champion & Skin Select, Champion Mastery grade crests, LoL cursor, LoL UI icons, saved presets, and custom university Canvas domain support.`
   - **Notes to Reviewer** *(helpful for fast approval)*:
     ```text
     Hextech Canvas works on Canvas LMS (*.instructure.com and user-added custom HTTPS school Canvas domains).
     All JavaScript and CSS is unminified Vanilla JS/CSS.
     Optional host permissions (https://*/*) are only requested via browser.permissions.request() when the user explicitly adds a custom university Canvas URL in the popup.
     No user data is collected or transmitted externally; external fetches go solely to public static Riot Data Dragon and CommunityDragon game-asset endpoints.
     ```
   - Click **Submit Version**.

5. **Complete the Add-on Listing**
   - **Name**: `Hextech Canvas — LoL Champion Gallery`
   - **Add-on URL**: e.g., `hextech-canvas`
   - **Summary**: Paste the *Short Description* above.
   - **Description**: Paste the *Detailed Description* above (with the Riot Games disclaimer).
   - **Categories**: Select **Appearance** and **Other / Productivity**.
   - **License**: Choose your preferred open-source license (e.g., **MIT License**).
   - **Privacy Policy**: Check **"This add-on has a privacy policy"** and paste the text of `PRIVACY.md`.
   - **Icon & Screenshots** (left sidebar → **Images**):
     - Upload `assets/icons/icon128.png` as the add-on icon.
     - Upload `docs/images/screenshot-dashboard.png`, `docs/images/screenshot-picker.png`, and `docs/images/screenshot-popup.png` with captions:
       - *"Canvas Dashboard transformed into a League of Legends Champion Gallery with Mastery crests"*
       - *"In-page Champion & Skin Select modal with live artwork preview"*
       - *"Extension popup controls for dark mode, Champion Mastery, LoL cursor, LoL icons, card sizes, presets & custom domains"*
   - Click **Save Changes**. Firefox AMO automated/human review typically completes within **a few hours to 2 business days**.

---

## Updating Future Releases

1. Bump `"version"` in `manifests/base.manifest.json` (and `package.json`).
2. Run `npm run package && npm test`.
3. Upload the new `dist/hextech-canvas-chrome-vX.Y.Z.zip` to Chrome Web Store → **Package → Upload new package**.
4. Upload the new `dist/hextech-canvas-firefox-vX.Y.Z.zip` to Firefox AMO → **Manage Status & Versions → Upload New Version**.
