(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const { utils, picker } = root;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function makeSvgIcon(pathD, viewBox = '0 0 24 24') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', pathD);
    svg.appendChild(path);
    return svg;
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

  /**
   * Resolves the best-framed full-bleed artwork URL for the active card size:
   * - Native Canvas (262x262) & Compact (226x234): face-centered 1:1 square tileUrl
   *   with Riot HD splashUrl as fallback.
   * - Tall Portrait (248x344): vertical 9:16 loadScreenUrl.
   */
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

    // Reserve manually selected champions first so defaults don't duplicate them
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

      const gradeInfo = gradesMap?.get(meta.courseId) || null;
      const rankTier = utils.getRankTierFromScore(gradeInfo?.score ?? null);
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
      card.style.setProperty('--lol-tier-color', rankTier.color);
      card.style.setProperty('--lol-tier-accent', rankTier.accent);
      card.style.setProperty('--lol-tier-glow', rankTier.glow);
      card.dataset.lolCourseId = meta.courseId;

      const headerEl = card.querySelector('.ic-DashboardCard__header') || card;

      // 1. Optional slim Top-Left Grade / Mastery Badge
      let topBadges = headerEl.querySelector('[data-lol-canvas="top-badges"]');
      const formattedGrade = utils.formatGradeBadge(gradeInfo?.score, gradeInfo?.grade);
      if (settings.showMasteryBadges && (rankTier.hasScore || formattedGrade)) {
        if (!topBadges) {
          topBadges = document.createElement('div');
          topBadges.className = 'lol-card-top-badges';
          topBadges.setAttribute('data-lol-canvas', 'top-badges');
          headerEl.appendChild(topBadges);
        }
        const badgeSig = `${rankTier.tier}|${formattedGrade}`;
        if (topBadges.dataset.sig !== badgeSig) {
          topBadges.dataset.sig = badgeSig;
          topBadges.textContent = '';

          const masteryEl = document.createElement('div');
          masteryEl.className = 'lol-mastery-badge';
          masteryEl.appendChild(
            makeSvgIcon('M12 2L14.9 7.2L20.8 8.1L16.5 12.2L17.5 18L12 15.2L6.5 18L7.5 12.2L3.2 8.1L9.1 7.2L12 2Z')
          );

          const tierLabel = document.createElement('span');
          tierLabel.textContent = rankTier.tier;
          masteryEl.appendChild(tierLabel);

          if (formattedGrade) {
            const gradeSpan = document.createElement('span');
            gradeSpan.className = 'lol-mastery-grade';
            gradeSpan.textContent = formattedGrade;
            masteryEl.appendChild(gradeSpan);
          }

          topBadges.appendChild(masteryEl);
        }
      } else if (topBadges) {
        topBadges.remove();
      }

      // 2. Clean Top-Right Champion Picker Button (paired with Canvas's native 3-dot button)
      let pickerBtn = headerEl.querySelector('[data-lol-canvas="picker-btn"]');
      if (!pickerBtn) {
        pickerBtn = document.createElement('button');
        pickerBtn.type = 'button';
        pickerBtn.className = 'lol-card-picker-btn';
        pickerBtn.setAttribute('data-lol-canvas', 'picker-btn');
        pickerBtn.setAttribute('aria-label', `Change champion artwork for ${meta.courseTitle}`);
        pickerBtn.title = 'Change Champion & Skin';
        pickerBtn.appendChild(
          makeSvgIcon('M21 19V5C21 3.9 20.1 3 19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19ZM8.5 13.5L11 16.51L14.5 12L19 18H5L8.5 13.5Z')
        );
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
      card.style.removeProperty('--lol-tier-color');
      card.style.removeProperty('--lol-tier-accent');
      card.style.removeProperty('--lol-tier-glow');
      card.classList.remove('lol-lockin-flash');
      delete card.dataset.lolCourseId;
    }
  }

  root.gallery = {
    renderDashboard,
    teardown
  };
})();
