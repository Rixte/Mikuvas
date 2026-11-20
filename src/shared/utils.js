(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});

  const DEFAULT_SETTINGS = {
    enabled: true,
    themeSubpages: true,
    showMasteryBadges: true,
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
   * Maps a numeric Canvas course percentage grade to a League of Legends
   * Ranked / Mastery tier aesthetic. Returns a classic Mastery Crest when no
   * numeric score is available.
   */
  function getRankTierFromScore(score) {
    if (typeof score !== 'number' || Number.isNaN(score) || !Number.isFinite(score)) {
      return {
        tier: 'Mastery',
        shortLabel: 'M7',
        color: '#C89B3C',
        accent: '#F5EFE2',
        glow: 'rgba(200, 155, 60, 0.38)',
        hasScore: false
      };
    }

    if (score >= 95) {
      return {
        tier: 'Challenger',
        shortLabel: 'CHALL',
        color: '#F4C874',
        accent: '#5BF2E5',
        glow: 'rgba(20, 217, 202, 0.45)',
        hasScore: true
      };
    }
    if (score >= 90) {
      return {
        tier: 'Grandmaster',
        shortLabel: 'GM',
        color: '#EB5E67',
        accent: '#FFE3B0',
        glow: 'rgba(229, 69, 80, 0.42)',
        hasScore: true
      };
    }
    if (score >= 85) {
      return {
        tier: 'Diamond',
        shortLabel: 'DIA',
        color: '#6B96F5',
        accent: '#C4E4FF',
        glow: 'rgba(107, 150, 245, 0.42)',
        hasScore: true
      };
    }
    if (score >= 80) {
      return {
        tier: 'Emerald',
        shortLabel: 'EMER',
        color: '#1BD49B',
        accent: '#C6FFE9',
        glow: 'rgba(27, 212, 155, 0.4)',
        hasScore: true
      };
    }
    if (score >= 70) {
      return {
        tier: 'Gold',
        shortLabel: 'GOLD',
        color: '#E0B454',
        accent: '#FAF6EC',
        glow: 'rgba(224, 180, 84, 0.4)',
        hasScore: true
      };
    }
    return {
      tier: 'Silver',
      shortLabel: 'SILV',
      color: '#A5BACB',
      accent: '#EBF3FA',
      glow: 'rgba(165, 186, 203, 0.35)',
      hasScore: true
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
    getRankTierFromScore,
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
