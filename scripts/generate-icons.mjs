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
  const line = (x,y,ax,ay,bx,by) => {
    const dx=bx-ax, dy=by-ay, t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-ax-t*dx,y-ay-t*dy);
  };
  for (let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=x/size, v=y/size;
    const inside=Math.hypot(Math.max(0,Math.abs(u-.5)-.31),Math.max(0,Math.abs(v-.5)-.31)) < .16;
    let color=inside ? [15,34,40,255] : [0,0,0,0];
    const mark=Math.min(line(u,v,.28,.72,.28,.29),line(u,v,.28,.29,.5,.56),line(u,v,.5,.56,.72,.29),line(u,v,.72,.29,.72,.72));
    if (inside && mark<.048) color=[113,233,215,255];
    if (inside && u>.76 && u<.83 && v>.25 && v<.48) color=[255,140,196,255];
    rgba.set(color,(y*size+x)*4);
  }
  return encodePng(size,size,rgba);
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
  console.log('Generated Mikuvas extension icons (16, 48, 128) in assets/icons/');
}
