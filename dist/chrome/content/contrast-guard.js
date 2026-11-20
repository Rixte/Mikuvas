/* Hextech Canvas — Safe Reversible Runtime Contrast Guard
 * Catches leftover hashed Instructure UI white containers and professor-pasted
 * near-black inline text on any Canvas tab, and cleanly restores original inline
 * styles whenever the extension is toggled OFF.
 */
(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'LINK', 'META', 'IMG', 'SVG', 'PATH', 'CIRCLE', 'RECT',
    'POLYGON', 'LINE', 'POLYLINE', 'G', 'DEFS', 'USE', 'IFRAME', 'VIDEO',
    'AUDIO', 'CANVAS', 'PICTURE', 'SOURCE', 'BR', 'HR'
  ]);

  const SKIP_ANCESTOR_SELECTOR = [
    '.ic-DashboardCard',
    '#lol-canvas-picker-root',
    '[data-lol-canvas]',
    '.tox-tinymce',
    '.mce-content-body',
    '#speedgrader_iframe',
    '.ColorPicker__ColorBlock',
    '[class*="ColorBlock"]'
  ].join(',');

  const SCAN_ROOT_SELECTORS = [
    '#content',
    '#right-side',
    '#left-side',
    '#nav-tray-portal',
    '.ColorPicker__Container',
    '[data-position-content]',
    '[role="dialog"]',
    '[role="menu"]',
    '[role="listbox"]'
  ];

  const originalStyles = new WeakMap();

  /**
   * Parse "rgb(r, g, b)" or "rgba(r, g, b, a)" into numeric components.
   */
  function parseRgbColor(cssVal) {
    if (typeof cssVal !== 'string') return null;
    const match = cssVal.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!match) return null;
    const a = match[4] !== undefined ? Number(match[4]) : 1;
    return {
      r: Number(match[1]),
      g: Number(match[2]),
      b: Number(match[3]),
      a: Number.isFinite(a) ? a : 1
    };
  }

  /**
   * Pure decision function determining whether an element's computed background,
   * text, or border color fails dark-mode contrast and needs a Hextech override.
   */
  function classifyContrastFix({ bg, text, border }) {
    let fixBg = null;
    let fixText = false;
    let fixBorder = false;

    if (bg && bg.a > 0.5) {
      // Only upgrade near-neutral light surfaces (preserve saturated colored pills/badges)
      const spread = Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b);
      if (spread <= 24) {
        if (bg.r >= 240 && bg.g >= 240 && bg.b >= 240) {
          fixBg = 'surface';
        } else if (bg.r >= 220 && bg.g >= 220 && bg.b >= 220) {
          fixBg = 'elevated';
        }
      }
    }

    if (text && text.a > 0.5) {
      if (text.r <= 74 && text.g <= 74 && text.b <= 74) {
        fixText = true;
      }
    }

    if (border && border.a > 0.5) {
      const bSpread = Math.max(border.r, border.g, border.b) - Math.min(border.r, border.g, border.b);
      if (bSpread <= 24 && border.r >= 195 && border.g >= 195 && border.b >= 195) {
        fixBorder = true;
      }
    }

    return { fixBg, fixText, fixBorder };
  }

  function applyToElement(el) {
    if (!(el instanceof Element)) return;
    if (SKIP_TAGS.has(el.tagName)) return;
    if (el.closest(SKIP_ANCESTOR_SELECTOR)) return;

    const cs = window.getComputedStyle(el);
    if (!cs || cs.display === 'none' || cs.visibility === 'hidden') return;

    const bg = parseRgbColor(cs.backgroundColor);
    const text = parseRgbColor(cs.color);
    const border = parseRgbColor(cs.borderTopColor);

    const decision = classifyContrastFix({ bg, text, border });
    if (!decision.fixBg && !decision.fixText && !decision.fixBorder) return;

    if (!originalStyles.has(el)) {
      originalStyles.set(el, el.getAttribute('style'));
    }

    if (decision.fixBg === 'surface') {
      el.style.setProperty('background-color', 'var(--lol-bg-surface)', 'important');
    } else if (decision.fixBg === 'elevated') {
      el.style.setProperty('background-color', 'var(--lol-bg-elevated)', 'important');
    }

    if (decision.fixText || decision.fixBg) {
      el.style.setProperty('color', 'var(--lol-text-primary)', 'important');
    }

    if (decision.fixBorder) {
      el.style.setProperty('border-color', 'var(--lol-border-subtle)', 'important');
    }

    el.setAttribute('data-lol-contrast-fix', '1');
  }

  function apply() {
    if (typeof document === 'undefined') return;
    const roots = [];
    for (const sel of SCAN_ROOT_SELECTORS) {
      for (const el of document.querySelectorAll(sel)) {
        roots.push(el);
      }
    }

    const visited = new Set();
    for (const r of roots) {
      if (!visited.has(r)) {
        visited.add(r);
        applyToElement(r);
      }
      const descendants = r.querySelectorAll('*');
      for (const child of descendants) {
        if (visited.has(child)) continue;
        visited.add(child);
        applyToElement(child);
      }
    }
  }

  function revert() {
    if (typeof document === 'undefined') return;
    for (const el of document.querySelectorAll('[data-lol-contrast-fix]')) {
      const prev = originalStyles.get(el);
      if (prev === null || prev === undefined) {
        el.removeAttribute('style');
      } else {
        el.setAttribute('style', prev);
      }
      el.removeAttribute('data-lol-contrast-fix');
    }
  }

  root.contrastGuard = {
    parseRgbColor,
    classifyContrastFix,
    apply,
    revert
  };
})();
