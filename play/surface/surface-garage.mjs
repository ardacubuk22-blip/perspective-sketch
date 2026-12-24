// A sports car made of flat pages, so an artist can draw on every side of it: body, four places for parts, and three painters' ways of colouring.
// Our own design, in the painters' manner: nothing here is copied from a car maker or from one painting. Drawn at 2:1 (one unit is half a metre), nose towards +X.
import { site, shade } from './surface-templates.mjs?v=2';
import { SLOTS, cleanKit, cleanStyle } from './surface-garage-core.mjs?v=1';
const K = 2, INK = '#2f2b33', PAPER = '#f6efdf', TAU = Math.PI * 2, V = ([x, y, z]) => [x * K, y * K, z * K];
const X = [-2.2, -0.85, 0.95, 2.2], W = [0.84, 0.92, 0.92, 0.78], H = [0.92, 0.9, 0.84, 0.58], Y0 = 0.2, LEAN = 0.16, KICK = 0.1; // half widths and heights along the car
const lerp = (a, b, t) => a + (b - a) * t, along = (T, x) => { const i = x < X[1] ? 0 : x < X[2] ? 1 : 2; return lerp(T[i], T[i + 1], (x - X[i]) / (X[i + 1] - X[i])); };
const w = (x) => along(W, x), h = (x) => along(H, x), belt = (x) => h(x) - 0.1, inner = (x) => w(x) - 0.12;
export const WHEELS = [[1.42, 1], [1.42, -1], [-1.42, 1], [-1.42, -1]], R = 0.34;
const hub = (i) => { const [x, s] = WHEELS[i]; return [x, R, s * (w(x) + 0.035)]; };

