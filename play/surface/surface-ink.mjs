// v31 · Ink pack — brushes seen in iPad drawing apps, made for Surface pages.
//   ribbon   : a flat calligraphic nib held at a fixed angle, translucent, so the stroke twists like a ribbon
//   halftone : a page-aligned lattice of dots, big at the stroke's spine, shrinking to its edge
//   rainbow  : one stroke that walks round the colour wheel as it goes
//   wash     : watercolour — three soft, wobbling layers that pool at the edges
// Everything here is plain geometry (no THREE, no DOM) so it can be tested in node.

const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export const INK_BRUSHES = ['ribbon', 'halftone', 'rainbow', 'wash'];
export const NIB_DEG = 90; // nib direction: 90° = vertical, so horizontal passes are wide and vertical ones go thin

// ---- ribbon: every segment is its own quad, so overlaps (the twists) darken when the stroke is translucent
export function ribbonInk(p, z = 0, nibDeg = NIB_DEG) {
  const pos = [], idx = [], a = nibDeg * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a);
  if (p.length === 1) { const [x, y, w] = p[0], h = w * 1.5; pos.push(x - nx * h, y - ny * h, z, x + nx * h, y + ny * h, z, x + nx * h + w * .3, y + ny * h, z, x - nx * h + w * .3, y - ny * h, z); idx.push(0, 1, 2, 0, 2, 3); return { pos, idx }; }
  for (let i = 0; i < p.length - 1; i++) {
    const [x0, y0, w0] = p[i], [x1, y1, w1] = p[i + 1], h0 = w0 * 1.5, h1 = w1 * 1.5, k = pos.length / 3;
    pos.push(x0 - nx * h0, y0 - ny * h0, z, x0 + nx * h0, y0 + ny * h0, z, x1 + nx * h1, y1 + ny * h1, z, x1 - nx * h1, y1 - ny * h1, z);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return { pos, idx };
}

// ---- halftone: dots on a 45° lattice anchored to the page, so two strokes share one screen
export function halftoneInk(p, z = 0, cap = 9000) {
  const unit = p.reduce((s, q) => s + q[2], 0) / p.length, R = unit * 4.2, g = unit * 1.15, c45 = Math.SQRT1_2;
  const cell = new Map(); // lattice cell -> nearest distance to the stroke spine
  const visit = (i, j, d) => { const key = i + ',' + j, o = cell.get(key); if (o === undefined || d < o) cell.set(key, d); };
  const spine = p.length > 1 ? p : [p[0], p[0]];
  for (let s = 0; s < spine.length - 1; s++) {
    const [x0, y0] = spine[s], [x1, y1] = spine[s + 1], dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-12;
    // lattice (i, j) is at page point ((i + j) * g * c45, (j - i) * g * c45) — a 45° grid
    const loX = Math.min(x0, x1) - R, hiX = Math.max(x0, x1) + R, loY = Math.min(y0, y1) - R, hiY = Math.max(y0, y1) + R;
    const gi = g * c45, iMin = Math.floor((loX - hiY) / (2 * gi)) - 1, iMax = Math.ceil((hiX - loY) / (2 * gi)) + 1;
    for (let i = iMin; i <= iMax; i++) {
      const jMin = Math.floor(Math.max((loX / gi) - i, i + loY / gi)) - 1, jMax = Math.ceil(Math.min((hiX / gi) - i, i + hiY / gi)) + 1;
      for (let j = jMin; j <= jMax; j++) {
        const x = (i + j) * gi, y = (j - i) * gi; if (x < loX || x > hiX || y < loY || y > hiY) continue;
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L2)), d = Math.hypot(x - (x0 + dx * t), y - (y0 + dy * t));
        if (d < R) visit(i, j, d);
      }
    }
  }
  const pos = [], idx = [], dots = [];
  for (const [key, d] of cell) {
    const [i, j] = key.split(',').map(Number), r = g * 0.5 * Math.pow(1 - d / R, 0.8) * 1.05;
    if (r < g * 0.06) continue; dots.push([(i + j) * g * c45, (j - i) * g * c45, r]);
    if (dots.length >= cap) break;
  }
  for (const [x, y, r] of dots) {
    const k = pos.length / 3; pos.push(x, y, z);
    for (let a = 0; a < 8; a++) pos.push(x + Math.cos(a / 8 * Math.PI * 2) * r, y + Math.sin(a / 8 * Math.PI * 2) * r, z);
    for (let a = 0; a < 8; a++) idx.push(k, k + 1 + a, k + 1 + (a + 1) % 8);
  }
  return { pos, idx, dots: dots.length };
}

