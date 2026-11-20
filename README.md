<p align="center">
  <img src="docs/images/banner-marquee.png" alt="Hextech Canvas — LoL Champion Gallery for Canvas LMS" width="100%" />
</p>

<h1 align="center">Hextech Canvas — LoL Champion Gallery for Canvas LMS</h1>

<p align="center">
  <strong>Turn your Canvas LMS screen into a sleek League of Legends Champion Gallery without losing a single native Canvas feature.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Chrome_Web_Store-Coming_Soon-14d9ca?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Chrome Web Store — Coming Soon" />
  <img src="https://img.shields.io/badge/Firefox_Add--ons-Coming_Soon-d4aa52?style=for-the-badge&logo=firefox&logoColor=white" alt="Firefox Add-ons — Coming Soon" />
  <img src="https://img.shields.io/badge/Manifest-V3-0d1828?style=for-the-badge" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Privacy-100%25_Local-1bd49b?style=for-the-badge" alt="100% Local Privacy" />
</p>

> **Store Release Status:** **Coming soon to the Chrome Web Store and Firefox Add-ons (AMO)!** While store submissions are being reviewed, you can install the extension locally in under 60 seconds using the instructions below.

---

## Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/screenshot-dashboard.png" alt="Hextech Canvas Dashboard Champion Gallery" />
      <br />
      <sub><strong>Dashboard Champion Gallery</strong> — Native 262×262 cards, prominent course titles, M2–M7 Mastery crests &amp; dark To-Do sidebar</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/screenshot-picker.png" alt="Champion & Skin Select Modal" />
      <br />
      <sub><strong>Champion &amp; Skin Select</strong> — Search all 170+ live champions, filter by role, preview skins live &amp; Lock In</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/images/screenshot-popup.png" alt="Hextech Canvas Extension Popup Controls" width="68%" />
      <br />
      <sub><strong>Popup Controls</strong> — Instant toggles for Dark Subpages, Champion Mastery, LoL Cursor, LoL Icons, Card Sizes, Saved Presets &amp; Custom Domains</sub>
    </td>
  </tr>
</table>

---

## Features

- **Zero Lost Canvas Functionality**: Non-destructively enhances `.ic-DashboardCard` nodes in place. Native course links, drag-and-drop card reordering, Course Options (Nickname, Color, Move), quick-action shortcuts with unread badges, To-Do / Coming Up / Recent Feedback sidebars, and Rich Content Editors remain 100% intact.
- **Zero White Flash on Page Load (`document_start`)**: All theme stylesheets and an early artwork bootstrapper run at `document_start`, keeping backgrounds, sidebars, SVG skeleton loaders, and cached course cards dark from frame 0.
- **Full-Canvas Dark Hextech Theme + Contrast Guard**: Styles Dashboard, Courses tray, Calendar, Inbox, Modules, Assignments, Quizzes, Discussions (v1 & v2), Grades, Syllabus, Pages, Files, and Course Options popovers — backed by a reversible runtime Contrast Guard that cleans up leftover light boxes and dark inline text while preserving TinyMCE editors and SpeedGrader.
- **Champion & Skin Select**: Click the **Champion Select** crest on any course card to browse the live League of Legends roster and skins via Riot Data Dragon & CommunityDragon.
- **Togglable Champion Mastery Grades**: Maps your active Canvas course grades to League **Champion Mastery 2–7** winged crest badges (cyan `M7`, purple `M6`, crimson `M5`, gold `M4`, bronze `M3`, silver `M2`) — computed 100% locally in your browser.
- **Togglable League of Legends Cursor**: Replaces your mouse pointer on Canvas with League's faceted metallic bronze-gold arrowhead (default) and illuminated Hextech cyan-gold arrowhead (hover/links).
- **Togglable League UI Icons**: Non-destructively replaces Global Nav and course quick-action shortcut icons with crisp League-inspired Hextech emblems.
- **Adjustable Card Sizes & Saved Presets**: Defaults to Canvas's exact `262×262` footprint, with **Compact** and **Tall Portrait** options plus **Saved Champion Presets**.
- **Custom University Canvas Domains**: Works automatically on `*.instructure.com` and lets you authorize any custom HTTPS school Canvas domain (e.g., `canvas.university.edu`) right from the popup.

---

## Install Now (Pre-Store Release)

Requires **Node.js 18+** (zero external npm dependencies).

```bash
# 1. Clone the repo and build both Chrome & Firefox MV3 packages
npm run build
```

### Google Chrome / Edge / Brave
1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select `dist/chrome`.

### Mozilla Firefox (128+)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...** and select `dist/firefox/manifest.json`.

---

## Build, Package & Test

```bash
npm run build    # Build unpacked Chrome & Firefox MV3 folders in dist/
npm run package  # Build + create store-ready ZIP archives in dist/
npm test         # Run unit, syntax, and manifest validation tests
```

## Publishing & Privacy
- Ready to submit to the stores? Follow the step-by-step **[Store Publishing Guide](docs/PUBLISHING_GUIDE.md)** (covers both **Chrome Web Store** and **Firefox Add-ons**, including ready-to-paste copy and permission justifications).
- Read our zero-tracking **[Privacy Policy](PRIVACY.md)**.

---

## Legal Disclaimer

*Hextech Canvas* isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, League of Legends, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. This extension is an independent community project and is not affiliated with Instructure or Canvas LMS.
