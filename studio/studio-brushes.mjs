// Art brushes shared with Surface (the 3D page). The geometry comes from the Surface brush modules, so a chain,
// a leaf clump or a stamp looks the same on both pages; this file only paints that geometry on a 2D canvas.
// Everything is deterministic: the same stroke always replays to the same picture (undo, export, city, thumbnails).
import { halftoneInk, hsl2rgb } from '../play/surface/surface-ink.mjs';
import { STAMPS, CELL, drawStamp, stampLayout } from '../play/surface/surface-stamps.mjs';
import { CHAINS, chainGeometry } from '../play/surface/surface-chains.mjs';
import { foliageGeometry, drawPaper } from '../play/surface/surface-foliage.mjs';

export { STAMPS, CHAINS };
export const ART_BRUSHES = ['marker', 'wash', 'glow', 'ribbon', 'halftone', 'rainbow', 'foliage', 'chain', 'stamp'];
export const ART_WIDTH = { marker: 34, wash: 70, glow: 9, ribbon: 40, halftone: 90, rainbow: 16, foliage: 46, chain: 22, stamp: 64 };
// Brushes whose own marks overlap: at less than full opacity they are flattened first, so overlaps never show through.
export const FLATTEN = new Set(['glow', 'rainbow', 'foliage', 'chain', 'stamp']);