// ---- rainbow: ribbon with a hue per point; colours are returned as sRGB 0..1
export function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360; const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}
export function rainbowInk(p, z = 0, hue0 = 0) {
  const n = p.length, pos = [], col = [], idx = []; let run = 0;
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(i - 1, 0)], b = p[Math.min(i + 1, n - 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    if (i) run += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const w = p[i][2] * 0.5, c = hsl2rgb(hue0 + run / (p[0][2] * 14) * 360, 0.78, 0.58);
    pos.push(p[i][0] - ty * w, p[i][1] + tx * w, z, p[i][0] + ty * w, p[i][1] - tx * w, z); col.push(...c, ...c);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  if (n === 1) { const [x, y, w] = p[0], c = hsl2rgb(hue0, 0.78, 0.58); pos.length = 0; col.length = 0; pos.push(x - w / 2, y, z, x + w / 2, y, z, x, y + w / 2, z, x, y - w / 2, z); for (let i = 0; i < 4; i++) col.push(...c); idx.length = 0; idx.push(0, 2, 1, 0, 1, 3); }
  return { pos, col, idx };
}

// ---- wash: soft dabs laid along the path (no wide strip, so tight curves never fold); three passes of growing size
// stack into a pale body with darker pooling where dabs overlap. Returns [{ x, y, r, pass }]
export function washDabs(p, cap = 2600) {
  const base = p.reduce((m, q) => m + q[2], 0) / p.length, out = [];
  const smooth = (i, seed) => { const t = i / 6, k = Math.floor(t), f = t - k, e = f * f * (3 - 2 * f); return rnd(k, seed) * (1 - e) + rnd(k + 1, seed) * e; };
  [[0.9, 0.3, 0], [1.4, 0.45, 1], [2.0, 0.6, 2]].forEach(([rad, step, pass]) => {
    const R = base * rad * 1.4, gap = R * step; let acc = gap, n = 0;
    const put = (x, y) => { const r = R * (0.8 + smooth(n, pass * 5 + 1) * 0.5); out.push({ x: x + (smooth(n, pass * 5 + 2) - 0.5) * R * 0.5, y: y + (smooth(n, pass * 5 + 3) - 0.5) * R * 0.5, r, pass }); n++; };
    put(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) {
      const [x0, y0] = p[i - 1], [x1, y1] = p[i], d = Math.hypot(x1 - x0, y1 - y0); if (!d) continue;
      let t = gap - acc; while (t <= d) { put(x0 + (x1 - x0) * t / d, y0 + (y1 - y0) * t / d); t += gap; } acc = (acc + d) % gap;
    }
  });
  return out.length > cap ? out.filter((_, i) => i % Math.ceil(out.length / cap) === 0) : out;
}

// ---- colour wheel (Copic-style): 24 hues round, 6 tones from dark (inside) to light (outside), a grey ring inside
export const WHEEL = { hues: 24, tones: [0.22, 0.34, 0.46, 0.58, 0.72, 0.86], r0: 0.34, r1: 1, greyR: 0.3 };
export function wheelColor(angle, r) { // angle in radians (0 = right, clockwise), r 0..1 → '#rrggbb' or null outside the ring
  const hex = (c) => '#' + c.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('');
  if (r > WHEEL.r1) return null;
  if (r < WHEEL.greyR) { const t = r / WHEEL.greyR; return hex([t, t, t].map((x) => 1 - x)); } // centre white → black at the rim
  if (r < WHEEL.r0) return null;
  const hue = Math.floor(((angle / (Math.PI * 2) % 1) + 1) % 1 * WHEEL.hues) / WHEEL.hues * 360, t = Math.min(WHEEL.tones.length - 1, Math.floor((r - WHEEL.r0) / (WHEEL.r1 - WHEEL.r0) * WHEEL.tones.length));
  return hex(hsl2rgb(hue + 180 / WHEEL.hues, 0.85, WHEEL.tones[t]));
}
