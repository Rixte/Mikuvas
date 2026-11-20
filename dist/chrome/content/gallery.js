(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const { utils, picker } = root;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const ROLE_PATHS = {
    All: 'M12 2L14.8 8.6L22 9.2L16.5 13.9L18.2 21L12 17.2L5.8 21L7.5 13.9L2 9.2L9.2 8.6L12 2Z',
    Fighter: 'M20.5 3.5L15 5L8.2 11.8L6.1 9.7L4.7 11.1L7.4 13.8L3.5 17.7L6.3 20.5L10.2 16.6L12.9 19.3L14.3 17.9L12.2 15.8L19 9L20.5 3.5Z',
    Mage: 'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9L12 2Z',
    Assassin: 'M19.5 3L11.5 11L9 8.5L7.5 10L10 12.5L4.5 18L6 19.5L11.5 14L14 16.5L15.5 15L13 12.5L21 4.5L19.5 3Z',
    Marksman: 'M12 2A10 10 0 1 0 22 12A10 10 0 0 0 12 2ZM12 6A6 6 0 1 1 6 12A6 6 0 0 1 12 6ZM12 9.5A2.5 2.5 0 1 0 14.5 12A2.5 2.5 0 0 0 12 9.5Z',
    Support: 'M12 3L4 7V12C4 16.8 7.4 21 12 22C16.6 21 20 16.8 20 12V7L12 3ZM13 15H11V13H9V11H11V9H13V11H15V13H13V15Z',
    Tank: 'M12 2L4 5.5V11.5C4 16.9 7.4 21.3 12 22.5C16.6 21.3 20 16.9 20 11.5V5.5L12 2ZM12 5.2L17.2 7.5V11.5C17.2 15.3 15 18.6 12 19.7C9 18.6 6.8 15.3 6.8 11.5V7.5L12 5.2Z'
  };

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
   * Non-destructive Dashboard Champion Gallery Engine.
   * Augments native .ic-DashboardCard nodes in place without mutating React subtrees.
   */
  const filterState = {
    query: '',
    role: 'All',
    term: 'All'
  };

  let cardMetaMap = new Map();

  function getCardCourseMetadata(cardEl, fallbackIdx) {
    const linkEl = cardEl.querySelector('.ic-DashboardCard__link');
    const titleEl = cardEl.querySelector('.ic-DashboardCard__header-title');
    const subtitleEl = cardEl.querySelector('.ic-DashboardCard__header-subtitle');
    const termEl = cardEl.querySelector('.ic-DashboardCard__header-term');

    const href = linkEl?.getAttribute('href') || '';
    const courseTitle = (titleEl?.textContent || '').trim() || `Course ${fallbackIdx + 1}`;
    const courseSubtitle = (subtitleEl?.textContent || '').trim();
    const term = (termEl?.textContent || '').trim();
    const courseId = utils.extractCourseIdFromHref(href) || `card_${utils.hashString(`${courseTitle}|${courseSubtitle}`)}`;

    return { courseId, courseTitle, courseSubtitle, term };
  }

  function applyCardFilters(container) {
    const cards = container.querySelectorAll('.ic-DashboardCard');
    let visibleCount = 0;

    for (const card of cards) {
      const meta = cardMetaMap.get(card);
      const matches = utils.matchesGalleryFilter(meta, filterState);
      card.classList.toggle('lol-card-hidden', !matches);
      if (matches) visibleCount++;
    }

    const countEl = container.querySelector('.lol-roster-count');
    if (countEl) {
      countEl.textContent = `${visibleCount} / ${cards.length} Champions`;
    }

    let emptyBanner = container.querySelector('.lol-empty-filter-banner');
    if (cards.length > 0 && visibleCount === 0) {
      if (!emptyBanner) {
        emptyBanner = document.createElement('div');
        emptyBanner.className = 'lol-empty-filter-banner';
        emptyBanner.setAttribute('data-lol-canvas', 'empty-banner');
        emptyBanner.textContent = 'No courses match the active Champion Gallery filter.';
        const box = container.querySelector('.ic-DashboardCard__box') || container;
        box.appendChild(emptyBanner);
      }
    } else if (emptyBanner) {
      emptyBanner.remove();
    }
  }

  function updateTermDropdown(container) {
    const select = container.querySelector('.lol-term-select');
    if (!select) return;

    const terms = new Set();
    for (const meta of cardMetaMap.values()) {
      if (meta.term) terms.add(meta.term);
    }

    const sortedTerms = Array.from(terms).sort();
    const currentKey = sortedTerms.join('|');
    if (select.dataset.termsSignature === currentKey) return;
    select.dataset.termsSignature = currentKey;

    if (!sortedTerms.includes(filterState.term)) {
      filterState.term = 'All';
    }

    select.textContent = '';
    const allOpt = document.createElement('option');
    allOpt.value = 'All';
    allOpt.textContent = 'All Terms';
    select.appendChild(allOpt);

    for (const t of sortedTerms) {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t;
      select.appendChild(opt);
    }
    select.value = filterState.term;
    select.style.display = sortedTerms.length > 0 ? '' : 'none';
  }

  function ensureFilterToolbar(container, { onShuffle }) {
    let toolbar = container.querySelector('.lol-gallery-toolbar');
    if (toolbar) return toolbar;

    toolbar = document.createElement('div');
    toolbar.className = 'lol-gallery-toolbar';
    toolbar.setAttribute('data-lol-canvas', 'filter-toolbar');

    const left = document.createElement('div');
    left.className = 'lol-toolbar-left';

    // Search input
    const searchWrap = document.createElement('div');
    searchWrap.className = 'lol-search-wrap';

    const searchIcon = makeSvgIcon(
      'M15.5 14H14.71L14.43 13.73A6.471 6.471 0 0 0 16 9.5A6.5 6.5 0 1 0 9.5 16C11.11 16 12.59 15.41 13.73 14.43L14 14.71V15.5L19 20.49L20.49 19L15.5 14ZM9.5 14C7.01 14 5 11.99 5 9.5C5 7.01 7.01 5 9.5 5C11.99 5 14 7.01 14 9.5C14 11.99 11.99 14 9.5 14Z'
    );
    searchIcon.classList.add('lol-search-icon');

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'lol-search-input';
    searchInput.placeholder = 'Search courses or champions...';
    searchInput.setAttribute('aria-label', 'Filter courses and champions');
    searchInput.value = filterState.query;

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = `lol-search-clear${filterState.query ? ' visible' : ''}`;
    clearBtn.setAttribute('aria-label', 'Clear search');
    clearBtn.textContent = '×';

    searchInput.addEventListener('input', () => {
      filterState.query = searchInput.value;
      clearBtn.classList.toggle('visible', Boolean(filterState.query));
      applyCardFilters(container);
    });

    clearBtn.addEventListener('click', () => {
      filterState.query = '';
      searchInput.value = '';
      clearBtn.classList.remove('visible');
      applyCardFilters(container);
      searchInput.focus();
    });

    searchWrap.append(searchIcon, searchInput, clearBtn);

    // Role filter pills
    const rolePills = document.createElement('div');
    rolePills.className = 'lol-role-pills';

    const pillButtons = [];
    for (const role of utils.ROLE_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lol-role-pill${filterState.role === role ? ' active' : ''}`;
      btn.append(makeSvgIcon(ROLE_PATHS[role] || ROLE_PATHS.All), document.createTextNode(role));
      btn.addEventListener('click', () => {
        filterState.role = role;
        for (const p of pillButtons) {
          p.classList.toggle('active', p === btn);
        }
        applyCardFilters(container);
      });
      pillButtons.push(btn);
      rolePills.appendChild(btn);
    }

    left.append(searchWrap, rolePills);

    // Right controls (Term select, count, shuffle)
    const right = document.createElement('div');
    right.className = 'lol-toolbar-right';

    const termSelect = document.createElement('select');
    termSelect.className = 'lol-term-select';
    termSelect.setAttribute('aria-label', 'Filter by academic term');
    termSelect.addEventListener('change', () => {
      filterState.term = termSelect.value;
      applyCardFilters(container);
    });

    const countEl = document.createElement('span');
    countEl.className = 'lol-roster-count';

    const shuffleBtn = document.createElement('button');
    shuffleBtn.type = 'button';
    shuffleBtn.className = 'lol-toolbar-btn';
    shuffleBtn.title = 'Shuffle auto-assigned champions (keeps your manually locked-in courses)';
    shuffleBtn.textContent = 'Shuffle Defaults';
    shuffleBtn.addEventListener('click', () => {
      if (typeof onShuffle === 'function') onShuffle();
    });

    right.append(termSelect, countEl, shuffleBtn);
    toolbar.append(left, right);

    // Insert cleanly before Canvas's card box without mutating React's card container children
    const cardBox = container.querySelector('.ic-DashboardCard__box') || container.firstElementChild;
    if (cardBox && cardBox.parentNode === container) {
      container.insertBefore(toolbar, cardBox);
    } else {
      container.prepend(toolbar);
    }

    return toolbar;
  }

  function renderDashboard({
    champions,
    version,
    settings,
    courseMappings,
    gradesMap,
    onSaveMapping,
    onResetMapping,
    onShuffle
  }) {
    const container = document.getElementById('DashboardCard_Container');
    if (!container) return;

    const cards = Array.from(container.querySelectorAll('.ic-DashboardCard'));
    if (cards.length === 0) return;

    // Manage optional filter bar
    if (settings.showFilterBar) {
      ensureFilterToolbar(container, { onShuffle });
    } else {
      container.querySelector('.lol-gallery-toolbar')?.remove();
      filterState.query = '';
      filterState.role = 'All';
      filterState.term = 'All';
    }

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

    const nextMetaMap = new Map();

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
      const artUrl = champion ? utils.getLoadingArtUrl(champion.id, skinNum) : '';

      // Apply CSS custom properties on the card (safe, non-destructive)
      card.style.setProperty('--lol-champ-art', artUrl ? `url("${artUrl}")` : 'none');
      card.style.setProperty('--lol-tier-color', rankTier.color);
      card.style.setProperty('--lol-tier-accent', rankTier.accent);
      card.style.setProperty('--lol-tier-glow', rankTier.glow);
      card.dataset.lolCourseId = meta.courseId;

      const headerEl = card.querySelector('.ic-DashboardCard__header') || card;
      const headerContentEl =
        card.querySelector('.ic-DashboardCard__header_content, .ic-DashboardCard__header-content') ||
        headerEl;

      // 1. Top-left Mastery / Rank Crest + Role Tag
      let topBadges = headerEl.querySelector('[data-lol-canvas="top-badges"]');
      if (settings.showMasteryBadges) {
        if (!topBadges) {
          topBadges = document.createElement('div');
          topBadges.className = 'lol-card-top-badges';
          topBadges.setAttribute('data-lol-canvas', 'top-badges');
          headerEl.appendChild(topBadges);
        }
        const badgeSig = `${rankTier.tier}|${gradeInfo?.score ?? ''}|${gradeInfo?.grade ?? ''}|${champion?.tags?.[0] || ''}`;
        if (topBadges.dataset.sig !== badgeSig) {
          topBadges.dataset.sig = badgeSig;
          topBadges.textContent = '';

          const masteryEl = document.createElement('div');
          masteryEl.className = 'lol-mastery-badge';
          masteryEl.appendChild(
            makeSvgIcon('M12 2L15.2 6.8L21 7.6L16.8 11.8L17.8 17.6L12 14.8L6.2 17.6L7.2 11.8L3 7.6L8.8 6.8L12 2Z')
          );

          const tierLabel = document.createElement('span');
          tierLabel.textContent = rankTier.hasScore ? rankTier.tier : 'Mastery';
          masteryEl.appendChild(tierLabel);

          const formattedGrade = utils.formatGradeBadge(gradeInfo?.score, gradeInfo?.grade);
          if (formattedGrade) {
            const gradeSpan = document.createElement('span');
            gradeSpan.className = 'lol-mastery-grade';
            gradeSpan.textContent = formattedGrade;
            masteryEl.appendChild(gradeSpan);
          }

          topBadges.appendChild(masteryEl);

          if (champion?.tags?.[0]) {
            const roleEl = document.createElement('div');
            roleEl.className = 'lol-role-badge';
            roleEl.textContent = champion.tags.slice(0, 2).join(' · ');
            topBadges.appendChild(roleEl);
          }
        }
      } else if (topBadges) {
        topBadges.remove();
      }

      // 2. Top-right Champion Picker Button (sits cleanly beside Canvas's native 3-dot menu)
      let pickerBtn = headerEl.querySelector('[data-lol-canvas="picker-btn"]');
      if (!pickerBtn) {
        pickerBtn = document.createElement('button');
        pickerBtn.type = 'button';
        pickerBtn.className = 'lol-card-picker-btn';
        pickerBtn.setAttribute('data-lol-canvas', 'picker-btn');
        pickerBtn.setAttribute('aria-label', `Change champion for ${meta.courseTitle}`);
        pickerBtn.title = 'Change Champion & Skin';
        pickerBtn.appendChild(
          makeSvgIcon('M12 2L4 5V11C4 16.55 7.41 21.74 12 23C16.59 21.74 20 16.55 20 11V5L12 2ZM12 7C13.66 7 15 8.34 15 10C15 11.66 13.66 13 12 13C10.34 13 9 11.66 9 10C9 8.34 10.34 7 12 7ZM12 19.2C9.5 19.2 7.29 17.92 6 15.98C6.03 13.99 10 12.9 12 12.9C13.99 12.9 17.97 13.99 18 15.98C16.71 17.92 14.5 19.2 12 19.2Z')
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

      // 3. Subtle Champion Caption placed right before native .ic-DashboardCard__link
      let caption = headerContentEl.querySelector('[data-lol-canvas="champ-caption"]');
      if (champion) {
        if (!caption) {
          caption = document.createElement('div');
          caption.className = 'lol-champ-caption';
          caption.setAttribute('data-lol-canvas', 'champ-caption');
          const linkEl = headerContentEl.querySelector('.ic-DashboardCard__link');
          if (linkEl && linkEl.parentNode === headerContentEl) {
            headerContentEl.insertBefore(caption, linkEl);
          } else {
            headerContentEl.prepend(caption);
          }
        }
        const capSig = `${champion.id}|${champion.title}`;
        if (caption.dataset.sig !== capSig) {
          caption.dataset.sig = capSig;
          caption.textContent = '';

          const nameSpan = document.createElement('span');
          nameSpan.className = 'lol-champ-caption-name';
          nameSpan.textContent = champion.name;

          const sepSpan = document.createElement('span');
          sepSpan.className = 'lol-champ-caption-sep';
          sepSpan.textContent = '•';

          const titleSpan = document.createElement('span');
          titleSpan.className = 'lol-champ-caption-title';
          titleSpan.textContent = utils.formatChampionTitle(champion.title);

          caption.append(nameSpan, sepSpan, titleSpan);
        }
      }

      nextMetaMap.set(card, {
        ...meta,
        championId: champion?.id || '',
        championName: champion?.name || '',
        championTitle: champion?.title || '',
        championTags: champion?.tags || []
      });
    }

    cardMetaMap = nextMetaMap;
    updateTermDropdown(container);
    applyCardFilters(container);
  }

  /**
   * Completely removes all injected gallery DOM elements and CSS custom properties,
   * restoring 100% vanilla Canvas without requiring a page reload.
   */
  function teardown() {
    picker.closePicker();
    for (const el of document.querySelectorAll('[data-lol-canvas]')) {
      el.remove();
    }
    for (const card of document.querySelectorAll('.ic-DashboardCard')) {
      card.style.removeProperty('--lol-champ-art');
      card.style.removeProperty('--lol-tier-color');
      card.style.removeProperty('--lol-tier-accent');
      card.style.removeProperty('--lol-tier-glow');
      card.classList.remove('lol-card-hidden', 'lol-lockin-flash');
      delete card.dataset.lolCourseId;
    }
    cardMetaMap.clear();
  }

  root.gallery = {
    renderDashboard,
    teardown
  };
})();
