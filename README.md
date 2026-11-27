<div align="center">

<img src="docs/images/banner-marquee.png" alt="Canvas LoL — League of Legends Champion Gallery for Canvas LMS" width="100%" />

<br />
<br />

<img src="assets/icons/icon128.png" alt="Canvas LoL Icon" width="76" height="76" />

# Canvas LoL

**Transform Canvas LMS into a dark Hextech League of Legends Champion Gallery — without losing a single native Canvas feature.**

<p>
  <a href="https://chromewebstore.google.com/detail/minedinafnpaopagnoeonfodikdcfbbd"><img src="https://img.shields.io/badge/Chrome_Web_Store-Install-14d9ca?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Install on Chrome Web Store" /></a>
  <a href="https://addons.mozilla.org/en-US/firefox/addon/canvas-lol/"><img src="https://img.shields.io/badge/Firefox_Add--ons-Install-d4aa52?style=for-the-badge&logo=firefox&logoColor=white" alt="Install on Firefox Add-ons" /></a>
  <img src="https://img.shields.io/badge/Version-1.4.4-0d1828?style=for-the-badge&labelColor=08121f" alt="Version 1.4.4" />
  <img src="https://img.shields.io/badge/Manifest-V3-132236?style=for-the-badge" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Dependencies-Zero-14d9ca?style=for-the-badge" alt="Zero Dependencies" />
  <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-100%25_Local-1bd49b?style=for-the-badge" alt="100% Local Privacy" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-d4aa52?style=for-the-badge" alt="MIT License" /></a>
</p>

<p>
  <a href="#preview">Preview</a> •
  <a href="#features">Features</a> •
  <a href="#champion-mastery-tiers">Mastery Tiers</a> •
  <a href="#installation">Installation</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#privacy--permissions">Privacy</a> •
  <a href="#acknowledgments">Acknowledgments</a>
</p>

</div>

---

## Preview

<table width="100%">
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/images/screenshot-dashboard.png" alt="Canvas LoL Dashboard Champion Gallery" />
      <br />
      <strong>Dashboard Champion Gallery</strong>
      <br />
      <sub>Native <code>262×262</code> course cards, crisp course titles, M2–M7 Mastery crests, LoL icons &amp; dark To-Do sidebar</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/images/screenshot-picker.png" alt="Champion and Skin Select Modal" />
      <br />
      <strong>Champion &amp; Skin Select</strong>
      <br />
      <sub>Search all 170+ live champions, filter by role, preview skins in real time &amp; Lock In</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center" valign="top">
      <img src="docs/images/screenshot-popup.png" alt="Canvas LoL Extension Popup Controls" width="70%" />
      <br />
      <strong>Instant Popup Controls</strong>
      <br />
      <sub>Toggle dark subpages, Champion Mastery, LoL cursor, LoL icons, card sizes, saved presets &amp; custom university domains</sub>
    </td>
  </tr>
</table>

---

## Features

Canvas LoL enhances Canvas LMS **non-destructively in place**. Every native course link, drag-and-drop card reorder, Course Options popover (Nickname, Color, Move), quick-action shortcut badge, To-Do / Recent Feedback sidebar, and Rich Content Editor continues working exactly as expected.

### Champion Gallery & Customization
- **Live 170+ Champion Roster & Full Skin Catalog** — Powered by official Riot Data Dragon and CommunityDragon endpoints with a 24-hour local cache and an offline fallback roster.
- **In-Page Champion & Skin Select** — Click the golden **Champion Select** crest on any course card to search by name, filter by role (`Fighter`, `Mage`, `Assassin`, `Marksman`, `Support`, `Tank`), preview skins live, and **Lock In**.
- **Adjustable Card Sizes** — Defaults to Canvas's exact native `262×262` footprint, with **Compact** and **Tall Portrait** layout modes available in one click.
- **Saved Champion Presets** — Snapshot your current course-to-champion lineup into named presets and swap loadouts anytime (e.g., *Fall 2026 Mains*, *Spirit Blossom Set*), or **Shuffle** / **Reset** defaults.

### League of Legends Atmosphere *(All Independently Togglable)*
- **Champion Mastery Grade Crests** — Optionally reads your active Canvas course grades via a same-origin Canvas API call and renders authentic winged **Mastery 2–7** crests right on your cards.
- **League of Legends Cursor** — Swaps your Canvas pointer to a faceted metallic bronze-gold arrowhead (default) and illuminated Hextech cyan-gold arrowhead (hover & clickable elements) while keeping a clean I-beam cursor in text inputs and editors.
- **League UI Icons** — Non-destructively replaces Canvas's Global Navigation and course card quick-action icons with League-inspired Hextech emblems, instantly reversible at any time.

