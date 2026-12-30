// Ready buildings for the city: finished on all four sides and on the roof, made to be changed by an artist.
// Each one is a normal Surface drawing (pages with strokes and fills, metres, +Y up, front towards +Z).
//   L: 1    the body of the building: walls, roofs, corners. It can take any colour and be drawn on, but not be rubbed out or bent.
//   g: 't…' a part of the ready building (one window, one door): it goes, moves and is copied as a whole. g: 'u…' a part the artist added.
//   sh      how much light the page gets, so every colour an artist picks still shows the form of the building.
//   f       the side it belongs to: front, right, back, left, top.
const INK = '#2f2b33', X = [1, 0, 0], Y = [0, 1, 0], TAU = Math.PI * 2;
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, r3 = (v) => Math.round(v * 1000) / 1000 + 0, SUN = unit([0.5, 0.75, 0.65]);
export const light = (n) => { const d = dot(n, SUN); return Math.round(Math.min(1, d > 0 ? 0.81 + 0.3 * d : 0.81 + 0.07 * d) * 100) / 100; };

// ---------- a pen that draws on one page at a time ----------
export function pen(out, seed = 7) {
  const P = { lock: false, g: null, rnd: () => ((seed = seed * 16807 % 2147483647) / 2147483647) };
  const put = (t, c, p, w) => { const s = { t, c, o: 100, p: p.map(([x, y]) => [r3(x), r3(y), r3(w)]) }; if (P.lock) s.L = 1; else if (P.g) s.g = P.g; out().push(s); };
  P.line = (p, c = INK, w = 0.03) => put('line', c, p, w);
  P.seg = (a, b, x, y, c, w) => P.line([[a, b], [x, y]], c, w);
  P.poly = (p, c, e = INK, w = 0.028) => { put('fill', c, p, 0.02); if (e) P.line([...p, p[0]], e, w); };
  P.box = (x, y, w, h, c, e, t) => P.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, e, t);
  P.arc = (x, y, a, b, s = 0, e = TAU, n = 16) => Array.from({ length: n + 1 }, (_, i) => [x + a * Math.cos(s + (e - s) * i / n), y + b * Math.sin(s + (e - s) * i / n)]);
  P.disc = (x, y, a, b, c, e = INK, w) => P.poly(P.arc(x, y, a, b, 0, TAU, 18).slice(0, -1), c, e, w);
  P.any = (l) => l[Math.floor(P.rnd() * l.length) % l.length];
  return P;
}
// opening with a straight, round or pointed head, standing on (x, y); k makes it smaller all round
function hole(P, x, y, w, h, head, k = 0) {
  const a = w / 2 - k, b = y + k; if (!head) return [[x - a, b], [x + a, b], [x + a, y + h - k], [x - a, y + h - k]];
  if (head === 'round') return [[x - a, b], [x + a, b], ...P.arc(x, y + h - w / 2, a, a, 0, Math.PI, 12)];
  const s = y + h * 0.56, top = y + h - k * 1.3, side = (d) => [0, 0.3, 0.55, 0.76, 0.92, 1].map((t) => [x + d * a * (1 - Math.pow(t, 2.1)), s + (top - s) * Math.pow(t, 0.8)]);
  return [[x - a, b], [x + a, b], ...side(1), ...side(-1).reverse().slice(1)];
}
const LEAF = ['#2f5d43', '#437a4b', '#6b9a4f', '#8fb45a'];
function leaves(P, x, y, w, h, n, flowers) {
  for (let i = 0; i < n; i++) { const a = P.rnd() * TAU, r = Math.sqrt(P.rnd()), u = x + w * r * Math.cos(a), v = y + h * r * Math.sin(a), k = 0.09 + 0.07 * P.rnd(), d = P.rnd() - 0.5; P.poly([[u - k, v - k * 0.4], [u + k * d, v + k], [u + k, v + k * 0.3], [u - k * d, v - k * 0.8]], LEAF[Math.min(3, Math.max(0, Math.floor(1.5 + Math.sin(a) * 1.3 + P.rnd())))], null); }
  if (flowers) for (let i = 0; i < Math.ceil(n / 2.6); i++) P.disc(x + w * (P.rnd() * 2 - 1), y + h * (P.rnd() * 1.4 - 0.4), 0.06, 0.06, P.any(flowers), null);
}
// ---------- parts: also offered to the artist, one tap puts them on a wall. (x, y) = middle of the foot ----------
export const PART = {
  window(P, x, y, o = {}) {
    const { w = 1.15, h = 1.9, head, frame = '#fff3da', glass = '#35606b', shut, box, sill = '#f2dcb8', bars = 2, lit } = o;
    if (shut) for (const s of [-1, 1]) { const a = s < 0 ? x - w / 2 - 0.58 : x + w / 2 + 0.12, H = head ? h - w * 0.3 : h; P.box(a, y, 0.46, H, shut); P.box(a + 0.07, y + 0.1, 0.32, H / 2 - 0.16, shade(shut, 0.86), null); P.box(a + 0.07, y + H / 2 + 0.06, 0.32, H / 2 - 0.16, shade(shut, 0.86), null); for (let i = 1; i < 11; i++) if (i !== 5 && i !== 6) P.seg(a + 0.09, y + H * i / 11, a + 0.37, y + H * i / 11, shade(shut, 1.22), 0.028); }
    P.poly(hole(P, x, y - 0.04, w + 0.2, h + 0.16, head), frame); P.poly(hole(P, x, y, w, h, head, 0.02), glass, INK, 0.035);
    const t = y + h * (head ? 0.62 : 0.94), l = x - w / 2 + 0.07, r = x + w / 2 - 0.07, up = lit || '#7fb0ae';
    P.poly([[l, y + h * 0.42], [r, y + h * 0.66], [r, t], [l, t]], up, null); P.poly([[l + w * 0.1, y + 0.12], [l + w * 0.24, y + 0.12], [l + w * 0.62, y + h * 0.5], [l + w * 0.46, y + h * 0.48]], shade(glass, 1.25), null);
    if (lit) P.box(l, y + 0.07, r - l, h * 0.24, '#d98a45', null);
    P.poly([[l, t], [l + w * 0.2, t], [l + w * 0.06, y + h * 0.36], [l, y + h * 0.2]], '#f6e3bd', null); P.poly([[r, t], [r - w * 0.2, t], [r - w * 0.06, y + h * 0.36], [r, y + h * 0.2]], '#f6e3bd', null);
    for (let i = 1; i < bars; i++) P.seg(x - w / 2 + w * i / bars, y, x - w / 2 + w * i / bars, y + h * (head ? 0.97 : 1), frame, 0.06); P.seg(x - w / 2, y + h * 0.62, x + w / 2, y + h * 0.62, frame, 0.06);
    if (!head) P.box(x - w / 2 - 0.18, y + h + 0.1, w + 0.36, 0.16, sill); P.box(x - w / 2 - 0.18, y - 0.17, w + 0.36, 0.15, sill); P.seg(x - w / 2 - 0.12, y - 0.2, x + w / 2 + 0.12, y - 0.2, '#8f6b52', 0.05);
    if (box) { P.box(x - w / 2 - 0.04, y - 0.1, w + 0.08, 0.27, '#c4553a'); leaves(P, x, y + 0.26, w / 2, 0.17, 16, box); }
  },
  round(P, x, y, o = {}) { const r = o.r || 0.62, f = o.frame || '#fff3da', c = y + r; P.disc(x, c, r + 0.13, r + 0.13, f); P.disc(x, c, r, r, '#35606b', INK, 0.035); P.poly([...P.arc(x, c, r * 0.9, r * 0.9, 0.35, Math.PI - 0.2, 10)], '#7fb0ae', null); P.seg(x - r, c, x + r, c, f, 0.06); P.seg(x, c - r, x, c + r, f, 0.06); },
  door(P, x, y, o = {}) {
    const { w = 1.3, h = 2.5, head = 'round', c = '#a8412f', frame = '#fff3da', step = '#cdbfa8' } = o;
    P.poly(hole(P, x, y, w + 0.34, h + 0.2, head), frame); P.poly(hole(P, x, y, w, h, head, 0.01), c, INK, 0.035); const t = y + h * (head ? 0.68 : 0.76);
    P.poly(hole(P, x, t, w - 0.26, y + h - t - 0.1, head === 'point' ? 'round' : head && w - 0.26 < (y + h - t - 0.1) * 2 ? 'round' : 0), '#ffcf7a', INK, 0.025); P.seg(x, t, x, y + h - 0.14, c, 0.06);
    for (const s of [-1, 1]) { P.box(x + (s < 0 ? -w / 2 + 0.12 : 0.07), y + 0.22, w / 2 - 0.19, h * 0.22, shade(c, 0.8), shade(c, 0.55), 0.022); P.box(x + (s < 0 ? -w / 2 + 0.12 : 0.07), y + 0.34 + h * 0.22, w / 2 - 0.19, h * 0.3 - 0.05, shade(c, 1.16), shade(c, 0.55), 0.022); }
    P.seg(x, y + 0.02, x, t, INK, 0.03); P.disc(x + 0.12, y + h * 0.4, 0.05, 0.05, '#f0bd55'); P.box(x - w / 2 - 0.3, y, w + 0.6, 0.13, step);
  },
  balcony(P, x, y, o = {}) { const w = o.w || 2.1, c = o.c || '#2f4a4d'; P.box(x - w / 2, y - 0.16, w, 0.2, '#efdcb9'); for (const s of [-1, 1]) P.poly([[x + s * (w / 2 - 0.2), y - 0.16], [x + s * (w / 2 - 0.5), y - 0.16], [x + s * (w / 2 - 0.2), y - 0.55]], '#d9bd90'); const n = Math.round(w / 0.19); for (let i = 0; i <= n; i++) P.seg(x - w / 2 + w * i / n, y + 0.04, x - w / 2 + w * i / n, y + 0.92, c, 0.032); P.seg(x - w / 2, y + 0.92, x + w / 2, y + 0.92, c, 0.08); P.seg(x - w / 2, y + 0.16, x + w / 2, y + 0.16, c, 0.045); leaves(P, x - w * 0.27, y + 0.32, 0.36, 0.22, 14, ['#e4573d', '#ff9d7a']); leaves(P, x + w * 0.27, y + 0.32, 0.36, 0.22, 14, ['#f2c14e', '#ffffff']); },
  lamp(P, x, y) { P.line([[x, y + 0.75], [x, y + 0.95], [x + 0.14, y + 1.05], [x + 0.3, y + 0.96], [x + 0.3, y + 0.8]], INK, 0.05); P.disc(x + 0.3, y + 0.46, 0.42, 0.42, '#ffe7a8', null); P.poly([[x + 0.12, y + 0.72], [x + 0.48, y + 0.72], [x + 0.42, y + 0.24], [x + 0.18, y + 0.24]], '#ffcf6a'); P.poly([[x + 0.06, y + 0.72], [x + 0.54, y + 0.72], [x + 0.3, y + 0.92]], '#2f4a4d'); },
  sign(P, x, y, o = {}) { const c = o.c || '#1f4f4c', w = o.w || 2.4; P.box(x - w / 2, y, w, 0.72, c, INK, 0.04); P.box(x - w / 2 + 0.09, y + 0.09, w - 0.18, 0.54, shade(c, 1.12), '#f0bd55', 0.028); for (let i = 0; i < 5; i++) { const a = x - w * 0.33 + w * 0.165 * i; P.line([[a, y + 0.24], [a + 0.09, y + 0.48], [a + 0.18, y + 0.24]], '#fff3da', 0.045); } },
  ivy(P, x, y, o = {}) { const h = o.h || 2.8; for (const s of [-0.25, 0.05, 0.3]) P.line([[x + s, y], [x + s * 1.6, y + h * 0.35], [x + s * 0.6, y + h * 0.7], [x + s * 2, y + h]], '#5b4a34', 0.04); for (let i = 0; i < 6; i++) leaves(P, x + Math.sin(i * 1.7) * 0.3, y + h * (i + 0.4) / 6, 0.5 - i * 0.03, h / 9, 13, i % 2 ? ['#f3b6c6', '#fff3da'] : null); },
  plant(P, x, y) { P.seg(x, y + 0.5, x, y + 1.3, '#684732', 0.08); P.poly([[x - 0.34, y + 0.6], [x + 0.34, y + 0.6], [x + 0.24, y], [x - 0.24, y]], '#c4553a'); P.box(x - 0.38, y + 0.52, 0.76, 0.14, '#e58149'); P.disc(x, y + 1.35, 0.42, 0.6, '#2f5d43'); leaves(P, x, y + 1.38, 0.44, 0.62, 34, ['#f2c14e', '#ffffff']); },
  flag(P, x, y, o = {}) { const c = o.c || '#d9482f'; P.seg(x - 0.5, y + 1.72, x + 0.5, y + 1.72, INK, 0.05); P.poly([[x - 0.4, y + 1.7], [x + 0.4, y + 1.7], [x + 0.4, y], [x, y + 0.34], [x - 0.4, y]], c); P.disc(x, y + 1.1, 0.22, 0.22, '#ffd98a'); },
  clock(P, x, y, o = {}) { const r = o.r || 0.95, c = y + r; P.disc(x, c, r + 0.16, r + 0.16, o.rim || '#d9a441'); P.disc(x, c, r, r, '#fff8e6', INK, 0.04); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, k = i % 3 ? 0.84 : 0.74; P.seg(x + Math.cos(a) * r * k, c + Math.sin(a) * r * k, x + Math.cos(a) * r * 0.93, c + Math.sin(a) * r * 0.93, INK, i % 3 ? 0.035 : 0.075); } P.seg(x, c, x - r * 0.33, c + r * 0.42, INK, 0.1); P.seg(x, c, x + r * 0.42, c + r * 0.58, INK, 0.06); P.disc(x, c, 0.09, 0.09, '#d9482f'); },
};
export function shade(c, k) { const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))).toString(16).padStart(2, '0')).join(''); }

