# Mikuvas

Your Canvas. Your Miku.

A Hatsune Miku themed Canvas LMS extension with builds for Chromium browsers and Firefox. Desktop installation instructions cover Chrome, Edge, Firefox, Opera / Opera GX, Brave and Vivaldi. Based on [Canvas LoL by oilybikechain](https://github.com/oilybikechain/canvasLOL), with the original MIT copyright notice retained in [LICENSE](LICENSE).

## Try it locally

Requires Node.js 18 or newer. No npm dependencies to install.

```sh
npm run build
```

1. Open your browser's Extensions page using the table below.
2. Turn on **Developer mode**, choose **Load unpacked**, and select this project's `dist/chrome` folder.
3. Open your Canvas dashboard. For a custom university address, open the Mikuvas toolbar popup and enable that domain.
4. Click the **picture button** at the top right of any course card to open **Outfit Select**.
5. Select Original Miku or upload a PNG, JPEG or WebP. Drag the preview, adjust zoom/position, then choose **Save for this course**.

Firefox 140+: open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.

## Personal official Miku collection

The developer's local workspace has a **personal, noncommercial collection of 15 images**: Original Miku, V3 (3), V4X (3), V4 Chinese (2), NT (4), Super Pack ensemble (1) and V6 (1). **Those additional artwork files and their local catalog are not included in a GitHub checkout or public release ZIP.** They come from Crypton's official product artwork packages; alternate poses and chibi illustrations are included where provided. Super Pack is labelled an ensemble because the supplied image also includes other Piapro characters.

```sh
npm run build:personal
```

In your browser's Extensions page, disable the regular Mikuvas extension and **Load unpacked** from **`dist/personal/chrome`**. Firefox uses **`dist/personal/firefox/manifest.json`**. This is a separate extension installation; existing saved settings and personal uploads are not automatically transferred.

In **Outfit Select**, use **Miku version** to filter the collection. Built-in choices can be favourited, cropped, given a backdrop, and saved to courses. Each shows the official source and artwork credits. To organise your own uploads, select a version before uploading.

**Not all types have installed images.** Append's official download page was under maintenance when checked. Snow Miku, Sakura Miku, Magical Mirai and Racing Miku have categories and official discovery links, but their event/collaboration images are not bundled without verified terms. Uploading an image into a category does not establish redistribution rights.

The local images and personal build are ignored by Git (`.mikuvas-local/` and `dist/personal/`). Do not publish those folders. The standard `npm run build` and `npm run package` commands continue to produce the public collection with the verified CC-licensed original image only. No private artwork enters the release ZIPs.

Why separate them? [Crypton's product-image guidelines, section E](https://piapro.jp/license/character_guideline) allow certain credited, noncommercial personal uses but restrict distributing product-image files to an unspecified public audience. This project does not assert public redistribution permission for these newer images. See [ARTWORK.md](ARTWORK.md).

## Browsers and installation

These instructions are for **desktop browsers**. All Chromium browsers below use the same `dist/chrome` build: open the Extensions page, enable **Developer mode**, choose **Load unpacked** (or **Load unpacked extension**), then select that folder. Extract a downloaded ZIP first; select the folder containing `manifest.json`.

| Browser | Extensions / debugging page | Build and installation |
| --- | --- | --- |
| Google Chrome | `chrome://extensions` | Load unpacked: `dist/chrome` |
| Microsoft Edge | `edge://extensions` | Load unpacked: `dist/chrome` |
| Mozilla Firefox 140+ | `about:debugging#/runtime/this-firefox` | Load Temporary Add-on: `dist/firefox/manifest.json` |
| Opera / Opera GX | `opera://extensions` | Load unpacked extension: `dist/chrome` |
| Brave | `brave://extensions` | Load unpacked: `dist/chrome` |
| Vivaldi | `vivaldi://extensions` | Load unpacked: `dist/chrome` |
| Safari | — | Not supported by these builds; requires a separate Safari extension port. |

**Verification:** the user manually tested Mikuvas in **Vivaldi on their real university Canvas account** and reported that it works on **2026-12-03**. The unpacked Chromium extension has also passed automated browser checks in Microsoft Edge. Chrome, Opera / Opera GX and Brave are expected to work with the Chromium build, but have not been individually tested. The Firefox build is generated and validated; Firefox still needs a live browser check. Firefox temporary add-ons must be loaded again after restarting the browser.

After installation, pin or show the **Mikuvas** toolbar button. Enable your custom university domain in its popup if needed. After rebuilding, reload the extension on the Extensions page and refresh Canvas. Disable Canvas LoL on the same site while using Mikuvas so their themes do not overlap.

Official loading instructions: [Chrome](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked), [Edge](https://learn.microsoft.com/microsoft-edge/extensions-chromium/getting-started/extension-sideloading), [Opera](https://help.opera.com/en/extensions/testing/), [Vivaldi](https://help.vivaldi.com/desktop/appearance-customization/extensions/).

## Image features

- Public builds include one credited original Miku illustration; the local personal build includes the additional official collection described above. The extension makes no external artwork requests at runtime.
- Version categories cover Original/V2, Append, V3, V4X, V4 Chinese, NT, Super Pack, V6, Snow Miku, Sakura Miku, Magical Mirai, Racing Miku and custom artwork. Categories with no installed images provide an official discovery link and a local upload option.
- Personal image uploads stored in this browser's extension storage. They are not uploaded to Canvas, a server, or browser sync.
- Preview with drag, zoom and accessible position sliders. Each course keeps its own crop; the image file is not edited.
- Per-course **Aurora** (teal/lilac), **Sakura** (pink/peach), or **Original** backgrounds, with visible swatches below the preview. Your chosen background stays selected while browsing pictures. Built-in artwork defaults to Aurora; personal uploads default to Original to preserve their colours. Previously saved choices are retained. Colour backdrops blend into white areas and may tint the artwork; transparent uploads show the backdrop through their transparent areas.
- Choosing a picture keeps the image list's scroll position and focus. Crop adjustments are remembered for each picture while the picker remains open; choose **Save for this course** to persist them.
- Favourites filter. **Shuffle** uses favourites when any are selected and otherwise uses the whole library. Manual course choices stay pinned; **Use automatic artwork** unpins a course.
- Search and delete personal images. Deleting an image removes references from course choices and saved presets, returning affected courses to automatic artwork.
- Up to 30 uploads, 10 MB per input file, with a compressed local library budget of about 7 MB. Large uploads are resized to at most 1600 pixels per side. PNG, JPEG and WebP only; SVG and animation imports are not supported.
- Course choices are scoped to the Canvas site as well as the course number.
- Saved artwork arrangements, three card sizes, reversible dark mode, custom university domains and optional course grades.

Original Miku's artwork credit, source, noncommercial terms and license link appear in Outfit Select and the popup. Uploaded images are labelled personal uploads. Upload images you have permission to use; uploading does not grant redistribution rights.

## Develop in VS Code

Open this folder in VS Code. **Terminal → Run Build Task** (`Ctrl+Shift+B`) builds the extension. Rebuild after an edit, then reload the extension on the browser's Extensions page and refresh Canvas.

```sh
npm test          # Library, crop, storage, permission and build checks
npm run build    # Fresh Chromium and Firefox unpacked builds
npm run build:personal # Private official collection; requires local artwork files
npm run package  # Installable build folders plus Mikuvas ZIP packages
npm run icons    # Regenerate the original geometric M mark
```

`tests/fixtures/mock-canvas-dashboard.html` is an offline development dashboard with mock browser storage, useful without a Canvas login. Its uploads persist only in its mock storage for testing.

Optional: `node tests/browser-smoke.mjs` runs a real unpacked Chromium extension check using Playwright and an installed Edge browser. Install Playwright separately or set `PLAYWRIGHT_MODULE` to an existing installation; set `BROWSER_PATH` to use another compatible browser executable. Screenshots and temporary test profiles are written to the ignored `test-results/` folder. This verifies the Chromium build; Vivaldi has separately passed the user's real-Canvas check. Firefox still needs a manual check before claiming live Firefox verification.

## Acknowledgments

- **[Crypton Future Media / Piapro](https://piapro.net/intl/en_for_creators.html)** — Hatsune Miku and the official original illustration bundled with Mikuvas. **Illustration: KEI.** Hatsune Miku © Crypton Future Media, Inc. 2007. Licensed under [Creative Commons Attribution-NonCommercial 3.0 Unported](https://creativecommons.org/licenses/by-nc/3.0/). The image is displayed with a crop, a course-title overlay and an optional colour backdrop. See [ARTWORK.md](ARTWORK.md) for the exact source file and modification details.
- **[Canvas LoL by oilybikechain](https://github.com/oilybikechain/canvasLOL)** — The original extension this project was forked from, including the Canvas integration and initial theme foundation. Its MIT copyright notice is preserved in [LICENSE](LICENSE).
- **[BetterCanvas](https://github.com/UseBetterCanvas/bettercanvas)** — Credited by Canvas LoL for inspiring its early dark-theme setup and Canvas page compatibility approach, which Mikuvas inherits through that project.

Public release builds contain **one verified CC-licensed official Miku illustration**. The personal local build additionally credits iXima / Zain (V3 product-page credits), iXima (V4X and Super Pack), iXima / Rella with CFM design credits (NT), 豆の素 (V4 Chinese), and LAM (V6). Each image links to its specific official product source. Personal uploads remain separate from both built-in collections.

## License and unofficial-project disclaimer

Code remains MIT. Artwork is licensed separately: see [ARTWORK.md](ARTWORK.md). The bundled Miku illustration is **CC BY-NC 3.0**, not MIT. This distribution is intended for noncommercial use.

Mikuvas is an independent, unofficial fan project. It is not endorsed by, sponsored by or affiliated with Crypton Future Media, SEGA or Instructure. Hatsune Miku and the bundled character illustration belong to Crypton Future Media; illustration credit remains with KEI. Canvas LMS and other names belong to their respective owners. Credits identify the creators and sources; the linked licenses establish the applicable reuse terms.

This development version has no Mikuvas store listing yet. The original Canvas LoL store links install the original extension, not this fork. See [PRIVACY.md](PRIVACY.md) for local storage and permissions.