### Zero-Flash Full-Canvas Dark Theme
- **Zero White Flash on Load (`document_start`)** — All four theme stylesheets and an early artwork bootstrapper run at `document_start`, keeping backgrounds, sidebars, SVG skeleton loaders, and cached champion portraits dark from frame 0.
- **Multi-Tab Subpage Coverage** — Themes Dashboard, Courses tray, Calendar, Inbox, Modules, Assignments, Quizzes, Discussions (v1 & v2), Grades, Syllabus, Pages, Files, and native Course Options popovers.
- **Reversible Contrast Guard** — Automatically fixes instructor-styled white boxes, pale tables, and near-black inline text on subpages while intentionally sparing TinyMCE Rich Content Editors, SpeedGrader, and media embeds.
- **Custom University Canvas Domains** — Works out of the box on `*.instructure.com` and lets you grant access to any custom HTTPS university domain (e.g. `canvas.university.edu`) directly from the popup.

---

## Champion Mastery Tiers

When **Champion Mastery Grades** is enabled, your active course percentage is mapped locally in your browser to League's Champion Mastery scale:

| Score Range | Mastery Crest | Gem Theme |
| :---: | :---: | :--- |
| **95% – 100%** | **M7** · Mastery 7 | Hextech Cyan (`#1CE8DC`) |
| **90% – 94.9%** | **M6** · Mastery 6 | Royal Amethyst (`#C96BFF`) |
| **85% – 89.9%** | **M5** · Mastery 5 | Crimson Ruby (`#F05464`) |
| **80% – 84.9%** | **M4** · Mastery 4 | Radiant Gold (`#F2C14E`) |
| **70% – 79.9%** | **M3** · Mastery 3 | Burnished Bronze (`#D68B49`) |
| **Below 70%** | **M2** · Mastery 2 | Steel Silver (`#8FA8C2`) |

> [!TIP]
> Prefer a cleaner gallery without grade badges? Toggle **Champion Mastery Grades** off in the extension popup at any time — no page reload needed.

---

## Installation

### Official Browser Stores (Recommended)

