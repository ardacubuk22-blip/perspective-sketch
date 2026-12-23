// Painting the town: the plain rules, without screen or graphics card, so they can be tested.
import { AREA, CROWN } from './surface-city-paint.mjs?v=2';
export const KINDS = ['brush', 'roller', 'pencil', 'spray', 'bucket', 'eraser'];
export const WIDTH = { brush: [0.12, 0.28, 0.6], roller: [0.35, 0.7, 1.2], pencil: [0.03, 0.05, 0.085], spray: [0.3, 0.6, 1.1], bucket: [0.9, 1.7, 2.8], eraser: [0.2, 0.5, 1.1] }; // half widths in metres
export const COLORS = ['#e4572e', '#f2a541', '#f7d95c', '#7fb069', '#2f7f6f', '#4fa3c7', '#2e5fa3', '#7b5ea7', '#e58fb0', '#fbf5e6', '#8a5a3c', '#2b2a33'];
export const MAX_POINTS = 60000;
const hex = /^#[0-9a-f]{6}$/i, num = (v) => typeof v === 'number' && Number.isFinite(v);
export const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const spacing = (w) => Math.min(0.3, Math.max(0.035, w * 0.28));
export const inArea = (x, z) => x > -98 && x < 98 && z > -66 && z < 97;

// what was saved may be old, broken or edited by hand: keep only what is understood
export function clean(raw, trees = 1e9) {
  const out = []; let n = 0; if (!raw || raw.v !== 1 || !Array.isArray(raw.ops)) return out;
  for (const o of raw.ops) {
    if (!o || typeof o !== 'object' || !(o.c === '' || hex.test(o.c))) continue; const g = Number.isInteger(o.g) ? o.g : 0;
    if (o.k === 'tree') { if (Number.isInteger(o.t) && o.t >= 0 && o.t < trees) { out.push({ g, k: 'tree', t: o.t, c: o.c }); n++; } continue; }
    if (o.k === 'dab') { if (!Number.isInteger(o.t) || o.t < 0 || o.t >= trees || !Array.isArray(o.p) || !o.p.every(num) || !num(o.w)) continue; out.push({ g, k: 'dab', t: o.t, c: o.c, w: Math.min(3, Math.max(0.05, o.w)), p: o.p.slice(0, 2400) }); n += o.p.length / 2; continue; }
    if (!KINDS.includes(o.k) || !num(o.w) || !Array.isArray(o.p) || o.p.length < 2 || o.p.length % 2 || !o.p.every(num) || (o.c === '') !== (o.k === 'eraser')) continue;
    out.push({ g, k: o.k, w: Math.min(3, Math.max(0.02, o.w)), c: o.c, p: o.p.map((v) => Math.max(-11000, Math.min(11000, Math.round(v)))) }); n += o.p.length / 2; if (n > MAX_POINTS) break;
  }
  return out;
}
export const points = (ops) => ops.reduce((a, o) => a + (o.p ? o.p.length / 2 : 1), 0);

// the nearest tree crown on a line of sight: { i, t, az, up }
export function hitTree(trees, o, d, max, melt = 0, look = null) {
  let best = null;
  for (let i = 0; i < trees.length; i++) {
    const q = trees[i], k = q.k, rx = 1.85 * k, ry = 1.62 * k, cx = q.x - o.x, cy = q.y + CROWN.y * k - o.y, cz = q.z - o.z;
    if (cx * cx + cz * cz > (max + 3) * (max + 3)) continue; if (melt && look && cx * look.x + (q.y + 3 * k - o.y) * look.y + cz * look.z < melt) continue; // melted away in front of the viewer
    const ax = d.x / rx, ay = d.y / ry, az = d.z / rx, bx = -cx / rx, by = -cy / ry, bz = -cz / rx, A = ax * ax + ay * ay + az * az, B = ax * bx + ay * by + az * bz, C = bx * bx + by * by + bz * bz - 1, D = B * B - A * C; if (D < 0) continue;
    const t = (-B - Math.sqrt(D)) / A; if (t < 0.2 || t > max || (best && t > best.t)) continue;
    const x = d.x * t - cx, y = d.y * t - cy, z = d.z * t - cz, l = Math.hypot(x, y, z) || 1; best = { i, t, az: (Math.atan2(z, x) / (2 * Math.PI) + 1) % 1, up: y / l * 0.5 + 0.5 };
  }
  return best;
}
// colour the patches of one crown round a point; table: RGBA bytes
export function dab(table, tree, az, up, width, c) {
  const r = Math.max(0.05, width / 1.7), col = c ? rgb(c).map((v) => Math.round(v * 255)) : null, x0 = (tree % CROWN.row) * CROWN.az, y0 = Math.floor(tree / CROWN.row) * CROWN.up, el = Math.asin(Math.max(-1, Math.min(1, up * 2 - 1))), A = az * 2 * Math.PI; let n = 0;
  const cell = (a, b) => { const i = ((y0 + b) * CROWN.w + x0 + a) * 4; if (col) { table[i] = col[0]; table[i + 1] = col[1]; table[i + 2] = col[2]; table[i + 3] = 255; } else table[i] = table[i + 1] = table[i + 2] = table[i + 3] = 0; n++; };
  let near = null, nd = 9; for (let b = 0; b < CROWN.up; b++) { const e = Math.asin((b + 0.5) / CROWN.up * 2 - 1); for (let a = 0; a < CROWN.az; a++) { const h = (a + 0.5) / CROWN.az * 2 * Math.PI, dd = Math.acos(Math.max(-1, Math.min(1, Math.sin(e) * Math.sin(el) + Math.cos(e) * Math.cos(el) * Math.cos(h - A)))); if (dd < r) cell(a, b); if (dd < nd) { nd = dd; near = [a, b]; } } }
  if (!n && near) cell(...near); return n;
}
export function whole(table, tree, c) { const col = c ? rgb(c).map((v) => Math.round(v * 255)) : [0, 0, 0], x0 = (tree % CROWN.row) * CROWN.az, y0 = Math.floor(tree / CROWN.row) * CROWN.up; for (let b = 0; b < CROWN.up; b++) for (let a = 0; a < CROWN.az; a++) { const i = ((y0 + b) * CROWN.w + x0 + a) * 4; table[i] = col[0]; table[i + 1] = col[1]; table[i + 2] = col[2]; table[i + 3] = c ? 255 : 0; } }
export { AREA, CROWN };
