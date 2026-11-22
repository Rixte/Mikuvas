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

function buildTarget(targetName, manifestCustomizer) {
  const targetDir = path.join(DIST_DIR, targetName);
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });

  // Copy extension sources and assets
  copyDirRecursive(SRC_DIR, targetDir);
  copyDirRecursive(ASSETS_DIR, path.join(targetDir, 'assets'));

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

export function buildAll() {
  // Ensure icons exist
  const icon128 = path.join(ASSETS_DIR, 'icons', 'icon128.png');
  if (!fs.existsSync(icon128)) {
    generateIcons();
  }

  // Chrome MV3 target: Service Worker background
  const chromeDir = buildTarget('chrome', (manifest) => {
    manifest.background = {
      service_worker: 'background/background.js'
    };
    return manifest;
  });

  // Firefox MV3 target: Event Page background + Gecko settings
  const firefoxDir = buildTarget('firefox', (manifest) => {
    manifest.background = {
      scripts: [
        'shared/browser-api.js',
        'shared/fallback-champions.js',
        'shared/utils.js',
        'background/background.js'
      ]
    };
    manifest.browser_specific_settings = {
      gecko: {
        id: 'canvas-lol@oilybikechain.extension',
        strict_min_version: '140.0',
        data_collection_permissions: {
          required: ['none']
        }
      }
    };
    return manifest;
  });

  console.log(`Built Chrome MV3 package  -> ${path.relative(ROOT, chromeDir)}`);
  console.log(`Built Firefox MV3 package -> ${path.relative(ROOT, firefoxDir)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildAll();
}
