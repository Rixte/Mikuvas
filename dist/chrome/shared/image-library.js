(() => {
  'use strict';
  const root = (globalThis.Mikuvas = globalThis.Mikuvas || {});
  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const MAX_IMAGE_CHARS = 650000;
  const MAX_LIBRARY_CHARS = 7 * 1024 * 1024;
  const MAX_IMAGES = 30;
  const DEFAULT_CROP = Object.freeze({ x: 50, y: 20, zoom: 1 });
  function normalizeBackground(value, image) {
    return ['aurora', 'sakura', 'original'].includes(value) ? value : (image?.id === 'builtin-miku-original' ? 'aurora' : 'original');
  }
  const builtin = {
    id: 'builtin-miku-original', name: 'Original Miku', typeId:'classic', width: 600, height: 600,
    url: root.api?.runtime?.getURL('assets/artwork/miku-original.jpg') || '../../assets/artwork/miku-original.jpg',
    credit: 'Hatsune Miku © Crypton Future Media, Inc. 2007 · Illustration: KEI',
    source: 'https://piapro.net/intl/en_for_creators.html',
    license: 'CC BY-NC 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-nc/3.0/', builtin: true
  };
  // The personal build injects locally downloaded official artwork metadata here.
  // Release builds always leave this array empty.
  const personalArtwork = []; // PERSONAL_ARTWORK
  const builtins = [builtin, ...personalArtwork.map(image => ({
    ...image, builtin:true, personalOnly:true,
    defaultCrop:image.defaultCrop || { x:50, y:0, zoom:1 },
    url:root.api.runtime.getURL(image.file),
    license:'Personal use · PCL §E', licenseUrl:'https://piapro.jp/license/character_guideline'
  }))];
  function normalizeCrop(crop = {}) {
    const bounded = (value, fallback, min, max) => typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
    return { x: bounded(crop?.x, 50, 0, 100), y: bounded(crop?.y, 20, 0, 100), zoom: bounded(crop?.zoom, 1, 1, 3) };
  }
  function cropGeometry(image, crop, frameWidth, frameHeight) {
    const c = normalizeCrop(crop ?? image.defaultCrop);
    const scale = Math.max(frameWidth / image.width, frameHeight / image.height) * c.zoom;
    const width = image.width * scale;
    const height = image.height * scale;
    return { width, height, left: (frameWidth - width) * c.x / 100, top: (frameHeight - height) * c.y / 100 };
  }
  function validateUpload(image) {
    if (!image || typeof image.url !== 'string' || image.url.length > MAX_IMAGE_CHARS || !/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(image.url)) throw new Error('Choose a valid PNG, JPEG or WebP image.');
    if (![image.width, image.height].every(n => Number.isInteger(n) && n > 0 && n <= 1600)) throw new Error('Image dimensions are invalid.');
    const typeId = root.officialTypes?.some(type => type.id === image.typeId) ? image.typeId : 'other';
    return { id: image.id, typeId, name: String(image.name || 'My Miku').trim().slice(0, 60) || 'My Miku', url: image.url, width: image.width, height: image.height, credit: String(image.credit || 'Personal upload').slice(0, 160), source: '', builtin: false };
  }
  function getImages(stored = {}) {
    const uploaded = [];
    for (const image of Array.isArray(stored.imageLibrary) ? stored.imageLibrary : []) {
      try { if (typeof image.id === 'string' && image.id.startsWith('upload-')) uploaded.push(validateUpload(image)); } catch { /* Ignore corrupt entries. */ }
    }
    return [...builtins, ...uploaded];
  }
  function autoImage(courseKey, images, used = new Set(), seed = 0, favouriteIds = []) {
    const favourites = images.filter(image => favouriteIds.includes(image.id));
    const pool = favourites.length ? favourites : images;
    return root.utils.assignDefaultImage(courseKey, pool, used, seed);
  }
  async function mutate(type, values) {
    const result = await root.api.runtime.sendMessage({ type, ...values });
    if (!result?.ok) throw new Error(result?.error || 'Could not save. Please try again.');
    return result;
  }
  async function importFile(file, typeId = 'other') {
    if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Choose a PNG, JPEG or WebP file.');
    if (!file.size || file.size > MAX_FILE_BYTES) throw new Error('Choose an image smaller than 10 MB.');
    const bitmap = await createImageBitmap(file);
    try {
      if (bitmap.width * bitmap.height > 40000000) throw new Error('Choose an image smaller than 40 megapixels.');
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let url;
      for (const quality of [0.86, 0.72, 0.55]) {
        url = canvas.toDataURL('image/webp', quality);
        if (url.length <= MAX_IMAGE_CHARS) break;
      }
      const image = validateUpload({ id: `upload-${crypto.randomUUID()}`, typeId, name: file.name.replace(/\.[^.]+$/, ''), url, width: canvas.width, height: canvas.height });
      await mutate('ADD_IMAGE', { image });
      return image;
    } finally { bitmap.close(); }
  }
  root.imageLibrary = { builtin, builtins, DEFAULT_CROP, MAX_FILE_BYTES, MAX_IMAGE_CHARS, MAX_LIBRARY_CHARS, MAX_IMAGES, normalizeBackground, normalizeCrop, cropGeometry, validateUpload, getImages, autoImage, mutate, importFile };
})();
