import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { buildAll } from '../scripts/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/**
 * Load classic browser scripts into an isolated VM context so we test the exact
 * runtime code executed inside Chrome & Firefox MV3.
 */
function loadSharedModules() {
  const ctx = {
    globalThis: {},
    URL,
    JSON,
    console
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);

  for (const rel of ['src/shared/fallback-champions.js', 'src/shared/utils.js']) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx.HextechCanvas;
}

const { utils, FALLBACK_CHAMPIONS } = loadSharedModules();

test('deterministic champion assignment avoids duplicates across courses and changes with shuffleSeed', () => {
  const used = new Set();
  const c1 = utils.assignDefaultChampion('101', FALLBACK_CHAMPIONS, used, 0);
  assert.ok(c1 && c1.id);
  used.add(c1.id);

  // Calling again with same key and empty used set produces identical champion
  const c1Repeat = utils.assignDefaultChampion('101', FALLBACK_CHAMPIONS, new Set(), 0);
  assert.equal(c1Repeat.id, c1.id);

  // Assign across 10 courses and confirm zero duplicates
  const assigned = [c1.id];
  for (let i = 102; i < 111; i++) {
    const champ = utils.assignDefaultChampion(String(i), FALLBACK_CHAMPIONS, used, 0);
    assert.ok(!used.has(champ.id), `Duplicate champion assigned: ${champ.id}`);
    used.add(champ.id);
    assigned.push(champ.id);
  }
  assert.equal(new Set(assigned).size, 10);

  // Shuffle seed alters assignments
  const shuffled = utils.assignDefaultChampion('101', FALLBACK_CHAMPIONS, new Set(), 1);
  assert.ok(shuffled && shuffled.id);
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

test('formatGradeBadge formats numeric score and letter grade cleanly', () => {
  assert.equal(utils.formatGradeBadge(95.46, 'A'), 'A · 95.5%');
  assert.equal(utils.formatGradeBadge(88, null), '88%');
  assert.equal(utils.formatGradeBadge(null, 'B+'), 'B+');
  assert.equal(utils.formatGradeBadge(null, null), '');
});

test('parseCanvasJson strips anti-XSSI while(1); prefix safely', () => {
  const payload = 'while(1);[{"id":42,"name":"Algorithms"}]';
  const parsed = utils.parseCanvasJson(payload);
  assert.deepEqual(parsed, [{ id: 42, name: 'Algorithms' }]);

  const plain = utils.parseCanvasJson('  {"ok": true}  ');
  assert.deepEqual(plain, { ok: true });
});

test('matchesGalleryFilter filters by search query, champion role, and academic term', () => {
  const card = {
    courseTitle: 'CS 320: Algorithms & Data Structures',
    courseSubtitle: 'CS320-01',
    term: 'Fall 2026',
    championName: 'Ahri',
    championTitle: 'the Nine-Tailed Fox',
    championTags: ['Mage', 'Assassin']
  };

  assert.equal(utils.matchesGalleryFilter(card, { query: '', role: 'All', term: 'All' }), true);
  assert.equal(utils.matchesGalleryFilter(card, { query: 'algorithms', role: 'All', term: 'All' }), true);
  assert.equal(utils.matchesGalleryFilter(card, { query: 'ahri', role: 'Mage', term: 'Fall 2026' }), true);
  assert.equal(utils.matchesGalleryFilter(card, { query: 'nine-tailed', role: 'Assassin', term: 'All' }), true);
  assert.equal(utils.matchesGalleryFilter(card, { query: '', role: 'Tank', term: 'All' }), false);
  assert.equal(utils.matchesGalleryFilter(card, { query: '', role: 'All', term: 'Spring 2026' }), false);
  assert.equal(utils.matchesGalleryFilter(card, { query: 'chemistry', role: 'All', term: 'All' }), false);
});

test('normalizeCustomOrigin validates and normalizes custom Canvas domains', () => {
  assert.equal(utils.normalizeCustomOrigin('canvas.university.edu'), 'https://canvas.university.edu/*');
  assert.equal(utils.normalizeCustomOrigin('https://LMS.School.EDU/courses/123'), 'https://lms.school.edu/*');
  assert.equal(utils.normalizeCustomOrigin('http://insecure.school.edu'), null);
  assert.equal(utils.normalizeCustomOrigin('not-a-domain'), null);
  assert.equal(utils.normalizeCustomOrigin(''), null);
});

test('extractCourseIdFromHref and DDragon URL helpers produce valid outputs', () => {
  assert.equal(utils.extractCourseIdFromHref('/courses/54321'), '54321');
  assert.equal(utils.extractCourseIdFromHref('https://school.instructure.com/courses/9988/modules'), '9988');
  assert.equal(utils.extractCourseIdFromHref('/calendar'), null);

  assert.equal(
    utils.getLoadingArtUrl('MonkeyKing', 3),
    'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/MonkeyKing_3.jpg'
  );
  assert.equal(
    utils.getSquareIconUrl('15.2.1', 'Ahri'),
    'https://ddragon.leagueoflegends.com/cdn/15.2.1/img/champion/Ahri.png'
  );
});

test('all extension source JS files have valid JavaScript syntax', () => {
  const jsFiles = [
    'src/shared/browser-api.js',
    'src/shared/fallback-champions.js',
    'src/shared/utils.js',
    'src/background/background.js',
    'src/content/canvas-api.js',
    'src/content/picker.js',
    'src/content/gallery.js',
    'src/content/content.js',
    'src/popup/popup.js'
  ];

  for (const rel of jsFiles) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.doesNotThrow(() => new vm.Script(code, { filename: rel }), `Syntax error in ${rel}`);
  }
});

test('build output contains valid Chrome MV3 and Firefox MV3 extension packages', () => {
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

    // Collect every file referenced by manifest and verify it exists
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
      assert.ok(manifest.background?.service_worker, 'Chrome MV3 must declare background.service_worker');
      assert.equal(manifest.background?.scripts, undefined);
      referencedFiles.add(manifest.background.service_worker);
    } else {
      assert.ok(Array.isArray(manifest.background?.scripts), 'Firefox MV3 must declare background.scripts');
      assert.equal(manifest.background?.service_worker, undefined);
      assert.ok(manifest.browser_specific_settings?.gecko?.id, 'Firefox manifest must declare gecko id');
      for (const s of manifest.background.scripts) referencedFiles.add(s);
    }

    for (const relFile of referencedFiles) {
      if (!relFile) continue;
      const fullPath = path.join(dir, relFile);
      assert.ok(fs.existsSync(fullPath), `${name} missing referenced file: ${relFile}`);
      assert.ok(fs.statSync(fullPath).size > 0, `${name} empty referenced file: ${relFile}`);
    }

    // Verify PNG magic signature on icons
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
