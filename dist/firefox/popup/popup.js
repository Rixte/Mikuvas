(() => {
  'use strict';

  const { api, utils } = globalThis.Mikuvas;

  const elEnabled = document.getElementById('toggle-enabled');
  const elStatusDesc = document.getElementById('status-desc');
  const elSubpages = document.getElementById('toggle-subpages');
  const elMastery = document.getElementById('toggle-mastery');
  const elCursor = document.getElementById('toggle-cursor');
  const elIcons = document.getElementById('toggle-icons');
  const elPatchBadge = document.getElementById('patch-badge');
  const elCardSizeGroup = document.getElementById('card-size-group');
  const elSavedPresetControls = document.getElementById('saved-preset-controls');
  const elPresetSelect = document.getElementById('preset-select');
  const elApplyPreset = document.getElementById('btn-apply-preset');
  const elDeletePreset = document.getElementById('btn-delete-preset');
  const elSavePresetForm = document.getElementById('save-preset-form');
  const elPresetNameInput = document.getElementById('preset-name-input');
  const elEnableCurrent = document.getElementById('btn-enable-current');
  const elCurrentHostLabel = document.getElementById('current-host-label');
  const elDomainForm = document.getElementById('custom-domain-form');
  const elDomainInput = document.getElementById('domain-input');
  const elDomainList = document.getElementById('domain-list');
  const elToast = document.getElementById('toast');
  const elShuffle = document.getElementById('btn-shuffle');
  const elRefreshRoster = document.getElementById('btn-refresh-roster');
  const elResetMappings = document.getElementById('btn-reset-mappings');

  let settings = { ...utils.DEFAULT_SETTINGS };
  let customOrigins = [];
  let savedPresets = [];
  let courseMappings = {};
  let activeTab = null;
  let toastTimer = null;

  function showToast(msg, isError = false) {
    elToast.textContent = msg;
    elToast.classList.toggle('error', isError);
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      elToast.textContent = '';
      elToast.classList.remove('error');
    }, 3000);
  }

  function renderSettingsUI() {
    elEnabled.checked = Boolean(settings.enabled);
    elStatusDesc.textContent = settings.enabled
      ? 'Active on Canvas tabs'
      : 'Paused — showing vanilla Canvas';
    elSubpages.checked = Boolean(settings.themeSubpages);
    elMastery.checked = Boolean(settings.showMasteryGrades);
    elCursor.checked = Boolean(settings.lolCursor);
    elIcons.checked = Boolean(settings.lolIcons);

    const disableSub = !settings.enabled;
    elSubpages.disabled = disableSub;
    elMastery.disabled = disableSub;
    elCursor.disabled = disableSub;
    elIcons.disabled = disableSub;

    const currentSize = utils.CARD_SIZES.includes(settings.cardSize) ? settings.cardSize : 'canvas';
    for (const btn of elCardSizeGroup.querySelectorAll('.seg-btn')) {
      btn.classList.toggle('active', btn.dataset.size === currentSize);
    }
  }

  function renderSavedPresets() {
    elPresetSelect.textContent = '';
    if (savedPresets.length === 0) {
      elSavedPresetControls.classList.add('hidden');
      return;
    }

    elSavedPresetControls.classList.remove('hidden');
    for (const preset of savedPresets) {
      const opt = document.createElement('option');
      opt.value = preset.id;
      opt.textContent = preset.name;
      elPresetSelect.appendChild(opt);
    }
  }

  function renderCustomDomains() {
    elDomainList.textContent = '';

    for (const origin of customOrigins) {
      const host = origin.replace(/^https:\/\//, '').replace(/\/\*$/, '');
      const li = document.createElement('li');
      li.className = 'domain-item';

      const span = document.createElement('span');
      span.textContent = host;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'domain-remove';
      removeBtn.setAttribute('aria-label', `Remove ${host}`);
      removeBtn.title = `Remove ${host}`;
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => removeCustomDomain(origin));

      li.append(span, removeBtn);
      elDomainList.appendChild(li);
    }

    updateCurrentSiteButton();
  }

  function updateCurrentSiteButton() {
    if (!activeTab?.url) {
      elEnableCurrent.classList.add('hidden');
      return;
    }

    const origin = utils.normalizeCustomOrigin(activeTab.url);
    if (!origin) {
      elEnableCurrent.classList.add('hidden');
      return;
    }

    const host = origin.replace(/^https:\/\//, '').replace(/\/\*$/, '');
    const isDefaultInstructure = host === 'instructure.com' || host.endsWith('.instructure.com');
    const alreadyAdded = customOrigins.includes(origin);

    if (isDefaultInstructure || alreadyAdded) {
      elEnableCurrent.classList.add('hidden');
    } else {
      elCurrentHostLabel.textContent = host;
      elEnableCurrent.dataset.origin = origin;
      elEnableCurrent.classList.remove('hidden');
    }
  }

  async function saveSettings(partial) {
    const stored = await api.storage.get(['settings']);
    const next = { ...utils.DEFAULT_SETTINGS, ...stored.settings, ...partial };
    await api.storage.set({ settings: next });
    settings = next;
    renderSettingsUI();
  }

  async function loadSelectedPreset() {
    const id = elPresetSelect.value;
    const found = savedPresets.find((p) => p.id === id);
    if (!found) return;

    courseMappings = { ...(found.courseMappings || {}) };
    await api.storage.set({ courseMappings });
    showToast(`Loaded preset "${found.name}"`);
  }

  async function saveCurrentAsPreset(name) {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast('Enter a name for your preset.', true);
      return;
    }

    const stored = await api.storage.get(['courseMappings']);
    const latestMappings = stored?.courseMappings || courseMappings || {};
    const id = `custom:${Date.now()}`;
    const newPreset = {
      id,
      name: trimmed,
      courseMappings: latestMappings,
      createdAt: Date.now()
    };

    savedPresets = [...savedPresets, newPreset];
    await api.storage.set({ savedPresets });
    elPresetNameInput.value = '';
    renderSavedPresets();
    elPresetSelect.value = id;
    showToast(`Saved preset "${trimmed}"`);
  }

  async function deleteSelectedPreset() {
    const id = elPresetSelect.value;
    const target = savedPresets.find((p) => p.id === id);
    if (!target) return;
    savedPresets = savedPresets.filter((p) => p.id !== id);
    await api.storage.set({ savedPresets });
    renderSavedPresets();
    showToast(`Deleted "${target.name}"`);
  }

  async function addCustomDomain(rawInput, injectActiveTab = false) {
    const origin = utils.normalizeCustomOrigin(rawInput);
    if (!origin) {
      showToast('Enter a valid HTTPS domain (e.g. canvas.school.edu)', true);
      return;
    }

    const host = origin.replace(/^https:\/\//, '').replace(/\/\*$/, '');
    if (host === 'instructure.com' || host.endsWith('.instructure.com')) {
      showToast('*.instructure.com is already enabled by default.');
      return;
    }

    if (customOrigins.includes(origin)) {
      showToast(`${host} is already enabled.`);
      return;
    }

    try {
      const granted = await api.permissions.request({ origins: [origin] });
      if (!granted) {
        showToast('Permission denied — domain was not added.', true);
        return;
      }

      customOrigins = [...customOrigins, origin];
      await api.storage.set({ customOrigins });
      const registration = await api.runtime.sendMessage({ type: 'SYNC_CUSTOM_ORIGINS' });
      if (!registration?.ok) throw new Error(registration?.error || 'Could not enable this domain.');

      if (injectActiveTab && activeTab?.id) {
        const injection = await api.runtime.sendMessage({ type: 'INJECT_CURRENT_TAB', tabId: activeTab.id });
        if (!injection?.ok) throw new Error(injection?.error || 'Refresh Canvas to finish enabling the theme.');
      }

      elDomainInput.value = '';
      renderCustomDomains();
      showToast(`Enabled on ${host}`);
    } catch (err) {
      showToast(err?.message || 'Could not add domain', true);
    }
  }

  async function removeCustomDomain(origin) {
    customOrigins = customOrigins.filter((o) => o !== origin);
    await api.storage.set({ customOrigins });
    try {
      await api.permissions.remove({ origins: [origin] });
    } catch {
      // Ignore if permission was already removed
    }
    await api.runtime.sendMessage({ type: 'SYNC_CUSTOM_ORIGINS' });
    renderCustomDomains();
    showToast('Removed custom domain.');
  }

  async function refreshPatchInfo() {
    const stored = await api.storage.get(['imageLibrary']);
    const count = globalThis.Mikuvas.imageLibrary.getImages(stored).length;
    elPatchBadge.textContent = count + (count === 1 ? ' image' : ' images');
    const credits = document.getElementById('collection-credits');
    credits.replaceChildren();
    const personal = globalThis.Mikuvas.imageLibrary.builtins.filter(image => image.personalOnly);
    if (personal.length) {
      const note = document.createElement('p'); note.className = 'helper-text';
      note.textContent = 'Personal official collection · not for redistribution. Hatsune Miku is a work of Crypton Future Media, INC. © Crypton Future Media, INC. www.piapro.net'; credits.append(note);
      for (const credit of [...new Set(personal.map(image => image.credit))]) {
        const line = document.createElement('p'); line.className = 'helper-text'; line.textContent = credit; credits.append(line);
      }
      const link = document.createElement('a'); link.href = 'https://piapro.jp/license/character_guideline'; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Official product artwork terms (section E)'; credits.append(link);
    }
  }

  // Event bindings
  elEnabled.addEventListener('change', () => saveSettings({ enabled: elEnabled.checked }));
  elSubpages.addEventListener('change', () => saveSettings({ themeSubpages: elSubpages.checked }));
  elMastery.addEventListener('change', () => saveSettings({ showMasteryGrades: elMastery.checked }));
  elCursor.addEventListener('change', () => saveSettings({ lolCursor: elCursor.checked }));
  elIcons.addEventListener('change', () => saveSettings({ lolIcons: elIcons.checked }));

  for (const btn of elCardSizeGroup.querySelectorAll('.seg-btn')) {
    btn.addEventListener('click', () => saveSettings({ cardSize: btn.dataset.size }));
  }

  elApplyPreset.addEventListener('click', loadSelectedPreset);
  elDeletePreset.addEventListener('click', deleteSelectedPreset);
  elSavePresetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveCurrentAsPreset(elPresetNameInput.value);
  });

  elEnableCurrent.addEventListener('click', () => {
    const origin = elEnableCurrent.dataset.origin;
    if (origin) addCustomDomain(origin, true);
  });

  elDomainForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = elDomainInput.value.trim();
    if (!val) return;
    const normalized = utils.normalizeCustomOrigin(val);
    const activeOrigin = activeTab?.url ? utils.normalizeCustomOrigin(activeTab.url) : null;
    addCustomDomain(val, Boolean(normalized && normalized === activeOrigin));
  });

  elShuffle.addEventListener('click', async () => {
    await saveSettings({ shuffleSeed: (Number(settings.shuffleSeed) || 0) + 1 });
    showToast('Shuffled automatic artwork. Favourites are used first.');
  });

  elRefreshRoster.addEventListener('click', () => showToast('Open Canvas, then click the picture button on a course card.'));
  api.storage.onChanged?.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.imageLibrary) refreshPatchInfo();
    if (changes.courseMappings) courseMappings = changes.courseMappings.newValue || {};
    if (changes.savedPresets) { savedPresets = changes.savedPresets.newValue || []; renderSavedPresets(); }
  });

  elResetMappings.addEventListener('click', async () => {
    courseMappings = {};
    await api.storage.set({ courseMappings: {} });
    showToast('Reset all courses to automatic artwork.');
  });

  async function init() {
    const stored = await api.storage.get(['settings', 'customOrigins', 'savedPresets', 'courseMappings']);
    const rawSettings = stored?.settings || {};
    const cardSize = utils.CARD_SIZES.includes(rawSettings.cardSize) ? rawSettings.cardSize : 'canvas';
    settings = { ...utils.DEFAULT_SETTINGS, ...rawSettings, cardSize };
    customOrigins = Array.isArray(stored?.customOrigins) ? stored.customOrigins : [];
    savedPresets = Array.isArray(stored?.savedPresets) ? stored.savedPresets : [];
    courseMappings = stored?.courseMappings || {};

    try {
      const tabs = await api.tabs.query({ active: true, currentWindow: true });
      activeTab = tabs?.[0] || null;
    } catch {
      activeTab = null;
    }

    renderSettingsUI();
    renderSavedPresets();
    renderCustomDomains();
    refreshPatchInfo(false);
  }

  window.addEventListener('unhandledrejection', event => {
    event.preventDefault();
    showToast(event.reason?.message || 'Could not save changes. Please try again.', true);
  });
  init().catch(err => showToast(err.message || "Could not load settings.", true));
})();