function body(B) {
  const { P } = B, face = (name, pts, f, draw, cv = true) => { const l = B.face(name, pts.map(V), f, 2); if (cv) B.doc.planes[B.doc.planes.length - 1].cv = l.map((q) => q.map((v) => Math.round(v * 1000) / 1000)); B.body(() => { P.poly(l, cv ? PAPER : '#35606b', INK, 0.05); if (draw) draw(l); }); return l; };
  const nose = [X[3], X[3] - LEAN], tail = [X[0] + KICK, X[0]], end = (i, up) => (i === 0 ? tail[up] : i === 3 ? nose[up] : X[i]);
  const NAMES = ['Rear side', 'Door', 'Front side'];
  for (const s of [1, -1]) for (const i of [1, 0, 2]) {
    const a = [end(i, 0), end(i, 1)], b = [end(i + 1, 0), end(i + 1, 1)], q = [[a[0], Y0, w(a[0])], [b[0], Y0, w(b[0])], [b[1], belt(b[1]), w(b[1])], [a[1], belt(a[1]), w(a[1])]], pts = s > 0 ? q : [q[1], q[0], q[3], q[2]].map(([x, y, z]) => [x, y, -z]);
    face(NAMES[i], pts, s > 0 ? 'front' : 'back', (l) => {
      const len = l[1][0], x0 = pts[0][0], x1 = pts[1][0], u = (x) => (x - x0) / (x1 - x0) * len, y = (v) => (v - Y0) * K;
      if (i !== 1) { const c = u(i ? 1.42 : -1.42), r = 0.41 * K, a0 = Math.asin((Y0 - R) / 0.41); P.poly([...P.arc(c, y(R), r, r, a0, Math.PI - a0, 18)], '#2b2830', INK, 0.06); }
      else { const d = [u(-0.62), u(0.78)].sort((p, q) => p - q); P.line([[d[0], y(0.3)], [d[0], y(0.78)], [d[1], y(0.74)], [d[1], y(0.3)], [d[0], y(0.3)]], '#6d655f', 0.035); const k = u(-0.45); P.box(k - 0.14, y(0.66), 0.28, 0.07, '#c9cfd0', INK, 0.02); P.poly([[0, 0], [len, 0], [len, 0.12], [0, 0.12]], '#4a4650', INK, 0.02); }
    });
    { const top = (x, m) => [x, m ? h(x) : belt(x), (m ? inner(x) : w(x))], t = [top(a[1], 0), top(b[1], 0), top(b[1], 1), top(a[1], 1)]; face('Shoulder', s > 0 ? t : [t[1], t[0], t[3], t[2]].map(([x, y, z]) => [x, y, -z]), 'top'); }
  }
  const top = (name, x0, x1, draw) => face(name, [[x0, h(x0), inner(x0)], [x1, h(x1), inner(x1)], [x1, h(x1), -inner(x1)], [x0, h(x0), -inner(x0)]], 'top', draw);
  top('Hood', X[2], nose[1], (l) => { const m = l[2][1] / 2; for (const k of [-1, 1]) P.line([[0.15, m + k * 0.95], [l[1][0] - 0.12, m + k * 0.62]], '#6d655f', 0.03); });
  top('Middle', X[1], X[2]); top('Tail deck', X[0], X[1]);
  const cut = (x, s, y0 = Y0) => [[x[0], y0, s * w(x[0])], [x[0], y0, -s * w(x[0])], [x[1], belt(x[1]), -s * w(x[1])], [x[1], h(x[1]), -s * inner(x[1])], [x[1], h(x[1]), s * inner(x[1])], [x[1], belt(x[1]), s * w(x[1])]];
  face('Nose', cut(nose, 1), 'right', (l) => { const m = l[1][0] / 2; P.poly([[m - 0.75, 0.1], [m + 0.75, 0.1], [m + 0.6, 0.34], [m - 0.6, 0.34]], '#2b2830', INK, 0.03); });
  face('Back', cut(tail, -1), 'left', (l) => { const m = l[1][0] / 2; for (const k of [-1, 1]) { P.poly(P.arc(m + k * 1.12, 0.98, 0.17, 0.17), '#c8402f', INK, 0.03); P.poly(P.arc(m + k * 0.72, 0.98, 0.12, 0.12), '#f2a541', INK, 0.03); P.poly(P.arc(m + k * 0.5, 0.16, 0.09, 0.09), '#8b9293', INK, 0.03); } P.box(m - 0.42, 0.42, 0.84, 0.28, '#fffdf6', INK, 0.03); });
  // the cabin
  const g = [[-1.75, 0.8, 0.8], [1.0, 0.8, 0.8], [0.3, 1.27, 0.62], [-0.7, 1.27, 0.62]], shine = (l) => { const at = (a, b) => { const p = [0, 1].map((k) => lerp(l[0][k], l[1][k], a)), q = [0, 1].map((k) => lerp(l[3][k], l[2][k], a)); return [lerp(p[0], q[0], b), lerp(p[1], q[1], b)]; }; P.poly([at(0.12, 0.3), at(0.88, 0.3), at(0.85, 0.94), at(0.15, 0.94)], '#7fb0ae', null); P.poly([at(0.3, 0.3), at(0.42, 0.3), at(0.6, 0.94), at(0.46, 0.94)], '#cfe6e0', null); P.line([...l, l[0]], INK, 0.08); };
  for (const s of [1, -1]) face('Side window', s > 0 ? g : [g[1], g[0], g[3], g[2]].map(([x, y, z]) => [x, y, -z]), s > 0 ? 'front' : 'back', (l) => { shine(l); const t = s > 0 ? 0.42 : 0.58; P.line([[lerp(l[0][0], l[1][0], t), 0.1], [lerp(l[3][0], l[2][0], t), l[2][1]]], INK, 0.09); }, false);
  face('Windscreen', [[1, 0.8, 0.8], [1, 0.8, -0.8], [0.3, 1.27, -0.62], [0.3, 1.27, 0.62]], 'right', shine, false); face('Rear window', [[-1.75, 0.8, -0.8], [-1.75, 0.8, 0.8], [-0.7, 1.27, 0.62], [-0.7, 1.27, -0.62]], 'left', shine, false);
  face('Roof', [[-0.7, 1.27, 0.62], [0.3, 1.27, 0.62], [0.3, 1.27, -0.62], [-0.7, 1.27, -0.62]], 'top');
  { const l = B.face('Under the car', [[X[0] + KICK, Y0, -0.8], [X[3], Y0, -0.76], [X[3], Y0, 0.76], [X[0] + KICK, Y0, 0.8]].map(V), null, 1, 0.6); B.body(() => P.poly(l, '#3b3740')); }
}

