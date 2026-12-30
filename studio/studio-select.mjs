// Select, transform and push strokes. Pure geometry in document units: no DOM, no canvas, inputs are never changed.
import { validArea, AREA_LIMIT } from './studio-area.mjs';
import { liquifyPush } from '../play/surface/surface-stamps.mjs';

const wide = (s) => s.tool === 'gradient-linear' || s.tool === 'gradient-radial';
const widthOf = (s) => s.tool === 'fill' ? 0 : s.style?.width ?? 4;
export function strokeBox(s) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const r = widthOf(s) / 2;
  for (const p of s.points) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x0: x0 - r, y0: y0 - r, x1: x1 + r, y1: y1 + r };
}
export function boxOf(strokes) { return strokes.map(strokeBox).reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })); }
const touch = (a, b) => a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1;
export function inside(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
function toPath(p, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)); }
  return best;
}
// Eraser marks that bite into stroke i: later in the layer and touching it.
function cutsFor(strokes, i) {
  const box = strokeBox(strokes[i]);
  return [...(strokes[i].cuts || []), ...strokes.slice(i + 1).filter((s) => s.tool === 'eraser' && touch(box, strokeBox(s))).map((s) => ({ width: s.style?.width ?? 30, points: s.points.map(({ x, y }) => ({ x, y })) }))];
}
function samples(s, n = 48) {
  const pts = s.tool === 'fill' ? [...s.points, s.points[0]] : s.points, seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); seg.push(d); L += d; }
  const out = []; let i = 0, run = 0;
  for (let k = 0; k <= n; k++) { const at = L * k / n; while (i < seg.length - 1 && run + seg[i] < at) run += seg[i++]; const t = seg[i] ? Math.min(1, (at - run) / seg[i]) : 0; out.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t }); }
  return out;
}
const pickable = (s) => s.tool !== 'eraser' && !wide(s);
const showing = (p, cuts) => !cuts.some((c) => toPath(p, c.points) < c.width / 2);

// Lasso: a stroke joins when most of what is still visible of it lies inside the loop.
export function lassoPick(strokes, loop) {
  if (loop.length < 3) return [];
  const box = strokeBox({ tool: 'fill', points: loop }), out = [];
  strokes.forEach((s, i) => {
    if (!pickable(s) || !touch(box, strokeBox(s))) return;
    const cuts = cutsFor(strokes, i), seen = samples(s).filter((p) => showing(p, cuts));
    if (seen.length && seen.filter((p) => inside(p, loop)).length / seen.length >= .6) out.push(i);
  });
  return out;
}
export function tapPick(strokes, p, reach) {
  for (let i = strokes.length - 1; i >= 0; i--) {
    const s = strokes[i]; if (!pickable(s)) continue;
    const near = s.tool === 'fill' ? inside(p, s.points) : toPath(p, s.points) <= Math.max(reach, widthOf(s) / 2);
    if (near && showing(p, cutsFor(strokes, i))) return i;
  }
  return -1;
}

export const matrix = (cx, cy, scale = 1, turn = 0, dx = 0, dy = 0, flip = 1) => { const c = Math.cos(turn) * scale, s = Math.sin(turn) * scale, a = c * flip, b = s * flip; return { a, b, c: -s, d: c, e: cx + dx - a * cx + s * cy, f: cy + dy - b * cx - c * cy }; };
const at = (T, p) => ({ ...p, x: T.a * p.x + T.c * p.y + T.e, y: T.b * p.x + T.d * p.y + T.f });
const outside = (p, w, h) => p.x < 0 || p.y < 0 || p.x > w || p.y > h;
export function transformStroke(s, T, page) {
  const k = Math.sqrt(Math.abs(T.a * T.d - T.b * T.c)), out = { ...s, raw: s.raw.map((p) => at(T, p)), points: s.points.map((p) => at(T, p)), assisted: false, family: null };
  if (s.style) out.style = { ...s.style, width: Math.max(.5, Math.min(200, s.style.width * k)) };
  else if (k !== 1) out.style = { width: Math.max(.5, Math.min(200, widthOf(s) * k)), color: '#2E3238' };
  if (s.cuts) out.cuts = s.cuts.map((c) => ({ width: Math.max(.5, Math.min(400, c.width * k)), points: c.points.map((p) => at(T, p)) }));
  delete out.moved; if ([...out.points, ...out.raw].some((p) => outside(p, page.width, page.height))) out.moved = true;
  return out;
}
// Returns the new stroke list and where the selection now sits in it. Holes made by the eraser travel with the ink;
// ink that has been erased moves above those eraser marks so they cannot bite it a second time.
export function transformSelection(strokes, picked, T, page, { copy = false } = {}) {
  const set = new Set(picked), lastEraser = strokes.findLastIndex((s) => s.tool === 'eraser');
  const made = picked.map((i) => { const cuts = cutsFor(strokes, i), s = { ...strokes[i] }; delete s.cuts; if (cuts.length) s.cuts = cuts; return transformStroke(s, T, page); });
  if (copy || picked.some((i) => i < lastEraser)) { const rest = copy ? strokes : strokes.filter((_, i) => !set.has(i)); return { strokes: [...rest, ...made], picked: made.map((_, k) => rest.length + k) }; }
  const next = strokes.slice(); picked.forEach((i, k) => { next[i] = made[k]; }); return { strokes: next, picked: picked.slice() };
}
export const recolour = (strokes, picked, color) => strokes.map((s, i) => picked.includes(i) ? { ...s, style: { ...(s.style || { width: widthOf(s) }), color } } : s);

// Liquify: push everything on the layer near (x, y) along the drag. Returns null when nothing moved.
export function pushStrokes(strokes, x, y, dx, dy, r, page) {
  let any = false;
  const next = strokes.map((s) => {
    if (wide(s)||['sheet-text','dimension','arch-symbol'].includes(s.style?.kind)) return s;
    const b = strokeBox(s); if (x + r < b.x0 || x - r > b.x1 || y + r < b.y0 || y - r > b.y1) return s;
    let pts = s.points.map((p) => [p.x, p.y, p.pressure]);
    if (s.tool === 'fill') {                                     // a closed outline: add corners evenly, within the polygon limit
      const ring = [...pts, pts[0]], L = ring.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - ring[i][0], q[1] - ring[i][1]), 0), room = AREA_LIMIT - pts.length; pts = [];
      for (let i = 0; i < ring.length - 1; i++) { const [a, q] = [ring[i], ring[i + 1]], n = 1 + Math.floor(room * Math.hypot(q[0] - a[0], q[1] - a[1]) / L); for (let k = 0; k < n; k++) pts.push([a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n, .5]); }
      for (const q of pts) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < r) { const f = (1 - (d / r) ** 2) ** 2; q[0] += dx * f; q[1] += dy * f; } }
    } else { pts = liquifyPush(pts, x, y, dx, dy, r); if (!pts) return s; }
    if (pts.length > 20000) return s;
    const points = pts.map(([px, py, pressure]) => s.moved ? { x: px, y: py, pressure } : { x: Math.max(0, Math.min(page.width, px)), y: Math.max(0, Math.min(page.height, py)), pressure });
    if (s.tool === 'fill' && !validArea(points, page.width, page.height)) return s;
    any = true;
    return { ...s, tool: s.tool === 'line' ? 'pen' : s.tool, points, raw: s.tool === 'fill' ? points.map((p) => ({ ...p })) : [points[0], points.at(-1)].map((p) => ({ ...p })), assisted: false, family: null };
  });
  return any ? next : null;
}

