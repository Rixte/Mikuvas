(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const { utils, picker } = root;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Crisp League of Legends Champion Select warrior helm / crest silhouette
  const CHAMPION_SELECT_ICON_PATH =
    'M12 2L4.5 5.4V11.2C4.5 16.3 7.8 20.6 12 22.5C16.2 20.6 19.5 16.3 19.5 11.2V5.4L12 2ZM12 5.4L16.3 7.5L15.1 13.6L12 15.8L8.9 13.6L7.7 7.5L12 5.4ZM12 7.8L10 9.1L10.7 12.2L12 13.1L13.3 12.2L14 9.1L12 7.8ZM9.6 16.2L12 17.9L14.4 16.2L12 19.8L9.6 16.2Z';

  // Crisp League Client Hextech Options Cog icon (proxies clicks to Canvas's native course menu)
  const COURSE_OPTIONS_ICON_PATH =
    'M19.43 12.98C19.47 12.66 19.5 12.34 19.5 12C19.5 11.66 19.47 11.34 19.43 11.02L21.54 9.37C21.73 9.22 21.78 8.95 21.66 8.73L19.66 5.27C19.54 5.05 19.27 4.97 19.05 5.05L16.56 6.05C16.04 5.65 15.48 5.32 14.87 5.07L14.49 2.42C14.46 2.18 14.25 2 14 2H10C9.75 2 9.54 2.18 9.51 2.42L9.13 5.07C8.52 5.32 7.96 5.66 7.44 6.05L4.95 5.05C4.72 4.96 4.46 5.05 4.34 5.27L2.34 8.73C2.21 8.95 2.27 9.22 2.46 9.37L4.57 11.02C4.53 11.34 4.5 11.67 4.5 12C4.5 12.33 4.53 12.66 4.57 12.98L2.46 14.63C2.27 14.78 2.22 15.05 2.34 15.27L4.34 18.73C4.46 18.95 4.73 19.03 4.95 18.95L7.44 17.95C7.96 18.35 8.52 18.68 9.13 18.93L9.51 21.58C9.54 21.82 9.75 22 10 22H14C14.25 22 14.46 21.82 14.49 21.58L14.87 18.93C15.48 18.68 16.04 18.34 16.56 17.95L19.05 18.95C19.28 19.04 19.54 18.95 19.66 18.73L21.66 15.27C21.78 15.05 21.73 14.78 21.54 14.63L19.43 12.98ZM12 15.5C10.07 15.5 8.5 13.93 8.5 12C8.5 10.07 10.07 8.5 12 8.5C13.93 8.5 15.5 10.07 15.5 12C15.5 13.93 13.93 15.5 12 15.5Z';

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
   * Builds an authentic two-tone League of Legends Champion Mastery winged crest + gem SVG.
   */
  function makeMasteryCrestSvg(wingColor, gemColor) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('lol-mastery-crest');

    const wings = document.createElementNS(SVG_NS, 'path');
    wings.setAttribute(
      'd',
      'M12 2L14.8 5.2L21 4.2L18.2 10.6L20 14.2L12 21.8L4 14.2L5.8 10.6L3 4.2L9.2 5.2L12 2ZM12 5.2L9.9 7.5L6.5 7L8.1 10.8L6.9 13.4L12 18.4L17.1 13.4L15.9 10.8L17.5 7L14.1 7.5L12 5.2Z'
    );
    wings.setAttribute('fill', wingColor || '#d4aa52');

    const gem = document.createElementNS(SVG_NS, 'path');
    gem.setAttribute('d', 'M12 7.2L15.2 11.8L12 16.4L8.8 11.8L12 7.2Z');
    gem.setAttribute('fill', gemColor || '#1ce8dc');

    svg.append(wings, gem);
    return svg;
  }

  /**
   * Mounts a crisp custom Hextech Options button directly over Canvas's hidden
   * native 3-dot button, delegating clicks to Canvas's native React handler so
   * Course Nickname, Color, and Move menus open in the exact right position.
   */
  function ensureCustomMoreButton(headerEl, cardEl, courseTitle) {
    const nativeBtn = cardEl.querySelector('.ic-DashboardCard__header-button');
    if (!nativeBtn) return;

    let customMoreBtn = headerEl.querySelector('[data-lol-canvas="more-btn"]');
    if (!customMoreBtn) {
      customMoreBtn = document.createElement('button');
      customMoreBtn.type = 'button';
      customMoreBtn.className = 'lol-card-more-btn';
      customMoreBtn.setAttribute('data-lol-canvas', 'more-btn');
      customMoreBtn.setAttribute('aria-label', `Course options for ${courseTitle}`);
      customMoreBtn.title = 'Course Options';
      customMoreBtn.appendChild(makeSvgIcon(COURSE_OPTIONS_ICON_PATH));
      headerEl.appendChild(customMoreBtn);
    }

    customMoreBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      nativeBtn.click();
    };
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

      // Mount our clean twin Course Options button proxying Canvas's native menu
      ensureCustomMoreButton(headerEl, card, meta.courseTitle);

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
