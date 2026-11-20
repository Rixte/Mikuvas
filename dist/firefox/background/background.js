/* Background Service Worker (Chrome MV3) / Event Page (Firefox MV3) */
(() => {
  'use strict';

  // In Chrome MV3 Service Worker, load shared modules via importScripts.
  // In Firefox MV3 Event Page, manifest.background.scripts loads them beforehand.
  if (typeof importScripts === 'function' && !globalThis.HextechCanvas?.utils) {
    importScripts(
      '../shared/browser-api.js',
      '../shared/fallback-champions.js',
      '../shared/utils.js'
    );
  }

  const root = globalThis.HextechCanvas;
  const { api, utils, FALLBACK_CHAMPIONS, FALLBACK_DDRAGON_VERSION } = root;

  const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
  const CUSTOM_SCRIPT_ID = 'hextech-canvas-custom-origins';

  const CONTENT_CSS = [
    'styles/hextech-tokens.css',
    'styles/gallery.css',
    'styles/canvas-subpages.css'
  ];

  const CONTENT_JS = [
    'shared/browser-api.js',
    'shared/fallback-champions.js',
    'shared/utils.js',
    'content/canvas-api.js',
    'content/picker.js',
    'content/gallery.js',
    'content/content.js'
  ];

  /**
   * Fetch and cache the latest Riot Data Dragon patch version & champion roster.
   */
  async function getChampionRoster(forceRefresh = false) {
    const stored = await api.storage.get(['ddragonCache']);
    const cache = stored?.ddragonCache;

    if (
      !forceRefresh &&
      cache &&
      Array.isArray(cache.champions) &&
      cache.champions.length > 0 &&
      Date.now() - (cache.fetchedAt || 0) < CACHE_TTL_MS
    ) {
      return {
        version: cache.version,
        champions: cache.champions,
        source: 'cache'
      };
    }

    try {
      const verRes = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
      if (!verRes.ok) throw new Error(`Versions HTTP ${verRes.status}`);
      const versions = await verRes.json();
      const latestVersion = Array.isArray(versions) && versions[0] ? versions[0] : FALLBACK_DDRAGON_VERSION;

      const champRes = await fetch(
        `https://ddragon.leagueoflegends.com/cdn/${encodeURIComponent(latestVersion)}/data/en_US/champion.json`
      );
      if (!champRes.ok) throw new Error(`Champions HTTP ${champRes.status}`);
      const champJson = await champRes.json();

      const rawMap = champJson?.data || {};
      const champions = Object.values(rawMap)
        .map((c) => ({
          id: c.id,
          name: c.name,
          title: c.title || '',
          tags: Array.isArray(c.tags) ? c.tags : []
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      if (champions.length === 0) {
        throw new Error('Empty champion roster returned from Data Dragon');
      }

      const existingSkins = cache?.skins && cache.version === latestVersion ? cache.skins : {};
      await api.storage.set({
        ddragonCache: {
          version: latestVersion,
          champions,
          skins: existingSkins,
          fetchedAt: Date.now()
        }
      });

      return { version: latestVersion, champions, source: 'ddragon' };
    } catch (err) {
      // Return stale cache if available, else built-in offline fallback
      if (cache && Array.isArray(cache.champions) && cache.champions.length > 0) {
        return { version: cache.version, champions: cache.champions, source: 'stale-cache' };
      }
      return {
        version: FALLBACK_DDRAGON_VERSION,
        champions: FALLBACK_CHAMPIONS,
        source: 'fallback',
        warning: err?.message || 'Offline fallback'
      };
    }
  }

  /**
   * Fetch and cache available skins for a specific champion ID.
   */
  async function getChampionSkins(champId) {
    if (!champId) return { skins: [{ num: 0, name: 'Default' }] };

    const roster = await getChampionRoster(false);
    const version = roster.version || FALLBACK_DDRAGON_VERSION;
    const stored = await api.storage.get(['ddragonCache']);
    const cache = stored?.ddragonCache || { version, champions: roster.champions, skins: {}, fetchedAt: Date.now() };

    if (cache.skins && Array.isArray(cache.skins[champId]) && cache.skins[champId].length > 0) {
      return { version, skins: cache.skins[champId], source: 'cache' };
    }

    try {
      const res = await fetch(
        `https://ddragon.leagueoflegends.com/cdn/${encodeURIComponent(version)}/data/en_US/champion/${encodeURIComponent(champId)}.json`
      );
      if (!res.ok) throw new Error(`Champion detail HTTP ${res.status}`);
      const json = await res.json();
      const detail = json?.data?.[champId];
      const skins = Array.isArray(detail?.skins)
        ? detail.skins.map((s) => ({
            num: Number(s.num) || 0,
            name: s.name === 'default' ? 'Default' : s.name
          }))
        : [{ num: 0, name: 'Default' }];

      cache.skins = cache.skins || {};
      cache.skins[champId] = skins;
      await api.storage.set({ ddragonCache: cache });

      return { version, skins, source: 'ddragon' };
    } catch {
      return { version, skins: [{ num: 0, name: 'Default' }], source: 'fallback' };
    }
  }

  /**
   * Synchronize dynamic content script registrations for user-added custom Canvas domains.
   * Called on install, browser startup (needed for Firefox persistence), and when origins change.
   */
  async function syncCustomOriginScripts() {
    try {
      const stored = await api.storage.get(['customOrigins']);
      const savedOrigins = Array.isArray(stored?.customOrigins) ? stored.customOrigins : [];

      // Filter down to origins we still actually have host permission for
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

      // Unregister existing dynamic script first so updates are clean and idempotent
      try {
        await api.scripting.unregisterContentScripts({ ids: [CUSTOM_SCRIPT_ID] });
      } catch {
        // Script wasn't registered yet; safe to ignore
      }

      if (permittedOrigins.length > 0) {
        await api.scripting.registerContentScripts([
          {
            id: CUSTOM_SCRIPT_ID,
            matches: permittedOrigins,
            css: CONTENT_CSS,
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

  /**
   * Inject scripts & CSS immediately into an already-open custom Canvas tab after user grants permission.
   */
  async function injectIntoTab(tabId) {
    if (!tabId) return { ok: false, error: 'Missing tabId' };
    try {
      await api.scripting.insertCSS({ target: { tabId }, files: CONTENT_CSS });
      await api.scripting.executeScript({ target: { tabId }, files: CONTENT_JS });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  }

  async function handleMessage(message) {
    switch (message?.type) {
      case 'GET_CHAMPIONS': {
        const data = await getChampionRoster(Boolean(message.forceRefresh));
        return { ok: true, ...data };
      }
      case 'GET_CHAMPION_SKINS': {
        const data = await getChampionSkins(message.champId);
        return { ok: true, ...data };
      }
      case 'SYNC_CUSTOM_ORIGINS': {
        return syncCustomOriginScripts();
      }
      case 'INJECT_CURRENT_TAB': {
        return injectIntoTab(message.tabId);
      }
      default:
        return { ok: false, error: 'Unknown message type' };
    }
  }

  // Register message listener using callback+return-true pattern (works in both Chrome & Firefox MV3)
  if (api.runtime.onMessage) {
    api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || !message.type) return false;
      handleMessage(message)
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
      return true;
    });
  }

  // Ensure default settings exist and dynamic scripts stay registered across browser restarts
  if (api.runtime.onInstalled) {
    api.runtime.onInstalled.addListener(async () => {
      const stored = await api.storage.get(['settings']);
      if (!stored?.settings) {
        await api.storage.set({ settings: { ...utils.DEFAULT_SETTINGS } });
      }
      await syncCustomOriginScripts();
      // Pre-warm Riot Data Dragon cache quietly
      getChampionRoster(false).catch(() => {});
    });
  }

  if (api.runtime.onStartup) {
    api.runtime.onStartup.addListener(() => {
      syncCustomOriginScripts().catch(() => {});
    });
  }
})();
