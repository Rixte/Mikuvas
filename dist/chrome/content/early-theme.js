/* Apply the shell early. Personal images stay in extension storage, never Canvas localStorage. */
(() => {
  'use strict';
  let state = { enabled:true, themeSubpages:true, cardSize:'canvas' };
  try { const saved = localStorage.getItem('__mikuvas_state'); if (saved) state = JSON.parse(saved); } catch { /* Keep defaults. */ }
  if (!state?.enabled) return;
  document.documentElement.dataset.lolCanvasTheme = 'active';
  document.documentElement.dataset.lolCardSize = ['canvas','compact','portrait'].includes(state.cardSize) ? state.cardSize : 'canvas';
  if (state.themeSubpages) document.documentElement.dataset.lolSubpages = 'active';
})();
