// Watercolor brush prototype v1 (Claude, WORLD-02.3). Experimental: lab only, not wired into Studio.
// Same contract as studio-render.mjs painters: paintWatercolor(ctx, stroke, X) with stroke = {tool, points:[{x,y,pressure}], style:{width,color,flow?}}
// and X = document->device affine {a,b,c,d,e,f,s,minW}. Pure, deterministic: no Math.random, no time, no canvas filters.
// Look: one transparent wash per stroke (no self-darkening), darker wet edge, soft feathered rim, pigment pooling at the end,
// granulation and paper tooth anchored to the paper, and multiply glazing between strokes so pencil under the wash stays visible.
import { makeCanvas } from '../studio-render.mjs';

export const WATERCOLOR_VERSION = 1;
export const WC_DEFAULT = { width: 28, flow: 0.6 };
// Profiling switches for the lab only (never part of a stroke): skip one stage to measure its cost.
export const WC_PROFILE = { texture: true, multiply: true, union: true };
const TILE = 256;                       // document units per texture tile (texture belongs to the paper)
const FEATHER = 1.08, FEATHER_A = 0.16; // soft bleed just outside the edge (width fraction, alpha)
const INNER = 0.8;                      // interior core width; the band outside it is the darker wet edge
const RIM = 0.42;                       // how much lighter the interior is than the wet edge

// ---------- deterministic noise ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function strokeSeed(pts) {
  // Seed from the stroke's own data, so replay and export draw the same edge every time.
  let h = 2166136261 >>> 0;
  const mix = v => { h ^= v & 0xffff; h = Math.imul(h, 16777619) >>> 0; h ^= v >>> 16; h = Math.imul(h, 16777619) >>> 0; };
  // First point only: known at pen-down, so the live preview and the final render share the same edge.
  mix(Math.round(pts[0].x * 4) | 0); mix(Math.round(pts[0].y * 4) | 0);
  return h;
}
function noise1D(seed) {
  const r = rng(seed), lat = Float32Array.from({ length: 64 }, () => r() * 2 - 1);
  return t => { const i = Math.floor(t), f = t - i, a = lat[((i % 64) + 64) % 64], b = lat[(((i + 1) % 64) + 64) % 64], s = f * f * (3 - 2 * f); return a + (b - a) * s; };
}

// Paper-anchored alpha tile: low-frequency pigment pooling × mid granulation × fine paper tooth. Built once (256 KB).
let tileCanvas = null;
export function textureTile() {
  if (tileCanvas) return tileCanvas;
  const n = TILE, r = rng(20261213), a = new Float32Array(n * n);
  const octave = (cell, amp) => {
    const g = n / cell, v = Array.from({ length: g * g }, r);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const at = (i, j) => v[((j % g) * g) + (i % g)], sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx, bot = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
      a[y * n + x] += (top + (bot - top) * sy) * amp;
    }
  };
  const pool = new Float32Array(n * n); octave(64, 1); pool.set(a); a.fill(0);
  octave(8, .55); octave(4, .3); octave(2, .15);           // granulation and paper tooth
  const cv = makeCanvas(n, n), c = cv.getContext('2d'), img = c.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const p = .74 + .26 * pool[i];                         // gentle blooms, never holes
    const g = .58 + .42 * Math.min(1, Math.max(0, (a[i] - .18) * 1.55));
    img.data[i * 4 + 3] = Math.round(255 * Math.max(.4, Math.min(1, p * g)));
  }
  c.putImageData(img, 0, 0);
  return (tileCanvas = cv);
}

// One reusable scratch, clipped to the target and the stroke box: memory stays bounded by the visible area.
const scratch = { cv: null };
export function scratchBytes() { return scratchBytesAll(); }
export function textureBytes() { return tileCanvas ? TILE * TILE * 4 : 0; }

