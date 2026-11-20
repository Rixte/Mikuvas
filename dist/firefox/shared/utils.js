(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});

  const DEFAULT_SETTINGS = {
    enabled: true,
    themeSubpages: true,
    showMasteryGrades: true,
    lolCursor: true,
    lolIcons: true,
    cardSize: 'canvas', // 'compact' | 'canvas' (native 262x262) | 'portrait'
    shuffleSeed: 0
  };

  const CARD_SIZES = ['compact', 'canvas', 'portrait'];
  const ROLE_LIST = ['All', 'Fighter', 'Mage', 'Assassin', 'Marksman', 'Support', 'Tank'];
  const CDRAGON_BASE = 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default';

  /**
   * Deterministic FNV-1a 32-bit hash for stable course-to-champion assignment.
   */
  function hashString(input) {
    const str = String(input ?? '');
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }

  /**
   * Deterministically assigns a default champion for a given course key while
   * stepping past already-used champions on the current dashboard to keep
   * the gallery visually diverse.
   */
  function assignDefaultChampion(courseKey, champions, usedIds = new Set(), shuffleSeed = 0) {
    if (!Array.isArray(champions) || champions.length === 0) {
      return null;
    }
    const seedKey = shuffleSeed ? `${courseKey}::seed::${shuffleSeed}` : String(courseKey);
    const startIdx = hashString(seedKey) % champions.length;

    for (let offset = 0; offset < champions.length; offset++) {
      const candidate = champions[(startIdx + offset) % champions.length];
      if (!usedIds.has(candidate.id)) {
        return candidate;
      }
    }
    return champions[startIdx];
  }

  /**
   * Maps a numeric Canvas course percentage grade to an authentic League of Legends
   * Champion Mastery level (M7 down to M2) with its iconic crystal gem color.
   * Returns null when no numeric score is available.
   */
  function getMasteryTierFromScore(score) {
    if (typeof score !== 'number' || Number.isNaN(score) || !Number.isFinite(score)) {
      return null;
    }

    if (score >= 95) {
      return {
        level: 7,
        label: 'M7',
        name: 'Mastery 7',
        gemColor: '#1CE8DC',
        wingColor: '#F3D27A',
        borderColor: 'rgba(28, 232, 220, 0.72)',
        glow: 'rgba(28, 232, 220, 0.35)'
      };
    }
    if (score >= 90) {
      return {
        level: 6,
        label: 'M6',
        name: 'Mastery 6',
        gemColor: '#C96BFF',
        wingColor: '#ECC468',
        borderColor: 'rgba(201, 107, 255, 0.72)',
        glow: 'rgba(201, 107, 255, 0.34)'
      };
    }
    if (score >= 85) {
      return {
        level: 5,
        label: 'M5',
        name: 'Mastery 5',
        gemColor: '#F05464',
        wingColor: '#E3B85C',
        borderColor: 'rgba(240, 84, 100, 0.72)',
        glow: 'rgba(240, 84, 100, 0.32)'
      };
    }
    if (score >= 80) {
      return {
        level: 4,
        label: 'M4',
        name: 'Mastery 4',
        gemColor: '#F2C14E',
        wingColor: '#D6A849',
        borderColor: 'rgba(242, 193, 78, 0.68)',
        glow: 'rgba(242, 193, 78, 0.28)'
      };
    }
    if (score >= 70) {
      return {
        level: 3,
        label: 'M3',
        name: 'Mastery 3',
        gemColor: '#D68B49',
        wingColor: '#C49A52',
        borderColor: 'rgba(214, 139, 73, 0.65)',
        glow: 'rgba(214, 139, 73, 0.25)'
      };
    }
    return {
      level: 2,
      label: 'M2',
      name: 'Mastery 2',
      gemColor: '#A7BACD',
      wingColor: '#B5C4D4',
      borderColor: 'rgba(167, 186, 205, 0.58)',
      glow: 'rgba(167, 186, 205, 0.22)'
    };
  }

  function formatGradeBadge(score, letterGrade) {
    const hasNum = typeof score === 'number' && Number.isFinite(score);
    const numStr = hasNum ? `${Math.round(score * 10) / 10}%` : '';
    const letterStr = typeof letterGrade === 'string' && letterGrade.trim() ? letterGrade.trim() : '';
    if (letterStr && numStr) return `${letterStr} · ${numStr}`;
    return numStr || letterStr || '';
  }

  function parseCanvasJson(rawText) {
    if (typeof rawText !== 'string') return null;
    const cleaned = rawText.replace(/^\s*while\s*\(\s*1\s*\)\s*;\s*/i, '').trim();
    if (!cleaned) return null;
    return JSON.parse(cleaned);
  }

  function normalizeCustomOrigin(input) {
    if (typeof input !== 'string') return null;
    let raw = input.trim();
    if (!raw) return null;

    if (!/^https?:\/\//i.test(raw)) {
      raw = `https://${raw}`;
    }

    try {
      const url = new URL(raw);
      if (url.protocol !== 'https:') return null;
      if (!url.hostname || !url.hostname.includes('.')) return null;
      return `https://${url.hostname.toLowerCase()}/*`;
    } catch {
      return null;
    }
  }

  function resolveCdragonAssetUrl(internalPath) {
    if (!internalPath || typeof internalPath !== 'string') return '';
    if (/^https?:\/\//i.test(internalPath)) return internalPath;
    const stripped = internalPath
      .trim()
      .replace(/^\/?lol-game-data\/assets\//i, '')
      .replace(/^\/+/, '')
      .toLowerCase();
    if (!stripped) return '';
    return `${CDRAGON_BASE}/${stripped}`;
  }

  function getDefaultTileUrl(champKey, skinNum = 0, champId = '') {
    const numKey = Number(champKey);
    if (Number.isFinite(numKey) && numKey > 0) {
      const skinId = numKey * 1000 + (Number(skinNum) || 0);
      return `${CDRAGON_BASE}/v1/champion-tiles/${numKey}/${skinId}.jpg`;
    }
    return champId ? getSplashArtUrl(champId, skinNum) : '';
  }

  function getLoadingArtUrl(champId, skinNum = 0) {
    return `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${encodeURIComponent(champId)}_${Number(skinNum) || 0}.jpg`;
  }

  function getSplashArtUrl(champId, skinNum = 0) {
    return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${encodeURIComponent(champId)}_${Number(skinNum) || 0}.jpg`;
  }

  function getSquareIconUrl(version, champId) {
    const v = version || root.FALLBACK_DDRAGON_VERSION || '15.2.1';
    return `https://ddragon.leagueoflegends.com/cdn/${encodeURIComponent(v)}/img/champion/${encodeURIComponent(champId)}.png`;
  }

  function formatChampionTitle(title) {
    if (!title) return '';
    return title.charAt(0).toUpperCase() + title.slice(1);
  }

  function extractCourseIdFromHref(href) {
    if (!href) return null;
    const match = String(href).match(/\/courses\/(\d+)/);
    return match ? match[1] : null;
  }

  root.utils = {
    DEFAULT_SETTINGS,
    CARD_SIZES,
    ROLE_LIST,
    hashString,
    assignDefaultChampion,
    getMasteryTierFromScore,
    formatGradeBadge,
    parseCanvasJson,
    normalizeCustomOrigin,
    resolveCdragonAssetUrl,
    getDefaultTileUrl,
    getLoadingArtUrl,
    getSplashArtUrl,
    getSquareIconUrl,
    formatChampionTitle,
    extractCourseIdFromHref
  };
})();