// ---------- the building itself ----------
export function site(id, name, seed) {
  const doc = { next: 1, active: 1, name, mode: 'learn', brush: 'pen', size: 3, color: '#c0392b', opacity: 100, guides: false, grid: false, solidInk: true, tpl: { id, v: 1, g: 0 }, planes: [] };
  let pl = null; const P = pen(() => pl.strokes, seed), B = { doc, P };
  B.page = (name, O, U, V, f, group = 2, sh) => { const n = unit(cross(U, V)); pl = { id: doc.next++, kind: doc.planes.length ? 'card' : 'root', name, O: O.map(r3), U: U.map((v) => Math.round(v * 1e6) / 1e6), V: V.map((v) => Math.round(v * 1e6) / 1e6), group, sh: sh ?? light(n), strokes: [], ext: [0, 1, 0, 1] }; if (f) pl.f = f; doc.planes.push(pl); return pl; };
  B.body = (fn) => { P.lock = true; fn(P); P.lock = false; };
  B.part = (fn) => { P.g = 't' + (++doc.tpl.g).toString(36); fn(P); P.g = null; };
  B.put = (k, x, y, o) => B.part(() => PART[k](P, x, y, o));
  // four walls round a middle point; draw(side, width) runs on each, u from left to right as you stand in front of it
  B.walls = (cx, y, cz, w, d, draw, label = '', list = ['front', 'right', 'back', 'left']) => { const S = { front: [[cx - w / 2, y, cz + d / 2], X, w], right: [[cx + w / 2, y, cz + d / 2], [0, 0, -1], d], back: [[cx + w / 2, y, cz - d / 2], [-1, 0, 0], w], left: [[cx - w / 2, y, cz - d / 2], [0, 0, 1], d] }; for (const s of list) { B.page((label ? label + ' · ' : '') + s[0].toUpperCase() + s.slice(1), S[s][0], S[s][1], Y, s); draw(s, S[s][2]); } };
  // a slanted or flat face through 3 or 4 points, counted from the outside: left foot, right foot, right top, left top
  B.face = (name, pts, f = 'top', group = 3, sh) => { const [a, b] = pts, U = unit(sub(b, a)), n = unit(cross(sub(b, a), sub(pts[pts.length - 1], a))), V = cross(n, U); B.page(name, a, U, V, f, group, sh); return pts.map((q) => [dot(sub(q, a), U), dot(sub(q, a), V)]); };
  B.done = () => { for (const q of doc.planes) { const e = [1e9, -1e9, 1e9, -1e9]; for (const s of q.strokes) for (const [x, y] of s.p) { e[0] = Math.min(e[0], x); e[1] = Math.max(e[1], x); e[2] = Math.min(e[2], y); e[3] = Math.max(e[3], y); } q.ext = e.map(r3); } doc.active = doc.planes[0].id; return doc; };
  return B;
}
// tiles on any roof face; q = its corners on the page
function tiles(P, q, c, step = 0.46) {
  P.poly(q, c, INK, 0.05); const top = Math.max(...q.map((p) => p[1])); const at = (y) => { const x = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if ((a[1] <= y) !== (b[1] <= y)) x.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } return x.length > 1 ? [Math.min(...x), Math.max(...x)] : null; };
  for (let j = 0, y = 0.04; y < top - 0.12; j++, y += step) {
    const rise = Math.min(step, top - y - 0.05), lo = at(y + 0.001), hi = at(Math.min(top - 0.01, y + step)); if (!lo) break; const h = hi || lo, a = Math.max(lo[0], h[0]) + 0.06, b = Math.min(lo[1], h[1]) - 0.06, n = Math.max(1, Math.round((b - a) / 0.56)); if (b - a > 0.3) {
      for (let i = 0; i < n; i++) if (P.rnd() < 0.3) { const u = a + (b - a) * i / n; P.box(u, y + 0.03, (b - a) / n, rise * 0.9, shade(c, P.any([0.84, 0.92, 1.1, 1.17])), null); }
      for (let i = (j % 2 ? 0.5 : 1); i < n; i++) { const u = a + (b - a) * i / n; P.seg(u, y + 0.03, u, y + rise * 0.92, shade(c, 0.62), 0.028); }
    } if (j) P.seg(lo[0], y, lo[1], y, shade(c, 0.55), 0.04);
  }
  P.seg(q[0][0], q[0][1] + 0.05, q[1][0], q[1][1] + 0.05, shade(c, 0.5), 0.1); P.line([...q, q[0]], INK, 0.05);
}
function hip(B, cx, y, cz, w, d, rise, over, c, ridge = null) { // four slopes; with ridge = 0 it is a pyramid
  const W = w / 2 + over, D = d / 2 + over, r = ridge == null ? Math.max(0, W - D) : ridge, t = y + rise, p = (x, h, z) => [cx + x, h, cz + z], s = ridge == null && D > W ? D - W : 0;
  const F = [['Roof · Front', [p(-W, y, D), p(W, y, D), p(r, t, s), p(-r, t, s)]], ['Roof · Right', [p(W, y, D), p(W, y, -D), p(r, t, -s), p(r, t, s)]], ['Roof · Back', [p(W, y, -D), p(-W, y, -D), p(-r, t, -s), p(r, t, -s)]], ['Roof · Left', [p(-W, y, -D), p(-W, y, D), p(-r, t, s), p(-r, t, -s)]]];
  for (const [n, q] of F) { const k = Math.hypot(...sub(q[2], q[3])) < 0.01 ? q.slice(0, 3) : q, l = B.face(n, k); B.body((P) => tiles(P, l, c)); }
  soffit(B, cx, y, cz, W, D);
}
function soffit(B, cx, y, cz, W, D) { const l = B.face('Under the roof', [[cx - W, y, cz - D], [cx + W, y, cz - D], [cx + W, y, cz + D], [cx - W, y, cz + D]], null, 1, 0.62); B.body((P) => P.poly(l, '#c9ab84')); }
function chimney(B, x, y, z, w, h, c = '#b5563f') {
  B.walls(x, y, z, w, w, (s, W) => B.body((P) => { P.box(0, 0, W, h, c); for (let j = 1; j < h / 0.24; j++) P.seg(0, j * 0.24, W, j * 0.24, shade(c, 0.7), 0.022); P.box(-0.09, h - 0.28, W + 0.18, 0.28, '#efdcb9'); }), 'Chimney');
  const k = w / 2 + 0.09, l = B.face('Chimney top', [[x - k, y + h, z + k], [x + k, y + h, z + k], [x + k, y + h, z - k], [x - k, y + h, z - k]]); B.body((P) => { P.poly(l, '#d9c19a'); P.box(k * 0.45, k * 0.45, k * 1.1, k * 1.1, '#3b3438'); });
}
// a plain wall that already looks painted: plaster patches, corner stones, a foot and a cornice
function plaster(P, w, h, c, o = {}) {
  P.poly(o.shape || [[0, 0], [w, 0], [w, h], [0, h]], c, INK, 0.05); const pale = shade(c, 1.07), deep = shade(c, 0.93);
  for (let i = 0, n = Math.round(w * h / 7); i < n; i++) { const x = 0.5 + P.rnd() * (w - 1.6), y = 0.9 + P.rnd() * (h - 1.9), a = 0.3 + P.rnd() * 0.6, b = 0.12 + P.rnd() * 0.22; P.poly([[x, y], [x + a * 0.6, y - b * 0.4], [x + a, y + b * 0.3], [x + a * 0.7, y + b], [x + a * 0.15, y + b * 0.8]], i % 2 ? pale : deep, null); }
  if (o.quoin) for (let y = 0.6, i = 0; y < h - 0.7; y += 0.52, i++) { const k = i % 2 ? 0.34 : 0.56; P.box(0, y, k, 0.44, o.quoin, shade(o.quoin, 0.6), 0.025); P.box(w - k, y, k, 0.44, o.quoin, shade(o.quoin, 0.6), 0.025); }
  if (o.foot) { P.box(0, 0, w, 0.6, o.foot); for (let x = 0.9; x < w; x += 1.1) P.seg(x, 0.02, x, 0.58, shade(o.foot, 0.7), 0.025); }
  if (o.cornice) { P.box(0, h - 0.62, w, 0.12, shade(c, 0.78), null); P.box(0, h - 0.5, w, 0.5, o.cornice); for (let x = 0.12; x < w - 0.2; x += 0.42) P.box(x, h - 0.4, 0.2, 0.24, shade(o.cornice, 0.8), shade(o.cornice, 0.55), 0.02); }
}
function band(P, w, y, h, c) { P.box(0, y, w, h, c); P.seg(0.02, y - 0.05, w - 0.02, y - 0.05, '#8f6b52', 0.05); }
function brick(P, w, h, c, o = {}) { P.poly(o.shape || [[0, 0], [w, 0], [w, h], [0, h]], c, INK, 0.05); const top = o.top || (() => h); for (let i = 0, n = w * h * 1.5; i < n; i++) { const x = 0.1 + P.rnd() * (w - 0.7), y = Math.round(P.rnd() * (h - 0.5) / 0.22) * 0.22 + 0.06; if (y + 0.22 > Math.min(top(x), top(x + 0.45))) continue; P.box(x, y, 0.42, 0.15, shade(c, P.any([0.82, 0.9, 1.1, 1.18])), null); } }