// ---------- parts: every one is drawn on pages of its own, so it can be painted and swapped ----------
const star = (P, x, y, r, n, k, c, e = INK, t = 0.03, a0 = Math.PI / 2) => P.poly(Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i * Math.PI / n, q = i % 2 ? r * k : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), c, e, t);
const RIM = {
  steel(P, r) { P.disc(0, 0, r, r, '#c9cfd0', INK, 0.03); for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * TAU / 5, d = 0.32; P.poly([[Math.cos(a - d) * r * 0.35, Math.sin(a - d) * r * 0.35], [Math.cos(a - 0.42) * r * 0.86, Math.sin(a - 0.42) * r * 0.86], [Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92], [Math.cos(a + 0.42) * r * 0.86, Math.sin(a + 0.42) * r * 0.86], [Math.cos(a + d) * r * 0.35, Math.sin(a + d) * r * 0.35]], '#4b4852', null); } P.disc(0, 0, r * 0.2, r * 0.2, '#f0bd55', INK, 0.025); },
  flower(P, r) { P.disc(0, 0, r, r, '#4f9a5b', INK, 0.03); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; P.disc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.29, r * 0.29, i % 2 ? '#ffd0dc' : '#ffffff', INK, 0.022); } P.disc(0, 0, r * 0.3, r * 0.3, '#f2b63d', INK, 0.025); },
  sun(P, r) { P.disc(0, 0, r, r, '#1f6f9c', INK, 0.03); star(P, 0, 0, r * 0.95, 11, 0.58, '#f2b63d', INK, 0.022); P.disc(0, 0, r * 0.4, r * 0.4, '#ffe08a', '#c9762a', 0.025); },
  palette(P, r) { P.disc(0, 0, r, r, '#d9a56b', INK, 0.03); ['#c0392b', '#f2b63d', '#2fa6a3', '#1f6f9c', '#6c4fa3', '#ffffff', '#4f9a5b'].forEach((c, i) => { const a = 0.5 + i * TAU / 8; P.disc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.2, r * 0.17, c, INK, 0.02); }); P.disc(r * 0.45, -r * 0.42, r * 0.17, r * 0.17, '#2b2830', INK, 0.02); },
};
const lamp = (P, x, y, r) => { P.disc(x, y, r * 1.25, r * 1.25, '#c9cfd0', INK, 0.03); P.disc(x, y, r, r, '#ffe9a6', INK, 0.025); P.disc(x - r * 0.3, y + r * 0.3, r * 0.3, r * 0.3, '#fffdf2', null); };
const KIT = {
  wheels(B, id) {
    const { P } = B, r = R * K; for (let i = 0; i < 4; i++) {
      const [x, y, z] = hub(i), s = WHEELS[i][1], zi = z - s * 0.24; for (const [q, back] of [[z, 0], [zi, 1]]) { const k = back ? -s : s; B.page('Wheel', V([x, y, q]), [k, 0, 0], [0, 1, 0], s > 0 ? 'front' : 'back', 2, 1).w = i; B.body(() => { P.poly(P.arc(0, 0, r, r, 0, TAU, 24).slice(0, -1), '#34313a', INK, 0.04); if (!back) RIM[id](P, r * 0.72); else P.disc(0, 0, r * 0.6, r * 0.6, '#4b4852', null); }); }
      for (let j = 0; j < 12; j++) { const p = (a, q) => [x + Math.cos(a) * R * 0.985, y + Math.sin(a) * R * 0.985, q], a = j * TAU / 12, b = a + TAU / 12, l = B.face('Tyre', (s > 0 ? [p(a, zi), p(a, z), p(b, z), p(b, zi)] : [p(a, z), p(a, zi), p(b, zi), p(b, z)]).map(V), null, 1, 0.9); B.doc.planes[B.doc.planes.length - 1].w = i; B.body(() => { P.poly(l, '#3a3741', null); P.seg(0.05, l[2][1] / 2, l[1][0] - 0.05, l[2][1] / 2, '#25222a', 0.05); }); }
    }
  },
  wing(B, id) {
    const { P } = B, f = (n, pts, c, side = 'top', cv) => { const l = B.face(n, pts.map(V), side, 3); if (cv) B.doc.planes[B.doc.planes.length - 1].cv = l.map((q) => q.map((v) => Math.round(v * 1000) / 1000)); B.body(() => P.poly(l, c, INK, 0.045)); };
    if (id === 'duck') { const a = [-1.95, 0.915], b = [-2.3, 1.06], z = 0.7; f('Duck tail', [[b[0], b[1], z], [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z]], PAPER, 'top', 1); f('Duck tail back', [[-2.2, 0.9, -z], [-2.2, 0.9, z], [b[0], b[1], z], [b[0], b[1], -z]], shade(PAPER, 0.86), 'left'); for (const s of [1, -1]) f('Duck tail side', s > 0 ? [[-2.2, 0.9, z], [a[0], a[1], z], [b[0], b[1], z]] : [[a[0], a[1], -z], [-2.2, 0.9, -z], [b[0], b[1], -z]], shade(PAPER, 0.9), s > 0 ? 'front' : 'back'); }
    if (id === 'race') { const y = 1.24, z = 0.86, a = -2.36, b = -1.92; f('Wing', [[a, y + 0.07, z], [b, y, z], [b, y, -z], [a, y + 0.07, -z]], PAPER, 'top', 1); f('Under the wing', [[a, y + 0.05, -z], [b, y - 0.02, -z], [b, y - 0.02, z], [a, y + 0.05, z]], '#4b4852', null); for (const s of [1, -1]) { const e = [[a - 0.05, y - 0.12, s * z], [b + 0.05, y - 0.12, s * z], [b + 0.05, y + 0.1, s * z], [a - 0.05, y + 0.17, s * z]], q = [[-2.12, 0.88, s * 0.5], [-1.92, 0.88, s * 0.5], [-1.98, y + 0.01, s * 0.5], [-2.2, y + 0.04, s * 0.5]]; const o = (p) => (s > 0 ? p : [p[1], p[0], p[3], p[2]]); f('Wing end', o(e), '#c8402f', s > 0 ? 'front' : 'back'); f('Strut', o(q), '#34313a', s > 0 ? 'front' : 'back'); } }
    if (id === 'fins') for (const s of [1, -1]) { const p = [[-2.22, 0.84, s * 0.79], [-0.95, 0.84, s * 0.79], [-1.5, 1.0, s * 0.79], [-2.42, 1.36, s * 0.79]]; f('Fin', s > 0 ? p : [p[1], p[0], p[3], p[2]], '#c8402f', s > 0 ? 'front' : 'back'); }
  },
  lights(B, id) {
    const { P } = B, f = (y) => X[3] - LEAN * (y - Y0) / (belt(X[3] - LEAN) - Y0) + 0.012, z = 0.76, a = [f(Y0), Y0], b = [f(0.56), 0.56], page = (draw) => { B.face('Lights', [[a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]].map(V), 'right', 3, 1); B.body(draw); }, m = z * K;
    if (id === 'round') page(() => { for (const s of [-1, 1]) lamp(P, m + s * 1.12, 0.52, 0.17); });
    if (id === 'slim') page(() => { for (const s of [-1, 1]) { P.poly([[m + s * 0.72, 0.5], [m + s * 1.42, 0.6], [m + s * 1.36, 0.4], [m + s * 0.86, 0.36]], '#ffe9a6', INK, 0.045); P.poly([[m + s * 1.08, 0.56], [m + s * 1.14, 0.48], [m + s * 1.08, 0.38], [m + s * 1.03, 0.47]], '#2b2830', null); } });
    if (id === 'stars') page(() => { for (const s of [-1, 1]) { star(P, m + s * 1.12, 0.5, 0.27, 5, 0.5, '#ffd75a', INK, 0.035); star(P, m + s * 1.12, 0.5, 0.12, 5, 0.5, '#fffbe6', null); } });
    if (id === 'sleepy') for (const s of [1, -1]) { // lamps that look up out of the hood, with half-closed lids
      const x = 1.72, y = h(x) - 0.04, u = 0.2, t = y + 0.27, c = s * 0.46, q = (n, p, d, side) => { const l = B.face(n, p.map(V), side, 3); B.body(() => { P.poly(l, PAPER, INK, 0.04); if (d) d(l); }); };
      q('Eye', [[x, y, c + u], [x, y, c - u], [x, t, c - u], [x, t, c + u]], (l) => { const k = l[1][0] / 2, v = l[2][1] * 0.52, r = 0.21; P.disc(k, v, r, r, '#fffdf2', INK, 0.03); P.disc(k, v - 0.05, 0.1, 0.1, '#2b2830', null); P.poly(P.arc(k, v, r * 1.12, r * 1.12, 0.02, Math.PI - 0.02, 12), '#ec9f86', INK, 0.035); }, 'right');
      q('Eye top', [[x - 0.34, t - 0.1, c + u], [x, t, c + u], [x, t, c - u], [x - 0.34, t - 0.1, c - u]], null, 'top'); for (const k of [1, -1]) { const p = [[x - 0.34, y, c + k * u], [x, y, c + k * u], [x, t, c + k * u], [x - 0.34, t - 0.1, c + k * u]]; q('Eye side', k > 0 ? p : [p[1], p[0], p[3], p[2]], null, k > 0 ? 'front' : 'back'); }
    }
  },
  roof(B, id) {
    const { P } = B, y = 1.27, box = (n, x0, x1, y0, y1, z, c, art) => { const f = (nm, p, side, d) => { const l = B.face(nm, p.map(V), side, 3); B.body(() => { P.poly(l, c, INK, 0.04); if (d) d(l); }); }; for (const s of [1, -1]) f(n + ' side', s > 0 ? [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]] : [[x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]], s > 0 ? 'front' : 'back'); f(n + ' front', [[x1, y0, z], [x1, y0, -z], [x1, y1, -z], [x1, y1, z]], 'right'); f(n + ' back', [[x0, y0, -z], [x0, y0, z], [x0, y1, z], [x0, y1, -z]], 'left'); f(n, [[x0, y1, z], [x1, y1, z], [x1, y1, -z], [x0, y1, -z]], 'top', art); };
    if (id === 'canvas') box('Canvas', -0.72, 0.3, y + 0.05, y + 0.14, 0.5, '#c79a63', (l) => { const a = l[1][0], b = l[2][1]; P.box(0.1, 0.1, a - 0.2, b - 0.2, '#8fc4d6', INK, 0.03); P.disc(a * 0.72, b * 0.7, 0.2, 0.2, '#f2b63d', null); P.poly([[0.1, 0.1], [a - 0.1, 0.1], [a - 0.1, 0.7], [a * 0.7, 1.05], [a * 0.45, 0.65], [a * 0.25, 0.95], [0.1, 0.6]], '#4f9a5b', INK, 0.03); });
    if (id === 'scoop') box('Scoop', -0.55, 0.05, y - 0.01, y + 0.17, 0.27, '#c8402f', (l) => { for (const v of [0.35, 0.7]) P.seg(0.1, v, l[1][0] - 0.1, v, '#7d2418', 0.05); });
    if (id === 'pencil') { const r = 0.14, c = y + r + 0.02, ring = (i) => { const a = (i + 0.5) * TAU / 6; return [Math.cos(a) * r, Math.sin(a) * r]; }, x0 = -1.35, x1 = 0.75; for (let i = 0; i < 6; i++) { const [a, b] = [ring(i), ring(i + 1)], p = (x, q, k = 1) => [x, c + q[0] * k, q[1] * k], n = i < 3 ? 'front' : 'back'; // seen from outside, x runs to the right on one side only
        const f = (nm, pts, col, d) => { const l = B.face(nm, pts.map(V), n, 3); B.body(() => { P.poly(l, col, INK, 0.035); if (d) d(l); }); };
        f('Pencil', [p(x1, a), p(x0, a), p(x0, b), p(x1, b)], i % 2 ? '#f2b63d' : '#e39a2c', (l) => { const e = l[1][0]; P.poly([[e, 0], [e, l[2][1]], [e - 0.5, l[2][1]], [e - 0.5, 0]], '#c9cfd0', INK, 0.03); P.poly([[e, 0], [e, l[2][1]], [e - 0.3, l[2][1]], [e - 0.3, 0]], '#e58fa0', INK, 0.03); }); f('Pencil tip', [p(x1 + 0.42, a, 0.04), p(x1, a), p(x1, b)], '#edcfa0', (l) => { const q = (t, k) => [lerp(l[0][0], l[k][0], t), lerp(l[0][1], l[k][1], t)]; P.poly([l[0], q(0.34, 1), q(0.34, 2)], '#2b2830', null); }); }
      const l = B.face('Pencil end', Array.from({ length: 6 }, (_, i) => { const q = ring(5 - i); return V([x0, c + q[0], q[1]]); }), 'left', 3); B.body(() => P.poly(l, '#e58fa0', INK, 0.03)); }
  },
};
const mark = (pages, slot) => pages.forEach((p, i) => { p.k = slot + ':' + i; if (slot !== 'b') p.slot = slot; });
function kitPages(slot, id, next) { const B = site('car', 'Car', 71); B.doc.next = next; KIT[slot](B, id); B.doc.planes.forEach((p) => { p.kind = 'card'; }); if (B.doc.planes.length) B.done(); mark(B.doc.planes, slot); return { pages: B.doc.planes, next: B.doc.next }; }

