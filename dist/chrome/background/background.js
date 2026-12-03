/* Mikuvas background: permission registration and serialised local library writes. */
(() => {
  'use strict';
  if (typeof importScripts === 'function') importScripts('../shared/browser-api.js', '../shared/utils.js', '../shared/official-types.js', '../shared/image-library.js');
  const { api, utils, imageLibrary: library } = globalThis.Mikuvas;
  const CUSTOM_EARLY_SCRIPT_ID = 'mikuvas-custom-early';
  const CUSTOM_MAIN_SCRIPT_ID = 'mikuvas-custom-origins';
  const EARLY_CSS = ['styles/early-paint.css','styles/hextech-tokens.css','styles/gallery.css','styles/canvas-subpages.css','styles/mikuvas.css'];
  const EARLY_JS = ['content/early-theme.js'];
  const CONTENT_JS = ['shared/browser-api.js','shared/utils.js','shared/official-types.js','shared/image-library.js','content/canvas-api.js','content/contrast-guard.js','content/picker.js','content/gallery.js','content/content.js'];
  async function syncCustomOriginScripts() {
    try {
      const stored = await api.storage.get(['customOrigins']);
      const savedOrigins = Array.isArray(stored?.customOrigins) ? stored.customOrigins : [];

      const permittedOrigins = [];
      for (const origin of savedOrigins) {
        const normalized = utils.normalizeCustomOrigin(origin);
        if (!normalized) continue;
        try {
          const hasPerm = await api.permissions.contains({ origins: [normalized] });
          if (hasPerm) permittedOrigins.push(normalized);
        } catch {
          // Ignore invalid patterns
        }
      }

      try {
        await api.scripting.unregisterContentScripts({
          ids: [CUSTOM_EARLY_SCRIPT_ID, CUSTOM_MAIN_SCRIPT_ID]
        });
      } catch {
        // Safe to ignore if not registered yet
      }

      if (permittedOrigins.length > 0) {
        await api.scripting.registerContentScripts([
          {
            id: CUSTOM_EARLY_SCRIPT_ID,
            matches: permittedOrigins,
            css: EARLY_CSS,
            js: EARLY_JS,
            runAt: 'document_start',
            persistAcrossSessions: true
          },
          {
            id: CUSTOM_MAIN_SCRIPT_ID,
            matches: permittedOrigins,
            js: CONTENT_JS,
            runAt: 'document_idle',
            persistAcrossSessions: true
          }
        ]);
      }

      return { ok: true, registered: permittedOrigins };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  }

  async function injectIntoTab(tabId) {
    if (!tabId) return { ok: false, error: 'Missing tabId' };
    try {
      await api.scripting.insertCSS({ target: { tabId }, files: EARLY_CSS });
      await api.scripting.executeScript({ target: { tabId }, files: CONTENT_JS });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  }


  async function changeLibrary(message) {
    const stored = await api.storage.get(['imageLibrary','favouriteIds','courseMappings','savedPresets']);
    let images = library.getImages(stored).filter(image => !image.builtin);
    let favourites = Array.isArray(stored.favouriteIds) ? stored.favouriteIds : [];
    const mappings = { ...(stored.courseMappings || {}) };
    const exists = id => library.builtins.some(image => image.id === id) || images.some(image => image.id === id);
    switch (message.type) {
      case 'ADD_IMAGE': {
        const image = library.validateUpload(message.image);
        if (typeof image.id !== 'string' || !/^upload-[a-z0-9-]+$/.test(image.id)) throw new Error('Invalid image identifier.');
        if (exists(image.id)) throw new Error('This image is already in your library.');
        if (images.length >= library.MAX_IMAGES) throw new Error('Your library holds up to 30 uploads. Delete one to add another.');
        if (JSON.stringify([...images, image]).length > library.MAX_LIBRARY_CHARS) throw new Error('Your image library is full. Delete an upload to free some space.');
        await api.storage.set({ imageLibrary:[...images, image] }); break;
      }
      case 'FAVORITE_IMAGE':
        if (!exists(message.imageId)) throw new Error('This image is no longer in your library.');
        favourites = favourites.includes(message.imageId) ? favourites.filter(id => id !== message.imageId) : [...favourites, message.imageId];
        await api.storage.set({ favouriteIds:favourites }); break;
      case 'DELETE_IMAGE': {
        if (library.builtins.some(image => image.id === message.imageId)) throw new Error('Built-in Miku artwork cannot be deleted.');
        const prune = entries => Object.fromEntries(Object.entries(entries || {}).filter(([, mapping]) => mapping.imageId !== message.imageId));
        await api.storage.set({ imageLibrary:images.filter(image => image.id !== message.imageId), favouriteIds:favourites.filter(id => id !== message.imageId), courseMappings:prune(mappings), savedPresets:(stored.savedPresets || []).map(preset => ({ ...preset, courseMappings:prune(preset.courseMappings) })) }); break;
      }
      case 'SAVE_MAPPING':
      case 'RESET_MAPPING': {
        if (typeof message.courseKey !== 'string' || message.courseKey.length > 400 || !/^https?:\/\/[^/]+::(?:[0-9]+|card_[0-9]+)$/.test(message.courseKey)) throw new Error('Invalid Canvas course.');
        if (message.type === 'RESET_MAPPING') delete mappings[message.courseKey];
        else {
          if (!exists(message.mapping?.imageId)) throw new Error('This image was removed. Please choose another.');
          const image = library.getImages(stored).find(image => image.id === message.mapping.imageId);
          mappings[message.courseKey] = { imageId:message.mapping.imageId, crop:library.normalizeCrop(message.mapping.crop), background:library.normalizeBackground(message.mapping.background, image) };
        }
        await api.storage.set({ courseMappings:mappings }); break;
      }
      default: throw new Error('Unknown image action.');
    }
    return { ok:true };
  }
  let pending = Promise.resolve();
  api.runtime.onMessage?.addListener((message, sender, sendResponse) => {
    if (!message?.type) return false;
    let task;
    if (message.type === 'SYNC_CUSTOM_ORIGINS') task = () => syncCustomOriginScripts();
    else if (message.type === 'INJECT_CURRENT_TAB') task = () => injectIntoTab(message.tabId);
    else task = () => changeLibrary(message);
    const result = pending.then(task);
    pending = result.catch(() => {});
    result.then(sendResponse).catch(error => sendResponse({ ok:false, error:error.message || 'Could not save changes.' }));
    return true;
  });
  api.runtime.onInstalled?.addListener(async () => {
    const stored = await api.storage.get(['settings']);
    await api.storage.set({ settings:{ ...utils.DEFAULT_SETTINGS, ...stored.settings, lolCursor:false, lolIcons:false } });
    await syncCustomOriginScripts();
  });
  api.runtime.onStartup?.addListener(() => { syncCustomOriginScripts().catch(() => {}); });
})();
