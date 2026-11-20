# Hextech Canvas — League of Legends Champion Gallery for Canvas LMS

A sleek, lightweight, cross-browser **Chrome & Firefox (Manifest V3)** extension that turns your Canvas LMS Dashboard into a **League of Legends Champion Gallery** with a comprehensive, zero-flash dark Hextech theme across every Canvas tab — without losing any native Canvas functionality.

## Key Features
- **Zero Lost Functionality**: Enhances Canvas's `.ic-DashboardCard` nodes non-destructively in place. Native course links, drag-and-drop card reordering, 3-dot course option menus, quick-action shortcuts with unread badges, To-Do/Coming Up sidebars, and Rich Content Editors remain 100% intact.
- **Zero White Flash on Page Load (`document_start`)**: All theme stylesheets and an early `MutationObserver` run at `document_start`, darkening backgrounds, sidebars, SVG loading skeletons, and cached champion card artwork before the first frame paints.
- **Full-Canvas Multi-Tab Dark Theme + Reversible Contrast Guard**: Covers Dashboard, Courses tray, Calendar, Inbox, Modules, Assignments, Quizzes, Discussions (v1 & v2), Grades, Syllabus, Pages, Files, and Outcomes — backed by a safe runtime Contrast Guard that upgrades leftover white containers and near-black inline text and reverts cleanly when toggled OFF.
- **Native Canvas Card Proportions (`262×262`)**: Matches Canvas's exact card footprint by default with face-centered square champion artwork and bold, prominent **Course Names** — plus optional **Compact** and **Tall Portrait** sizes in the popup.
- **Clean Champion & Skin Picker**: Click the top-right artwork icon on any card to choose any League of Legends champion and full-bleed skin (live via Riot Data Dragon & CommunityDragon).
- **Saved Champion Presets & Custom Canvas Domains**: Save/load custom course→champion presets and enable any custom HTTPS university Canvas domain directly from the popup.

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
4. Click **Load unpacked** and select `dist/chrome` (or click **Reload** if updating).

### Mozilla Firefox (128+)
1. Run `npm run build`.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `dist/firefox/manifest.json` (or click **Reload** if updating).
