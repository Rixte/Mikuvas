(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const { api, utils } = root;

  const MODAL_ROOT_ID = 'lol-canvas-picker-root';

  function closePicker() {
    const existing = document.getElementById(MODAL_ROOT_ID);
    if (existing) existing.remove();
    document.removeEventListener('keydown', handleEscKey);
  }

  function handleEscKey(e) {
    if (e.key === 'Escape') {
      closePicker();
    }
  }

  /**
   * Opens the Champion & Skin Picker modal for a specific Canvas course.
   */
  function openPicker({
    courseId,
    courseTitle,
    champions,
    version,
    cardSize = 'canvas',
    currentChampId,
    currentSkinNum = 0,
    hasManualOverride = false,
    onSave,
    onReset
  }) {
    closePicker();

    const champList = Array.isArray(champions) ? champions : [];
    const initialChamp =
      champList.find((c) => c.id === currentChampId) ||
      champList[0] || { id: 'Ahri', key: '103', name: 'Ahri', title: 'the Nine-Tailed Fox', tags: ['Mage'] };

    let selectedChamp = initialChamp;
    let availableSkins = [];
    let selectedSkin = {
      id: 0,
      num: Number(currentSkinNum) || 0,
      name: 'Default',
      tileUrl: utils.getDefaultTileUrl(initialChamp.key, Number(currentSkinNum) || 0, initialChamp.id),
      loadScreenUrl: utils.getLoadingArtUrl(initialChamp.id, Number(currentSkinNum) || 0),
      splashUrl: utils.getSplashArtUrl(initialChamp.id, Number(currentSkinNum) || 0)
    };
    let searchQuery = '';
    let activeRole = 'All';
    let skinFetchToken = 0;

    const backdrop = document.createElement('div');
    backdrop.id = MODAL_ROOT_ID;
    backdrop.setAttribute('data-lol-canvas', 'picker-modal');
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', `Select Champion for ${courseTitle}`);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closePicker();
    });

    const modal = document.createElement('div');
    modal.className = 'lol-picker-modal';

    // Header
    const header = document.createElement('div');
    header.className = 'lol-picker-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'lol-picker-title-wrap';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'lol-picker-eyebrow';
    eyebrow.textContent = 'Course Artwork · Champion & Skin';

    const heading = document.createElement('h2');
    heading.className = 'lol-picker-title';
    heading.textContent = courseTitle || `Course ${courseId}`;

    titleWrap.append(eyebrow, heading);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'lol-picker-close';
    closeBtn.setAttribute('aria-label', 'Close champion picker');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closePicker);

    header.append(titleWrap, closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'lol-picker-body';

    // Left Roster Pane
    const rosterPane = document.createElement('div');
    rosterPane.className = 'lol-picker-roster-pane';

    const controls = document.createElement('div');
    controls.className = 'lol-picker-controls';

    const searchWrap = document.createElement('div');
    searchWrap.className = 'lol-search-wrap';

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'lol-search-input';
    searchInput.placeholder = 'Search champion...';
    searchInput.setAttribute('aria-label', 'Search champions');
    searchWrap.appendChild(searchInput);

    const roleBar = document.createElement('div');
    roleBar.className = 'lol-role-pills';

    const roleButtons = [];
    for (const role of utils.ROLE_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lol-role-pill${role === 'All' ? ' active' : ''}`;
      btn.textContent = role;
      btn.addEventListener('click', () => {
        activeRole = role;
        for (const rb of roleButtons) {
          rb.classList.toggle('active', rb === btn);
        }
        renderGrid();
      });
      roleButtons.push(btn);
      roleBar.appendChild(btn);
    }

    controls.append(searchWrap, roleBar);

    const grid = document.createElement('div');
    grid.className = 'lol-picker-grid';

    rosterPane.append(controls, grid);

    // Right Preview & Skin Selection Pane
    const previewPane = document.createElement('div');
    previewPane.className = 'lol-picker-preview-pane';

    const previewFrame = document.createElement('div');
    previewFrame.className = 'lol-preview-frame';

    const previewImg = document.createElement('img');
    previewImg.alt = selectedChamp.name;
    previewImg.addEventListener('error', () => {
      const splashFallback = utils.getSplashArtUrl(selectedChamp.id, selectedSkin.num);
      if (previewImg.src !== splashFallback) {
        previewImg.src = splashFallback;
      } else {
        const baseSplash = utils.getSplashArtUrl(selectedChamp.id, 0);
        if (previewImg.src !== baseSplash) previewImg.src = baseSplash;
      }
    });

    const previewOverlay = document.createElement('div');
    previewOverlay.className = 'lol-preview-overlay';

    const previewName = document.createElement('div');
    previewName.className = 'lol-preview-champ-name';

    const previewTitle = document.createElement('div');
    previewTitle.className = 'lol-preview-champ-title';

    previewOverlay.append(previewName, previewTitle);
    previewFrame.append(previewImg, previewOverlay);

    const skinHeading = document.createElement('h3');
    skinHeading.className = 'lol-skin-heading';
    skinHeading.textContent = 'Select Skin';

    const skinList = document.createElement('div');
    skinList.className = 'lol-skin-list';

    previewPane.append(previewFrame, skinHeading, skinList);

    body.append(rosterPane, previewPane);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'lol-picker-footer';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'lol-btn-secondary';
    resetBtn.textContent = hasManualOverride ? 'Reset to Auto Default' : 'Cancel';
    resetBtn.addEventListener('click', () => {
      if (hasManualOverride && typeof onReset === 'function') {
        onReset(courseId);
      }
      closePicker();
    });

    const lockInBtn = document.createElement('button');
    lockInBtn.type = 'button';
    lockInBtn.className = 'lol-btn-lockin';
    lockInBtn.textContent = 'Lock In';
    lockInBtn.addEventListener('click', () => {
      if (typeof onSave === 'function') {
        onSave(courseId, {
          champId: selectedChamp.id,
          champKey: selectedChamp.key || '',
          skinNum: Number(selectedSkin.num) || 0,
          skinId: selectedSkin.id ?? null,
          skinName: selectedSkin.name || 'Default',
          tileUrl: selectedSkin.tileUrl || utils.getDefaultTileUrl(selectedChamp.key, selectedSkin.num, selectedChamp.id),
          artUrl: selectedSkin.loadScreenUrl || utils.getLoadingArtUrl(selectedChamp.id, selectedSkin.num),
          splashUrl: selectedSkin.splashUrl || utils.getSplashArtUrl(selectedChamp.id, selectedSkin.num)
        });
      }
      closePicker();
    });

    footer.append(resetBtn, lockInBtn);

    modal.append(header, body, footer);
    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);
    document.addEventListener('keydown', handleEscKey);

    function getSkinPreviewUrl(skin) {
      if (cardSize === 'portrait') {
        return skin.loadScreenUrl || utils.getLoadingArtUrl(selectedChamp.id, skin.num);
      }
      return (
        skin.tileUrl ||
        utils.getDefaultTileUrl(selectedChamp.key, skin.num, selectedChamp.id) ||
        skin.splashUrl ||
        utils.getSplashArtUrl(selectedChamp.id, skin.num)
      );
    }

    function updatePreview() {
      previewImg.src = getSkinPreviewUrl(selectedSkin);
      previewImg.alt = `${selectedChamp.name} — ${selectedSkin.name}`;
      previewName.textContent = selectedChamp.name;
      previewTitle.textContent =
        selectedSkin.name && selectedSkin.name !== 'Default'
          ? selectedSkin.name
          : utils.formatChampionTitle(selectedChamp.title);
    }

    function renderSkinChips() {
      skinList.textContent = '';
      for (const skin of availableSkins) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `lol-skin-chip${skin.num === selectedSkin.num ? ' selected' : ''}`;
        chip.textContent = skin.name;
        chip.title = skin.name;
        chip.addEventListener('click', () => {
          selectedSkin = skin;
          renderSkinChips();
          updatePreview();
        });
        skinList.appendChild(chip);
      }
    }

    async function loadSkinsForChampion(champ, preserveSelection) {
      const token = ++skinFetchToken;
      skinList.textContent = '';
      const loadingChip = document.createElement('span');
      loadingChip.className = 'lol-skin-chip';
      loadingChip.textContent = 'Loading skins...';
      skinList.appendChild(loadingChip);

      let skins = [{
        id: 0,
        num: 0,
        name: 'Default',
        tileUrl: utils.getDefaultTileUrl(champ.key, 0, champ.id),
        loadScreenUrl: utils.getLoadingArtUrl(champ.id, 0),
        splashUrl: utils.getSplashArtUrl(champ.id, 0)
      }];

      try {
        if (api?.runtime?.sendMessage) {
          const res = await api.runtime.sendMessage({
            type: 'GET_CHAMPION_SKINS',
            champId: champ.id,
            champKey: champ.key || ''
          });
          if (res?.ok && Array.isArray(res.skins) && res.skins.length > 0) {
            skins = res.skins;
          }
        }
      } catch {
        // Fallback to Default skin
      }

      if (token !== skinFetchToken) return;

      availableSkins = skins;
      if (preserveSelection) {
        selectedSkin = skins.find((s) => Number(s.num) === Number(selectedSkin.num)) || skins[0];
      } else {
        selectedSkin = skins[0];
      }

      renderSkinChips();
      updatePreview();
    }

    function renderGrid() {
      const q = searchQuery.trim().toLowerCase();
      grid.textContent = '';

      const filtered = champList.filter((champ) => {
        if (activeRole !== 'All' && !(champ.tags || []).includes(activeRole)) return false;
        if (q) {
          const hay = `${champ.name} ${champ.title} ${(champ.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.style.gridColumn = '1 / -1';
        empty.style.padding = '24px 8px';
        empty.style.textAlign = 'center';
        empty.style.color = '#9eb0c4';
        empty.textContent = 'No champions match your search.';
        grid.appendChild(empty);
        return;
      }

      const frag = document.createDocumentFragment();
      for (const champ of filtered) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = `lol-champ-tile${champ.id === selectedChamp.id ? ' selected' : ''}`;
        tile.title = `${champ.name} — ${utils.formatChampionTitle(champ.title)}`;

        const img = document.createElement('img');
        img.loading = 'lazy';
        img.src = utils.getSquareIconUrl(version, champ.id);
        img.alt = champ.name;

        const nameEl = document.createElement('span');
        nameEl.className = 'lol-champ-tile-name';
        nameEl.textContent = champ.name;

        tile.append(img, nameEl);
        tile.addEventListener('click', () => {
          selectedChamp = champ;
          selectedSkin = {
            id: 0,
            num: 0,
            name: 'Default',
            tileUrl: utils.getDefaultTileUrl(champ.key, 0, champ.id),
            loadScreenUrl: utils.getLoadingArtUrl(champ.id, 0),
            splashUrl: utils.getSplashArtUrl(champ.id, 0)
          };
          for (const el of grid.querySelectorAll('.lol-champ-tile')) {
            el.classList.toggle('selected', el === tile);
          }
          updatePreview();
          loadSkinsForChampion(champ, false);
        });

        frag.appendChild(tile);
      }
      grid.appendChild(frag);
    }

    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      renderGrid();
    });

    updatePreview();
    renderGrid();
    loadSkinsForChampion(selectedChamp, true);
    searchInput.focus();
  }

  root.picker = {
    openPicker,
    closePicker
  };
})();
