/* Hextech Canvas — Non-Destructive League of Legends UI Icon Pack
 * Replaces Canvas Global Navigation and Course Card Quick-Action icons with
 * crisp League-inspired Hextech SVGs while keeping Canvas's original DOM nodes
 * intact (and restoring them instantaneously when toggled OFF).
 */
(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /**
   * Clean 24x24 geometric League of Legends themed icon paths.
   */
  const LOL_ICONS = {
    // Global Nav: Account -> Summoner Crest Helmet
    account:
      'M12 2L5 5.2V10.8C5 15.8 8 20.1 12 22C16 20.1 19 15.8 19 10.8V5.2L12 2ZM12 6.2L15.4 8.2L14.4 13H9.6L8.6 8.2L12 6.2ZM10 14.8H14L12 18.2L10 14.8Z',
    // Global Nav: Dashboard -> Nexus Crystal Diamond
    dashboard:
      'M12 2L17.5 12L12 22L6.5 12L12 2ZM12 6.2L9 12L12 17.8L15 12L12 6.2ZM4 7.5L6.2 12L4 16.5L2 12L4 7.5ZM20 7.5L22 12L20 16.5L17.8 12L20 7.5Z',
    // Global Nav: Courses -> Arcane Spellbook
    courses:
      'M5 3H18C19.1 3 20 3.9 20 5V19C20 20.1 19.1 21 18 21H5C3.9 21 3 20.1 3 19V5C3 3.9 3.9 3 5 3ZM7 5V19H18V5H7ZM12.5 7.5L14.2 10.8L17 12L14.2 13.2L12.5 16.5L10.8 13.2L8 12L10.8 10.8L12.5 7.5Z',
    // Global Nav: Groups -> Clash Guild Banner
    groups:
      'M5 2H19V14.5L12 22L5 14.5V2ZM8 5V13.3L12 17.6L16 13.3V5H8ZM12 7L14.2 10.5L12 14L9.8 10.5L12 7Z',
    // Global Nav: Calendar -> Zhonya's Hourglass
    calendar:
      'M6 2H18V5.5L13.8 12L18 18.5V22H6V18.5L10.2 12L6 5.5V2ZM8.5 4.5V5.2L12 10.4L15.5 5.2V4.5H8.5ZM12 13.6L8.5 18.8V19.5H15.5V18.8L12 13.6Z',
    // Global Nav: Inbox -> Hextech Dispatch Envelope / Scroll
    inbox:
      'M3 5H21V19H3V5ZM5 7.4V17H19V7.4L12 13.2L5 7.4ZM12 10.6L17.8 6H6.2L12 10.6Z',
    // Global Nav: History -> Ekko Chronobreak Clock
    history:
      'M12 3A9 9 0 1 1 4.2 16.5L6.2 15.3A6.8 6.8 0 1 0 5.4 10H8L4.5 14L1 10H3.2A9 9 0 0 1 12 3ZM11 7H13V12.2L16.5 14.2L15.5 15.9L11 13.3V7Z',
    // Global Nav: Help / Support -> Sight Ward Lantern
    help:
      'M12 2L16.5 7.5L14.5 14H9.5L7.5 7.5L12 2ZM12 5.4L10 8.1L11.1 11.8H12.9L14 8.1L12 5.4ZM9 16H15L13.5 22H10.5L9 16Z',
    // Global Nav: Commons / Studio / Generic -> Hextech Rune Hexagon
    hextech:
      'M12 2L20.5 7V17L12 22L3.5 17V7L12 2ZM12 5.2L6.2 8.6V15.4L12 18.8L17.8 15.4V8.6L12 5.2ZM12 8L15 12L12 16L9 12L12 8Z',

    // Card Quick-Actions: Announcements -> Rift Ping Horn
    announcements:
      'M19 4V20L11.5 15.5H6C4.9 15.5 4 14.6 4 13.5V10.5C4 9.4 4.9 8.5 6 8.5H11.5L19 4ZM17 7.6L12.3 10.5H6V13.5H12.3L17 16.4V7.6ZM7 16.8H9.5L10.5 20H8L7 16.8Z',
    // Card Quick-Actions: Assignments -> Crossed Blades / Quest
    assignments:
      'M19.8 3.2L14.2 4.6L12 6.8L9.8 4.6L4.2 3.2L5.6 8.8L9.2 12.4L6.8 14.8L5.2 13.2L3.8 14.6L6.4 17.2L4.2 19.4L5.6 20.8L7.8 18.6L10.4 21.2L11.8 19.8L10.2 18.2L12 16.4L13.8 18.2L12.2 19.8L13.6 21.2L16.2 18.6L18.4 20.8L19.8 19.4L17.6 17.2L20.2 14.6L18.8 13.2L17.2 14.8L14.8 12.4L18.4 8.8L19.8 3.2Z',
    // Card Quick-Actions: Discussions -> Team Chat Emblem
    discussions:
      'M4 4H20V16H8.5L4 20V4ZM6 6V15.5L7.8 14H18V6H6ZM8.5 9H15.5V11H8.5V9Z',
    // Card Quick-Actions: Files -> Hextech Loot Chest
    files:
      'M3 7L5 4H19L21 7V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V7ZM5 9V19H19V9H14V12H10V9H5ZM6.2 6L5.5 7H18.5L17.8 6H6.2Z',
    // Card Quick-Actions: Quizzes -> Rune Keystone Star
    quizzes:
      'M12 2L14.6 8.8L21.5 9.4L16.2 14L17.8 21L12 17.3L6.2 21L7.8 14L2.5 9.4L9.4 8.8L12 2Z',
    // Card Quick-Actions: Grades -> Ranked Trophy
    grades:
      'M6 3H18V6H21V9C21 11.2 19.3 13 17.1 13.2C16.3 14.9 14.8 16.1 13 16.6V19H16V21H8V19H11V16.6C9.2 16.1 7.7 14.9 6.9 13.2C4.7 13 3 11.2 3 9V6H6V3ZM8 5V10.5C8 12.7 9.8 14.5 12 14.5C14.2 14.5 16 12.7 16 10.5V5H8Z'
  };

  /**
   * Pure classifier mapping a Canvas nav link or card action button to a League icon key.
   */
  function matchIconKey({ id = '', href = '', label = '', className = '' }) {
    const text = `${id} ${href} ${label} ${className}`.toLowerCase();

    if (/announcements?|icon-announcement/.test(text)) return 'announcements';
    if (/assignments?|icon-assignment/.test(text)) return 'assignments';
    if (/discussion|icon-discussion/.test(text)) return 'discussions';
    if (/\/files\b|icon-folder|icon-document|\bfiles\b/.test(text)) return 'files';
    if (/quizzes?|icon-quiz/.test(text)) return 'quizzes';
    if (/grades?|icon-grade/.test(text)) return 'grades';

    if (/global_nav_profile|\/profile|account/.test(text)) return 'account';
    if (/global_nav_dashboard|dashboard/.test(text)) return 'dashboard';
    if (/global_nav_courses|\/courses\b|\bcourses\b/.test(text)) return 'courses';
    if (/global_nav_groups|\/groups\b|\bgroups\b/.test(text)) return 'groups';
    if (/global_nav_calendar|\/calendar|\bcalendar\b/.test(text)) return 'calendar';
    if (/global_nav_conversations|\/conversations|\binbox\b/.test(text)) return 'inbox';
    if (/global_nav_history|\bhistory\b/.test(text)) return 'history';
    if (/global_nav_help|\bhelp\b/.test(text)) return 'help';
    if (/global_nav_/.test(text)) return 'hextech';

    return null;
  }

  function createLolSvg(iconKey, sizeClass) {
    const pathD = LOL_ICONS[iconKey] || LOL_ICONS.hextech;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('data-lol-canvas', 'lol-icon');
    svg.setAttribute('data-lol-icon-key', iconKey);
    svg.classList.add('lol-custom-icon', sizeClass);

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', pathD);
    svg.appendChild(path);
    return svg;
  }

  function swapIconInContainer(container, iconKey, sizeClass) {
    if (!container || !iconKey) return;
    const existing = container.querySelector('[data-lol-canvas="lol-icon"]');
    if (existing && existing.getAttribute('data-lol-icon-key') === iconKey) return;
    if (existing) existing.remove();

    // Hide original SVG/icon/text glyphs non-destructively (keep unread badges untouched!)
    const origIcons = container.querySelectorAll('svg:not([data-lol-canvas="lol-icon"]), i');
    for (const orig of origIcons) {
      orig.setAttribute('data-lol-orig-icon-hidden', '1');
    }

    // Also handle mock/text-only icon containers without deleting badge spans
    if (origIcons.length === 0) {
      for (const node of Array.from(container.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
          const wrap = document.createElement('span');
          wrap.setAttribute('data-lol-orig-text-wrap', '1');
          wrap.setAttribute('data-lol-orig-icon-hidden', '1');
          wrap.textContent = node.textContent;
          container.replaceChild(wrap, node);
        }
      }
    }

    const svg = createLolSvg(iconKey, sizeClass);
    container.prepend(svg);
  }

  function apply() {
    if (typeof document === 'undefined') return;

    // 1. Global Left Navigation Rail icons
    const navLinks = document.querySelectorAll('.ic-app-header__menu-list-link');
    for (const link of navLinks) {
      const iconContainer = link.querySelector('.menu-item-icon-container');
      if (!iconContainer) continue;
      // Preserve user profile avatar photos if present
      if (iconContainer.querySelector('img, .ic-avatar')) continue;

      const labelEl = link.querySelector('.menu-item__text');
      const key = matchIconKey({
        id: link.id || '',
        href: link.getAttribute('href') || '',
        label: (labelEl?.textContent || link.getAttribute('aria-label') || '').trim(),
        className: link.className || ''
      });

      if (key) {
        swapIconInContainer(iconContainer, key, 'lol-icon-nav');
      }
    }

    // 2. Dashboard Card Quick-Action footer icons (insert inside .ic-DashboardCard__action-layout if present)
    const actionLinks = document.querySelectorAll('.ic-DashboardCard__action');
    for (const action of actionLinks) {
      const key = matchIconKey({
        id: action.id || '',
        href: action.getAttribute('href') || '',
        label: action.getAttribute('title') || action.getAttribute('aria-label') || '',
        className: `${action.className || ''} ${action.querySelector('i')?.className || ''}`
      });

      if (key) {
        const target = action.querySelector('.ic-DashboardCard__action-layout') || action;
        swapIconInContainer(target, key, 'lol-icon-action');
      }
    }
  }

  function revert() {
    if (typeof document === 'undefined') return;
    for (const el of document.querySelectorAll('[data-lol-canvas="lol-icon"]')) {
      el.remove();
    }
    for (const wrap of document.querySelectorAll('[data-lol-orig-text-wrap]')) {
      wrap.replaceWith(document.createTextNode(wrap.textContent || ''));
    }
    for (const orig of document.querySelectorAll('[data-lol-orig-icon-hidden]')) {
      orig.removeAttribute('data-lol-orig-icon-hidden');
    }
  }

  root.lolIcons = {
    LOL_ICONS,
    matchIconKey,
    apply,
    revert
  };
})();