// ---------- the painters ----------
// keep only what lies inside a convex page
export function clip(poly, cv) {
  let a = 0; for (let i = 0, j = cv.length - 1; i < cv.length; j = i++) a += cv[j][0] * cv[i][1] - cv[i][0] * cv[j][1]; const s = a > 0 ? 1 : -1; let out = poly;
  for (let i = 0; i < cv.length && out.length; i++) { const p = cv[i], q = cv[(i + 1) % cv.length], d = (z) => s * ((q[0] - p[0]) * (z[1] - p[1]) - (q[1] - p[1]) * (z[0] - p[0])), src = out; out = []; for (let j = 0; j < src.length; j++) { const m = src[j], n = src[(j + 1) % src.length], e = d(m), f = d(n); if (e >= 0) out.push(m); if ((e >= 0) !== (f >= 0)) { const t = e / (e - f); out.push([m[0] + (n[0] - m[0]) * t, m[1] + (n[1] - m[1]) * t]); } } }
  return out;
}
const within = (x, y, cv, k) => { let a = 0; for (let i = 0, j = cv.length - 1; i < cv.length; j = i++) a += cv[j][0] * cv[i][1] - cv[i][0] * cv[j][1]; const s = a > 0 ? 1 : -1; for (let i = 0; i < cv.length; i++) { const p = cv[i], q = cv[(i + 1) % cv.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; if (s * ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / l < k) return false; } return true; };
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const PAINT = {
  vangogh: { base: '#24458a', page(pl, o) { // short thick strokes that turn round stars; the whirls are places in the air, so they run on from the side over the hood
    const EYES = [[2.9, 1.25, 1.3, 1], [2.9, 1.25, -1.3, -1], [0.1, 1.15, 1.85, 1], [0.1, 1.15, -1.85, -1], [-3.2, 1.9, 0.55, 1], [-0.4, 2.6, -0.3, -1], [-3.9, 1.2, -1.7, 1], [-3.9, 1.2, 1.7, -1], [4.3, 0.9, 0, 1]], N = cross(pl.U, pl.V), box = bounds(pl.cv), at = (u, v) => [0, 1, 2].map((i) => pl.O[i] + pl.U[i] * u + pl.V[i] * v);
    const flow = (P) => { let d = [0.9, 0.25 * Math.sin(P[0] * 1.7 + P[2]), 0.3 * Math.cos(P[0] * 1.3)], best = 9; for (const [x, y, z, s] of EYES) { const q = [P[0] - x, P[1] - y, P[2] - z], r = Math.hypot(...q); best = Math.min(best, r); const c = cross(N, q), k = s * 2.6 * Math.exp(-r * r / 1.1) / (r + 0.1); d = d.map((m, i) => m + c[i] * k); } const a = dot(d, pl.U), b = dot(d, pl.V), l = Math.hypot(a, b) || 1; return [a / l, b / l, best]; };
    for (let v = box[2] + 0.08; v < box[3]; v += 0.155) for (let u = box[0] + (Math.round(v * 20) % 2) * 0.2; u < box[1]; u += 0.36) {
      let x = u + (o.rnd() - 0.5) * 0.2, y = v + (o.rnd() - 0.5) * 0.12; if (!within(x, y, pl.cv, 0.05)) continue; const p = []; let near = 9, dir = 1; for (let i = 0; i < 5; i++) { const f = flow(at(x, y)); if (!i) near = f[2]; if (!within(x, y, pl.cv, 0.045)) break; p.push([x, y]); x += f[0] * 0.105 * dir; y += f[1] * 0.105 * dir; } if (p.length < 3) continue;
      const c = near < 0.26 ? '#fff3b8' : near < 0.46 ? o.any(['#ffd75a', '#f7b733']) : near < 0.62 ? o.any(['#f2c14e', '#bfe0d2', '#8fc4d6']) : near < 0.82 ? o.any(['#8fc4d6', '#5d9fcb', '#bfe0d2']) : o.any(['#2f5fae', '#3f7cc4', '#1b3570', '#5d9fcb', '#2f5fae', '#4a6fb0', '#6fb1a8']); o.line(p, c, 0.075 + o.rnd() * 0.035);
    } } },
  hokusai: { base: '#efe2c2', page(pl, o) { // prints in few flat colours: a line of waves along the sides, scales of water on top, a red sun on the hood
    const box = bounds(pl.cv), N = cross(pl.U, pl.V), at = (u, v) => [0, 1, 2].map((i) => pl.O[i] + pl.U[i] * u + pl.V[i] * v);
    if (N[1] > 0.6) { const m = (box[2] + box[3]) / 2, len = box[1]; if (pl.name === 'Hood') { o.fill(ring(len * 0.5, m, 0.62), '#c8402f'); for (let i = 0; i < 4; i++) o.line([[0.12, m - 1.3 + i * 0.1], [len * 0.36 - i * 0.1, m - 1.3 + i * 0.1]], '#24507f', 0.03); return; }
      const r = 0.5; for (let j = Math.ceil((box[3] - box[2]) / (r * 0.5)); j >= -1; j--) for (let i = -1; i < (box[1] - box[0]) / (r * 2) + 1; i++) { const x = box[0] + i * r * 2 + (j % 2 ? r : 0), y = box[2] + j * r * 0.5; if (x < box[0] - r || x > box[1] + r) continue; o.fill(ring(x, y, r, 12), '#f7efd8'); o.fill(ring(x, y, r * 0.84, 12), '#24507f'); o.fill(ring(x, y, r * 0.56, 10), '#f7efd8'); o.fill(ring(x, y, r * 0.4, 9), '#5b93b5'); } return; }
    const s = Math.abs(pl.U[0]) > 0.5 ? (u) => at(u, 0)[0] : (u) => at(u, 0)[2] + 6, wave = (x) => { const t = ((x + 5.2) / 2.3) % 1, k = t < 0 ? t + 1 : t; return 0.92 + 0.62 * Math.pow(Math.sin(Math.PI * Math.pow(k, 1.7)), 1.5); }, n = 30, curve = (k, d) => Array.from({ length: n + 1 }, (_, i) => { const u = box[0] - 0.1 + (box[1] - box[0] + 0.2) * i / n; return [u, (wave(s(u)) * k + d) - pl.O[1]]; }), floor = [[box[1] + 0.2, -1], [box[0] - 0.2, -1]];
    o.fill([...curve(1, 0.13), ...floor], '#fbf6e6'); o.fill([...curve(1, 0), ...floor], '#5b93b5'); o.fill([...curve(0.86, -0.02), ...floor], '#24507f'); for (const k of [0.68, 0.52]) o.fill([...curve(k, 0.02), ...floor], k > 0.6 ? '#7fb3c9' : '#1b3a63');
    for (let i = 1; i < n; i += 1) { const [u, v] = curve(1, 0.13)[i]; if (wave(s(u)) < 1.12) continue; o.fill(ring(u, v, 0.075 + 0.03 * (i % 3), 9), '#fbf6e6'); if (i % 3 === 0 && wave(s(u)) > 1.36) o.fill(ring(u + (o.rnd() - 0.5) * 0.3, v + 0.16 + o.rnd() * 0.16, 0.028, 7), '#fbf6e6'); } } },
  mondrian: { base: '#f7f3e8', page(pl, o, no) { // black bars at the same places all the way round the car, a few cells in full colour
    const box = bounds(pl.cv), flat = Math.abs(pl.U[0]) > 0.5, N = cross(pl.U, pl.V), at = (u) => pl.O[flat ? 0 : 2] + pl.U[flat ? 0 : 2] * u, sgn = (flat ? pl.U[0] : pl.U[2]) > 0 ? 1 : -1, k = Math.abs(flat ? pl.U[0] : pl.U[2]), cuts = (flat ? [-3.55, -2.5, -0.95, 0.55, 1.5, 2.55, 3.5] : [-0.95, 0.35, 1.05]).map((x) => (x - at(0)) / (sgn * k)).filter((u) => u > box[0] + 0.12 && u < box[1] - 0.12).sort((a, b) => a - b), us = [box[0] - 0.1, ...cuts, box[1] + 0.1], up = N[1] > 0.6, vs = [box[2] - 0.1, ...(up ? (box[3] > 2.2 ? [0.75, box[3] * 0.62] : [box[3] * 0.4]) : box[3] > 0.8 ? [0.62] : []), box[3] + 0.1], C = ['#d5261c', null, '#f5c518', null, '#1c4fa0', null, null];
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) { const c = C[(i * 3 + j * 2 + no * 5) % 7]; if (c) o.fill([[us[i], vs[j]], [us[i + 1], vs[j]], [us[i + 1], vs[j + 1]], [us[i], vs[j + 1]]], c); }
    const t = 0.055; for (const u of cuts) o.fill([[u - t, box[2] - 1], [u + t, box[2] - 1], [u + t, box[3] + 1], [u - t, box[3] + 1]], '#1c1a1f'); for (const v of vs.slice(1, -1)) o.fill([[box[0] - 1, v - t], [box[1] + 1, v - t], [box[1] + 1, v + t], [box[0] - 1, v + t]], '#1c1a1f'); } },
};
const ring = (x, y, r, n = 20) => Array.from({ length: n }, (_, i) => [x + Math.cos(i * TAU / n) * r, y + Math.sin(i * TAU / n) * r]);
const bounds = (p) => [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
// one tick: the whole body in a painter's manner. Your own lines stay on top; the car's seams and wheels stay as they are
export function paint(doc, style) {
  style = cleanStyle(style); const S = PAINT[style]; let no = 0;
  for (const pl of doc.planes) { if (!pl.cv) continue; no++;
    pl.strokes = pl.strokes.filter((s) => !s.st); const base = pl.strokes[0]; base.c = S ? S.base : PAPER; delete base.e; if (!S) continue;
    let seed = 97 + no * 131; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647), out = [], put = (t, p, c, w) => out.push({ t, c, o: 100, L: 1, st: 1, p: p.map(([x, y]) => [r3(x), r3(y), r3(w)]) });
    S.page(pl, { rnd, any: (l) => l[Math.floor(rnd() * l.length) % l.length], line: (p, c, w) => put('line', p, c, w), fill: (p, c) => { const q = clip(p, pl.cv); if (q.length > 2) put('fill', q, c, 0.02); } }, no); pl.strokes.splice(1, 0, ...out);
    const e = [...pl.cv, pl.cv[0]]; pl.strokes.splice(1 + out.length, 0, { t: 'line', c: INK, o: 100, L: 1, st: 1, p: e.map(([x, y]) => [x, y, 0.05]) }); }
  doc.tpl.car.style = style; return doc;
}
// a part clicks into its place; the one that was there goes back on the shelf
export function fit(doc, slot, id) {
  const kit = cleanKit({ ...doc.tpl.car.kit, [slot]: id }); doc.planes = doc.planes.filter((p) => p.slot !== slot); const k = kitPages(slot, kit[slot], doc.next); doc.planes.push(...k.pages); doc.next = k.next; doc.tpl.car.kit = kit; if (!doc.planes.some((p) => p.id === doc.active)) doc.active = doc.planes[0].id; if (doc.tpl.car.style) paint(doc, doc.tpl.car.style); return k.pages.map((p) => p.id);
}
export function makeCar(job, style = '', kit = null) {
  const B = site('car', 'Car', 71); body(B); const doc = B.done(); mark(doc.planes, 'b'); doc.tpl.car = { job, style: '', kit: cleanKit(kit) };
  for (const s of SLOTS) { const k = kitPages(s.id, doc.tpl.car.kit[s.id], doc.next); doc.planes.push(...k.pages); doc.next = k.next; } return paint(doc, style);
}
export const mine = (s) => !s.L && !s.g; // a line or a colour the artist put there
export const ownCount = (doc) => doc.planes.reduce((n, p) => n + p.strokes.filter((s) => mine(s) && s.t === 'line').length, 0);
export const stateOf = (doc) => ({ style: doc.tpl.car.style, kit: doc.tpl.car.kit, own: ownCount(doc) });

