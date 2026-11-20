# Hextech Canvas — League of Legends Champion Gallery for Canvas LMS

A lightweight, cross-browser **Chrome & Firefox (Manifest V3)** extension that transforms your Canvas LMS Dashboard into a **League of Legends Champion Collection Gallery** and applies a cohesive **Hextech dark-gold theme** across all Canvas pages — without losing any native Canvas functionality or information.

## Key Features
- **Zero Lost Functionality**: Enhances Canvas's `.ic-DashboardCard` elements non-destructively in place. Native course links, drag-and-drop card reordering, 3-dot course option menus (color, nickname, move), quick-action shortcuts with unread badges, To-Do/Coming Up sidebars, and Rich Content Editors remain 100% intact.
- **Live Riot Data Dragon Integration**: Automatically fetches the latest League of Legends champion roster, loading-screen portraits, square icons, and full skin catalogs with 24-hour local caching and an offline fallback roster.
- **Custom Champion & Skin Picker**: Click the crest button on any course card to search all champions, filter by role, preview skins live, and lock in your pick.
- **Mastery & Grade Rank Crests**: Reads your active course grades via Canvas's same-origin API (nothing leaves your browser) to theme card borders and Mastery badges from Silver through Challenger, falling back cleanly to classic Mastery Gold when grades are hidden.
- **LoL Client Gallery Filter & Search Bar**: Filter courses live by course title, code, champion name, role (`Fighter`, `Mage`, `Assassin`, `Marksman`, `Support`, `Tank`), or academic term — plus a one-click **Shuffle Defaults** button.
- **Full-Canvas Hextech Theme & Instant Toggle**: Themes Global Navigation, Course Navigation, Modules, Assignments, Discussions, and Grades — toggleable ON/OFF instantaneously from the extension popup.
- **Custom University Canvas Domains**: Works automatically on `*.instructure.com` and lets you add custom Canvas URLs (e.g., `canvas.university.edu`) right from the popup.

## Build & Test

Requires **Node.js 18+**. Zero external npm dependencies are needed.

```bash
# Build both Chrome and Firefox MV3 packages into dist/
npm run build

# Run unit tests and manifest/package validation
npm test
```

## Installing Locally

### Google Chrome / Edge / Brave
1. Run `npm run build`.
2. Open `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select `dist/chrome`.

### Mozilla Firefox (128+)
1. Run `npm run build`.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `dist/firefox/manifest.json`.
