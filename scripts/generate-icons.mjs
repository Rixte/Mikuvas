import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'icons');

/**
 * Compute CRC32 for PNG chunk integrity.
 */
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // no filter
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

/**
 * Signed distance to a pointy-top regular hexagon centered at (0, 0).
 */
function sdHexagon(px, py, radius) {
  const kx = -0.866025404;
  const ky = 0.5;
  const kz = 0.577350269;
  let x = Math.abs(px);
  let y = Math.abs(py);
  const dot = 2.0 * Math.min(kx * x + ky * y, 0.0);
  x -= dot * kx;
  y -= dot * ky;
  x -= Math.max(-kz * radius, Math.min(kz * radius, x));
  y -= radius;
  return Math.hypot(x, y) * Math.sign(y);
}

/**
 * Signed distance to a 4-point diamond centered at (0, 0).
 */
function sdDiamond(px, py, rx, ry) {
  return (Math.abs(px) / rx + Math.abs(py) / ry - 1.0) * Math.min(rx, ry);
}

function clamp(v, lo = 0, hi = 255) {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function blendOver(dst, src) {
  const sa = src[3] / 255;
  const da = dst[3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return [0, 0, 0, 0];
  return [
    (src[0] * sa + dst[0] * da * (1 - sa)) / outA,
    (src[1] * sa + dst[1] * da * (1 - sa)) / outA,
    (src[2] * sa + dst[2] * da * (1 - sa)) / outA,
    outA * 255
  ];
}

function renderHextechIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const aa = 1.6 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized coords in [-1, 1]
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      // Rotate coordinates 90deg so hexagon is pointy-top
      const hx = ny;
      const hy = nx;

      let col = [0, 0, 0, 0];

      // Outer gold crest hexagon
      const dOuter = sdHexagon(hx, hy, 0.84);
      if (dOuter < aa) {
        const alpha = clamp((1 - (dOuter + aa) / (2 * aa)) * 255);
        // Metallic gold vertical gradient
        const gT = (ny + 1) * 0.5;
        const gold = [
          lerp(240, 140, gT),
          lerp(215, 102, gT),
          lerp(135, 38, gT),
          alpha
        ];
        col = blendOver(col, gold);
      }

      // Inner deep Hextech navy body
      const dInner = sdHexagon(hx, hy, 0.72);
      if (dInner < aa) {
        const alpha = clamp((1 - (dInner + aa) / (2 * aa)) * 255);
        const rad = Math.hypot(nx, ny);
        const navy = [
          lerp(14, 1, rad),
          lerp(36, 10, rad),
          lerp(64, 20, rad),
          alpha
        ];
        col = blendOver(col, navy);
      }

      // Subtle inner gold filigree ring
      const dRing = Math.abs(sdHexagon(hx, hy, 0.62)) - 0.025;
      if (dRing < aa) {
        const alpha = clamp((1 - (dRing + aa) / (2 * aa)) * 185);
        col = blendOver(col, [200, 155, 60, alpha]);
      }

      // Hextech cyan crystal core (diamond + glow)
      const glowDist = Math.hypot(nx * 1.15, ny * 0.85);
      if (glowDist < 0.62 && dInner < 0) {
        const glow = Math.pow(Math.max(0, 1 - glowDist / 0.62), 2.4) * 140;
        col = blendOver(col, [10, 200, 185, glow]);
      }

      const dCore = sdDiamond(nx, ny, 0.30, 0.44);
      if (dCore < aa) {
        const alpha = clamp((1 - (dCore + aa) / (2 * aa)) * 255);
        const facet = nx < 0 ? 1.0 : 0.75;
        const topFacet = ny < 0 ? 1.1 : 0.85;
        const m = facet * topFacet;
        const crystal = [
          clamp(15 * m + (ny < 0 && nx < 0 ? 60 : 0)),
          clamp(215 * m),
          clamp(210 * m),
          alpha
        ];
        col = blendOver(col, crystal);
      }

      // Inner specular highlight diamond
      const dSpec = sdDiamond(nx + 0.04, ny + 0.07, 0.11, 0.17);
      if (dSpec < aa) {
        const alpha = clamp((1 - (dSpec + aa) / (2 * aa)) * 200);
        col = blendOver(col, [225, 255, 252, alpha]);
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = clamp(col[0]);
      rgba[idx + 1] = clamp(col[1]);
      rgba[idx + 2] = clamp(col[2]);
      rgba[idx + 3] = clamp(col[3]);
    }
  }

  return encodePng(size, size, rgba);
}

export function generateIcons() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const size of [16, 48, 128]) {
    const png = renderHextechIcon(size);
    fs.writeFileSync(path.join(OUT_DIR, `icon${size}.png`), png);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generateIcons();
  console.log('Generated Hextech extension icons (16, 48, 128) in assets/icons/');
}