// ---------- small enough to keep and to send: only what differs from a fresh car ----------
const hex = /^#[0-9a-f]{6}$/i, r2 = (v) => Math.round(v * 100) / 100;
export function pack(doc, room = 40000) {
  const { job, style, kit } = doc.tpl.car, fresh = makeCar(job, style, kit), by = new Map(fresh.planes.map((p) => [p.k, p])), c = [], o = []; let size = 0;
  for (const p of doc.planes) { const f = by.get(p.k); if (!f) continue; p.strokes.filter((s) => !mine(s)).forEach((s, i) => { if (f.strokes[i] && f.strokes[i].c !== s.c) c.push([p.k, i, s.c]); });
    for (const s of p.strokes) if (mine(s) && (s.t === 'line' || s.t === 'fill')) { const q = [p.k, s.t === 'fill' ? 1 : 0, s.c, s.o ?? 100, r3(s.p[0][2] || 0.03), s.p.flatMap(([x, y]) => [r2(x), r2(y)])]; size += q[5].length * 6 + 30; if (size > room) break; o.push(q); } }
  return { job, style, kit, c, o };
}
// what comes in may be old, broken or made by hand: only what is understood is drawn
export function unpack(raw) {
  if (!raw || typeof raw !== 'object') return null; const doc = makeCar(typeof raw.job === 'string' ? raw.job.slice(0, 12) : '', cleanStyle(raw.style), raw.kit), by = new Map(doc.planes.map((p) => [p.k, p])); let n = 0;
  if (Array.isArray(raw.c)) for (const q of raw.c.slice(0, 4000)) { const s = Array.isArray(q) && by.get(q[0])?.strokes[q[1]]; if (s && hex.test(q[2])) s.c = q[2]; }
  if (Array.isArray(raw.o)) for (const q of raw.o.slice(0, 600)) { const p = Array.isArray(q) && by.get(q[0]); if (!p || !hex.test(q[2]) || !Array.isArray(q[5]) || q[5].length < 2 || q[5].length > 2400 || !q[5].every((v) => Number.isFinite(v) && Math.abs(v) < 20) || (n += q[5].length) > 24000) continue; const w = Math.min(0.6, Math.max(0.005, +q[4] || 0.03)), pts = []; for (let i = 0; i + 1 < q[5].length; i += 2) pts.push([q[5][i], q[5][i + 1], w]); if (q[1] && pts.length < 3) continue; p.strokes.push({ t: q[1] ? 'fill' : 'line', c: q[2], o: Math.min(100, Math.max(5, +q[3] || 100)), p: pts }); }
  return doc;
}
