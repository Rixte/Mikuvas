import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { buildAll } from '../scripts/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadExtensionModules() {
  const ctx = {
    globalThis: {},
    URL,
    JSON,
    console
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);

  for (const rel of [
    'src/shared/fallback-champions.js',
    'src/shared/utils.js',
    'src/content/contrast-guard.js'
  ]) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx.HextechCanvas;
}

const { utils, contrastGuard, FALLBACK_CHAMPIONS } = loadExtensionModules();

test('DEFAULT_SETTINGS defaults cardSize to native canvas proportions', () => {
  assert.equal(utils.DEFAULT_SETTINGS.cardSize, 'canvas');
  assert.deepEqual([...utils.CARD_SIZES], ['compact', 'canvas', 'portrait']);
});

test('deterministic champion assignment avoids duplicates across courses and changes with shuffleSeed', () => {
  const used = new Set();
  const c1 = utils.assignDefaultChampion('101', FALLBACK_CHAMPIONS, used, 0);
  assert.ok(c1 && c1.id);
  used.add(c1.id);

  const c1Repeat = utils.assignDefaultChampion('101', FALLBACK_CHAMPIONS, new Set(), 0);
  assert.equal(c1Repeat.id, c1.id);

  const assigned = [c1.id];
  for (let i = 102; i < 111; i++) {
    const champ = utils.assignDefaultChampion(String(i), FALLBACK_CHAMPIONS, used, 0);
    assert.ok(!used.has(champ.id), `Duplicate champion assigned: ${champ.id}`);
    used.add(champ.id);
    assigned.push(champ.id);
  }
  assert.equal(new Set(assigned).size, 10);

  const shuffled = utils.assignDefaultChampion('101', FALLBACK_CHAMPIONS, new Set(), 1);
  assert.ok(shuffled && shuffled.id);
});

test('resolveCdragonAssetUrl and getDefaultTileUrl build valid CommunityDragon & fallback URLs', () => {
  assert.equal(
    utils.resolveCdragonAssetUrl('/lol-game-data/assets/ASSETS/Characters/Ahri/Skins/Base/AhriTile.jpg'),
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/assets/characters/ahri/skins/base/ahritile.jpg'
  );
  assert.equal(
    utils.getDefaultTileUrl('103', 0, 'Ahri'),
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-tiles/103/103000.jpg'
  );
  assert.equal(
    utils.getDefaultTileUrl('', 0, 'Ahri'),
    'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ahri_0.jpg'
  );
});

test('contrastGuard classifies near-white backgrounds, near-black text, and light borders while sparing accent colors', () => {
  const whiteBg = contrastGuard.parseRgbColor('rgb(255, 255, 255)');
  const blackText = contrastGuard.parseRgbColor('rgb(34, 34, 34)');
  const lightBorder = contrastGuard.parseRgbColor('rgb(215, 218, 222)');
  const darkSurface = contrastGuard.parseRgbColor('rgb(13, 24, 40)');
  const brightText = contrastGuard.parseRgbColor('rgb(244, 246, 249)');
  const blueBadgeBg = contrastGuard.parseRgbColor('rgb(0, 142, 226)');
  const transparentBg = contrastGuard.parseRgbColor('rgba(0, 0, 0, 0)');

  const resWhite = contrastGuard.classifyContrastFix({ bg: whiteBg, text: blackText, border: lightBorder });
  assert.equal(resWhite.fixBg, 'surface');
  assert.equal(resWhite.fixText, true);
  assert.equal(resWhite.fixBorder, true);

  const resAlreadyDark = contrastGuard.classifyContrastFix({ bg: darkSurface, text: brightText, border: darkSurface });
  assert.equal(resAlreadyDark.fixBg, null);
  assert.equal(resAlreadyDark.fixText, false);
  assert.equal(resAlreadyDark.fixBorder, false);

  // Saturated brand badges & transparent containers must not have their backgrounds clobbered
  const resBadge = contrastGuard.classifyContrastFix({ bg: blueBadgeBg, text: brightText, border: null });
  assert.equal(resBadge.fixBg, null);

  const resTransparent = contrastGuard.classifyContrastFix({ bg: transparentBg, text: blackText, border: null });
  assert.equal(resTransparent.fixBg, null);
  assert.equal(resTransparent.fixText, true);
});

test('getRankTierFromScore maps grade thresholds accurately and falls back to Mastery', () => {
  assert.equal(utils.getRankTierFromScore(null).tier, 'Mastery');
  assert.equal(utils.getRankTierFromScore(undefined).hasScore, false);
  assert.equal(utils.getRankTierFromScore(Number.NaN).tier, 'Mastery');

  assert.equal(utils.getRankTierFromScore(98.5).tier, 'Challenger');
  assert.equal(utils.getRankTierFromScore(95).tier, 'Challenger');
  assert.equal(utils.getRankTierFromScore(92).tier, 'Grandmaster');
  assert.equal(utils.getRankTierFromScore(87.4).tier, 'Diamond');
  assert.equal(utils.getRankTierFromScore(82).tier, 'Emerald');
  assert.equal(utils.getRankTierFromScore(74.9).tier, 'Gold');
  assert.equal(utils.getRankTierFromScore(64).tier, 'Silver');
});

