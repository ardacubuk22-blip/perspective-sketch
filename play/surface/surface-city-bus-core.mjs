// The city bus: its road, its stops and how it drives. No screen here, so it can be tested.
export const STOPS = [
  { id: 'avenue', name: 'Artist Avenue', note: 'Plots, cafés and the old town', x: 62, z: 0, curb: [62, 6.4] },
  { id: 'gallery', name: 'Vanishing Point Gallery', note: 'Paintings by the artists of the city', x: -62, z: 0, curb: [-62, 6.4] },
  { id: 'riverside', name: 'Riverside', note: 'The old bridge', x: 84, z: 116, curb: [89.4, 116] },
  { id: 'vangogh', name: 'Van Gogh Museum', museum: 1, x: -66, z: 212, curb: [-66, 206.6] },
  { id: 'davinci', name: 'Leonardo da Vinci Museum', museum: 2, x: -22, z: 212, curb: [-22, 206.6] },
  { id: 'vermeer', name: 'Vermeer Museum', museum: 3, x: 22, z: 212, curb: [22, 206.6] },
  { id: 'monet', name: 'Monet Museum', museum: 4, x: 66, z: 212, curb: [66, 206.6] },
  { id: 'shadows', name: 'The City of Long Shadows', note: 'An evening where nothing has its true size', world: 8, direct: true, img: 'gate-shadows.webp', x: 0, z: 212, curb: [0, 217.4] },
  { id: 'brushes', name: 'The Two Brushes', note: 'A courtyard, a duel with paint', world: 9, direct: true, img: 'gate-courtyard.webp', x: 84, z: 28, curb: [89.4, 28] },
  { id: 'winter', name: 'The Waking Night', note: 'A frozen lake under a red sky', world: 10, direct: true, img: 'gate-winter.webp', x: 84, z: 8, curb: [89.4, 8] },
  { id: 'skies', name: 'The Bridge of Two Skies', note: 'Paint six canvases and wake the sun', world: 11, direct: true, img: 'gate-skies.webp', x: 84, z: 104, curb: [89.4, 104] },
  { id: 'dream', name: 'The Upside-Down City', note: 'Your town hangs from the sky', world: 5, x: 84, z: 204, curb: [88, 205] },
  { id: 'starry', name: 'Inside The Starry Night', note: 'The wheat field and the village', world: 6, x: -84, z: 204, curb: [-88, 205] },
];
// a round trip: the avenue, both bridges and the museum street, with rounded corners
const C = [[-84, 0], [84, 0], [84, 212], [-84, 212]], RAD = 8, PTS = [];
for (let i = 0; i < 4; i++) {
  const a = C[(i + 3) % 4], b = C[i], c = C[(i + 1) % 4], u = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], v = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])], o = [b[0] - u[0] * RAD + v[0] * RAD, b[1] - u[1] * RAD + v[1] * RAD];
  for (let k = 0; k <= 12; k++) { const t = k / 12 * Math.PI / 2; PTS.push([o[0] - v[0] * RAD * Math.cos(t) + u[0] * RAD * Math.sin(t), o[1] - v[1] * RAD * Math.cos(t) + u[1] * RAD * Math.sin(t)]); }
  const e = [c[0] - v[0] * RAD, c[1] - v[1] * RAD], s = [b[0] + v[0] * RAD, b[1] + v[1] * RAD], n = Math.round(Math.hypot(e[0] - s[0], e[1] - s[1]) / 2); for (let k = 1; k < n; k++) PTS.push([s[0] + (e[0] - s[0]) * k / n, s[1] + (e[1] - s[1]) * k / n]);
}
const AT = [0]; for (let i = 1; i <= PTS.length; i++) { const a = PTS[i - 1], b = PTS[i % PTS.length]; AT.push(AT[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
export const LENGTH = AT[PTS.length], wrap = (s) => ((s % LENGTH) + LENGTH) % LENGTH;
export function point(s) { s = wrap(s); let a = 0, b = PTS.length; while (b - a > 1) { const m = (a + b) >> 1; if (AT[m] <= s) a = m; else b = m; } const p = PTS[a], q = PTS[(a + 1) % PTS.length], k = (s - AT[a]) / (AT[a + 1] - AT[a] || 1); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }
// where on the road is nearest to a place
export function nearest(x, z) { let best = 0, bd = 1e9; for (let s = 0; s < LENGTH; s += 1) { const p = point(s), d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = s; } } return { s: best, d: bd }; }
export const between = (a, b) => { const f = wrap(b - a); return f <= LENGTH / 2 ? { dir: 1, len: f } : { dir: -1, len: LENGTH - f }; };
// where to wait: a stop close by, or simply the side of the road nearest to you
export function pickup(x, z, stops = STOPS) {
  let best = null, bd = 34; for (const q of stops) { const d = Math.hypot(q.curb[0] - x, q.curb[1] - z); if (d < bd) { bd = d; best = q; } } if (best) return { s: nearest(best.x, best.z).s, curb: best.curb, stop: best.id };
  const n = nearest(x, z), p = point(n.s), d = Math.hypot(x - p[0], z - p[1]) || 1; let u = [(x - p[0]) / d, (z - p[1]) / d]; if (d < 1) { const a = point(n.s + 1); u = [-(a[1] - p[1]), a[0] - p[0]]; } return { s: n.s, curb: [p[0] + u[0] * 5.6, p[1] + u[1] * 5.6], stop: null };
}
export const BODY = { w: 1.175, l: 4.3 }; // half the width and half the length of the bus
const local = (t, x, z) => { const s = Math.sin(t.h), c = Math.cos(t.h), dx = x - t.x, dz = z - t.z; return [dx * c - dz * s, dx * s + dz * c]; }, world = (t, a, b) => { const s = Math.sin(t.h), c = Math.cos(t.h); return [t.x + a * c + b * s, t.z - a * s + b * c]; };
// the door on your side of the bus, a step away from it
export function door(t, x, z) { const [a] = local(t, x, z); return world(t, (a < 0 ? -1 : 1) * (BODY.w + 0.75), -0.97); }
// nobody walks through the bus: the nearest place beside it, or null when there is nothing in the way
export function aside(t, x, z, gap = 0.42) { const [a, b] = local(t, x, z), w = BODY.w + gap, l = BODY.l + gap; if (Math.abs(a) >= w || Math.abs(b) >= l) return null; return w - Math.abs(a) <= l - Math.abs(b) ? world(t, a < 0 ? -w : w, b) : world(t, a, b < 0 ? -l : l); }
// the two corners to walk by, when the way on lies at the other side of the bus
export function around(t, x, z, tx, tz) { const [a, b] = local(t, x, z), [u, v] = local(t, tx, tz), w = BODY.w + 0.8, l = BODY.l + 0.8, s = a < 0 ? -1 : 1; if (Math.sign(u) === s && Math.abs(u) > BODY.w) return []; const e = Math.abs(l - b) + Math.abs(l - v) < Math.abs(-l - b) + Math.abs(-l - v) ? l : -l; return [world(t, s * w, e), world(t, -s * w, e)]; }
// one trip: the bus comes, waits for you, drives, lets you off and leaves
export function makeTrip(from, to) {
  const { dir, len } = between(from, to), lead = 46;
  return { phase: 'come', dir, s: from - dir * lead, v: 13, from, to, len, left: lead, wait: 0, done: 0,
    step(dt, aboard) {
      const drive = (max) => { const want = Math.min(max, Math.sqrt(2 * 3 * Math.max(0, this.left)) + 0.15); this.v += Math.max(-7 * dt, Math.min(5 * dt, want - this.v)); const d = Math.min(this.left, Math.max(0, this.v) * dt); this.s += this.dir * d; this.left -= d; if (this.left < 0.02) { this.v = 0; return true; } return false; };
      if (this.phase === 'come') { if (drive(15)) this.phase = 'board'; }
      else if (this.phase === 'board') { if (aboard) { this.wait += dt; if (this.wait > 0.5) { this.phase = 'ride'; this.left = this.len; this.wait = 0; } } }
      else if (this.phase === 'ride') { if (drive(24)) { this.phase = 'off'; this.wait = 0; } }
      else if (this.phase === 'off') { this.wait += dt; if (this.wait > 0.9) { this.phase = 'leave'; this.left = 70; } }
      else if (this.phase === 'leave') { if (drive(11) || this.left < 8) this.phase = 'gone'; }
      const p = point(this.s), q = point(this.s + this.dir * 1.5), r = point(this.s - this.dir * 1.5); this.x = p[0]; this.z = p[1]; this.h = Math.atan2(q[0] - r[0], q[1] - r[1]); return this;
    },
    skip() { if (this.phase === 'ride' && this.left > 14) { this.s += this.dir * (this.left - 14); this.left = 14; this.v = 7; } } };
}
