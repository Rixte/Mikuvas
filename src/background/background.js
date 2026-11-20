/* Background Service Worker (Chrome MV3) / Event Page (Firefox MV3) */
(() => {
  'use strict';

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
  const CACHE_SCHEMA_VERSION = 4;
  const CUSTOM_EARLY_SCRIPT_ID = 'hextech-canvas-custom-early';
  const CUSTOM_MAIN_SCRIPT_ID = 'hextech-canvas-custom-origins';
  const CDRAGON_CHAMPION_URL =
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champions';

  // All theme CSS runs at document_start so sidebars, cards & placeholders never flash white
  const EARLY_CSS = [
    'styles/early-paint.css',
    'styles/hextech-tokens.css',
    'styles/gallery.css',
    'styles/canvas-subpages.css'
  ];
  const EARLY_JS = ['content/early-theme.js'];

  const CONTENT_JS = [
    'shared/browser-api.js',
    'shared/fallback-champions.js',
    'shared/utils.js',
    'content/canvas-api.js',
    'content/contrast-guard.js',
    'content/lol-icons.js',
    'content/picker.js',
    'content/gallery.js',
    'content/content.js'
  ];

  async function getChampionRoster(forceRefresh = false) {
    const stored = await api.storage.get(['ddragonCache']);
    const cache = stored?.ddragonCache;

    if (
      !forceRefresh &&
      cache &&
      cache.schemaVersion === CACHE_SCHEMA_VERSION &&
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
          key: String(c.key || ''),
          name: c.name,
          title: c.title || '',
          tags: Array.isArray(c.tags) ? c.tags : []
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      if (champions.length === 0) {
        throw new Error('Empty champion roster returned from Data Dragon');
      }

      const existingSkins =
        cache?.schemaVersion === CACHE_SCHEMA_VERSION && cache.version === latestVersion && cache.skins
          ? cache.skins
          : {};

      await api.storage.set({
        ddragonCache: {
          schemaVersion: CACHE_SCHEMA_VERSION,
          version: latestVersion,
          champions,
          skins: existingSkins,
          fetchedAt: Date.now()
        }
      });

      return { version: latestVersion, champions, source: 'ddragon' };
    } catch (err) {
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
   * Fetch verified skins (tileUrl, loadScreenUrl, splashUrl) for a champion.
   * Chromas are intentionally omitted so only full-bleed skins are shown.
   */
  async function getChampionSkins(champId, providedKey) {
    if (!champId) {
      return {
        version: FALLBACK_DDRAGON_VERSION,
        skins: [{ id: 0, num: 0, name: 'Default', tileUrl: '', loadScreenUrl: '', splashUrl: '' }]
      };
    }

    const roster = await getChampionRoster(false);
    const version = roster.version || FALLBACK_DDRAGON_VERSION;
    const champRecord = roster.champions.find((c) => c.id === champId);
    const numericKey = String(providedKey || champRecord?.key || '').trim();

    const stored = await api.storage.get(['ddragonCache']);
    const cache = stored?.ddragonCache || {
      schemaVersion: CACHE_SCHEMA_VERSION,
      version,
      champions: roster.champions,
      skins: {},
      fetchedAt: Date.now()
    };

    if (
      cache.schemaVersion === CACHE_SCHEMA_VERSION &&
      cache.skins &&
      Array.isArray(cache.skins[champId]) &&
      cache.skins[champId].length > 0
    ) {
      return { version, skins: cache.skins[champId], source: 'cache' };
    }

    // 1. Primary: CommunityDragon LCU per-champion JSON (has hand-cropped tilePath)
    if (numericKey) {
      try {
        const res = await fetch(`${CDRAGON_CHAMPION_URL}/${encodeURIComponent(numericKey)}.json`);
        if (!res.ok) throw new Error(`CDragon HTTP ${res.status}`);
        const data = await res.json();
        const rawSkins = Array.isArray(data?.skins) ? data.skins : [];

        const skins = rawSkins
          .filter((s) => s && s.id != null)
          .map((s) => {
            const skinId = Number(s.id);
            const num = skinId % 1000;
            const skinName = s.isBase ? 'Default' : (s.name || `Skin ${num}`);
            const tileUrl =
              utils.resolveCdragonAssetUrl(s.tilePath) ||
              utils.getDefaultTileUrl(numericKey, num, champId);
            const loadScreenUrl =
              utils.resolveCdragonAssetUrl(s.loadScreenPath) || utils.getLoadingArtUrl(champId, num);
            const splashUrl =
              utils.resolveCdragonAssetUrl(s.splashPath) || utils.getSplashArtUrl(champId, num);

            return {
              id: skinId,
              num,
              name: skinName,
              tileUrl,
              loadScreenUrl,
              splashUrl
            };
          });

        if (skins.length > 0) {
          cache.schemaVersion = CACHE_SCHEMA_VERSION;
          cache.skins = cache.skins || {};
          cache.skins[champId] = skins;
          await api.storage.set({ ddragonCache: cache });
          return { version, skins, source: 'cdragon' };
        }
      } catch {
        // Fall through cleanly to Data Dragon fallback
      }
    }

    // 2. Fallback: Riot Data Dragon champion detail JSON
    try {
      const res = await fetch(
        `https://ddragon.leagueoflegends.com/cdn/${encodeURIComponent(version)}/data/en_US/champion/${encodeURIComponent(champId)}.json`
      );
      if (!res.ok) throw new Error(`DDragon detail HTTP ${res.status}`);
      const json = await res.json();
      const detail = json?.data?.[champId];
      const skins = Array.isArray(detail?.skins)
        ? detail.skins.map((s) => {
            const num = Number(s.num) || 0;
            return {
              id: Number(s.id) || num,
              num,
              name: s.name === 'default' ? 'Default' : s.name,
              tileUrl: utils.getDefaultTileUrl(numericKey, num, champId),
              loadScreenUrl: utils.getLoadingArtUrl(champId, num),
              splashUrl: utils.getSplashArtUrl(champId, num)
            };
          })
        : [{
            id: 0,
            num: 0,
            name: 'Default',
            tileUrl: utils.getDefaultTileUrl(numericKey, 0, champId),
            loadScreenUrl: utils.getLoadingArtUrl(champId, 0),
            splashUrl: utils.getSplashArtUrl(champId, 0)
          }];

      cache.schemaVersion = CACHE_SCHEMA_VERSION;
      cache.skins = cache.skins || {};
      cache.skins[champId] = skins;
      await api.storage.set({ ddragonCache: cache });

      return { version, skins, source: 'ddragon' };
    } catch {
      return {
        version,
        skins: [{
          id: 0,
          num: 0,
          name: 'Default',
          tileUrl: utils.getDefaultTileUrl(numericKey, 0, champId),
          loadScreenUrl: utils.getLoadingArtUrl(champId, 0),
          splashUrl: utils.getSplashArtUrl(champId, 0)
        }],
        source: 'fallback'
      };
    }
  }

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

  async function handleMessage(message) {
    switch (message?.type) {
      case 'GET_CHAMPIONS': {
        const data = await getChampionRoster(Boolean(message.forceRefresh));
        return { ok: true, ...data };
      }
      case 'GET_CHAMPION_SKINS': {
        const data = await getChampionSkins(message.champId, message.champKey);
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

  if (api.runtime.onMessage) {
    api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || !message.type) return false;
      handleMessage(message)
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
      return true;
    });
  }

  if (api.runtime.onInstalled) {
    api.runtime.onInstalled.addListener(async () => {
      const stored = await api.storage.get(['settings']);
      const existing = stored?.settings || {};
      const validSize = utils.CARD_SIZES.includes(existing.cardSize) ? existing.cardSize : 'canvas';
      const merged = {
        ...utils.DEFAULT_SETTINGS,
        enabled: existing.enabled !== undefined ? existing.enabled : true,
        themeSubpages: existing.themeSubpages !== undefined ? existing.themeSubpages : true,
        showMasteryGrades: existing.showMasteryGrades !== undefined ? existing.showMasteryGrades : true,
        lolCursor: existing.lolCursor !== undefined ? existing.lolCursor : true,
        lolIcons: existing.lolIcons !== undefined ? existing.lolIcons : true,
        cardSize: validSize,
        shuffleSeed: Number(existing.shuffleSeed) || 0
      };
      await api.storage.set({ settings: merged });
      await syncCustomOriginScripts();
      getChampionRoster(false).catch(() => {});
    });
  }

  if (api.runtime.onStartup) {
    api.runtime.onStartup.addListener(() => {
      syncCustomOriginScripts().catch(() => {});
    });
  }
})();