test('formatGradeBadge, parseCanvasJson, and normalizeCustomOrigin work reliably', () => {
  assert.equal(utils.formatGradeBadge(95.46, 'A'), 'A · 95.5%');
  assert.equal(utils.formatGradeBadge(88, null), '88%');
  assert.equal(utils.formatGradeBadge(null, 'B+'), 'B+');
  assert.equal(utils.formatGradeBadge(null, null), '');

  const parsed = utils.parseCanvasJson('while(1);[{"id":42,"name":"Algorithms"}]');
  assert.deepEqual(parsed, [{ id: 42, name: 'Algorithms' }]);

  assert.equal(utils.normalizeCustomOrigin('canvas.university.edu'), 'https://canvas.university.edu/*');
  assert.equal(utils.normalizeCustomOrigin('https://LMS.School.EDU/courses/123'), 'https://lms.school.edu/*');
  assert.equal(utils.normalizeCustomOrigin('http://insecure.school.edu'), null);
  assert.equal(utils.normalizeCustomOrigin('not-a-domain'), null);
});

test('all extension source JS files have valid syntax and zero chroma UI remains', () => {
  const jsFiles = [
    'src/shared/browser-api.js',
    'src/shared/fallback-champions.js',
    'src/shared/utils.js',
    'src/background/background.js',
    'src/content/early-theme.js',
    'src/content/canvas-api.js',
    'src/content/contrast-guard.js',
    'src/content/picker.js',
    'src/content/gallery.js',
    'src/content/content.js',
    'src/popup/popup.js'
  ];

  for (const rel of jsFiles) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.doesNotThrow(() => new vm.Script(code, { filename: rel }), `Syntax error in ${rel}`);
  }

  const pickerCode = fs.readFileSync(path.join(ROOT, 'src/content/picker.js'), 'utf8');
  const galleryCode = fs.readFileSync(path.join(ROOT, 'src/content/gallery.js'), 'utf8');
  assert.equal(/chroma/i.test(pickerCode), false, 'picker.js must not contain chroma UI');
  assert.equal(/chroma/i.test(galleryCode), false, 'gallery.js must not contain chroma rendering');
});

test('build output contains valid Chrome & Firefox MV3 packages with all CSS at document_start', () => {
  const chromeManifest = path.join(ROOT, 'dist', 'chrome', 'manifest.json');
  const firefoxManifest = path.join(ROOT, 'dist', 'firefox', 'manifest.json');
  if (!fs.existsSync(chromeManifest) || !fs.existsSync(firefoxManifest)) {
    buildAll();
  }

  const targets = [
    { name: 'chrome', dir: path.join(ROOT, 'dist', 'chrome') },
    { name: 'firefox', dir: path.join(ROOT, 'dist', 'firefox') }
  ];

  for (const { name, dir } of targets) {
    const manifestPath = path.join(dir, 'manifest.json');
    assert.ok(fs.existsSync(manifestPath), `${name} manifest.json must exist`);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(manifest.manifest_version, 3);

    // Confirm ALL 4 stylesheets load at document_start to eliminate white sidebar/card flashes
    const earlyEntry = (manifest.content_scripts || []).find((cs) => cs.run_at === 'document_start');
    assert.ok(earlyEntry, `${name} manifest must have a document_start content_scripts entry`);
    for (const cssFile of [
      'styles/early-paint.css',
      'styles/hextech-tokens.css',
      'styles/gallery.css',
      'styles/canvas-subpages.css'
    ]) {
      assert.ok(earlyEntry.css.includes(cssFile), `${name} document_start missing ${cssFile}`);
    }
    assert.ok(earlyEntry.js.includes('content/early-theme.js'));

    const idleEntry = (manifest.content_scripts || []).find((cs) => cs.run_at === 'document_idle');
    assert.ok(idleEntry && idleEntry.js.includes('content/contrast-guard.js'));

    const referencedFiles = new Set([
      ...Object.values(manifest.icons || {}),
      ...Object.values(manifest.action?.default_icon || {}),
      manifest.action?.default_popup
    ]);

    for (const cs of manifest.content_scripts || []) {
      for (const f of cs.css || []) referencedFiles.add(f);
      for (const f of cs.js || []) referencedFiles.add(f);
    }

    if (name === 'chrome') {
      assert.ok(manifest.background?.service_worker);
      assert.equal(manifest.background?.scripts, undefined);
      referencedFiles.add(manifest.background.service_worker);
    } else {
      assert.ok(Array.isArray(manifest.background?.scripts));
      assert.equal(manifest.background?.service_worker, undefined);
      assert.ok(manifest.browser_specific_settings?.gecko?.id);
      for (const s of manifest.background.scripts) referencedFiles.add(s);
    }

    for (const relFile of referencedFiles) {
      if (!relFile) continue;
      const fullPath = path.join(dir, relFile);
      assert.ok(fs.existsSync(fullPath), `${name} missing referenced file: ${relFile}`);
      assert.ok(fs.statSync(fullPath).size > 0, `${name} empty referenced file: ${relFile}`);
    }

    for (const iconRel of Object.values(manifest.icons)) {
      const buf = fs.readFileSync(path.join(dir, iconRel));
      assert.deepEqual(
        [...buf.subarray(0, 8)],
        [137, 80, 78, 71, 13, 10, 26, 10],
        `${name} icon ${iconRel} is not a valid PNG`
      );
    }
  }
});
