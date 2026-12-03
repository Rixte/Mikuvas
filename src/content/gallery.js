(() => {
  'use strict';

  const root = (globalThis.Mikuvas = globalThis.Mikuvas || {});
  const { utils, picker } = root;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Native course-options cog icon (proxies clicks to Canvas's native course menu)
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

  function renderDashboard({ images, favouriteIds, settings, courseMappings, courseKey, gradesMap, onSaveMapping, onResetMapping }) {
    const container = document.getElementById('DashboardCard_Container'); if (!container) return;
    const cards = [...container.querySelectorAll('.ic-DashboardCard')];
    const used = new Set();
    for (const [index, card] of cards.entries()) {
      const meta = getCardCourseMetadata(card, index); const mapped = courseMappings[courseKey(meta.courseId)];
      if (mapped && images.some(image => image.id === mapped.imageId)) used.add(mapped.imageId);
    }
    for (const [index, card] of cards.entries()) {
      const meta = getCardCourseMetadata(card, index); const mapping = courseMappings[courseKey(meta.courseId)];
      const image = images.find(image => image.id === mapping?.imageId) || root.imageLibrary.autoImage(courseKey(meta.courseId), images, used, settings.shuffleSeed, favouriteIds);
      if (!image) continue; used.add(image.id);
      const header = card.querySelector('.ic-DashboardCard__header') || card;
      const bounds = header.getBoundingClientRect();
      const geometry = root.imageLibrary.cropGeometry(image, mapping?.crop, bounds.width || 262, bounds.height || 220);
      card.style.setProperty('--lol-champ-art', 'url("' + image.url + '")');
      card.style.setProperty('--miku-art-size', geometry.width + 'px ' + geometry.height + 'px');
      card.style.setProperty('--miku-art-position', geometry.left + 'px ' + geometry.top + 'px');
      card.dataset.lolCourseId = meta.courseId;
      card.dataset.mikuBackground = root.imageLibrary.normalizeBackground(mapping?.background, image);
      ensureCustomMoreButton(header, card, meta.courseTitle);
      let badge = header.querySelector('[data-lol-canvas="mastery-badge"]');
      const grade = gradesMap.get(meta.courseId);
      if (settings.showMasteryGrades && grade && utils.formatGradeBadge(grade.score, grade.grade)) {
        if (!badge) { badge = document.createElement('div'); badge.className = 'lol-card-mastery'; badge.dataset.lolCanvas = 'mastery-badge'; header.append(badge); }
        const label = utils.formatGradeBadge(grade.score, grade.grade);
        if (badge.textContent !== label) badge.textContent = label;
        badge.title = 'Course grade · ' + label;
      } else badge?.remove();
      let pickerBtn = header.querySelector('[data-lol-canvas="picker-btn"]');
      if (!pickerBtn) {
        pickerBtn = document.createElement('button'); pickerBtn.type = 'button'; pickerBtn.className = 'lol-card-picker-btn'; pickerBtn.dataset.lolCanvas = 'picker-btn';
        pickerBtn.setAttribute('aria-label', 'Outfit Select for ' + meta.courseTitle); pickerBtn.title = 'Outfit Select';
        pickerBtn.append(makeSvgIcon('M3 3h18v18H3V3Zm2 2v10l4-4 4 4 3-3 3 3V5H5Zm10 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z')); header.append(pickerBtn);
      }
      pickerBtn.onclick = event => { event.preventDefault(); event.stopPropagation(); picker.openPicker({ courseId:meta.courseId, courseTitle:meta.courseTitle, cardSize:settings.cardSize, mapping:mapping || { imageId:image.id }, onSave:onSaveMapping, onReset:onResetMapping }); };
    }
  }
  function teardown() {
    picker.closePicker();
    for (const el of document.querySelectorAll('[data-lol-canvas]')) el.remove();
    for (const card of document.querySelectorAll('.ic-DashboardCard')) {
      for (const property of ['--lol-champ-art','--lol-champ-fallback','--miku-art-size','--miku-art-position']) card.style.removeProperty(property);
      delete card.dataset.lolCourseId;
      delete card.dataset.mikuBackground;
    }
  }
  root.gallery = { renderDashboard, teardown };
})();
