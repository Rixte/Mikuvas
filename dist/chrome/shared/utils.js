(() => {
  'use strict';
  const root = (globalThis.Mikuvas = globalThis.Mikuvas || {});
  const DEFAULT_SETTINGS = { enabled:true, themeSubpages:true, showMasteryGrades:true, lolCursor:false, lolIcons:false, cardSize:'canvas', shuffleSeed:0 };
  const CARD_SIZES = ['compact','canvas','portrait'];
  function hashString(input) {
    const text = String(input ?? ''); let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
    return hash >>> 0;
  }
  function assignDefaultImage(courseKey, images, used = new Set(), seed = 0) {
    if (!Array.isArray(images) || !images.length) return null;
    // Rotating a stable ordering makes consecutive shuffles change each automatic pick.
    const start = (hashString(courseKey) + (Number(seed) || 0)) % images.length;
    for (let offset = 0; offset < images.length; offset++) {
      const image = images[(start + offset) % images.length]; if (!used.has(image.id)) return image;
    }
    return images[start];
  }
  function formatGradeBadge(score, letter) {
    return [typeof letter === 'string' ? letter.trim() : '', typeof score === 'number' && Number.isFinite(score) ? `${Math.round(score * 10) / 10}%` : ''].filter(Boolean).join(' · ');
  }
  function parseCanvasJson(text) {
    if (typeof text !== 'string') return null;
    const clean = text.replace(/^\s*while\s*\(\s*1\s*\)\s*;\s*/i, '').trim(); return clean ? JSON.parse(clean) : null;
  }
  function normalizeCustomOrigin(input) {
    if (typeof input !== 'string' || !input.trim()) return null;
    try {
      const url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
      if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password || (url.port && url.port !== '443')) return null;
      return `https://${url.hostname.toLowerCase()}/*`;
    } catch { return null; }
  }
  function extractCourseIdFromHref(href) { return String(href || '').match(/\/courses\/(\d+)/)?.[1] || null; }
  root.utils = { DEFAULT_SETTINGS, CARD_SIZES, hashString, assignDefaultImage, formatGradeBadge, parseCanvasJson, normalizeCustomOrigin, extractCourseIdFromHref };
})();
