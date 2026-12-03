(() => {
  'use strict';
  if (window.__mikuvasInitialized) return;
  window.__mikuvasInitialized = true;
  const root = globalThis.Mikuvas;
  const { api, utils, imageLibrary, canvasApi, contrastGuard, gallery } = root;
  let state = { settings:{ ...utils.DEFAULT_SETTINGS }, courseMappings:{}, images:imageLibrary.builtins, favouriteIds:[], gradesMap:new Map() };
  let renderTimer; let contrastTimer; let gradesRequested = false;
  const courseKey = id => `${window.location.origin}::${id}`;
  function applyTheme() {
    const html = document.documentElement;
    for (const key of ['lolCanvasTheme','lolSubpages','lolCardSize','lolCursor']) delete html.dataset[key];
    if (state.settings.enabled) {
      html.dataset.lolCanvasTheme = 'active'; html.dataset.lolCardSize = state.settings.cardSize;
      if (state.settings.themeSubpages) html.dataset.lolSubpages = 'active';
    }
    try { localStorage.setItem('__mikuvas_state', JSON.stringify({ enabled:state.settings.enabled, themeSubpages:state.settings.themeSubpages, cardSize:state.settings.cardSize })); } catch { /* Restricted frames. */ }
  }
  async function saveMapping(id, mapping) {
    await imageLibrary.mutate('SAVE_MAPPING', { courseKey:courseKey(id), mapping });
    const stored = await api.storage.get(['courseMappings']); state.courseMappings = stored.courseMappings || {}; renderNow();
  }
  async function resetMapping(id) {
    await imageLibrary.mutate('RESET_MAPPING', { courseKey:courseKey(id) });
    const stored = await api.storage.get(['courseMappings']); state.courseMappings = stored.courseMappings || {}; renderNow();
  }
  function renderNow() {
    applyTheme();
    clearTimeout(contrastTimer);
    if (!state.settings.enabled) { gallery.teardown(); contrastGuard?.revert(); return; }
    if (canvasApi.isDashboardPage()) gallery.renderDashboard({ ...state, courseKey, onSaveMapping:saveMapping, onResetMapping:resetMapping });
    if (state.settings.themeSubpages) contrastTimer = setTimeout(() => contrastGuard?.apply(), 100); else contrastGuard?.revert();
  }
  async function loadGrades() {
    if (gradesRequested || !state.settings.enabled || !state.settings.showMasteryGrades || !canvasApi.isDashboardPage()) return;
    gradesRequested = true; state.gradesMap = await canvasApi.fetchCourseGrades();
  }
  function setSettings(raw = {}) {
    state.settings = { ...utils.DEFAULT_SETTINGS, ...raw, lolCursor:false, lolIcons:false, cardSize:utils.CARD_SIZES.includes(raw.cardSize) ? raw.cardSize : 'canvas' };
  }
  async function init() {
    if (!canvasApi.isCanvasPage()) { for (const key of ['lolCanvasTheme','lolSubpages','lolCardSize']) delete document.documentElement.dataset[key]; return; }
    try {
      const stored = await api.storage.get(['settings','courseMappings','imageLibrary','favouriteIds']);
      setSettings(stored.settings); state.courseMappings = stored.courseMappings || {}; state.images = imageLibrary.getImages(stored); state.favouriteIds = stored.favouriteIds || [];
    } catch { /* The built-in image still works offline. */ }
    renderNow(); await loadGrades(); renderNow();
    const observer = new MutationObserver(mutations => {
      if (!state.settings.enabled) return;
      const external = mutations.some(mutation => {
        if (mutation.target instanceof Element && mutation.target.closest('[data-lol-canvas]')) return false;
        return [...mutation.addedNodes, ...mutation.removedNodes].some(node => !(node instanceof Element && (node.hasAttribute('data-lol-canvas') || node.hasAttribute('data-lol-orig-text-wrap'))));
      });
      if (external) { clearTimeout(renderTimer); renderTimer = setTimeout(renderNow, 80); }
    });
    observer.observe(document.body || document.documentElement, { childList:true, subtree:true });
    api.storage.onChanged?.addListener(async (changes, area) => {
      if (area !== 'local') return;
      if (changes.settings) setSettings(changes.settings.newValue);
      if (changes.courseMappings) state.courseMappings = changes.courseMappings.newValue || {};
      if (changes.imageLibrary) state.images = imageLibrary.getImages({ imageLibrary:changes.imageLibrary.newValue });
      if (changes.favouriteIds) state.favouriteIds = changes.favouriteIds.newValue || [];
      await loadGrades(); renderNow();
    });
  }
  root.controller = { init, renderNow, getState:() => state, teardown:() => { gallery.teardown(); contrastGuard?.revert(); } };
  init();
})();
