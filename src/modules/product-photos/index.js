// Listing photos: one white background and the product at a similar size in every card.
// Supplier photos differ a lot: wide white margins (small parts look lost), a grey box drawn
// around the product, a light grey background. Each card photo is redrawn once in the browser
// on a white 4:3 canvas: the background (and a light box right inside it) turns white, the
// product is cropped and centred at a common size. Photos without a plain light background
// (scenes) stay as they are. Nothing changes in Shoptet, the feed or the files.
import { SEL } from '../../core/selectors.js';

const W = 846; // 2x the 423x318 card thumbnail
const H = 636;
const FILL = 0.84; // longest side of the product may take this share of the frame
const AREA = 0.6; // and the side of its box (by area) this share, so a knob is not far bigger than a long handle
const MAX_UP = 4; // canvas pixels per source pixel at most
const BG_TOL = 12;
const BOX_TOL = 9;
const WORK = 720; // longest side the photo is worked on at
const PARALLEL = 4; // photos downloaded and redrawn at once
const GIVE_UP = 6000; // ms; then the original photo stays
const STATE = 'data-ts-photo';

const queue = [];
let running = 0;

const lum = (c) => (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000;

function load(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
}

function flood(d, w, h, mask, seeds, ref, tol) {
  const stack = new Int32Array(w * h);
  let n = 0;
  const near = (i) => {
    const p = i * 4;
    return Math.abs(d[p] - ref[0]) <= tol && Math.abs(d[p + 1] - ref[1]) <= tol && Math.abs(d[p + 2] - ref[2]) <= tol;
  };
  const push = (i) => {
    if (!mask[i] && near(i)) {
      mask[i] = 1;
      stack[n++] = i;
    }
  };
  for (const i of seeds) push(i);
  while (n) {
    const i = stack[--n];
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * h - w) push(i + w);
  }
}

function bbox(mask, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}

function commonColour(d, idx, step) {
  const counts = new Map();
  let best = 0, key = 0;
  for (const i of idx) {
    const p = i * 4;
    const k = (Math.floor(d[p] / step) << 16) | (Math.floor(d[p + 1] / step) << 8) | Math.floor(d[p + 2] / step);
    const c = (counts.get(k) || 0) + 1;
    counts.set(k, c);
    if (c > best) { best = c; key = k; }
  }
  const half = step / 2;
  return { colour: [((key >> 16) & 255) * step + half, ((key >> 8) & 255) * step + half, (key & 255) * step + half], share: best / idx.length };
}

// Returns the photo with its background whitened and the product's box, or null (leave the photo).
function clean(im) {
  const k = Math.min(1, WORK / Math.max(im.naturalWidth, im.naturalHeight));
  const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
  if (!w || !h) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.drawImage(im, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h);
  const d = data.data;
  const border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1);
  const bg = commonColour(d, border, 8);
  // a scene or a dark / patterned background: leave it
  if (lum(bg.colour) < 200 || bg.share < 0.55) return null;
  const mask = new Uint8Array(w * h);
  flood(d, w, h, mask, border, bg.colour, BG_TOL);
  // a light box drawn around the product, right inside the background (up to two of them)
  for (let pass = 0; pass < 2; pass++) {
    const b = bbox(mask, w, h);
    if (!b) break;
    const IN = 3; // the box's own edge is soft, read its colour a few pixels inside
    const [x0, y0, x1, y1] = [b[0] + IN, b[1] + IN, b[2] - IN, b[3] - IN];
    if (x1 - x0 < w * 0.2 || y1 - y0 < h * 0.2) break;
    const sides = [[], [], [], []];
    for (let x = x0; x <= x1; x++) { sides[0].push(y0 * w + x); sides[1].push(y1 * w + x); }
    for (let y = y0; y <= y1; y++) { sides[2].push(y * w + x0); sides[3].push(y * w + x1); }
    const ring = sides.flat();
    const ref = commonColour(d, ring, 6).colour;
    if (lum(ref) < 195) break;
    const straight = sides.every((s) => s.filter((i) => {
      const p = i * 4;
      return Math.abs(d[p] - ref[0]) < 10 && Math.abs(d[p + 1] - ref[1]) < 10 && Math.abs(d[p + 2] - ref[2]) < 10;
    }).length >= s.length * 0.75);
    if (!straight) break;
    flood(d, w, h, mask, ring, ref, BOX_TOL);
  }
  for (let pass = 0; pass < 3; pass++) {
    const add = [];
    for (let i = 0; i < mask.length; i++) {
      if (mask[i]) continue;
      const p = i * 4;
      if (Math.min(d[p], d[p + 1], d[p + 2]) < 232) continue;
      const x = i % w;
      if ((x > 0 && mask[i - 1]) || (x < w - 1 && mask[i + 1]) || (i >= w && mask[i - w]) || (i < mask.length - w && mask[i + w])) add.push(i);
    }
    for (const i of add) mask[i] = 1;
  }
  const box = bbox(mask, w, h);
  if (!box) return null;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i]) { const p = i * 4; d[p] = d[p + 1] = d[p + 2] = 255; }
  }
  g.putImageData(data, 0, 0);
  return { canvas: c, box };
}

