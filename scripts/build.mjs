import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateIcons } from './generate-icons.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const ASSETS_DIR = path.join(ROOT, 'assets');
const DIST_DIR = path.join(ROOT, 'dist');
const BASE_MANIFEST_PATH = path.join(ROOT, 'manifests', 'base.manifest.json');

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function buildTarget(targetName, manifestCustomizer, personalArtwork = []) {
  const targetDir = path.resolve(DIST_DIR, targetName);
  if (!targetDir.startsWith(path.resolve(DIST_DIR) + path.sep)) throw new Error('Build target must stay inside dist.');
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });

  // Copy extension sources and assets
  copyDirRecursive(SRC_DIR, targetDir);
  copyDirRecursive(ASSETS_DIR, path.join(targetDir, 'assets'));
  for (const name of ['LICENSE', 'ARTWORK.md', 'PRIVACY.md']) {
    fs.copyFileSync(path.join(ROOT, name), path.join(targetDir, name));
  }
  if (personalArtwork.length) {
    const personalDir = path.join(targetDir, 'assets/artwork/personal');
    fs.mkdirSync(personalDir, { recursive:true });
    for (const image of personalArtwork) {
      fs.copyFileSync(path.join(ROOT, '.mikuvas-local/artwork', path.basename(image.file)), path.join(targetDir, image.file));
    }
    const libraryPath = path.join(targetDir, 'shared/image-library.js');
    const code = fs.readFileSync(libraryPath, 'utf8');
    const marker = 'const personalArtwork = []; // PERSONAL_ARTWORK';
    if (!code.includes(marker)) throw new Error('Personal artwork marker is missing.');
    fs.writeFileSync(libraryPath, code.replace(marker, `const personalArtwork = ${JSON.stringify(personalArtwork)}; // PERSONAL_ARTWORK`));
    const credits = personalArtwork.map(image => `- ${image.name}: ${image.credit}. Source: ${image.source}. Personal noncommercial use under PCL guideline E; no public redistribution permission asserted.`).join('\n');
    fs.appendFileSync(path.join(targetDir,'ARTWORK.md'), `\n## Personal local collection\n\nThis unpacked build includes private official product-download images. Do not publish this build or its artwork.\n\n${credits}\n`);
  }

  // Produce browser-specific MV3 manifest
  const baseManifest = JSON.parse(fs.readFileSync(BASE_MANIFEST_PATH, 'utf8'));
  const manifest = manifestCustomizer(structuredClone(baseManifest));
  fs.writeFileSync(
    path.join(targetDir, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8'
  );

  return targetDir;
}

export function buildAll({ personal = false } = {}) {
  let personalArtwork = [];
  if (personal) {
    const catalogPath = path.join(ROOT,'.mikuvas-local/catalog.json');
    if (!fs.existsSync(catalogPath)) throw new Error('No personal artwork collection found at .mikuvas-local/catalog.json.');
    personalArtwork = JSON.parse(fs.readFileSync(catalogPath,'utf8'));
    if (!Array.isArray(personalArtwork) || !personalArtwork.length) throw new Error('Personal collection is empty.');
    const ids = new Set();
    for (const image of personalArtwork) {
      if (!/^builtin-miku-[a-z0-9-]+$/.test(image.id) || ids.has(image.id) || image.id === 'builtin-miku-original') throw new Error('Invalid or duplicate artwork identifier.');
      ids.add(image.id);
      if (!/^assets\/artwork\/personal\/[a-z0-9-]+\.(png|jpg)$/.test(image.file)) throw new Error('Invalid personal artwork path.');
      if (![image.width,image.height].every(n => Number.isInteger(n) && n > 0 && n < 20000)) throw new Error('Invalid artwork dimensions.');
      if (!image.name || !image.credit || !image.source?.startsWith('https://')) throw new Error('Personal artwork requires a name, credit and official source.');
    }
  }
  // Ensure icons exist
  const icon128 = path.join(ASSETS_DIR, 'icons', 'icon128.png');
  if (!fs.existsSync(icon128)) {
    generateIcons();
  }

  // Chrome MV3 target: Service Worker background
  const chromeDir = buildTarget(personal ? 'personal/chrome' : 'chrome', (manifest) => {
    if (personal) {
      manifest.name = 'Mikuvas Personal';
      manifest.action.default_title = 'Mikuvas · Personal collection';
    }
    manifest.background = {
      service_worker: 'background/background.js'
    };
    return manifest;
  }, personalArtwork);

  // Firefox MV3 target: Event Page background + Gecko settings
  const firefoxDir = buildTarget(personal ? 'personal/firefox' : 'firefox', (manifest) => {
    if (personal) { manifest.name = 'Mikuvas Personal'; manifest.action.default_title = 'Mikuvas · Personal collection'; }
    manifest.background = {
      scripts: [
        'shared/browser-api.js',
        'shared/utils.js',
        'shared/official-types.js',
        'shared/image-library.js',
        'background/background.js'
      ]
    };
    manifest.browser_specific_settings = {
      gecko: {
        id: personal ? 'mikuvas-personal@rixte.extension' : 'mikuvas@rixte.extension',
        strict_min_version: '140.0',
        data_collection_permissions: {
          required: ['none']
        }
      }
    };
    return manifest;
  }, personalArtwork);

  console.log(`Built Chrome MV3 package  -> ${path.relative(ROOT, chromeDir)}`);
  console.log(`Built Firefox MV3 package -> ${path.relative(ROOT, firefoxDir)}`);
  return { chromeDir, firefoxDir };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildAll({ personal:process.argv.includes('--personal') });
}
