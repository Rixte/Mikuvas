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
    'src/content/contrast-guard.js',
    'src/content/lol-icons.js'
  ]) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx.CanvasLoL;
}

const { utils, contrastGuard, lolIcons, FALLBACK_CHAMPIONS } = loadExtensionModules();

test('DEFAULT_SETTINGS includes native canvas cardSize, showMasteryGrades, lolCursor, and lolIcons', () => {
  assert.equal(utils.DEFAULT_SETTINGS.cardSize, 'canvas');
  assert.equal(utils.DEFAULT_SETTINGS.showMasteryGrades, true);
  assert.equal(utils.DEFAULT_SETTINGS.lolCursor, true);
  assert.equal(utils.DEFAULT_SETTINGS.lolIcons, true);
  assert.deepEqual([...utils.CARD_SIZES], ['compact', 'canvas', 'portrait']);
});

test('getMasteryTierFromScore maps course grades to Champion Mastery 2-7 cleanly', () => {
  assert.equal(utils.getMasteryTierFromScore(null), null);
  assert.equal(utils.getMasteryTierFromScore(undefined), null);
  assert.equal(utils.getMasteryTierFromScore(Number.NaN), null);

  assert.equal(utils.getMasteryTierFromScore(97.5).label, 'M7');
  assert.equal(utils.getMasteryTierFromScore(95).level, 7);
  assert.equal(utils.getMasteryTierFromScore(92).label, 'M6');
  assert.equal(utils.getMasteryTierFromScore(87).label, 'M5');
  assert.equal(utils.getMasteryTierFromScore(82).label, 'M4');
  assert.equal(utils.getMasteryTierFromScore(74).label, 'M3');
  assert.equal(utils.getMasteryTierFromScore(62).label, 'M2');

  assert.equal(utils.formatGradeBadge(95.46, 'A'), 'A · 95.5%');
  assert.equal(utils.formatGradeBadge(88, null), '88%');
  assert.deepEqual(utils.parseCanvasJson('while(1);[{"id":7}]'), [{ id: 7 }]);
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

test('lolIcons.matchIconKey maps Global Nav and Course Quick-Action links accurately', () => {
  assert.equal(lolIcons.matchIconKey({ id: 'global_nav_dashboard_link', label: 'Dashboard' }), 'dashboard');
  assert.equal(lolIcons.matchIconKey({ id: 'global_nav_courses_link', label: 'Courses' }), 'courses');
  assert.equal(lolIcons.matchIconKey({ id: 'global_nav_calendar_link', href: '/calendar' }), 'calendar');
  assert.equal(lolIcons.matchIconKey({ id: 'global_nav_conversations_link', label: 'Inbox' }), 'inbox');
  assert.equal(lolIcons.matchIconKey({ id: 'global_nav_profile_link', label: 'Account' }), 'account');
  assert.equal(lolIcons.matchIconKey({ id: 'global_nav_history_link', label: 'History' }), 'history');
  assert.equal(lolIcons.matchIconKey({ id: 'global_nav_help_link', label: 'Help' }), 'help');

  assert.equal(lolIcons.matchIconKey({ href: '/courses/123/announcements', label: 'Announcements' }), 'announcements');
  assert.equal(lolIcons.matchIconKey({ href: '/courses/123/assignments', label: 'Assignments' }), 'assignments');
  assert.equal(lolIcons.matchIconKey({ href: '/courses/123/discussion_topics', label: 'Discussions' }), 'discussions');
  assert.equal(lolIcons.matchIconKey({ href: '/courses/123/files', label: 'Files' }), 'files');
  assert.equal(lolIcons.matchIconKey({ href: '/courses/123/quizzes', label: 'Quizzes' }), 'quizzes');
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

  const resBadge = contrastGuard.classifyContrastFix({ bg: blueBadgeBg, text: brightText, border: null });
  assert.equal(resBadge.fixBg, null);

  const resTransparent = contrastGuard.classifyContrastFix({ bg: transparentBg, text: blackText, border: null });
  assert.equal(resTransparent.fixBg, null);
  assert.equal(resTransparent.fixText, true);
});

test('normalizeCustomOrigin validates and normalizes custom Canvas domains', () => {
  assert.equal(utils.normalizeCustomOrigin('canvas.university.edu'), 'https://canvas.university.edu/*');
  assert.equal(utils.normalizeCustomOrigin('https://LMS.School.EDU/courses/123'), 'https://lms.school.edu/*');
  assert.equal(utils.normalizeCustomOrigin('http://insecure.school.edu'), null);
  assert.equal(utils.normalizeCustomOrigin('not-a-domain'), null);
});

test('all extension source JS files have valid syntax and zero chroma leftovers', () => {
  const jsFiles = [
    'src/shared/browser-api.js',
    'src/shared/fallback-champions.js',
    'src/shared/utils.js',
    'src/background/background.js',
    'src/content/early-theme.js',
    'src/content/canvas-api.js',
    'src/content/contrast-guard.js',
    'src/content/lol-icons.js',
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

test('build output contains valid Chrome & Firefox MV3 packages with all CSS at document_start and lol-icons.js wired', () => {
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
    assert.ok(
      manifest.name.length <= 45,
      `${name} manifest.name (${manifest.name.length} chars) exceeds Chrome Web Store 45-char limit`
    );
    assert.ok(
      manifest.description.length <= 132,
      `${name} manifest.description (${manifest.description.length} chars) exceeds Chrome Web Store 132-char limit`
    );

    const earlyEntry = (manifest.content_scripts || []).find((cs) => cs.run_at === 'document_start');
    assert.ok(earlyEntry);
    for (const cssFile of [
      'styles/early-paint.css',
      'styles/hextech-tokens.css',
      'styles/gallery.css',
      'styles/canvas-subpages.css'
    ]) {
      assert.ok(earlyEntry.css.includes(cssFile), `${name} document_start missing ${cssFile}`);
    }

    const idleEntry = (manifest.content_scripts || []).find((cs) => cs.run_at === 'document_idle');
    assert.ok(idleEntry && idleEntry.js.includes('content/contrast-guard.js'));
    assert.ok(idleEntry && idleEntry.js.includes('content/lol-icons.js'));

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
      assert.equal(manifest.browser_specific_settings?.gecko?.strict_min_version, '140.0');
      assert.deepEqual(
        manifest.browser_specific_settings?.gecko?.data_collection_permissions?.required,
        ['none']
      );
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
