# Privacy Policy — Hextech Canvas

**Last Updated:** November 2026

**Hextech Canvas — LoL Champion Gallery** ("the Extension") is committed to protecting your privacy. This policy explains what data the Extension accesses and how it is handled.

## 1. No Personal Data Collection or External Tracking
- Hextech Canvas **does not collect, sell, transmit, or share** any personal information, browsing history, academic records, or analytics with the developer or any third-party servers.
- The Extension contains **zero** analytics trackers, telemetry scripts, advertisements, or external user accounts.

## 2. Local Browser Storage Only
All user preferences and customizations are stored strictly **locally on your device** via `chrome.storage.local` / `browser.storage.local` (and a minimal theme flag in same-origin `localStorage` to prevent bright-white flashes on page load):
- Theme & feature toggles (enabled state, subpage theming, card size, Champion Mastery grades toggle, LoL cursor toggle, LoL icons toggle)
- Your chosen Champion & Skin assignments per course ID
- Your saved custom Champion Presets
- Custom university Canvas domains you explicitly authorize
- Cached public League of Legends champion & skin metadata (24-hour TTL)

## 3. Read-Only Same-Origin Canvas API Access
When the optional **Champion Mastery Grades** feature is enabled, the Extension sends a single read-only, same-origin `GET` request to your Canvas LMS instance (`/api/v1/users/self/courses?include[]=total_scores&enrollment_state[]=active`) using your existing browser session solely to display local Mastery badges (M2–M7) on your course cards. Course grades **never leave your browser** and are never written to external servers.

## 4. Public Static Asset Requests
To display League of Legends champion portraits and skin artwork without bloating the extension package, the Extension fetches public, unauthenticated JSON catalogs and images from:
- `https://ddragon.leagueoflegends.com` (Riot Games Data Dragon CDN)
- `https://raw.communitydragon.org` (CommunityDragon public game asset mirror)

No Canvas data, course names, or user identifiers are included in these requests.

## 5. Contact
If you have questions about this privacy policy or how Hextech Canvas handles local storage, please open an issue on [GitHub Issues](https://github.com/oilybikechain/canvasLOL/issues).