const RED = ['#e4573d', '#ff9d7a', '#ffd0b8'], MIX = ['#f2c14e', '#ffffff', '#f08fa8'];
function bakery() {
  const B = site('bakery', 'Corner Bakery', 11), { P } = B, W = 10, D = 8, H = 7, wall = '#f3c98f', trim = '#fff3da', teal = '#1f5a55';
  B.walls(0, 0, 0, W, D, (s, w) => {
    B.body(() => { plaster(P, w, H, wall, { foot: '#b9a58c', cornice: trim, quoin: s === 'front' ? null : '#f7e2bd' }); band(P, w, 3.55, 0.26, trim); });
    if (s === 'front') {
      B.part(() => { P.box(0.35, 0.1, 9.3, 3.2, teal, INK, 0.045); for (const [x, k] of [[0.6, 2.9], [6.5, 2.9]]) { P.box(x, 0.3, k, 0.62, shade(teal, 1.25), '#e2b45a', 0.03); P.box(x, 1.05, k, 1.75, '#5b3a2c'); P.box(x + 0.08, 1.1, k - 0.16, 1.1, '#eda851', null); P.box(x + 0.08, 2.2, k - 0.16, 0.55, '#c9753e', null); for (const y of [1.2, 1.72]) { P.box(x + 0.08, y - 0.08, k - 0.16, 0.08, '#4a2c22', null); for (let i = 0; i < 8; i++) P.disc(x + 0.35 + i * 0.32, y + 0.13, 0.13, 0.11 + 0.05 * (i % 2), P.any(['#c9803f', '#e0a35a', '#8d4f2a', '#f0c27a']), INK, 0.02); } P.poly([[x + 0.12, 2.72], [x + 0.95, 2.72], [x + 0.12, 1.5]], '#a9c7b4', null); for (const q of [0.33, 0.67]) P.seg(x + k * q, 1.05, x + k * q, 2.8, shade(teal, 0.7), 0.07); } });
      B.put('door', 5, 0.02, { w: 1.7, h: 2.95, head: 0, c: '#b5472f' });
      for (const x of [1.7, 5, 8.3]) B.put('window', x, 4.35, { shut: '#2f7a6c', box: RED });
    } else if (s === 'right') { B.part(() => { P.box(0.5, 0.75, 3.1, 2.25, teal, INK, 0.045); P.box(0.7, 0.98, 2.7, 1.8, '#eda851'); P.box(0.7, 0.98, 2.7, 0.5, '#c9753e', null); P.poly([[0.76, 2.72], [1.7, 2.72], [0.76, 1.5]], '#a9c7b4', null); for (const q of [1.6, 2.5]) P.seg(q, 0.98, q, 2.78, shade(teal, 0.7), 0.07); }); B.put('lamp', 4.3, 1.9); B.put('ivy', 6.9, 0.6, { h: 5 }); for (const x of [2, 5.1]) B.put('window', x, 4.35, { shut: '#2f7a6c', box: MIX }); }
    else if (s === 'back') { B.put('door', 2.2, 0.02, { h: 2.4, c: '#2f7a6c', head: 0 }); B.put('window', 5, 1.2, { w: 1, h: 1.5 }); B.put('window', 7.9, 1.2, { w: 1, h: 1.5 }); for (const x of [1.9, 5, 8.1]) B.put('window', x, 4.35, { shut: '#2f7a6c' }); }
    else { B.put('window', 2, 1.1, { h: 1.7 }); B.put('window', 5.8, 1.1, { h: 1.7 }); B.put('plant', 3.9, 0.02); for (const x of [2, 5.8]) B.put('window', x, 4.35, { shut: '#2f7a6c', box: RED }); }
  });
  { const l = B.face('Awning', [[-4.9, 2.95, 5.55], [4.9, 2.95, 5.55], [4.9, 3.75, 4.02], [-4.9, 3.75, 4.02]], 'front', 3), n = 14, k = 9.8 / n, h = l[2][1]; B.part(() => { for (let i = 0; i < n; i++) P.box(i * k, 0, k, h, i % 2 ? '#fff6e2' : '#d9482f', null); P.line([...l, l[0]], INK, 0.05); });
    B.page('Awning edge', [-4.9, 2.55, 5.55], X, Y, 'front', 3); B.part(() => { for (let i = 0; i < n; i++) P.poly([[i * k, 0.4], [i * k, 0.12], ...P.arc((i + 0.5) * k, 0.14, k / 2, 0.14, Math.PI, TAU, 6), [(i + 1) * k, 0.4]], i % 2 ? '#f3e3c2' : '#b93a26', INK, 0.022); }); }
  hip(B, 0, H, 0, W, D, 2.7, 0.55, '#e0673a'); chimney(B, 2.6, H + 0.9, -1.6, 0.9, 2.5); return B.done();
}
function townhouse() {
  const B = site('townhouse', 'Balcony House', 23), { P } = B, W = 8.4, D = 9, H = 10.6, wall = '#ec9f86', trim = '#fff1dc', green = '#3d6b5f';
  B.walls(0, 0, 0, W, D, (s, w) => {
    B.body(() => { plaster(P, w, H, wall, { cornice: trim, quoin: '#ffe3c8' }); P.box(0, 0, w, 3.5, '#e8cfae', INK, 0.045); for (let j = 0; j < 6; j++) { P.seg(0, 0.58 * (j + 1), w, 0.58 * (j + 1), '#b8966f', 0.035); for (let x = j % 2 ? 0.7 : 1.4; x < w; x += 1.4) P.seg(x, 0.58 * j + 0.03, x, 0.58 * (j + 1) - 0.03, '#b8966f', 0.03); } band(P, w, 3.5, 0.28, trim); band(P, w, 6.95, 0.2, trim); });
    const xs = s === 'front' || s === 'back' ? [1.75, 4.2, 6.65] : [1.9, 4.5, 7.1];
    if (s === 'front') { B.put('door', 4.2, 0.02, { w: 1.6, h: 2.95, c: '#2f5a63' }); for (const x of [1.75, 6.65]) B.put('window', x, 0.95, { head: 'round', h: 2, w: 1.2 }); B.put('window', 4.2, 4.0, { w: 1.7, h: 2.55, head: 'round', lit: '#ffcf7a' }); for (const x of [1.75, 6.65]) B.put('window', x, 4.4, { shut: green, h: 2 }); }
    else { for (const x of xs) if (!(s === 'back' && x === 4.2)) B.put('window', x, 0.95, { head: 'round', h: 1.9, w: 1.05 }); else B.put('door', x, 0.02, { c: '#7a4a2f', h: 2.5 }); for (const x of xs) B.put('window', x, 4.4, { shut: green, h: 2, box: s === 'right' ? MIX : null }); }
    for (const x of xs) B.put('window', x, 7.55, { shut: green, h: 1.8, box: s === 'front' ? RED : null });
  });
  // a real balcony, standing out from the wall
  const z0 = D / 2, z1 = D / 2 + 1.05, rail = (n, O, U, w, f) => { B.page(n, O, U, Y, f, 3); B.part(() => { const k = Math.round(w / 0.2); for (let i = 0; i <= k; i++) P.seg(w * i / k, 0, w * i / k, 0.95, '#2f3f45', 0.035); P.seg(0, 0.95, w, 0.95, '#2f3f45', 0.09); P.seg(0, 0.12, w, 0.12, '#2f3f45', 0.05); if (w > 2) for (const x of [0.75, w - 0.75]) leaves(P, x, 0.36, 0.55, 0.24, 20, RED); }); };
  { const l = B.face('Balcony floor', [[-1.7, 3.92, z1], [1.7, 3.92, z1], [1.7, 3.92, z0], [-1.7, 3.92, z0]], 'front', 3); B.part(() => P.poly(l, '#ead2ab')); B.page('Balcony edge', [-1.7, 3.68, z1], X, Y, 'front', 3); B.part(() => P.box(0, 0, 3.4, 0.24, trim)); }
  rail('Balcony rail', [-1.7, 3.92, z1], X, 3.4, 'front'); rail('Balcony right', [1.7, 3.92, z1], [0, 0, -1], 1.05, 'right'); rail('Balcony left', [-1.7, 3.92, z0], [0, 0, 1], 1.05, 'left');
  hip(B, 0, H, 0, W, D, 3, 0.5, '#5b7480'); chimney(B, -2.4, H + 0.8, 0.9, 0.85, 2.6);
  for (const [f, z, k] of [['front', 1, 1], ['back', -1, -1]]) { const zf = z * (D / 2 - 0.55), y = H + 0.72, w = 1.7; // dormers
    B.page('Dormer · ' + f, [-k * w / 2, y, zf], [k, 0, 0], Y, f, 3); B.body(() => { P.poly([[0, 0], [w, 0], [w, 1.35], [w / 2, 2], [0, 1.35]], '#fff1dc', INK, 0.045); }); B.put('window', w / 2, 0.18, { w: 0.8, h: 1.25, head: 'round' });
    const zb = zf - k * 1.75, l1 = B.face('Dormer roof', [[k * (w / 2 + 0.12), y + 1.26, zf + k * 0.15], [k * (w / 2 + 0.12), y + 1.26, zb], [0, y + 2.08, zb], [0, y + 2.08, zf + k * 0.15]]); B.body(() => tiles(P, l1, '#5b7480', 0.4)); const l2 = B.face('Dormer roof', [[-k * (w / 2 + 0.12), y + 1.26, zb], [-k * (w / 2 + 0.12), y + 1.26, zf + k * 0.15], [0, y + 2.08, zf + k * 0.15], [0, y + 2.08, zb]]); B.body(() => tiles(P, l2, '#5b7480', 0.4));
    for (const q of [1, -1]) { const a = [q * k * w / 2, y, zf], b = [q * k * w / 2, y, zb], l = B.face('Dormer side', q > 0 ? [a, b, [b[0], y + 1.32, zb], [a[0], y + 1.32, zf]] : [b, a, [a[0], y + 1.32, zf], [b[0], y + 1.32, zb]], q * k > 0 ? 'right' : 'left'); B.body(() => P.poly(l, '#e8cfae')); } }
  return B.done();
}
function canal() {
  const B = site('canal', 'Canal House', 37), { P } = B, W = 6.8, D = 10, H = 9.2, top = 13.2, wall = '#3f7f8c', trim = '#fff3da';
  const steps = [[W, 0], [W, H + 0.5], [W - 0.75, H + 0.5], [W - 0.75, H + 1.6], [W - 1.5, H + 1.6], [W - 1.5, H + 2.7], [W - 2.25, H + 2.7], [W - 2.25, H + 3.75], [2.25, H + 3.75], [2.25, H + 2.7], [1.5, H + 2.7], [1.5, H + 1.6], [0.75, H + 1.6], [0.75, H + 0.5], [0, H + 0.5], [0, 0]];
  B.walls(0, 0, 0, W, D, (s, w) => {
    const gable = s === 'front' || s === 'back';
    B.body(() => { brick(P, w, H, wall, { shape: gable ? steps : null }); if (gable) { brickTop(P, W, H, wall); for (let i = 1; i < steps.length - 2; i += 2) { const a = steps[i], b = steps[i + 1]; P.box(Math.min(a[0], b[0]) - 0.1, a[1] - 0.06, Math.abs(a[0] - b[0]) + 0.2, 0.2, trim); } } else P.box(0, H - 0.4, w, 0.4, trim); band(P, w, 3.2, 0.24, trim); P.box(0, 0, w, 0.55, '#8d8278'); });
    const o = { frame: trim, bars: 3, w: 1.25, h: 1.9 };
    if (gable) { if (s === 'front') { B.put('door', 1.55, 0.02, { c: '#d9482f', h: 2.7, head: 0, w: 1.3 }); B.put('window', 4.75, 0.95, { ...o, w: 2.2, lit: '#ffcf7a' }); } else { B.put('window', 1.7, 0.95, o); B.put('door', 4.9, 0.02, { c: '#f2c14e', head: 0, h: 2.4 }); }
      for (const y of [3.95, 6.75]) for (const x of [1.35, 3.4, 5.45]) B.put('window', x, y, { ...o, h: y > 6 ? 1.7 : 2, box: s === 'front' && y < 6 ? MIX : null }); B.put('window', 3.4, H + 0.5, { ...o, w: 1.1, h: 1.35, head: 'round' }); B.part(() => { P.box(3.28, H + 2.55, 0.24, 0.5, '#5a3b27'); P.seg(3.4, H + 2.6, 3.4, H + 2.1, '#5a3b27', 0.04); P.disc(3.4, H + 2.06, 0.09, 0.09, '#d9a441'); }); }
    else { for (const x of [1.8, 5, 8.2]) { B.put('window', x, 0.95, { ...o, h: 1.7 }); B.put('window', x, 3.95, { ...o, shut: '#d9482f' }); B.put('window', x, 6.6, { ...o, h: 1.6, shut: '#d9482f' }); } }
  });
  const z = D / 2 - 0.12, e = W / 2 + 0.25, y = H - 0.25, ro = B.face('Roof · Right', [[e, y, z], [e, y, -z], [0, top - 0.75, -z], [0, top - 0.75, z]]); B.body(() => tiles(P, ro, '#c8553a')); const lo = B.face('Roof · Left', [[-e, y, -z], [-e, y, z], [0, top - 0.75, z], [0, top - 0.75, -z]]); B.body(() => tiles(P, lo, '#c8553a'));
  // the gables are walls with a back: a thin top would show daylight, so each gets a second face
  for (const k of [1, -1]) { B.page('Behind the gable', [k * -W / 2, 0, k * (D / 2 - 0.26)], [k, 0, 0], Y, null, 1, 0.8); B.body(() => P.poly(steps.map(([a, b]) => [a, Math.max(b, H - 1)]).filter((q, i) => i > 0 && i < steps.length - 1).concat([[0, H - 1], [W, H - 1]]), '#35696f')); }
  for (const x of [-1.6]) chimney(B, x, H + 1.1, -1.8, 0.8, 2.9, '#8a4a3a'); return B.done();
}
function brickTop(P, W, H, c) { for (let i = 0; i < 26; i++) { const y = H + P.rnd() * 3.3, k = 0.5 + (y - H - 0.4) * 0.72, x = Math.max(0.2, k) + P.rnd() * Math.max(0.1, W - 2 * Math.max(0.2, k) - 0.45); P.box(x, y, 0.42, 0.15, shade(c, P.any([0.82, 0.9, 1.12])), null); } }
function tower() {
  const B = site('tower', 'Clock Tower', 41), { P } = B, wall = '#e9d3a6', stone = '#d3b987', trim = '#fff3da', S = 5.6, y1 = 4, y2 = 15;
  B.walls(0, 0, 0, 8.6, 8.6, (s, w) => { B.body(() => { P.box(0, 0, w, y1, stone, INK, 0.05); for (let j = 1; j < 6; j++) { P.seg(0, j * 0.62, w, j * 0.62, '#a78a5c', 0.035); for (let x = j % 2 ? 0.8 : 1.5; x < w; x += 1.45) P.seg(x, (j - 1) * 0.62 + 0.04, x, j * 0.62 - 0.04, '#a78a5c', 0.028); } P.box(0, y1 - 0.42, w, 0.42, trim); }); if (s === 'front') { B.put('door', w / 2, 0.02, { w: 2, h: 3.1, head: 'point', c: '#2c5d73' }); B.put('lamp', 2.1, 1.7); B.put('lamp', 5.9, 1.7); } else B.put('window', w / 2, 1, { w: 1.5, h: 2.1, head: 'round', bars: 3 }); if (s !== 'front') { B.put('plant', 1.2, 0.02); B.put('plant', w - 1.2, 0.02); } }, 'Base');
  { const k = 4.3, l = B.face('Terrace', [[-k, y1, k], [k, y1, k], [k, y1, -k], [-k, y1, -k]]); B.body(() => { P.poly(l, '#dcc497'); for (let i = 1; i < 8; i++) { P.seg(i * 1.075, 0, i * 1.075, 8.6, '#b59a6c', 0.03); P.seg(0, i * 1.075, 8.6, i * 1.075, '#b59a6c', 0.03); } }); }
  B.walls(0, y1, 0, S, S, (s, w) => { const h = y2 - y1; B.body(() => { plaster(P, w, h, wall, { quoin: '#fbeccb', cornice: trim }); band(P, w, 3.3, 0.22, trim); band(P, w, 6.4, 0.22, trim); });
    B.put('window', w / 2, 0.9, { w: 1.1, h: 1.9, head: 'round', shut: s === 'front' || s === 'back' ? '#2c5d73' : null }); B.put('window', w / 2, 3.95, { w: 1.1, h: 1.9, head: 'round', box: s === 'front' ? RED : null }); B.put('clock', w / 2, 7.15, { r: 1.3 }); }, 'Tower');
  B.walls(0, y2, 0, S + 0.7, S + 0.7, (s, w) => { B.body(() => { P.box(0, 0, w, 0.45, trim, INK, 0.045); }); }, 'Ledge'); { const k = S / 2 + 0.35, l = B.face('Ledge top', [[-k, y2 + 0.45, k], [k, y2 + 0.45, k], [k, y2 + 0.45, -k], [-k, y2 + 0.45, -k]]); B.body(() => P.poly(l, '#efdcb9')); const m = B.face('Under the ledge', [[-k, y2, -k], [k, y2, -k], [k, y2, k], [-k, y2, k]], null, 1, 0.65); B.body(() => P.poly(m, '#cbb083')); }
  B.walls(0, y2 + 0.45, 0, 4.4, 4.4, (s, w) => { B.body(() => { P.box(0, 0, w, 2.7, '#f3dfb6', INK, 0.045); P.box(0, 2.35, w, 0.35, trim); }); B.part(() => { for (const x of [1.2, 3.2]) { P.poly(hole(P, x, 0.25, 1.35, 1.95, 'round'), '#43333a'); P.poly([[x - 0.32, 0.75], [x + 0.32, 0.75], [x + 0.2, 1.45], [x - 0.2, 1.45]], '#e2b045'); P.disc(x, 0.68, 0.09, 0.09, '#7a5520'); P.box(x - 0.67, 0.25, 1.34, 0.22, '#c9a86d'); } }); }, 'Bells');
  hip(B, 0, y2 + 3.15, 0, 4.4, 4.4, 4.3, 0.45, '#2f7f86', 0); for (const [n, U] of [['Weather vane', X], ['Weather vane 2', [0, 0, -1]]]) { B.page(n, [0, y2 + 7.35, 0], U, Y, 'top', 3, 1); B.part(() => { P.seg(0, 0, 0, 1.5, '#8a6420', 0.08); P.disc(0, 0.45, 0.17, 0.17, '#f0bd55'); if (U === X) P.poly([[-0.6, 1.15], [0.35, 1.15], [0.35, 1], [0.75, 1.25], [0.35, 1.5], [0.35, 1.35], [-0.6, 1.35]], '#d9482f'); }); }
  return B.done();
}
function loft() {
  const B = site('loft', 'Artist Loft', 53), { P } = B, W = 11, D = 8.4, H = 5.6, R = 2.5, wall = '#a9503c', steel = '#26363d', n = 2, k = W / n;
  const saw = (flip) => { const p = [[0, 0], [W, 0]]; const up = []; for (let i = 0; i < n; i++) up.push([i * k, H], [i * k, H + R], [(i + 1) * k, H]); const q = up.map(([a, b]) => [flip ? W - a : a, b]); return p.concat(flip ? q : q.reverse()); }, roof = (f) => (x) => { const a = f ? W - x : x, t = (a % k) / k; return H + R * (1 - t); };
  const grid = (x, y, w, h, c, r, lit) => { P.box(x, y, w, h, '#4f8791', INK, 0.05); for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) if (P.rnd() < 0.5) P.box(x + w * i / c, y + h * j / r, w / c, h / r, P.any(lit ? ['#ffcf7a', '#f3a957', '#8fbdb8', '#6ba3a6'] : ['#8fbdb8', '#6ba3a6', '#3f707b']), null); for (let i = 0; i <= c; i++) P.seg(x + w * i / c, y, x + w * i / c, y + h, steel, 0.06); for (let j = 0; j <= r; j++) P.seg(x, y + h * j / r, x + w, y + h * j / r, steel, 0.06); };
  B.walls(0, 0, 0, W, D, (s, w) => {
    const wide = s === 'front' || s === 'back'; B.body(() => { if (s === 'left') brick(P, w, H + R, wall); else brick(P, w, wide ? H + R : H, wall, wide ? { shape: saw(s === 'back'), top: roof(s === 'back') } : {}); P.box(0, 0, w, 0.5, '#cbbfae'); if (!wide && s !== 'left') P.box(0, H - 0.35, w, 0.35, '#efdcb9'); });
    if (s === 'front') { B.part(() => grid(0.7, 0.8, 5.3, 4.1, 6, 4, true)); B.part(() => { P.box(7, 0.1, 2.7, 3.2, '#f2b63d', INK, 0.05); for (let i = 1; i < 6; i++) P.seg(7, 0.1 + i * 0.53, 9.7, 0.1 + i * 0.53, '#a8761c', 0.035); P.box(7.35, 2, 2, 0.75, '#3f707b'); P.seg(8.35, 2, 8.35, 2.75, '#f2b63d', 0.06); }); B.put('lamp', 10, 2.6); B.put('sign', 8.35, 3.85, { c: '#26363d' }); B.put('round', 1.4, 6, { r: 0.45 }); B.put('round', 6.9, 6, { r: 0.45 }); }
    else if (s === 'right') { B.part(() => grid(0.7, 1, 3.1, 3.6, 4, 4, true)); B.part(() => grid(4.6, 1, 3.1, 3.6, 4, 4)); }
    else if (s === 'back') { B.part(() => { P.box(1, 0.95, 6.4, 3.8, '#fff8e8', INK, 0.07); P.box(1.16, 1.11, 6.08, 3.48, '#fffdf6', '#d9c7a4', 0.03); }); B.put('door', 9, 0.02, { c: '#2f5a63', head: 0 }); }
    else { B.part(() => { P.box(0.9, 1, 6.6, 4.9, '#fff8e8', INK, 0.07); P.box(1.06, 1.16, 6.28, 4.58, '#fffdf6', '#d9c7a4', 0.03); }); }
  });
  for (let i = 0; i < n; i++) { const a = -W / 2 + i * k, b = a + k, z = D / 2; const l = B.face('Roof ' + (i + 1), [[b, H, z], [b, H, -z], [a, H + R, -z], [a, H + R, z]]); B.body(() => { P.poly(l, '#6d7f86', INK, 0.05); for (let u = 0.6; u < D; u += 0.6) P.seg(u, 0.03, u, l[2][1] - 0.03, '#46565d', 0.04); P.seg(0, l[2][1] - 0.06, D, l[2][1] - 0.06, '#efdcb9', 0.14); });
    B.part(() => { P.box(2.2, 2.1, 1.5, 1.7, '#efdcb9'); P.box(2.36, 2.26, 1.18, 1.38, '#8fc4c6'); P.poly([[2.36, 3.64], [2.36, 2.8], [3.2, 3.64]], '#d6ece4', null); });
    if (i) { const g = B.face('Sky window ' + i, [[a, H, -z], [a, H, z], [a, H + R, z], [a, H + R, -z]], 'left'); B.body(() => P.poly(g, '#d8c8ad', INK, 0.045)); B.part(() => grid(0.4, 0.3, D - 0.8, R - 0.6, 9, 2, true)); } }
  return B.done();
}
function pavilion() {
  const B = site('pavilion', 'Turquoise Dome', 67), { P } = B, S = 9, H = 5.6, sand = '#f0d3a0', blue = '#1f6f9c', turq = '#2fa6a3', gold = '#f0bd55', white = '#fff6e2';
  const star = (x, y, r, a, b) => { const p = []; for (let i = 0; i < 16; i++) { const t = i * TAU / 16, k = i % 2 ? r * 0.62 : r; p.push([x + Math.cos(t) * k, y + Math.sin(t) * k]); } P.poly(p, a, b, 0.025); P.disc(x, y, r * 0.3, r * 0.3, gold, b, 0.02); };
  const frieze = (w, y, h, u0 = 0) => { P.box(u0, y, w, h, blue, INK, 0.04); const n = Math.round(w / (h * 1.15)); for (let i = 0; i < n; i++) star(u0 + w * (i + 0.5) / n, y + h / 2, h * 0.4, i % 2 ? turq : white, null); };
  const niche = (x, w, h, deep) => { P.poly(hole(P, x, 0.35, w + 0.5, h + 0.45, 'point'), turq); P.poly(hole(P, x, 0.35, w + 0.22, h + 0.2, 'point'), white, INK, 0.025); P.poly(hole(P, x, 0.35, w, h, 'point'), deep, INK, 0.035); const t = 0.35 + h * 0.52; P.box(x - w / 2 + 0.1, 0.35, w - 0.2, t - 0.35, '#7a4a2f'); for (let i = 1; i < 4; i++) P.seg(x - w / 2 + w * i / 4, 0.37, x - w / 2 + w * i / 4, t, '#4a2c22', 0.04); for (let j = 1; j < 4; j++) P.seg(x - w / 2 + 0.1, 0.35 + (t - 0.35) * j / 4, x + w / 2 - 0.1, 0.35 + (t - 0.35) * j / 4, '#a86c3f', 0.035); star(x, t + (h - t + 0.35) * 0.38, w * 0.2, gold, INK); };
  B.walls(0, 0, 0, S, S, (s, w) => { B.body(() => { P.box(0, 0, w, H, sand, INK, 0.05); for (let j = 1; j < 16; j++) P.seg(0, j * 0.34, w, j * 0.34, '#d8b378', 0.02); P.box(0, 0, w, 0.36, '#c9b08a'); }); B.part(() => frieze(w, H - 0.95, 0.72)); if (s === 'front') { B.part(() => niche(1.35, 1.5, 3.3, '#2b5f86')); B.part(() => niche(w - 1.35, 1.5, 3.3, '#2b5f86')); } else for (const x of [1.6, 4.5, 7.4]) B.part(() => niche(x, 1.7, 3.5, '#2b5f86')); });
  // the high gate
  const pw = 4, ph = 7.4, pd = 0.9; B.walls(0, 0, S / 2 + pd / 2 - 0.02, pw, pd, (s, w) => { B.body(() => P.box(0, 0, w, ph, s === 'front' ? turq : sand, INK, 0.05)); if (s === 'front') { B.part(() => { frieze(3.7, ph - 0.95, 0.72, 0.15); for (const x of [0.15, 3.23]) { P.box(x, 0.4, 0.62, ph - 1.5, blue); for (let i = 0; i < 9; i++) star(x + 0.31, 0.78 + i * 0.66, 0.24, i % 2 ? gold : white, null); } }); B.part(() => niche(2, 1.95, 5.2, '#17496b')); } }, 'Gate', ['front', 'right', 'left']);
  { const z0 = S / 2 - 0.3, z1 = S / 2 + pd - 0.02, l = B.face('Gate top', [[-2, ph, z1], [2, ph, z1], [2, ph, z0], [-2, ph, z0]]); B.body(() => P.poly(l, '#e3c48f')); B.page('Gate behind', [2, H, z0], [-1, 0, 0], Y, 'back', 2); B.body(() => P.box(0, 0, 4, ph - H, sand)); const m = B.face('Roof', [[-S / 2, H, S / 2], [S / 2, H, S / 2], [S / 2, H, -S / 2], [-S / 2, H, -S / 2]]); B.body(() => { P.poly(m, '#e8cb98', INK, 0.05); P.line([[0.35, 0.35], [S - 0.35, 0.35], [S - 0.35, S - 0.35], [0.35, S - 0.35], [0.35, 0.35]], turq, 0.16); }); for (const [x, y] of [[1.1, 1.1], [S - 1.1, 1.1], [1.1, S - 1.1], [S - 1.1, S - 1.1]]) B.part(() => star(x, y, 0.6, blue, INK)); }
  // drum and dome in eight sides: each ring gets its own pages, so every tile field can be coloured
  const N = 8, ring = [[H, 3.15], [H + 1.5, 3.15], [H + 1.7, 3.3], [H + 2.9, 3.42], [H + 4.1, 3.0], [H + 5.2, 2.05], [H + 6, 0.9], [H + 6.7, 0.12]], at = (i, q) => { const a = (i - 0.5) * TAU / N; return [Math.sin(a) * ring[q][1], ring[q][0], Math.cos(a) * ring[q][1]]; };
  const side = (i) => ['front', 'front', 'right', 'right', 'back', 'back', 'left', 'left'][i];
  for (let q = 0; q < ring.length - 1; q++) { if (q === 1) continue; for (let i = 0; i < N; i++) { const lo = q === 2 ? 1 : q, a = at(i, lo), b = at(i + 1, lo), c = at(i + 1, q + 1), d = at(i, q + 1), l = B.face(q ? 'Dome ' + (q - 1) : 'Drum', [a, b, c, d], q ? 'top' : side(i)); const w = l[1][0], h = l[2][1];
    B.body(() => P.poly(l, q ? (i % 2 ? turq : shade(turq, 1.09)) : blue, INK, 0.045)); if (!q) B.part(() => { P.poly(hole(P, w / 2, 0.2, 1.1, 1.15, 'point'), white, INK, 0.03); P.poly(hole(P, w / 2, 0.2, 0.86, 0.98, 'point'), '#ffcf7a', INK, 0.025); for (const x of [0.36, w - 0.36]) star(x, 0.75, 0.24, turq, white); });
    else B.part(() => { const m = (t, v) => { const L = l[0][0] + (l[3][0] - l[0][0]) * v, R = l[1][0] + (l[2][0] - l[1][0]) * v; return [L + (R - L) * t, h * v]; }; if (q < 5) { P.poly([m(0.5, 0.1), m(0.78, 0.5), m(0.5, 0.92), m(0.22, 0.5)], q % 2 ? blue : white, null); P.poly([m(0.5, 0.28), m(0.65, 0.5), m(0.5, 0.74), m(0.35, 0.5)], gold, null); } P.line([m(0.04, 0.02), m(0.96, 0.02)], white, 0.07); }); } }
  for (const [n, U] of [['Finial', X], ['Finial 2', [0, 0, -1]]]) { B.page(n, [0, H + 6.6, 0], U, Y, 'top', 3, 1); B.part(() => { P.seg(0, 0, 0, 1.3, '#b07f22', 0.09); for (const [y, r] of [[0.3, 0.2], [0.68, 0.14], [0.98, 0.09]]) P.disc(0, y, r, r, gold, INK, 0.025); }); }
  return B.done();
}
export const TEMPLATES = [
  { id: 'bakery', name: 'Corner Bakery', note: 'A shop with a striped awning', make: bakery },
  { id: 'townhouse', name: 'Balcony House', note: 'Three floors and a balcony', make: townhouse },
  { id: 'canal', name: 'Canal House', note: 'Tall, narrow, stepped gable', make: canal },
  { id: 'tower', name: 'Clock Tower', note: 'A clock on every side', make: tower },
  { id: 'loft', name: 'Artist Loft', note: 'Two empty walls for your mural', make: loft },
  { id: 'pavilion', name: 'Turquoise Dome', note: 'Pointed arches and a tiled dome', make: pavilion },
];
// colours that were mixed from another colour (a darker tile, a lighter brick) follow it when it changes
const MIXED = [1, 0.5, 0.55, 0.6, 0.62, 0.7, 0.75, 0.78, 0.8, 0.82, 0.84, 0.86, 0.9, 0.92, 0.93, 1.07, 1.09, 1.1, 1.12, 1.16, 1.17, 1.18, 1.22, 1.25];
export const mixOf = (c, base) => (/^#[0-9a-f]{6}$/i.test(c + '') && /^#[0-9a-f]{6}$/i.test(base + '') ? MIXED.find((k) => shade(base, k) === c.toLowerCase()) || 0 : 0);
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); };
const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// what lies under a tap: the topmost painted thing, or the wall or roof that a tile or brick belongs to
export function under(strokes, x, y) {
  let i = strokes.length - 1; while (i >= 0 && !(strokes[i].t === 'fill' && inside(x, y, strokes[i].p))) i--; if (i < 0) return null; let s = strokes[i];
  if (s.L) for (let j = i - 1; j >= 0; j--) { const b = strokes[j]; if (b.L && b.t === 'fill' && area(b.p) > area(s.p) && inside(x, y, b.p) && mixOf(s.c, b.c)) s = b; }
  return { s, i, size: area(s.p) };
}
// give it another colour, with everything on the page that was mixed from the old one. all = every page and every window like it
export function recolour(planes, pl, s, c, all) {
  const old = s.c; if (!all && old === c) return 0; let n = 0;
  for (const p of all ? planes : [pl]) for (const q of p.strokes) { if (q.c === INK || (s.L ? !q.L : !q.g || (!all && q.g !== s.g))) continue; const k = mixOf(q.c, old); if (k) { q.c = shade(c, k); n++; } }
  s.e = 1; return n;
}
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) || null;
// what an artist did to a ready building: colours changed, own lines, parts added, parts taken away
export function changes(doc) {
  const g = new Set(), u = new Set(), c = new Set(); let own = 0; if (!doc || !doc.tpl) return 0;
  for (const p of doc.planes) for (const s of p.strokes) { if (s.m) c.add('m' + s.g); if (s.g && s.g[0] === 't') g.add(s.g); else if (s.g) u.add(s.g); else if (!s.L) own++; if (s.e) c.add(p.id + ':' + (s.g || 'b') + s.c); }
  return own + u.size + c.size + Math.max(0, doc.tpl.g - g.size) + Object.values(doc.tpl.arch || {}).filter(v => v === true).length;
}
// the parts an artist can add
export const PARTS = [
  ['window', 'Window', { shut: '#2f7a6c' }], ['window', 'Arch', { head: 'round', box: RED, w: 1.2, h: 2 }], ['round', 'Round', {}], ['door', 'Door', {}], ['balcony', 'Balcony', {}], ['sign', 'Sign', {}], ['lamp', 'Lamp', {}], ['ivy', 'Ivy', {}], ['plant', 'Plant', {}], ['flag', 'Flag', {}], ['clock', 'Clock', {}],
];
export function partStrokes(i, x, y, seed = 5) { const [k, , o] = PARTS[i], out = [], P = pen(() => out, seed); PART[k](P, x, y, o); return out; }
