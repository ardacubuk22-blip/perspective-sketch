// Surface v21 — 3D guide shapes (Feather's Cube / Pyramid / Sphere / Tube, plus Cone, Donut and Spin).
// Every shape is one outline (profile) spun around an axis. The cross-section is a circle (n = 0)
// or a regular polygon (n = 4 gives a box or a pyramid with real flat faces).
// The page keeps flat (u, v) coordinates: v runs along the outline (its arc length), u runs around
// the shape (its perimeter at the widest point), so everything drawn on it stays attached to it.

export const SHAPES = [
  { id: 'cube', name: 'Cube' },
  { id: 'pyramid', name: 'Pyramid' },
  { id: 'sphere', name: 'Sphere' },
  { id: 'tube', name: 'Tube' },
  { id: 'cone', name: 'Cone' },
  { id: 'donut', name: 'Donut' },
];

const arc = (cx, cy, r, a0, a1, n) => { const out = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return out; };

// outline in (r, y): r = distance from the axis, y = height along it
export function shapeDef(id, size = 3) {
  const h = size / 2;
  switch (id) {
    case 'cube': { const R = h * Math.SQRT2; return { n: 4, prof: [[0, -h], [R, -h], [R, h], [0, h]] }; }
    case 'pyramid': { const R = h * Math.SQRT2; return { n: 4, prof: [[0, -h], [R, -h], [0, h]] }; }
    case 'sphere': return { n: 0, prof: arc(0, 0, h, -Math.PI / 2, Math.PI / 2, 32).map(([x, y], i, a) => [i === 0 || i === a.length - 1 ? 0 : Math.max(0, x), y]) };
    case 'tube': { const R = size * 0.32; return { n: 0, prof: [[0, -h], [R, -h], [R, h], [0, h]] }; }
    case 'cone': { const R = size * 0.42; return { n: 0, prof: [[0, -h], [R, -h], [0, h]] }; }
    case 'donut': { const Rm = size * 0.36, r = size * 0.15; return { n: 0, prof: arc(Rm, 0, r, -Math.PI, Math.PI, 40) }; }
  }
  return null;
}

// cached measures of a shape page: cumulative arc length of the outline, widest radius, perimeter
const cache = new WeakMap();
export function measure(pl) {
  const prof = pl.prof; let m = cache.get(prof); if (m && m.n === (pl.n | 0)) return m;
  const S = [0]; let Rm = 0;
  for (let i = 0; i < prof.length; i++) { Rm = Math.max(Rm, prof[i][0]); if (i) S.push(S[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])); }
  const n = pl.n | 0, P = n >= 3 ? n * 2 * Rm * Math.sin(Math.PI / n) : 2 * Math.PI * Rm;
  m = { S, L: S[S.length - 1], Rm: Math.max(Rm, 1e-3), P: Math.max(P, 1e-3), n };
  cache.set(prof, m); return m;
}

// where along the outline: [r, y] at arc length s (clamped to the ends)
export function profAt(pl, s) {
  const { S, L } = measure(pl), p = pl.prof;
  if (s <= 0) return p[0].slice(); if (s >= L) return p[p.length - 1].slice();
  let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (S[mid] <= s) lo = mid; else hi = mid; }
  const t = (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo]);
  return [p[lo][0] + (p[hi][0] - p[lo][0]) * t, p[lo][1] + (p[hi][1] - p[lo][1]) * t];
}

// direction around the axis at u, on the unit cross-section (circle or polygon): [along U, along N]
export function ringAt(pl, u) {
  const { P, n } = measure(pl), t = ((u / P) % 1 + 1) % 1;
  if (n < 3) { const a = t * Math.PI * 2; return [Math.cos(a), -Math.sin(a)]; }
  const ph = Math.PI / n, x = t * n, k = Math.floor(x), f = x - k;
  const a0 = ph + (k / n) * Math.PI * 2, a1 = ph + ((k + 1) / n) * Math.PI * 2;
  const p0 = [Math.cos(a0), -Math.sin(a0)], p1 = [Math.cos(a1), -Math.sin(a1)];
  return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f];
}

// a point of the shape in its own frame: [x along U, y along the axis V, z along N]
export function primLocal(pl, u, v) {
  const [r, y] = profAt(pl, v), [a, b] = ringAt(pl, u);
  return [r * a, y, r * b];
}

// sample positions that land exactly on the corners (box edges, the rim of a cone), for picking and guides
export function samplesU(pl, step = 0.2) {
  const { P, n } = measure(pl), base = Math.max(24, Math.ceil(P / step));
  const N = n >= 3 ? n * Math.max(2, Math.ceil(base / n)) : Math.min(120, base);
  const out = []; for (let i = 0; i <= N; i++) out.push(P * i / N); return out;
}
export function samplesV(pl, step = 0.2) {
  const { S, L } = measure(pl), out = [];
  for (let i = 0; i + 1 < S.length; i++) {
    const a = S[i], b = S[i + 1], k = Math.max(1, Math.ceil((b - a) / step));
    for (let j = 0; j < k; j++) out.push(a + (b - a) * j / k);
  }
  out.push(L); return out;
}

// the closest copy of u to a reference, so a line crossing the seam does not jump around the shape
export function wrapNear(pl, u, ref) { const { P } = measure(pl); return u + Math.round((ref - u) / P) * P; }

// Spin: turn a drawn outline (page coordinates) into a profile around the vertical line u = 0
export function spinProfile(points, maxPts = 64) {
  let pts = points.map((q) => [Math.abs(q[0]), q[1]]);
  if (pts.length < 2) return null;
  // resample by length so a slow, dense stroke and a quick one give the same outline
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = S[S.length - 1]; if (L < 0.2) return null;
  const n = Math.min(maxPts, Math.max(8, Math.round(L / 0.08))), out = []; let j = 0;
  for (let i = 0; i <= n; i++) { const s = L * i / n; while (j < S.length - 2 && S[j + 1] < s) j++; const t = (s - S[j]) / Math.max(1e-9, S[j + 1] - S[j]); out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t]); }
  // an end that comes close to the axis is closed onto it, so a vase or a ball has no hole at the top
  const near = L * 0.06;
  if (out[0][0] < near) out[0][0] = 0; if (out[out.length - 1][0] < near) out[out.length - 1][0] = 0;
  // an outline drawn round to its own start (a donut ring) is closed exactly
  const a = out[0], b = out[out.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < L * 0.08) out[out.length - 1] = a.slice();
  if (Math.max(...out.map((q) => q[0])) < 0.1) return null;
  return out.map((q) => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4]);
}

// scaling a shape keeps everything drawn on it in place: the outline and the page coordinates grow together
export function scalePrim(pl, k) {
  pl.prof = pl.prof.map(([r, y]) => [r * k, y * k]);
  pl.ext = pl.ext.map((x) => x * k);
  for (const s of pl.strokes) if (s.p) s.p = s.p.map((q) => [q[0] * k, q[1] * k, q[2] * k]);
}
