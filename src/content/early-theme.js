/* Hextech Canvas — Synchronous Early Theme & Cached Artwork Bootstrap (document_start)
 * 1) Sets root theme attributes synchronously before first paint (zero white flash).
 * 2) Attaches a lightweight MutationObserver on documentElement using cached
 *    courseId -> artwork URLs so champion portraits paint the exact instant React
 *    mounts .ic-DashboardCard nodes (no white photo flash).
 */
(() => {
  'use strict';

  const STATE_KEY = '__hextech_canvas_state';
  const ART_KEY = '__hextech_canvas_art';

  let state = null;
  let artCache = null;

  try {
    const rawState = window.localStorage.getItem(STATE_KEY);
    if (rawState) {
      state = JSON.parse(rawState);
    } else if (/\.instructure\.com$/i.test(window.location.hostname)) {
      state = { enabled: true, themeSubpages: true, cardSize: 'canvas' };
    }

    const rawArt = window.localStorage.getItem(ART_KEY);
    if (rawArt) {
      artCache = JSON.parse(rawArt);
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }

  if (!state || !state.enabled) return;

  const html = document.documentElement;
  html.dataset.lolCanvasTheme = 'active';
  html.dataset.lolCardSize = state.cardSize || 'canvas';
  if (state.themeSubpages !== false) {
    html.dataset.lolSubpages = 'active';
  }

  if (!artCache || typeof artCache !== 'object') return;

  function applyCachedArtToCard(card) {
    if (!(card instanceof Element)) return;
    if (card.style.getPropertyValue('--lol-champ-art')) return;
    const link = card.querySelector('.ic-DashboardCard__link');
    const href = link?.getAttribute('href') || '';
    const match = href.match(/\/courses\/(\d+)/);
    if (!match) return;
    const entry = artCache[match[1]];
    if (!entry) return;
    if (entry.primary) {
      card.style.setProperty('--lol-champ-art', `url("${entry.primary}")`);
    }
    if (entry.fallback) {
      card.style.setProperty('--lol-champ-fallback', `url("${entry.fallback}")`);
    }
  }

  function scanNode(node) {
    if (!(node instanceof Element)) return;
    if (node.classList.contains('ic-DashboardCard')) {
      applyCachedArtToCard(node);
    } else if (node.querySelectorAll) {
      const cards = node.querySelectorAll('.ic-DashboardCard');
      for (const c of cards) applyCachedArtToCard(c);
    }
  }

  try {
    const earlyObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const added of m.addedNodes) {
          scanNode(added);
        }
      }
    });
    earlyObserver.observe(html, { childList: true, subtree: true });
    window.__hextechEarlyObserver = earlyObserver;
  } catch {
    // Safe fallback if observer cannot attach
  }
})();
