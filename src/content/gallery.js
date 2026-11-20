(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const { utils, picker } = root;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Crisp League of Legends Champion Select warrior helm / crest silhouette
  const CHAMPION_SELECT_ICON_PATH =
    'M12 2L4.5 5.4V11.2C4.5 16.3 7.8 20.6 12 22.5C16.2 20.6 19.5 16.3 19.5 11.2V5.4L12 2ZM12 5.4L16.3 7.5L15.1 13.6L12 15.8L8.9 13.6L7.7 7.5L12 5.4ZM12 7.8L10 9.1L10.7 12.2L12 13.1L13.3 12.2L14 9.1L12 7.8ZM9.6 16.2L12 17.9L14.4 16.2L12 19.8L9.6 16.2Z';

  function makeSvgIcon(pathD, viewBox = '0 0 24 24') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', pathD);
    svg.appendChild(path);
    return svg;
  }

  /**
   * Builds a crisp, dead-center vertical three-dot ellipsis SVG so Canvas's native
   * 3-dot course menu button matches the exact optical weight & alignment of our
   * Champion Select button across Compact, Canvas Default, and Tall Portrait sizes.
   */
  function makeCleanMoreDotsSvg() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('data-lol-canvas', 'more-dots');
    svg.classList.add('lol-more-dots-icon');
    for (const cy of [5.5, 12, 18.5]) {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', '12');
      circle.setAttribute('cy', String(cy));
      circle.setAttribute('r', '2.1');
      svg.appendChild(circle);
    }
    return svg;
  }

  /**
   * Builds an authentic two-tone League of Legends Champion Mastery winged crest + gem SVG.
   */
  function makeMasteryCrestSvg(wingColor, gemColor) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('lol-mastery-crest');

    // Gold winged shield crest
    const wings = document.createElementNS(SVG_NS, 'path');
    wings.setAttribute(
      'd',
      'M12 2L14.8 5.2L21 4.2L18.2 10.6L20 14.2L12 21.8L4 14.2L5.8 10.6L3 4.2L9.2 5.2L12 2ZM12 5.2L9.9 7.5L6.5 7L8.1 10.8L6.9 13.4L12 18.4L17.1 13.4L15.9 10.8L17.5 7L14.1 7.5L12 5.2Z'
    );
    wings.setAttribute('fill', wingColor || '#d4aa52');

    // Center Mastery crystal diamond (cyan M7, purple M6, crimson M5, gold M4, etc.)
    const gem = document.createElementNS(SVG_NS, 'path');
    gem.setAttribute('d', 'M12 7.2L15.2 11.8L12 16.4L8.8 11.8L12 7.2Z');
    gem.setAttribute('fill', gemColor || '#1ce8dc');

    svg.append(wings, gem);
    return svg;
  }

  /**
   * Non-destructively normalizes Canvas's native 3-dot options button glyph so it
   * never mis-scales or drifts off-center when switching card sizes.
   */
  function polishNativeMoreButton(cardEl) {
    const moreBtn = cardEl.querySelector('.ic-DashboardCard__header-button');
    if (!moreBtn || moreBtn.querySelector('[data-lol-canvas="more-dots"]')) return;

    // Hide Canvas's internal icon/text nodes non-destructively (keeps React click handler intact)
    for (const child of moreBtn.querySelectorAll('svg:not([data-lol-canvas="more-dots"]), i')) {
      child.setAttribute('data-lol-orig-icon-hidden', '1');
    }
    for (const node of Array.from(moreBtn.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
        const wrap = document.createElement('span');
        wrap.setAttribute('data-lol-orig-text-wrap', '1');
        wrap.setAttribute('data-lol-orig-icon-hidden', '1');
        wrap.textContent = node.textContent;
        moreBtn.replaceChild(wrap, node);
      }
    }

    moreBtn.appendChild(makeCleanMoreDotsSvg());
  }

  function getCardCourseMetadata(cardEl, fallbackIdx) {
    const linkEl = cardEl.querySelector('.ic-DashboardCard__link');
    const titleEl = cardEl.querySelector('.ic-DashboardCard__header-title');
    const subtitleEl = cardEl.querySelector('.ic-DashboardCard__header-subtitle');

    const href = linkEl?.getAttribute('href') || '';
    const courseTitle = (titleEl?.textContent || '').trim() || `Course ${fallbackIdx + 1}`;
    const courseSubtitle = (subtitleEl?.textContent || '').trim();
    const courseId =
      utils.extractCourseIdFromHref(href) || `card_${utils.hashString(`${courseTitle}|${courseSubtitle}`)}`;

    return { courseId, courseTitle, courseSubtitle };
  }

  function resolveCardArtUrls(champion, manual, hasManualOverride, skinNum, cardSize) {
    if (!champion) return { primary: '', fallback: '' };

    const splashFallback =
      (hasManualOverride && manual.splashUrl) || utils.getSplashArtUrl(champion.id, skinNum);

    if (cardSize === 'portrait') {
      const loadingPrimary =
        (hasManualOverride && manual.artUrl) || utils.getLoadingArtUrl(champion.id, skinNum);
      return { primary: loadingPrimary, fallback: splashFallback };
    }

    const tilePrimary =
      (hasManualOverride && manual.tileUrl) ||
      utils.getDefaultTileUrl(champion.key, skinNum, champion.id);
    return { primary: tilePrimary || splashFallback, fallback: splashFallback };
  }

  function renderDashboard({
    champions,
    version,
    settings,
    courseMappings,
    gradesMap,
    onSaveMapping,
    onResetMapping
  }) {
    const container = document.getElementById('DashboardCard_Container');
    if (!container) return null;

    const cards = Array.from(container.querySelectorAll('.ic-DashboardCard'));
    if (cards.length === 0) return null;

    const cardSize = settings.cardSize || 'canvas';
    const champById = new Map(champions.map((c) => [c.id, c]));
    const usedIds = new Set();

    for (const [idx, card] of cards.entries()) {
      const meta = getCardCourseMetadata(card, idx);
      const manual = courseMappings?.[meta.courseId];
      if (manual?.champId && champById.has(manual.champId)) {
        usedIds.add(manual.champId);
      }
    }

    const artCache = {};

    for (const [idx, card] of cards.entries()) {
      const meta = getCardCourseMetadata(card, idx);
      const manual = courseMappings?.[meta.courseId];
      let champion = manual?.champId ? champById.get(manual.champId) : null;
      let skinNum = manual ? Number(manual.skinNum) || 0 : 0;
      const hasManualOverride = Boolean(champion);

      if (!champion) {
        champion = utils.assignDefaultChampion(
          meta.courseId,
          champions,
          usedIds,
          settings.shuffleSeed || 0
        );
        skinNum = 0;
      }
      if (champion) usedIds.add(champion.id);

      const { primary: primaryArtUrl, fallback: fallbackArtUrl } = resolveCardArtUrls(
        champion,
        manual,
        hasManualOverride,
        skinNum,
        cardSize
      );

      if (primaryArtUrl) {
        artCache[meta.courseId] = { primary: primaryArtUrl, fallback: fallbackArtUrl };
      }

      card.style.setProperty('--lol-champ-art', primaryArtUrl ? `url("${primaryArtUrl}")` : 'none');
      card.style.setProperty('--lol-champ-fallback', fallbackArtUrl ? `url("${fallbackArtUrl}")` : 'none');
      card.dataset.lolCourseId = meta.courseId;

      const headerEl = card.querySelector('.ic-DashboardCard__header') || card;

      // Ensure native 3-dot menu icon is optically centered & properly scaled
      polishNativeMoreButton(card);

      // 1. Togglable Champion Mastery Grade Badge (top-left, only shown when course has a grade)
      const gradeInfo = gradesMap?.get(meta.courseId) || null;
      const mastery = gradeInfo ? utils.getMasteryTierFromScore(gradeInfo.score) : null;
      const formattedGrade = gradeInfo ? utils.formatGradeBadge(gradeInfo.score, gradeInfo.grade) : '';
      let masteryBadge = headerEl.querySelector('[data-lol-canvas="mastery-badge"]');

      if (settings.showMasteryGrades && mastery && formattedGrade) {
        if (!masteryBadge) {
          masteryBadge = document.createElement('div');
          masteryBadge.className = 'lol-card-mastery';
          masteryBadge.setAttribute('data-lol-canvas', 'mastery-badge');
          headerEl.appendChild(masteryBadge);
        }
        const sig = `${mastery.level}|${formattedGrade}`;
        if (masteryBadge.dataset.sig !== sig) {
          masteryBadge.dataset.sig = sig;
          masteryBadge.title = `Champion ${mastery.name} · ${formattedGrade}`;
          masteryBadge.style.setProperty('--lol-mastery-gem', mastery.gemColor);
          masteryBadge.style.setProperty('--lol-mastery-border', mastery.borderColor);
          masteryBadge.style.setProperty('--lol-mastery-glow', mastery.glow);
          masteryBadge.textContent = '';

          const crest = makeMasteryCrestSvg(mastery.wingColor, mastery.gemColor);

          const levelEl = document.createElement('span');
          levelEl.className = 'lol-mastery-level';
          levelEl.textContent = mastery.label;

          const gradeEl = document.createElement('span');
          gradeEl.className = 'lol-mastery-grade';
          gradeEl.textContent = formattedGrade;

          masteryBadge.append(crest, levelEl, gradeEl);
        }
      } else if (masteryBadge) {
        masteryBadge.remove();
      }

      // 2. Champion Select Button (paired cleanly beside Canvas's native 3-dot button)
      let pickerBtn = headerEl.querySelector('[data-lol-canvas="picker-btn"]');
      if (!pickerBtn) {
        pickerBtn = document.createElement('button');
        pickerBtn.type = 'button';
        pickerBtn.className = 'lol-card-picker-btn';
        pickerBtn.setAttribute('data-lol-canvas', 'picker-btn');
        pickerBtn.setAttribute('aria-label', `Champion Select for ${meta.courseTitle}`);
        pickerBtn.title = 'Champion Select';
        pickerBtn.appendChild(makeSvgIcon(CHAMPION_SELECT_ICON_PATH));
        headerEl.appendChild(pickerBtn);
      }

      pickerBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        picker.openPicker({
          courseId: meta.courseId,
          courseTitle: meta.courseTitle,
          champions,
          version,
          cardSize,
          currentChampId: champion?.id,
          currentSkinNum: skinNum,
          hasManualOverride,
          onSave: async (cid, mapping) => {
            await onSaveMapping(cid, mapping);
            card.classList.remove('lol-lockin-flash');
            void card.offsetWidth;
            card.classList.add('lol-lockin-flash');
          },
          onReset: onResetMapping
        });
      };
    }

    return artCache;
  }

  function teardown() {
    picker.closePicker();
    for (const el of document.querySelectorAll('[data-lol-canvas]')) {
      el.remove();
    }
    for (const wrap of document.querySelectorAll('.ic-DashboardCard__header-button [data-lol-orig-text-wrap]')) {
      wrap.replaceWith(document.createTextNode(wrap.textContent || ''));
    }
    for (const orig of document.querySelectorAll('.ic-DashboardCard__header-button [data-lol-orig-icon-hidden]')) {
      orig.removeAttribute('data-lol-orig-icon-hidden');
    }
    for (const card of document.querySelectorAll('.ic-DashboardCard')) {
      card.style.removeProperty('--lol-champ-art');
      card.style.removeProperty('--lol-champ-fallback');
      card.classList.remove('lol-lockin-flash');
      delete card.dataset.lolCourseId;
    }
  }

  root.gallery = {
    renderDashboard,
    teardown
  };
})();
