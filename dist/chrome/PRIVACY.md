# Mikuvas privacy

Mikuvas has no analytics, advertising, accounts or external artwork downloads.

Settings, uploaded images, favourites, course artwork choices and saved arrangements are saved in the browser's local extension storage. Images are resized and compressed locally before saving. They are not uploaded to Canvas or any external service and do not use browser sync. The Canvas page can see artwork displayed on it; browser-local storage does not make content rendered on a website secret from that website.

Only enabled/theme/card-size flags are cached in the Canvas site's localStorage to apply the dark shell early. Personal image data and the image library are not written to Canvas localStorage. Course artwork choices include the Canvas site's origin and course number.

If course grades are enabled, the extension requests course scores from the current Canvas site using the existing signed-in session. Scores are kept in memory for badges and are not sent elsewhere. Disable Course Grades in the popup to stop requests on future page loads.

## Permissions

- `storage`: local settings, image library, favourites, course choices and presets.
- `scripting`: apply the theme to university domains the user enables.
- `activeTab`: identify the current university address when opening the popup.
- `https://*.instructure.com/*`: standard Canvas domains.
- Optional HTTPS host access: requested only when the user adds a custom Canvas domain.

The packaged original Miku illustration loads from the extension. Source and license links open their respective websites only when clicked. Personal uploads are decoded and re-encoded locally as static WebP, JPEG or PNG data.

Delete uploaded images through Outfit Select. Reset clears course assignments while keeping the image library. Removing the extension removes its extension storage; it may leave harmless theme flags in Canvas localStorage.
