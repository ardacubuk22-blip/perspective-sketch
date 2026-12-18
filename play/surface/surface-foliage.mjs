// Surface v23 — Foliage brush: one stroke lays a painted clump of leaves, the way a tree is painted in Feather
// videos and in gouache: a dark under-layer, a mid layer, then light leaves on top toward the light (page up).
// Leaves are pointed shapes (not dots), turned and sized at random but repeatable, so a redraw looks the same.

const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

function rgbToHsl([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  return [h, s, l];
}
function hslToRgb([h, s, l]) {
  if (!s) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}

// layers: under (dark, big, a little below), mid, top (light, smaller, a little above the path)
export const FOLIAGE_LAYERS = [
  { dl: -0.2, ds: 1.25, dy: -0.35, n: 1.0, dh: 0.015 },
  { dl: 0.0, ds: 1.0, dy: 0.0, n: 1.2, dh: 0 },
  { dl: 0.17, ds: 0.7, dy: 0.45, n: 0.8, dh: -0.02 },
];

// points: [[u, v, w], ...] in page units; rgb: linear colour 0..1; returns flat triangles with vertex colours
export function foliageGeometry(points, unit, rgb, z = 0.004, seed = 0) {
  const pts = points.length > 1 ? points : [points[0], [points[0][0] + 1e-4, points[0][1], points[0][2]]];
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = S[S.length - 1], at = (s) => { let j = 1; while (j < S.length - 1 && S[j] < s) j++; const t = (s - S[j - 1]) / Math.max(1e-9, S[j] - S[j - 1]);
    return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t, pts[j - 1][2] + (pts[j][2] - pts[j - 1][2]) * t]; };
  const base = rgbToHsl(rgb), pos = [], col = [], idx = [];
  const step = unit * 0.3, count = Math.max(3, Math.min(4000, Math.ceil(L / step) + 3));
  let n = 0;
  FOLIAGE_LAYERS.forEach((Ly, li) => {
    const m = Math.round(count * Ly.n);
    for (let c = 0; c < m; c++) {
      const i = c * 7 + li * 1000 + seed * 31;
      const s = m > 1 ? (L * c) / (m - 1) : 0, q = at(Math.min(L, Math.max(0, s + (rnd(i, 1) - 0.5) * step)));
      const w = (q[2] || unit) / unit; // pen pressure widens the clump
      // scatter in a round clump around the path; light leaves sit higher, shadow leaves lower
      const a0 = rnd(i, 2) * Math.PI * 2, rr = Math.sqrt(rnd(i, 3)) * unit * 1.25 * w;
      const cx = q[0] + Math.cos(a0) * rr, cy = q[1] + Math.sin(a0) * rr * 0.85 + Ly.dy * unit * w;
      const len = unit * (0.85 + rnd(i, 4) * 0.75) * Ly.ds * Math.sqrt(w), wid = len * (0.34 + rnd(i, 5) * 0.22);
      const ang = (rnd(i, 6) - 0.5) * 2.4 + Math.PI / 2 + (rnd(i, 7) < 0.5 ? Math.PI : 0);
      // leaf colour: base hue, darker below and lighter on top, a little random so it reads painted
      const hsl = [ (base[0] + Ly.dh + (rnd(i, 8) - 0.5) * 0.035 + 1) % 1,
        Math.min(1, base[1] * (0.85 + rnd(i, 9) * 0.3)),
        Math.min(0.9, Math.max(0.05, base[2] * (1 + Ly.dl * 2.2) + Ly.dl * 0.12 + (rnd(i, 10) - 0.5) * 0.08)) ];
      const cc = hslToRgb(hsl);
      // pointed leaf: tip, two shoulders, base, and a slightly fuller back
      const shape = [[1, 0], [0.35, 0.55], [-0.45, 0.42], [-1, 0], [-0.45, -0.42], [0.35, -0.55]];
      const co = Math.cos(ang), si = Math.sin(ang), first = n;
      pos.push(cx, cy, z + li * 1e-4); col.push(...cc); n++;
      for (const [x, y] of shape) { const ex = x * len * 0.5, ey = y * wid; pos.push(cx + ex * co - ey * si, cy + ex * si + ey * co, z + li * 1e-4); col.push(...cc); n++; }
      for (let k = 0; k < shape.length; k++) idx.push(first, first + 1 + k, first + 1 + ((k + 1) % shape.length));
    }
  });
  return { pos, col, idx, leaves: n / 7 };
}

// Paper textures, drawn once on a canvas and used as the page background (repeating tile)
export const PAPERS = [
  { id: 'plain', name: 'Plain' },
  { id: 'kraft', name: 'Kraft' },
  { id: 'water', name: 'Watercolour' },
  { id: 'grain', name: 'Charcoal' },
];
export function drawPaper(ctx, id, size, tone) {
  const [R, G, B] = tone; const img = ctx.createImageData(size, size), d = img.data;
  const noise = (x, y, f, k) => { // smooth value noise, tiles at the edges
    const X = (x * f) / size, Y = (y * f) / size, xi = Math.floor(X), yi = Math.floor(Y), xf = X - xi, yf = Y - yi;
    const h = (a, b) => rnd(((a % f) + f) % f + 17 * k, ((b % f) + f) % f + 53 * k);
    const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0;
    if (id === 'kraft') v = (noise(x, y, 8, 1) - 0.5) * 12 + (noise(x, y, 64, 2) - 0.5) * 9 + (rnd(x, y) - 0.5) * 8;
    else if (id === 'water') v = (noise(x, y, 4, 3) - 0.5) * 16 + (noise(x, y, 16, 4) - 0.5) * 12 + (noise(x, y, 96, 5) - 0.5) * 9;
    else if (id === 'grain') { const t = noise(x, y, 128, 6) * 0.6 + noise(x + 0.5 * y, y, 64, 7) * 0.4; v = (t - 0.5) * 30 + (rnd(x, y) - 0.5) * 10 + Math.sin(y * 1.9 + noise(x, y, 8, 8) * 3) * 2.5; }
    else v = (rnd(x, y) - 0.5) * 4;
    const o = (y * size + x) * 4; d[o] = R + v; d[o + 1] = G + v; d[o + 2] = B + v * 0.9; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (id === 'kraft') { // fibres
    ctx.globalAlpha = 0.16; ctx.lineWidth = 0.7;
    for (let i = 0; i < 260; i++) { const x = rnd(i, 21) * size, y = rnd(i, 22) * size, a = rnd(i, 23) * Math.PI, l = 6 + rnd(i, 24) * 22;
      ctx.strokeStyle = rnd(i, 25) < 0.5 ? '#5b4326' : '#fff4dc'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
