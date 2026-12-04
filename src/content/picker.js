(() => {
  'use strict';
  const { api, imageLibrary: library } = globalThis.Mikuvas;
  const ROOT_ID = 'lol-canvas-picker-root';
  let cleanup = () => {};
  function closePicker() { cleanup(); document.getElementById(ROOT_ID)?.remove(); }
  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function button(text, className, action) {
    const el = element('button', className, text); el.type = 'button'; el.addEventListener('click', action); return el;
  }
  async function openPicker({ courseId, courseTitle, cardSize = 'canvas', mapping, onSave, onReset }) {
    closePicker();
    const returnFocus = document.activeElement;
    const backdrop = element('div'); backdrop.id = ROOT_ID; backdrop.dataset.lolCanvas = 'picker-modal';
    backdrop.setAttribute('role', 'dialog'); backdrop.setAttribute('aria-modal', 'true'); backdrop.setAttribute('aria-label', `Outfit Select for ${courseTitle}`);
    const modal = element('div', 'miku-picker');
    const header = element('header', 'miku-picker-header');
    const title = element('div'); title.append(element('span', 'miku-eyebrow', 'MIKUVAS / OUTFIT SELECT'), element('h2', '', courseTitle));
    const close = button('×', 'miku-close', closePicker); close.setAttribute('aria-label', 'Close Outfit Select'); header.append(title, close);
    const body = element('div', 'miku-picker-body');
    const left = element('section', 'miku-library');
    const toolbar = element('div', 'miku-toolbar');
    const search = element('input'); search.type = 'search'; search.placeholder = 'Find an image…'; search.setAttribute('aria-label', 'Search images');
    const upload = element('input'); upload.type = 'file'; upload.accept = 'image/png,image/jpeg,image/webp'; upload.hidden = true;
    const uploadBtn = button('+ Upload image', 'miku-primary', () => upload.click());
    const filter = button('♡ Favourites', '', () => { favouritesOnly = !favouritesOnly; filter.setAttribute('aria-pressed', String(favouritesOnly)); renderGrid({ resetScroll:true }); }); filter.setAttribute('aria-pressed', 'false');
    const typeSelect = element('select'); typeSelect.setAttribute('aria-label', 'Miku version');
    for (const type of [{ id:'all',name:'All Miku versions' }, ...globalThis.Mikuvas.officialTypes]) {
      const option = element('option', '', type.name); option.value = type.id; typeSelect.append(option);
    }
    typeSelect.addEventListener('change', () => renderGrid({ resetScroll:true }));
    toolbar.append(search, typeSelect, uploadBtn, upload, filter);
    const discovery = element('p', 'miku-hint');
    const officialLink = element('a', '', 'View official artwork source'); officialLink.target = '_blank'; officialLink.rel = 'noopener noreferrer';
    discovery.append(officialLink);
    const grid = element('div', 'miku-image-grid');
    left.append(toolbar, grid, discovery, element('p', 'miku-hint', 'PNG, JPEG or WebP · up to 10 MB each. Uploads stay in this browser. Choose a version before uploading to organise it.'));
    const right = element('section', 'miku-editor');
    const frame = element('div', `miku-crop-frame${cardSize === 'portrait' ? ' portrait' : ''}`);
    frame.append(element('div', 'miku-preview-title', courseTitle));
    const previewName = element('h3');
    const backgroundLabel = element('div', 'miku-background-label');
    backgroundLabel.append(element('div', '', 'Background'));
    const backgroundChoices = element('div', 'miku-background-choices');
    backgroundChoices.setAttribute('role', 'radiogroup'); backgroundChoices.setAttribute('aria-label', 'Artwork background');
    const backgroundButtons = [];
    for (const [value, label] of [['aurora','Aurora'],['sakura','Sakura'],['original','Original']]) {
      const choice = button(label, 'miku-background-choice', () => { selectionTouched = true; background = value; chosenBackground = value; renderPreview(); });
      choice.dataset.mikuBackground = value; choice.setAttribute('role','radio'); choice.setAttribute('aria-checked','false');
      choice.addEventListener('keydown', event => {
        const direction = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 0;
        if (!direction) return;
        event.preventDefault();
        const index = backgroundButtons.indexOf(choice);
        const next = backgroundButtons[(index + direction + backgroundButtons.length) % backgroundButtons.length];
        next.click(); next.focus({ preventScroll:true });
      });
      backgroundButtons.push(choice); backgroundChoices.append(choice);
    }
    backgroundLabel.append(backgroundChoices);
    const message = element('p', 'miku-hint'); message.setAttribute('role', 'status'); message.setAttribute('aria-live', 'polite');
    const cropFields = element('div', 'miku-crop-fields');
    const sliders = {};
    for (const [key, label, min, max, step] of [['zoom','Zoom',1,3,0.01], ['x','Horizontal position',0,100,1], ['y','Vertical position',0,100,1]]) {
      const row = element('label', 'miku-slider-label', label);
      const input = element('input'); Object.assign(input, { type:'range', min, max, step }); input.setAttribute('aria-label', label); sliders[key] = input;
      input.addEventListener('input', () => { selectionTouched = true; crop[key] = Number(input.value); renderPreview(); }); row.append(input); cropFields.append(row);
    }
    const actions = element('div', 'miku-image-actions');
    const favourite = button('♡ Favourite', '', () => run(async () => { await library.mutate('FAVORITE_IMAGE', { imageId: selected.id }); await refresh(); }));
    const remove = button('Delete upload', 'miku-danger', () => {
      if (selected.builtin || !window.confirm('Delete this image from your library? Courses using it will return to automatic artwork.')) return;
      run(async () => { await library.mutate('DELETE_IMAGE', { imageId: selected.id }); selected = library.builtin; crop = { ...library.DEFAULT_CROP }; background = 'aurora'; chosenBackground = null; await refresh(); });
    });
    actions.append(favourite, button('Reset crop', '', () => { selectionTouched = true; crop = library.normalizeCrop(selected.defaultCrop); renderPreview(); }), remove);
    const credit = element('div', 'miku-credit');
    right.append(frame, previewName, backgroundLabel, element('p','miku-hint','Backdrops colour white areas too. Choose Original to keep image colours. Drag the preview to position.'), cropFields, actions, credit, message);
    body.append(left, right);
    const footer = element('footer', 'miku-picker-footer');
    const reset = button('Use automatic artwork', '', () => run(async () => { await onReset(courseId); closePicker(); }));
    const save = button('Save for this course', 'miku-primary', () => run(async () => { await onSave(courseId, { imageId: selected.id, crop: library.normalizeCrop(crop), background }); closePicker(); }));
    footer.append(reset, save); modal.append(header, body, footer); backdrop.append(modal); document.body.append(backdrop);
    let images = library.builtins; let favouriteIds = []; let selected = images.find(image => image.id === mapping?.imageId) || library.builtin;
    let crop = library.normalizeCrop(mapping?.crop ?? selected.defaultCrop); let favouritesOnly = false; let busy = false; let drag = null;
    let background = library.normalizeBackground(mapping?.background, selected);
    let chosenBackground = null; let selectionTouched = false;
    const drafts = new Map();
    async function run(action) {
      if (busy) return; busy = true; modal.setAttribute('aria-busy', 'true');
      const focused = document.activeElement;
      for (const control of modal.querySelectorAll('button,input,select')) control.disabled = true;
      try { message.textContent = ''; await action(); } catch (err) { message.textContent = err.message || 'Could not save. Please try again.'; }
      finally { busy = false; modal.removeAttribute('aria-busy'); for (const control of modal.querySelectorAll('button,input,select')) control.disabled = false; remove.disabled = selected.builtin; if (focused?.isConnected && !focused.disabled) focused.focus({ preventScroll:true }); }
    }
    function renderPreview() {
      if (!backdrop.isConnected) return;
      const bounds = frame.getBoundingClientRect(); const geom = library.cropGeometry(selected, crop, bounds.width, bounds.height);
      frame.dataset.mikuBackground = background;
      for (const choice of backgroundButtons) {
        const active = choice.dataset.mikuBackground === background;
        choice.setAttribute('aria-checked', String(active)); choice.tabIndex = active ? 0 : -1;
      }
      frame.style.setProperty('--lol-champ-art', `url("${selected.url}")`); frame.style.setProperty('--miku-art-size', `${geom.width}px ${geom.height}px`); frame.style.setProperty('--miku-art-position', `${geom.left}px ${geom.top}px`);
      previewName.textContent = selected.name; favourite.textContent = favouriteIds.includes(selected.id) ? '♥ Favourited' : '♡ Favourite'; favourite.setAttribute('aria-pressed', String(favouriteIds.includes(selected.id))); remove.disabled = selected.builtin;
      for (const key of Object.keys(sliders)) sliders[key].value = crop[key];
      credit.replaceChildren(element('span', '', selected.credit));
      if (selected.builtin) {
        for (const [label, url] of [['Official source',selected.source], [selected.license,selected.licenseUrl]]) {
          const link = element('a', '', label); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; credit.append(link);
        }
        credit.append(element('span', '', selected.personalOnly ? 'Personal noncommercial collection · do not redistribute this image' : 'Noncommercial use · crop and optional colour backdrop'));
      }
    }
    function updateSelection() {
      for (const tile of grid.querySelectorAll('.miku-image-tile')) {
        const active = tile.dataset.imageId === selected.id;
        tile.classList.toggle('selected', active); tile.setAttribute('aria-pressed', String(active));
      }
    }
    function selectImage(image) {
      selectionTouched = true;
      const scrollTop = grid.scrollTop; const bodyTop = body.scrollTop;
      if (selected.id !== image.id) {
        drafts.set(selected.id, { crop:{...crop}, background });
        selected = image;
        const draft = drafts.get(image.id);
        crop = library.normalizeCrop(draft?.crop ?? (image.id === mapping?.imageId ? mapping.crop ?? image.defaultCrop : image.defaultCrop));
        background = chosenBackground ?? draft?.background ?? library.normalizeBackground(image.id === mapping?.imageId ? mapping.background : undefined, image);
      }
      updateSelection(); renderPreview();
      grid.scrollTop = scrollTop; body.scrollTop = bodyTop;
    }
    function renderGrid({ resetScroll = false } = {}) {
      const scrollTop = grid.scrollTop; const bodyTop = body.scrollTop;
      const focusedTile = document.activeElement?.closest('.miku-image-tile');
      const focusedId = focusedTile && grid.contains(focusedTile) ? focusedTile.dataset.imageId : null;
      grid.replaceChildren();
      const type = globalThis.Mikuvas.officialTypes.find(type => type.id === typeSelect.value);
      officialLink.href = type?.source || 'https://piapro.net/intl/en_character.html';
      officialLink.textContent = type ? `Official ${type.name} source ↗` : 'Official Miku character gallery ↗';
      const filtered = images.filter(image => (!type || image.typeId === type.id) && (!favouritesOnly || favouriteIds.includes(image.id)) && `${image.name} ${image.typeId || ''}`.toLowerCase().includes(search.value.toLowerCase().trim()));
      if (!filtered.length) grid.append(element('p','miku-empty', favouritesOnly ? 'No favourites here yet. Select an image and tap Favourite.' : type ? `No ${type.name} artwork is installed. You can upload an image you have permission to use; it will be filed under this version.` : 'No matching images. Try another name or upload your own.'));
      for (const image of filtered) {
        const tile = button('', `miku-image-tile${image.id === selected.id ? ' selected' : ''}`, () => selectImage(image));
        tile.dataset.imageId = image.id;
        tile.setAttribute('aria-label', image.name); tile.setAttribute('aria-pressed', String(image.id === selected.id));
        const thumb = element('div', 'miku-thumbnail'); thumb.dataset.mikuBackground = library.normalizeBackground(undefined, image);
        const img = element('img'); img.src = image.url; img.alt = ''; img.loading = 'lazy'; thumb.append(img); tile.append(thumb, element('span', '', `${favouriteIds.includes(image.id) ? '♥ ' : ''}${image.name}`)); grid.append(tile);
      }
      if (focusedId) {
        const replacement = [...grid.querySelectorAll('.miku-image-tile')].find(tile => tile.dataset.imageId === focusedId);
        (replacement || search).focus({ preventScroll:true });
      }
      grid.scrollTop = resetScroll ? 0 : scrollTop;
      body.scrollTop = bodyTop;
    }
    async function refresh() {
      const stored = await api.storage.get(['imageLibrary','favouriteIds']); if (!backdrop.isConnected) return;
      images = library.getImages(stored); favouriteIds = Array.isArray(stored.favouriteIds) ? stored.favouriteIds : [];
      selected = images.find(image => image.id === selected.id) || library.builtin; renderGrid(); renderPreview();
    }
    upload.addEventListener('change', () => run(async () => {
      const file = upload.files[0]; if (!file) return;
      try { selectionTouched = true; selected = await library.importFile(file, typeSelect.value === 'all' ? 'other' : typeSelect.value); crop = { ...library.DEFAULT_CROP }; background = 'original'; chosenBackground = null; await refresh(); message.textContent = 'Image added. Adjust the crop, then save for this course.'; }
      finally { upload.value = ''; }
    }));
    search.addEventListener('input', () => renderGrid({ resetScroll:true }));
    backdrop.addEventListener('click', event => { if (event.target === backdrop && !busy) closePicker(); });
    frame.addEventListener('pointerdown', event => { if (busy) return; selectionTouched = true; frame.setPointerCapture(event.pointerId); drag = { x:event.clientX, y:event.clientY, crop:{...crop} }; event.preventDefault(); });
    frame.addEventListener('pointermove', event => {
      if (!drag) return;
      const bounds = frame.getBoundingClientRect(); const geom = library.cropGeometry(selected, drag.crop, bounds.width, bounds.height);
      crop = library.normalizeCrop({ ...crop, x: geom.width > bounds.width ? drag.crop.x - (event.clientX-drag.x)/(geom.width-bounds.width)*100 : crop.x, y: geom.height > bounds.height ? drag.crop.y - (event.clientY-drag.y)/(geom.height-bounds.height)*100 : crop.y }); renderPreview();
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) frame.addEventListener(event, () => { drag = null; });
    const onKey = event => {
      if (event.key === 'Escape' && !busy) { event.preventDefault(); event.stopPropagation(); closePicker(); }
      if (event.key === 'Tab') {
        const focusable = [...modal.querySelectorAll('button:not(:disabled),input:not(:disabled):not([hidden]),select:not(:disabled),a[href]')]; const first = focusable[0]; const last = focusable.at(-1);
        if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    const resize = new ResizeObserver(renderPreview); resize.observe(frame);
    const onStorage = (changes, area) => { if (area === 'local' && (changes.imageLibrary || changes.favouriteIds)) refresh().catch(err => { message.textContent = err.message; }); };
    api.storage.onChanged?.addListener(onStorage);
    cleanup = () => { document.removeEventListener('keydown', onKey, true); resize.disconnect(); api.storage.onChanged?.removeListener?.(onStorage); if (returnFocus?.isConnected) returnFocus.focus(); cleanup = () => {}; };
    renderGrid(); renderPreview(); search.focus();
    try { await refresh(); if (!selectionTouched) { selected = images.find(image => image.id === mapping?.imageId) || selected; crop = library.normalizeCrop(mapping?.crop ?? selected.defaultCrop); background = library.normalizeBackground(mapping?.background, selected); } updateSelection(); renderPreview(); }
    catch (err) { message.textContent = err.message || 'Could not load your images.'; }
  }
  globalThis.Mikuvas.picker = { openPicker, closePicker };
})();
