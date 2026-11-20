(() => {
  'use strict';

  if (window.__hextechCanvasInitialized) return;
  window.__hextechCanvasInitialized = true;

  if (window.__hextechEarlyObserver) {
    try {
      window.__hextechEarlyObserver.disconnect();
    } catch {
      // ignore
    }
    delete window.__hextechEarlyObserver;
  }

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const { api, utils, canvasApi, contrastGuard, lolIcons, gallery, FALLBACK_CHAMPIONS, FALLBACK_DDRAGON_VERSION } = root;

  const EARLY_STATE_KEY = '__hextech_canvas_state';
  const EARLY_ART_KEY = '__hextech_canvas_art';

  let state = {
    settings: { ...utils.DEFAULT_SETTINGS },
    courseMappings: {},
    champions: FALLBACK_CHAMPIONS,
    version: FALLBACK_DDRAGON_VERSION,
    gradesMap: new Map(),
    gradesFetched: false
  };

  let observer = null;
  let renderTimer = null;
  let contrastTimer = null;

  function syncEarlyPaintHint() {
    try {
      window.localStorage.setItem(
        EARLY_STATE_KEY,
        JSON.stringify({
          enabled: Boolean(state.settings.enabled),
          themeSubpages: Boolean(state.settings.themeSubpages),
          lolCursor: Boolean(state.settings.lolCursor),
          cardSize: state.settings.cardSize || 'canvas'
        })
      );
    } catch {
      // Ignore storage errors in restricted frames
    }
  }

  function syncEarlyArtCache(artCache) {
    if (!artCache || Object.keys(artCache).length === 0) return;
    try {
      window.localStorage.setItem(EARLY_ART_KEY, JSON.stringify(artCache));
    } catch {
      // Ignore storage quota errors
    }
  }

  function applyThemeAttributes() {
    const html = document.documentElement;
    if (state.settings.enabled) {
      html.dataset.lolCanvasTheme = 'active';
      html.dataset.lolCardSize = state.settings.cardSize || 'canvas';
      if (state.settings.themeSubpages) {
        html.dataset.lolSubpages = 'active';
      } else {
        delete html.dataset.lolSubpages;
      }
      if (state.settings.lolCursor) {
        html.dataset.lolCursor = 'active';
      } else {
        delete html.dataset.lolCursor;
      }
    } else {
      delete html.dataset.lolCanvasTheme;
      delete html.dataset.lolSubpages;
      delete html.dataset.lolCursor;
      delete html.dataset.lolCardSize;
    }
    syncEarlyPaintHint();
  }

  async function saveCourseMapping(courseId, mapping) {
    state.courseMappings = {
      ...state.courseMappings,
      [courseId]: {
        champId: mapping.champId,
        champKey: mapping.champKey || '',
        skinNum: Number(mapping.skinNum) || 0,
        skinId: mapping.skinId ?? null,
        skinName: mapping.skinName || 'Default',
        tileUrl: mapping.tileUrl || '',
        artUrl: mapping.artUrl || '',
        splashUrl: mapping.splashUrl || ''
      }
    };
    await api.storage.set({ courseMappings: state.courseMappings });
    renderNow();
  }

  async function resetCourseMapping(courseId) {
    const next = { ...state.courseMappings };
    delete next[courseId];
    state.courseMappings = next;
    await api.storage.set({ courseMappings: next });
    renderNow();
  }

  function scheduleContrastGuard(delay = 220) {
    if (!contrastGuard) return;
    if (contrastTimer) clearTimeout(contrastTimer);
    if (!state.settings.enabled || !state.settings.themeSubpages) {
      contrastGuard.revert();
      return;
    }
    contrastTimer = setTimeout(() => {
      contrastTimer = null;
      if (state.settings.enabled && state.settings.themeSubpages) {
        contrastGuard.apply();
      }
    }, delay);
  }

  function renderNow() {
    applyThemeAttributes();

    if (!state.settings.enabled) {
      gallery.teardown();
      lolIcons?.revert();
      contrastGuard?.revert();
      return;
    }

    if (canvasApi.isDashboardPage()) {
      const artCache = gallery.renderDashboard({
        champions: state.champions,
        version: state.version,
        settings: state.settings,
        courseMappings: state.courseMappings,
        gradesMap: state.gradesMap,
        onSaveMapping: saveCourseMapping,
        onResetMapping: resetCourseMapping
      });
      syncEarlyArtCache(artCache);
    }

    if (state.settings.lolIcons) {
      lolIcons?.apply();
    } else {
      lolIcons?.revert();
    }

    scheduleContrastGuard(180);
  }

  function scheduleRender() {
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      renderTimer = null;
      renderNow();
    }, 80);
  }

  function isOwnMutation(mutation) {
    const target = mutation.target;
    if (target instanceof Element && target.closest('[data-lol-canvas]')) return true;

    const nodes = [...mutation.addedNodes, ...mutation.removedNodes];
    if (
      nodes.length > 0 &&
      nodes.every(
        (n) =>
          n instanceof Element &&
          (n.hasAttribute('data-lol-canvas') || n.hasAttribute('data-lol-orig-text-wrap'))
      )
    ) {
      return true;
    }
    return false;
  }

  function startObserver() {
    if (observer) return;
    const watchRoot = document.body || document.documentElement;
    if (!watchRoot) return;

    observer = new MutationObserver((mutations) => {
      if (!state.settings.enabled) return;
      for (const m of mutations) {
        if (isOwnMutation(m)) continue;
        if (m.type === 'childList') {
          scheduleRender();
          return;
        }
      }
    });

    observer.observe(watchRoot, { childList: true, subtree: true });
  }

  async function loadStorageState() {
    try {
      const stored = await api.storage.get(['settings', 'courseMappings']);
      const rawSettings = stored?.settings || {};
      const cardSize = utils.CARD_SIZES.includes(rawSettings.cardSize) ? rawSettings.cardSize : 'canvas';
      state.settings = {
        ...utils.DEFAULT_SETTINGS,
        ...rawSettings,
        cardSize
      };
      state.courseMappings = stored?.courseMappings || {};
    } catch {
      // Retain defaults in standalone mock harnesses
    }
  }

  async function loadChampionRoster() {
    try {
      if (api?.runtime?.sendMessage) {
        const res = await api.runtime.sendMessage({ type: 'GET_CHAMPIONS' });
        if (res?.ok && Array.isArray(res.champions) && res.champions.length > 0) {
          state.champions = res.champions;
          state.version = res.version || FALLBACK_DDRAGON_VERSION;
          return;
        }
      }
    } catch {
      // Fallback already populated
    }
  }

  async function loadGradesIfNeeded() {
    if (state.gradesFetched || !state.settings.showMasteryGrades || !canvasApi.isDashboardPage()) {
      return;
    }
    state.gradesFetched = true;
    state.gradesMap = await canvasApi.fetchCourseGrades();
  }

  async function init() {
    if (!canvasApi.isCanvasPage()) {
      delete document.documentElement.dataset.lolCanvasTheme;
      delete document.documentElement.dataset.lolSubpages;
      delete document.documentElement.dataset.lolCursor;
      delete document.documentElement.dataset.lolCardSize;
      return;
    }

    await loadStorageState();
    applyThemeAttributes();

    if (state.settings.enabled) {
      renderNow();
      startObserver();

      await Promise.all([loadChampionRoster(), loadGradesIfNeeded()]);
      renderNow();
      scheduleContrastGuard(1200);
    } else {
      gallery.teardown();
      lolIcons?.revert();
      contrastGuard?.revert();
      startObserver();
    }
  }

  if (api?.storage?.onChanged) {
    api.storage.onChanged.addListener(async (changes, area) => {
      if (area !== 'local') return;
      if (changes.settings) {
        const rawSettings = changes.settings.newValue || {};
        const cardSize = utils.CARD_SIZES.includes(rawSettings.cardSize) ? rawSettings.cardSize : 'canvas';
        state.settings = {
          ...utils.DEFAULT_SETTINGS,
          ...rawSettings,
          cardSize
        };
      }
      if (changes.courseMappings) {
        state.courseMappings = changes.courseMappings.newValue || {};
      }
      if (state.settings.enabled && state.champions === FALLBACK_CHAMPIONS) {
        await loadChampionRoster();
      }
      if (state.settings.enabled && state.settings.showMasteryGrades) {
        await loadGradesIfNeeded();
      }
      renderNow();
    });
  }

  if (api?.runtime?.onMessage) {
    api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === 'PING_HEXTECH_CANVAS') {
        sendResponse({ ok: true, isCanvas: canvasApi.isCanvasPage(), enabled: state.settings.enabled });
        return false;
      }
      return false;
    });
  }

  root.controller = {
    init,
    renderNow,
    teardown: () => {
      gallery.teardown();
      lolIcons?.revert();
      contrastGuard?.revert();
    },
    getState: () => state
  };

  init();
})();