function geometry(st, X) {
  const pts = st.points, style = st.style || {}, docW = style.width || WC_DEFAULT.width;
  const base = Math.max(docW * X.s, X.minW * 2);
  const seed = strokeSeed(pts), n1 = noise1D(seed), n2 = noise1D(seed ^ 0x9e3779b9), n3 = noise1D(seed ^ 0x51ed27), n4 = noise1D(seed ^ 0x2545f491);
  const k = 1 / (docW * 1.6);
  const arc = [0];
  const arcAt = (i) => { while (arc.length <= i) { const j = arc.length; arc.push(arc[j - 1] + Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y)); } return arc[i]; };
  // The brush lands a little narrower and opens up; pigment pools where it lifts (end pool below).
  const ease = (d) => { const u = Math.min(1, d / (docW * .9)); return u * u * (3 - 2 * u); };
  const taper = (i) => .7 + .3 * ease(arcAt(i));
  // Width: pressure, slow wobble and a faster flutter, in document units (identical at every zoom and export scale).
  const wAt = (i) => base * (.62 + .76 * pts[i].pressure) * taper(i) * (1 + .2 * n1(arcAt(i) * k) + .07 * n2(arcAt(i) * k * 3.3));
  // The interior breathes independently, so the wet edge is thick in places and thin in others.
  const inAt = (i) => wAt(i) * INNER * (1 + .09 * n4(arcAt(i) * k * 1.7));
  // The centreline wanders sideways a little: a hand-held brush, not a tube.
  const Q = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    const o = docW * .14 * n3(arcAt(i) * k * .8);
    return { x: p.x - dy / L * o, y: p.y + dx / L * o, pressure: p.pressure };
  });
  const P = (p) => [X.a * p.x + X.c * p.y + X.e, X.b * p.x + X.d * p.y + X.f];
  return { pts: Q, style, base, wAt, inAt, P, flow: Math.max(.15, Math.min(1, style.flow ?? WC_DEFAULT.flow)) };
}
// Quadratic pieces between midpoints (same geometry as the pencil). Piece i ends at the midpoint of i,i+1, or at the last point.
function piece(s, G, i, f, toEnd) {
  const { pts, P } = G, from = i === 1 ? pts[0] : { x: (pts[i - 1].x + pts[i].x) / 2, y: (pts[i - 1].y + pts[i].y) / 2 };
  s.lineWidth = Math.max(1, f(i)); s.beginPath(); s.moveTo(...P(from));
  if (pts.length === 2) s.lineTo(...P(pts[1]));
  else if (toEnd) s.lineTo(...P(pts[i]));
  else s.quadraticCurveTo(...P(pts[i]), ...P({ x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 }));
  s.stroke();
}
// Texture, colour and glaze over a prepared mask on s (device box bx,by,bw,bh).
function finishWash(c, s, S, G, X, bx, by, bw, bh) {
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-in'; s.globalAlpha = 1;
  if (WC_PROFILE.texture) {
    const pat = s.createPattern(textureTile(), 'repeat');
    pat.setTransform(new DOMMatrix([X.a, X.b, X.c, X.d, X.e - bx, X.f - by]));
    s.fillStyle = pat; s.fillRect(0, 0, bw, bh);
  }
  s.globalCompositeOperation = 'source-in'; s.fillStyle = G.style.color || '#8FAEB5'; s.fillRect(0, 0, bw, bh);
  // Glaze: multiply, so overlapping washes deepen like pigment and line work underneath stays visible.
  c.save(); c.globalCompositeOperation = WC_PROFILE.multiply ? 'multiply' : 'source-over'; c.globalAlpha = .3 + .65 * G.flow;   // flow = pigment load
  c.drawImage(S, 0, 0, bw, bh, bx, by, bw, bh); c.restore();
}

// One-colour union of a pass: pieces drawn opaque into a mask so joins never double up.
function unionPass(k, G, f, from, to, end) { k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; for (let i = from; i < to; i++) piece(k, G, i, f, end && i === to - 1); }
const scratch2 = { cv: null };
function sized(holder, w, h) { if (!holder.cv) holder.cv = makeCanvas(w, h); const C = holder.cv; if (C.width < w || C.height < h) { C.width = Math.max(C.width, w); C.height = Math.max(C.height, h); } return C; }
function prep(k, bx, by, bw, bh) { k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.clearRect(0, 0, bw, bh); k.translate(-bx, -by); k.lineCap = 'round'; k.lineJoin = 'round'; k.strokeStyle = '#000'; k.fillStyle = '#000'; }