function scaleFor(box) {
  const bw = box[2] - box[0] + 1, bh = box[3] - box[1] + 1;
  return Math.min((FILL * W) / bw, (FILL * H) / bh, (AREA * Math.sqrt(W * H)) / Math.sqrt(bw * bh));
}

async function redraw(img) {
  const small = img.currentSrc || img.src;
  let res = clean(await load(small));
  if (!res) return false;
  // a strongly enlarged small part would look soft: use the large file the card already knows about
  const big = img.getAttribute('data-micro-image');
  if (big && scaleFor(res.box) > 2.4) {
    try {
      const r2 = clean(await load(big));
      if (r2) res = r2;
    } catch { /* keep the small one */ }
  }
  const [x0, y0, x1, y1] = res.box;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const s = Math.min(scaleFor(res.box), MAX_UP);
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const g = out.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  g.imageSmoothingQuality = 'high';
  g.drawImage(res.canvas, x0, y0, bw, bh, (W - bw * s) / 2, (H - bh * s) / 2, bw * s, bh * s);
  const blob = await new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob || img.getAttribute(STATE) !== 'busy') return false;
  img.removeAttribute('srcset');
  img.setAttribute(STATE, 'done');
  img.src = URL.createObjectURL(blob);
  return true;
}

async function worker() {
  running++;
  while (queue.length) {
    const img = queue.shift();
    // whatever happens, the original photo comes back if this takes too long
    const timer = setTimeout(() => { if (img.getAttribute(STATE) === 'busy') img.setAttribute(STATE, 'kept'); }, GIVE_UP);
    try {
      if (!(await redraw(img)) && img.getAttribute(STATE) === 'busy') img.setAttribute(STATE, 'kept');
    } catch {
      if (img.getAttribute(STATE) === 'busy') img.setAttribute(STATE, 'kept');
    }
    clearTimeout(timer);
    await new Promise((r) => setTimeout(r, 0)); // let the page breathe between photos
  }
  running--;
}

function run() {
  while (running < PARALLEL && running < queue.length) worker();
}

function ready(img) {
  const src = img.currentSrc || img.src;
  return img.complete && img.naturalWidth > 0 && src && !/^(data|blob):/.test(src);
}

export default {
  name: 'product-photos',
  pages: ['*'],
  init(root) {
    for (const img of root.querySelectorAll(SEL.listingPhotos)) {
      if (img.hasAttribute(STATE)) continue;
      img.setAttribute(STATE, 'wait');
      const go = () => {
        if (img.getAttribute(STATE) !== 'wait' || !ready(img)) return;
        img.setAttribute(STATE, 'busy');
        queue.push(img);
        run();
      };
      img.addEventListener('load', go);
      go();
    }
  },
};
