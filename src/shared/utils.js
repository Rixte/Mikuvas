(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});

  const DEFAULT_SETTINGS = {
    enabled: true,
    themeSubpages: true,
    showMasteryBadges: true,
    showFilterBar: true,
    shuffleSeed: 0
  };

  const ROLE_LIST = ['All', 'Fighter', 'Mage', 'Assassin', 'Marksman', 'Support', 'Tank'];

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
        accent: '#F0E6D2',
        glow: 'rgba(200, 155, 60, 0.45)',
        hasScore: false
      };
    }

    if (score >= 95) {
      return {
        tier: 'Challenger',
        shortLabel: 'CHALL',
        color: '#F4C874',
        accent: '#0AC8B9',
        glow: 'rgba(10, 200, 185, 0.55)',
        hasScore: true
      };
    }
    if (score >= 90) {
      return {
        tier: 'Grandmaster',
        shortLabel: 'GM',
        color: '#E05252',
        accent: '#F4C874',
        glow: 'rgba(224, 82, 82, 0.5)',
        hasScore: true
      };
    }
    if (score >= 85) {
      return {
        tier: 'Diamond',
        shortLabel: 'DIA',
        color: '#5783E8',
        accent: '#9BD4FF',
        glow: 'rgba(87, 131, 232, 0.5)',
        hasScore: true
      };
    }
    if (score >= 80) {
      return {
        tier: 'Emerald',
        shortLabel: 'EMER',
        color: '#00C48C',
        accent: '#A6F7DF',
        glow: 'rgba(0, 196, 140, 0.48)',
        hasScore: true
      };
    }
    if (score >= 70) {
      return {
        tier: 'Gold',
        shortLabel: 'GOLD',
        color: '#C89B3C',
        accent: '#F0E6D2',
        glow: 'rgba(200, 155, 60, 0.48)',
        hasScore: true
      };
    }
    return {
      tier: 'Silver',
      shortLabel: 'SILV',
      color: '#93A8B8',
      accent: '#DCE6EE',
      glow: 'rgba(147, 168, 184, 0.4)',
      hasScore: true
    };
  }

  /**
   * Formats a Canvas score + optional letter grade for compact pill display.
   */
  function formatGradeBadge(score, letterGrade) {
    const hasNum = typeof score === 'number' && Number.isFinite(score);
    const numStr = hasNum ? `${Math.round(score * 10) / 10}%` : '';
    const letterStr = typeof letterGrade === 'string' && letterGrade.trim() ? letterGrade.trim() : '';
    if (letterStr && numStr) return `${letterStr} · ${numStr}`;
    return numStr || letterStr || '';
  }

  /**
   * Canvas prepends "while(1);" to JSON API responses to prevent XSSI.
   * Strip it safely before parsing.
   */
  function parseCanvasJson(rawText) {
    if (typeof rawText !== 'string') return null;
    const cleaned = rawText.replace(/^\s*while\s*\(\s*1\s*\)\s*;\s*/i, '').trim();
    if (!cleaned) return null;
    return JSON.parse(cleaned);
  }

  /**
   * Checks whether a dashboard card matches the active gallery search/role/term filters.
   */
  function matchesGalleryFilter(cardMeta, filterState) {
    if (!cardMeta) return true;
    const query = (filterState?.query || '').trim().toLowerCase();
    const role = filterState?.role || 'All';
    const term = filterState?.term || 'All';

    if (role !== 'All') {
      const tags = Array.isArray(cardMeta.championTags) ? cardMeta.championTags : [];
      if (!tags.includes(role)) return false;
    }

    if (term !== 'All') {
      if ((cardMeta.term || '').trim() !== term) return false;
    }

    if (query) {
      const haystack = [
        cardMeta.courseTitle,
        cardMeta.courseSubtitle,
        cardMeta.term,
        cardMeta.championName,
        cardMeta.championTitle,
        ...(Array.isArray(cardMeta.championTags) ? cardMeta.championTags : [])
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(query)) return false;
    }

    return true;
  }

  /**
   * Normalizes user-supplied custom Canvas domain input into a valid MV3 match pattern
   * like "https://canvas.university.edu/*". Returns null if invalid.
   */
  function normalizeCustomOrigin(input) {
    if (typeof input !== 'string') return null;
    let raw = input.trim();
    if (!raw) return null;

    if (!/^https?:\/\//i.test(raw)) {
      raw = `https://${raw}`;
    }

    try {
      const url = new URL(raw);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
      if (!url.hostname || !url.hostname.includes('.')) return null;
      // Enforce https match pattern for optional_host_permissions ("https://*/*")
      if (url.protocol !== 'https:') return null;
      return `https://${url.hostname.toLowerCase()}/*`;
    } catch {
      return null;
    }
  }

  /**
   * Data Dragon URL builders.
   */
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

  /**
   * Format Riot's lowercase champion titles ("the nine-tailed fox" -> "The Nine-Tailed Fox").
   */
  function formatChampionTitle(title) {
    if (!title) return '';
    return title.charAt(0).toUpperCase() + title.slice(1);
  }

  /**
   * Extract numeric Canvas course ID from a course href like "/courses/12345".
   */
  function extractCourseIdFromHref(href) {
    if (!href) return null;
    const match = String(href).match(/\/courses\/(\d+)/);
    return match ? match[1] : null;
  }

  root.utils = {
    DEFAULT_SETTINGS,
    ROLE_LIST,
    hashString,
    assignDefaultChampion,
    getRankTierFromScore,
    formatGradeBadge,
    parseCanvasJson,
    matchesGalleryFilter,
    normalizeCustomOrigin,
    getLoadingArtUrl,
    getSplashArtUrl,
    getSquareIconUrl,
    formatChampionTitle,
    extractCourseIdFromHref
  };
})();