export function paintWatercolor(c, st, X) {
  if (!st.points || st.points.length < 2) return;
  const G = geometry(st, X), { pts, P } = G, n = pts.length;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { const [x, y] = P(p); if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  const pad = G.base * 1.4 + 3, cw = c.canvas.width, ch = c.canvas.height;
  const bx = Math.max(0, Math.floor(x0 - pad)), by = Math.max(0, Math.floor(y0 - pad));
  const bw = Math.min(cw, Math.ceil(x1 + pad)) - bx, bh = Math.min(ch, Math.ceil(y1 + pad)) - by;
  if (bw <= 0 || bh <= 0) return;
  const S = sized(scratch, bw, bh), T = sized(scratch2, bw, bh), s = S.getContext('2d'), t = T.getContext('2d');
  prep(s, bx, by, bw, bh); prep(t, bx, by, bw, bh);
  // 1 soft bleed, 2 opaque body on top (one wash: no self-overlap darkening)
  unionPass(t, G, i => G.wAt(i) * FEATHER, 1, n, true);
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalAlpha = FEATHER_A; s.drawImage(T, 0, 0, bw, bh, 0, 0, bw, bh); s.translate(-bx, -by);
  unionPass(s, G, G.wAt, 1, n, true);
  // 3 lighter interior leaves a darker wet edge
  prep(t, bx, by, bw, bh); unionPass(t, G, G.inAt, 1, n, true);
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-out'; s.globalAlpha = RIM; s.drawImage(T, 0, 0, bw, bh, 0, 0, bw, bh);
  // 4 pigment settles where the brush lifts
  s.translate(-bx, -by); s.globalCompositeOperation = 'source-over'; s.globalAlpha = .26;
  const [ex, ey] = P(pts[n - 1]); s.beginPath(); s.arc(ex, ey, G.wAt(n - 1) * .42, 0, Math.PI * 2); s.fill();
  // 5 granulation + paper tooth anchored to document units, 6 colour, 7 glaze
  finishWash(c, s, S, G, X, bx, by, bw, bh);
}
export function scratchBytesAll() { return [scratch, scratch2].reduce((m, h) => m + (h.cv ? h.cv.width * h.cv.height * 4 : 0), 0); }

// Live preview while drawing. Settled pieces go once into persistent union masks (rim, body, interior), stored as
// 256-px tiles created only where the stroke passes. Each frame rebuilds only a small dirty rectangle (new pieces + open tail
// + previous tail) on the caller's canvas, so cost per frame stays flat however long the stroke gets, and no full-canvas
// bitmap is copied. The caller must not clear that canvas between frames.
// Pixels match paintWatercolor for the same points except the end pool, which appears when the stroke is committed.
const LT = 256;
export function createLiveWatercolor(width, height) {
  const masks = [new Map(), new Map(), new Map()];          // rim, body, interior
  const work = { T: { cv: null }, S: { cv: null } };
  let settled = 1, key = null, lastTail = null;
  const tileAt = (m, tx, ty) => { const id = tx + ',' + ty; let C = m.get(id); if (!C) { C = makeCanvas(LT, LT); const k = C.getContext('2d'); k.lineCap = 'round'; k.lineJoin = 'round'; k.strokeStyle = '#000'; m.set(id, C); } return C; };
  const tilesIn = (r, fn) => { for (let ty = Math.floor(Math.max(0, r[1]) / LT); ty <= Math.floor(Math.min(height - 1, r[3]) / LT); ty++) for (let tx = Math.floor(Math.max(0, r[0]) / LT); tx <= Math.floor(Math.min(width - 1, r[2]) / LT); tx++) fn(tx, ty); };
  const rectOf = (G, i) => { const r = G.base * 1.4 + 3, [x0, y0] = G.P(G.pts[i - 1]), [x1, y1] = G.P(G.pts[i]), [x2, y2] = i + 1 < G.pts.length ? G.P(G.pts[i + 1]) : [x1, y1]; return [Math.min(x0, x1, x2) - r, Math.min(y0, y1, y2) - r, Math.max(x0, x1, x2) + r, Math.max(y0, y1, y2) + r]; };
  const join = (a, b) => !a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  const fns = G => [i => G.wAt(i) * FEATHER, G.wAt, G.inAt];
  // Open tail = every piece not yet settled (the last two can still move while drawing).
  const tailPiece = (k, G, fn, n) => { k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; for (let i = settled; i < n; i++) piece(k, G, i, fn, i === n - 1); };
  // copy the union mask m over box (bx,by,bw,bh) into k at (0,0)
  const gather = (k, m, bx, by, bw, bh) => { k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, bw, bh);
    tilesIn([bx, by, bx + bw - 1, by + bh - 1], (tx, ty) => { const C = m.get(tx + ',' + ty); if (!C) return; const sx = Math.max(bx, tx * LT), sy = Math.max(by, ty * LT), ex = Math.min(bx + bw, tx * LT + LT), ey = Math.min(by + bh, ty * LT + LT); if (ex > sx && ey > sy) k.drawImage(C, sx - tx * LT, sy - ty * LT, ex - sx, ey - sy, sx - bx, sy - by, ex - sx, ey - sy); }); };
  return {
    bytes: () => masks.reduce((a, m) => a + m.size * LT * LT * 4, 0) + [work.T, work.S].reduce((a, h) => a + (h.cv ? h.cv.width * h.cv.height * 4 : 0), 0),
    reset(c) { for (const m of masks) m.clear(); if (c) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); } settled = 1; key = null; lastTail = null; },
    draw(c, st, X) {
      if (!st.points || st.points.length < 2) return;
      const G = geometry(st, X), n = G.pts.length, k0 = st.points[0], F3 = fns(G);
      if (key !== k0) { this.reset(c); key = k0; }
      let dirty = lastTail;
      for (; settled < n - 2; settled++) {   // piece i depends on points up to i+2 (midpoint + wandering centreline), so it is final once n > i+2
        const r = rectOf(G, settled); dirty = join(dirty, r);
        masks.forEach((m, j) => tilesIn(r, (tx, ty) => { const k = tileAt(m, tx, ty).getContext('2d'); k.setTransform(1, 0, 0, 1, -tx * LT, -ty * LT); unionPass(k, G, F3[j], settled, settled + 1, false); }));
      }
      let tr = null; for (let i = settled; i < n; i++) tr = join(tr, rectOf(G, i)); dirty = join(dirty, tr); lastTail = tr;
      const bx = Math.max(0, Math.floor(dirty[0])), by = Math.max(0, Math.floor(dirty[1])), bw = Math.min(width, Math.ceil(dirty[2])) - bx, bh = Math.min(height, Math.ceil(dirty[3])) - by;
      if (bw <= 0 || bh <= 0) return;
      const T = sized(work.T, bw, bh), S = sized(work.S, bw, bh), t = T.getContext('2d'), s = S.getContext('2d');
      for (const k of [t, s]) { k.lineCap = 'round'; k.lineJoin = 'round'; k.strokeStyle = '#000'; k.fillStyle = '#000'; }
      // soft bleed (+ open tail)
      gather(t, masks[0], bx, by, bw, bh); t.setTransform(1, 0, 0, 1, -bx, -by); tailPiece(t, G, F3[0], n);
      s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, bw, bh); s.globalCompositeOperation = 'source-over'; s.globalAlpha = FEATHER_A; s.drawImage(T, 0, 0, bw, bh, 0, 0, bw, bh);
      // body (+ tail), opaque on top
      gather(t, masks[1], bx, by, bw, bh); t.setTransform(1, 0, 0, 1, -bx, -by); tailPiece(t, G, F3[1], n);
      s.setTransform(1, 0, 0, 1, 0, 0); s.globalAlpha = 1; s.drawImage(T, 0, 0, bw, bh, 0, 0, bw, bh);
      // interior (+ tail) lightened -> wet edge
      gather(t, masks[2], bx, by, bw, bh); t.setTransform(1, 0, 0, 1, -bx, -by); tailPiece(t, G, F3[2], n);
      s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-out'; s.globalAlpha = RIM; s.drawImage(T, 0, 0, bw, bh, 0, 0, bw, bh);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(bx, by, bw, bh); c.restore();
      finishWash(c, s, S, G, X, bx, by, bw, bh);
    },
  };
}