const canvas = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const css = (c) => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(',')})`;
const press = (p) => .55 + .9 * (p.pressure ?? .5);          // 1 at the even pressure of a finger or mouse
const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const wave = (t, k) => { const i = Math.floor(t), f = t - i, e = f * f * (3 - 2 * f); return rnd(i, k) * (1 - e) + rnd(i + 1, k) * e; };
function hueOf(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (!d) return 0;
  return ((mx === r ? (g - b) / d : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
}
function curve(c, pts) {
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
  c.lineTo(pts.at(-1).x, pts.at(-1).y);
}

const tints = new Map();
function stampSprite(k, color) {
  const st = STAMPS[k], key = st.color ? st.id : st.id + color; let s = tints.get(key); if (s) return s;
  s = canvas(CELL, CELL); const g = s.getContext('2d'); drawStamp(g, st.id);
  if (!st.color) { g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, CELL, CELL); }
  if (tints.size > 60) tints.delete(tints.keys().next().value);
  tints.set(key, s); return s;
}

// The context is already in document units.
export function paintArt(c, st) {
  const pts = st.points, w = st.style.width, color = st.style.color;
  c.lineCap = 'round'; c.lineJoin = 'round';
  switch (st.tool) {
    case 'marker': c.globalAlpha *= .5; c.globalCompositeOperation = 'multiply'; c.lineCap = 'butt'; c.strokeStyle = color; c.lineWidth = w; curve(c, pts); c.stroke(); break;
    case 'glow': {
      const a = c.globalAlpha, core = rgb(color).map((v) => v / 255 * .5 + .5); c.strokeStyle = color; curve(c, pts);
      for (let i = 7; i > 0; i--) { c.globalAlpha = a * .07; c.lineWidth = w * (1 + i * .85); c.stroke(); }
      c.globalAlpha = a; c.lineWidth = w; c.stroke(); c.strokeStyle = css(core); c.lineWidth = w * .45; c.stroke(); break;
    }
    case 'ribbon': {
      // A flat nib at a fixed angle. Each run in one direction is a single shape, so only the twists darken.
      const nx = Math.cos(-.95) * .5, ny = Math.sin(-.95) * .5, side = (i) => Math.sign((pts[i + 1].x - pts[i].x) * ny - (pts[i + 1].y - pts[i].y) * nx);
      c.globalAlpha *= .6; c.fillStyle = color;
      for (let i = 0; i < pts.length - 1;) {
        const s = side(i); let j = i + 1; while (j < pts.length - 1 && (side(j) === s || !side(j))) j++;
        c.beginPath();
        for (let k = i; k <= j; k++) { const h = w * press(pts[k]); c.lineTo(pts[k].x + nx * h, pts[k].y + ny * h); }
        for (let k = j; k >= i; k--) { const h = w * press(pts[k]); c.lineTo(pts[k].x - nx * h, pts[k].y - ny * h); }
        c.closePath(); c.fill(); i = j;
      }
      break;
    }
    case 'halftone': {
      const { pos } = halftoneInk(pts.map((p) => [p.x, p.y, w / 8 * press(p)])); c.fillStyle = color; c.beginPath();
      for (let i = 0; i < pos.length; i += 27) { const x = pos[i], y = pos[i + 1], r = pos[i + 3] - x; c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
      c.fill(); break;
    }
    case 'rainbow': {
      let run = 0; const h0 = hueOf(color);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / (w * .3)));
        for (let k = 0; k < n; k++) {                              // long straight pieces still walk round the wheel
          c.strokeStyle = css(hsl2rgb(h0 + (run + d * k / n) / (w * 16) * 360, .78, .56)); c.lineWidth = w * press(b);
          c.beginPath(); c.moveTo(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n); c.lineTo(a.x + (b.x - a.x) * (k + 1) / n, a.y + (b.y - a.y) * (k + 1) / n); c.stroke();
        }
        run += d;
      }
      break;
    }
    case 'foliage': {
      const u = w * .5, G = foliageGeometry(pts.map((p) => [p.x, -p.y, u * press(p)]), u, rgb(color).map((v) => v / 255));
      for (let i = 0; i < G.pos.length; i += 21) {
        c.fillStyle = css(G.col.slice(i, i + 3)); c.beginPath();
        for (let k = 3; k < 21; k += 3) c.lineTo(G.pos[i + k], -G.pos[i + k + 1]); c.closePath(); c.fill();
      }
      break;
    }
    case 'chain': {
      const G = chainGeometry(pts.map((p) => [p.x, -p.y, w * .5]), CHAINS.some((x) => x.id === st.style.kind) ? st.style.kind : 'balls', w * .5, rgb(color).map((v) => v / 255));
      let last = null;
      for (let i = 0; i < G.idx.length; i += 3) {
        const k = G.idx[i] * 3, col = css(G.col.slice(k, k + 3));
        if (col !== last) { if (last) c.fill(); c.fillStyle = last = col; c.beginPath(); }
        for (let j = 0; j < 3; j++) { const q = G.idx[i + j] * 3; j ? c.lineTo(G.pos[q], -G.pos[q + 1]) : c.moveTo(G.pos[q], -G.pos[q + 1]); } c.closePath();
      }
      if (last) c.fill(); break;
    }
    case 'stamp': {
      const L = stampLayout(pts.map((p) => [p.x, p.y, w * press(p)]), STAMPS.some((x) => x.id === st.style.kind) ? st.style.kind : 'lace', w);
      const every = Math.ceil(L.length / 3000);
      L.forEach((q, i) => { if (i % every) return; c.save(); c.translate(q.u, q.v); c.rotate(q.a); c.drawImage(stampSprite(q.k, color), -q.s / 2, -q.s / 2, q.s, q.s); c.restore(); });
      break;
    }
  }
}

// Watercolour: one flat pool with a wavering edge, darker where the pigment dries at the rim, mottled by the paper.
const mottles = new Map();
function mottle(c, color) {
  let p = mottles.get(color); if (p) return p;
  const n = 128, t = canvas(n, n), g = t.getContext('2d'), img = g.createImageData(n, n), [r, gg, b] = rgb(color);
  const at = (x, y, f, k) => { const X = x * f / n, Y = y * f / n, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, s = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), h = (a, d) => rnd(a % f + 19 * k, d % f + 7 * k); return (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - q) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * q; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = b; img.data[o + 3] = 255 * Math.min(1, .5 + .34 * at(x, y, 4, 1) + .2 * at(x, y, 13, 2) + .16 * at(x, y, 64, 3)); }
  g.putImageData(img, 0, 0); p = c.createPattern(t, 'repeat');
  if (mottles.size > 40) mottles.delete(mottles.keys().next().value);
  mottles.set(color, p); return p;
}
export function paintWatercolour(s, st) {                       // draws alone on a cleared surface, in document units
  const pts = st.points, w = st.style.width, step = w * .15, dabs = []; let run = 0, next = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.y - a.y);
    while (next <= run + d && dabs.length < 4000) { const t = d ? (next - run) / d : 0; dabs.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, w / 2 * (press(a) + (press(b) - press(a)) * t) * (.84 + .3 * wave(next / (w * .45), 5)), (wave(next / (w * .6), 9) - .5) * w * .16]); next += step; }
    run += d;
  }
  const pool = (k) => { s.beginPath(); for (const [x, y, r, o] of dabs) { s.moveTo(x + r * k, y + o); s.arc(x, y + o, r * k, 0, Math.PI * 2); } s.fill(); };
  s.fillStyle = '#000'; pool(1);
  s.globalCompositeOperation = 'destination-out';
  for (const [k, a] of [[.95, .16], [.9, .16], [.82, .14]]) { s.globalAlpha = a; pool(k); }
  s.globalAlpha = 1; s.globalCompositeOperation = 'source-in'; s.fillStyle = mottle(s, st.style.color);
  s.fillRect(-1e5, -1e5, 2e5, 2e5); s.globalCompositeOperation = 'source-over';
}

// ---------- papers ----------
export const PAPER_LIST = [
  { id: 'plain', name: 'Cream', base: '#F7F4EC' },
  { id: 'white', name: 'White', base: '#FFFFFF' },
  { id: 'water', name: 'Rough', base: '#F6F3EA', grain: 'water' },
  { id: 'grain', name: 'Charcoal', base: '#E6E2D8', grain: 'grain' },
  { id: 'kraft', name: 'Kraft', base: '#CDAA7D', grain: 'kraft' },
  { id: 'night', name: 'Night', base: '#1F232B', grain: 'kraft-soft' },
];
export const PAPER_IDS = PAPER_LIST.map((p) => p.id);
const paperCache = new Map(), TILE = 256;
export function fillPaper(c, id, X) {                            // fills the current path, texture fixed to the page
  const p = PAPER_LIST.find((q) => q.id === id) || PAPER_LIST[0];
  if (!p.grain) { c.fillStyle = p.base; c.fill(); return; }
  let pat = paperCache.get(id);
  if (!pat) { const t = canvas(TILE, TILE); drawPaper(t.getContext('2d'), p.grain === 'kraft-soft' ? 'plain' : p.grain, TILE, rgb(p.base)); pat = c.createPattern(t, 'repeat'); paperCache.set(id, pat); }
  pat.setTransform(new DOMMatrix([X.a * 2, X.b * 2, X.c * 2, X.d * 2, X.e, X.f])); c.fillStyle = pat; c.fill();
}