- **Google Chrome / Edge / Brave / Arc:** Install from the **[Chrome Web Store](https://chromewebstore.google.com/detail/minedinafnpaopagnoeonfodikdcfbbd)**
- **Mozilla Firefox:** Install from **[Firefox Add-ons (AMO)](https://addons.mozilla.org/en-US/firefox/addon/canvas-lol/)**

### Using a Custom University Domain?
`*.instructure.com` works automatically. If your school hosts Canvas on a custom domain (such as `canvas.stanford.edu` or `elearning.university.edu`):
1. Open your university's Canvas dashboard.
2. Click the **Canvas LoL** toolbar icon.
3. Click **Enable on `<your-domain>`** (or enter the domain under **Custom Canvas Domains**) and approve the browser's one-time host permission prompt.

### Install from Source (Manual Sideload)

<details>
<summary><strong>Build and load unpacked locally</strong></summary>

> **Prerequisites:** [Node.js 18+](https://nodejs.org/) (zero external npm packages required).

```bash
git clone https://github.com/oilybikechain/canvasLOL.git
cd canvasLOL
npm run build
```

#### Google Chrome / Edge / Brave / Arc
1. Navigate to `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
2. Toggle **Developer mode** ON in the top-right corner.
3. Click **Load unpacked** and select the generated `dist/chrome` folder.
4. Pin **Canvas LoL** to your toolbar and open Canvas LMS.

#### Mozilla Firefox (140+)
1. Navigate to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...** and select `dist/firefox/manifest.json`.
3. Open Canvas LMS and enjoy.

</details>

---

## Architecture

Canvas LoL is built with **100% Vanilla JavaScript & CSS**, **zero runtime dependencies**, and **zero bundler obfuscation**, targeting Manifest V3 across both Chromium and Gecko from a single shared codebase.

<details>
<summary><strong>View Project Structure & Technical Flow</strong></summary>

```text
canvasLOL/
├── assets/icons/              # Generated Hextech crest PNG icons (16, 48, 128px)
├── docs/images/               # Store banners & live headless Chrome screenshots
├── manifests/
│   └── base.manifest.json     # Shared MV3 manifest (Chrome SW & Firefox Gecko built from here)
├── scripts/
│   ├── build.mjs              # Builds dist/chrome and dist/firefox MV3 packages
│   ├── package.mjs            # Builds + creates POSIX-path store ZIP archives
│   └── generate-icons.mjs     # Pure-Node procedural PNG icon generator
├── src/
│   ├── background/
│   │   └── background.js      # Riot Data Dragon & CommunityDragon cache + dynamic domain registration
│   ├── content/
│   │   ├── early-theme.js     # document_start zero-flash attribute & cached artwork bootstrapper
│   │   ├── canvas-api.js      # Read-only same-origin Canvas grade fetcher for Mastery crests
│   │   ├── contrast-guard.js  # Reversible runtime contrast fixer for instructor-styled subpages
│   │   ├── lol-icons.js       # Non-destructive LoL SVG icon swapper for Global Nav & card actions
│   │   ├── picker.js          # In-page Champion & Skin Select modal
│   │   ├── gallery.js         # Non-destructive .ic-DashboardCard enhancer & Mastery renderer
│   │   └── content.js         # Main coordinator, MutationObserver & live popup settings sync
│   ├── popup/
│   │   ├── popup.html         # Toolbar popup UI
│   │   ├── popup.css          # Hextech popup styling
│   │   └── popup.js           # Settings, presets, custom domain permissions & patch badge
│   ├── shared/
│   │   ├── browser-api.js     # Cross-browser Chrome/Firefox promise wrapper
│   │   ├── fallback-champions.js # Offline champion fallback catalog
│   │   └── utils.js           # Deterministic hashing, Mastery math, URL & domain helpers
│   └── styles/
│       ├── early-paint.css    # Frame-0 dark shell & skeleton loader styles
│       ├── hextech-tokens.css # Design tokens, card scale variables & authentic LoL cursors
│       ├── gallery.css        # Dashboard card gallery, custom buttons, Mastery crests & picker modal
│       └── canvas-subpages.css# Comprehensive dark Hextech theme for all Canvas LMS subpages
├── tests/
│   ├── unit.test.mjs          # Node built-in test suite (utils, Mastery, icons, contrast guard, MV3 builds)
│   └── fixtures/              # Local Canvas Dashboard mock fixture
├── LICENSE                    # MIT License
└── PRIVACY.md                 # Zero-tracking Privacy Policy
```

</details>

---

## Privacy & Permissions

Canvas LoL collects **zero** telemetry, analytics, or personal data. Everything stays strictly inside your browser's local storage. Read the full [Privacy Policy](PRIVACY.md).

| Permission / Host | Why It Is Needed |
| :--- | :--- |
| `storage` | Saves your theme toggles, course-to-champion picks, saved presets, custom domain list, and a 24-hour cache of public champion metadata locally. |
| `scripting` | Dynamically registers Canvas LoL scripts & stylesheets onto custom HTTPS university Canvas domains you explicitly approve. |
| `activeTab` | Reads the current tab's hostname *only when you open the popup* to offer the one-click **Enable on `<domain>`** button. |
| `https://*.instructure.com/*` | Runs the Hextech theme and Champion Gallery on standard Canvas LMS domains. |
| `https://ddragon.leagueoflegends.com/*` & `https://raw.communitydragon.org/*` | Fetches public, unauthenticated League of Legends champion/skin JSON and artwork. Zero Canvas data is ever sent. |
| `https://*/*` *(Optional)* | Never requested automatically — prompted *only* if you explicitly add a custom school Canvas URL. |

---

## Development & Contributing

```bash
npm run build     # Build unpacked Chrome & Firefox MV3 packages into dist/
npm run package   # Build + generate store-ready ZIP archives in dist/
npm test          # Run unit, syntax, manifest limit, and package validation tests
npm run icons     # Regenerate 16px, 48px, and 128px Hextech crest PNG icons
```

Contributions, bug reports, and custom Canvas theme fixes are welcome!
- Found a subpage with low-contrast text or a broken widget on your university's Canvas theme? Open a [Bug Report](https://github.com/oilybikechain/canvasLOL/issues/new?template=bug_report.md).
- Have an idea for a new feature or quality-of-life tweak? Open a [Feature Request](https://github.com/oilybikechain/canvasLOL/issues/new?template=feature_request.md).

---

## Acknowledgments

- **[BetterCanvas](https://github.com/UseBetterCanvas/bettercanvas)** (`UseBetterCanvas/bettercanvas`) — Huge credit and appreciation to the BetterCanvas project for pioneering clean Canvas LMS customization and inspiring our zero-flash `document_start` dark-mode bootstrapper and Canvas subpage compatibility approach.
- **[Riot Games Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)** & **[CommunityDragon](https://www.communitydragon.org/)** — For providing public League of Legends champion rosters, skin catalogs, and square/tile portrait assets.

---

## License & Legal Disclaimer

Released under the **[MIT License](LICENSE)**.

*Canvas LoL* isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, League of Legends, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. This extension is an independent open-source project and is not affiliated with Instructure or Canvas LMS.
