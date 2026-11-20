(() => {
  'use strict';

  // Prevent double initialization if dynamically injected into an already-active tab
  if (window.__hextechCanvasInitialized) return;
  window.__hextechCanvasInitialized = true;

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const { api, utils, canvasApi, gallery, FALLBACK_CHAMPIONS, FALLBACK_DDRAGON_VERSION } = root;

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

  function applyThemeAttributes() {
    const html = document.documentElement;
    if (state.settings.enabled) {
      html.dataset.lolCanvasTheme = 'active';
      if (state.settings.themeSubpages) {
        html.dataset.lolSubpages = 'active';
      } else {
        delete html.dataset.lolSubpages;
      }
    } else {
      delete html.dataset.lolCanvasTheme;
      delete html.dataset.lolSubpages;
    }
  }

  async function saveCourseMapping(courseId, mapping) {
    state.courseMappings = {
      ...state.courseMappings,
      [courseId]: { champId: mapping.champId, skinNum: Number(mapping.skinNum) || 0 }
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

  async function shuffleDefaultChampions() {
    state.settings = {
      ...state.settings,
      shuffleSeed: (Number(state.settings.shuffleSeed) || 0) + 1
    };
    await api.storage.set({ settings: state.settings });
    renderNow();
  }

  function renderNow() {
    applyThemeAttributes();

    if (!state.settings.enabled) {
      gallery.teardown();
      return;
    }

    if (canvasApi.isDashboardPage()) {
      gallery.renderDashboard({
        champions: state.champions,
        version: state.version,
        settings: state.settings,
        courseMappings: state.courseMappings,
        gradesMap: state.gradesMap,
        onSaveMapping: saveCourseMapping,
        onResetMapping: resetCourseMapping,
        onShuffle: shuffleDefaultChampions
      });
    }
  }

  function scheduleRender() {
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      renderTimer = null;
      renderNow();
    }, 90);
  }

  function isOwnMutation(mutation) {
    const target = mutation.target;
    if (target instanceof Element && target.closest('[data-lol-canvas]')) return true;

    const nodes = [...mutation.addedNodes, ...mutation.removedNodes];
    if (nodes.length > 0 && nodes.every((n) => n instanceof Element && n.hasAttribute('data-lol-canvas'))) {
      return true;
    }
    return false;
  }

  function startObserver() {
    if (observer) return;
    const watchRoot = document.getElementById('content') || document.body;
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
      state.settings = {
        ...utils.DEFAULT_SETTINGS,
        ...(stored?.settings || {})
      };
      state.courseMappings = stored?.courseMappings || {};
    } catch {
      // Retain defaults when running in standalone mock harnesses without extension storage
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
    if (state.gradesFetched || !canvasApi.isDashboardPage()) return;
    state.gradesFetched = true;
    state.gradesMap = await canvasApi.fetchCourseGrades();
  }

  async function init() {
    if (!canvasApi.isCanvasPage()) return;

    await loadStorageState();
    applyThemeAttributes();

    if (state.settings.enabled) {
      // Render immediately with cached/fallback roster so there's zero flash,
      // then re-render once full Data Dragon roster & grades resolve.
      renderNow();
      startObserver();

      await Promise.all([loadChampionRoster(), loadGradesIfNeeded()]);
      renderNow();
    } else {
      startObserver();
    }
  }

  // React to instant settings/mapping updates from the Popup or other tabs
  if (api?.storage?.onChanged) {
    api.storage.onChanged.addListener(async (changes, area) => {
      if (area !== 'local') return;
      if (changes.settings) {
        state.settings = {
          ...utils.DEFAULT_SETTINGS,
          ...(changes.settings.newValue || {})
        };
      }
      if (changes.courseMappings) {
        state.courseMappings = changes.courseMappings.newValue || {};
      }
      if (state.settings.enabled && state.champions === FALLBACK_CHAMPIONS) {
        await loadChampionRoster();
      }
      if (state.settings.enabled) {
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

  // Expose hook for local test harness inspection
  root.controller = {
    init,
    renderNow,
    teardown: () => gallery.teardown(),
    getState: () => state
  };

  init();
})();
