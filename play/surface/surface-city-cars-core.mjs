// The painted cars on the road: their round, the place at the kerb and when they give way. No screen here, so it can be tested.
const X = 84.6, Z0 = 2.4, Z1 = 47.6, RAD = 7, PTS = []; // east on the avenue, down, back on the south street, up; clear of the vans that belong to the town
{ const C = [[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]];
  for (let i = 0; i < 4; i++) { const a = C[(i + 3) % 4], b = C[i], c = C[(i + 1) % 4], u = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], v = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])], o = [b[0] + (v[0] - u[0]) * RAD, b[1] + (v[1] - u[1]) * RAD];
    for (let k = 0; k <= 10; k++) { const t = k / 10 * Math.PI / 2, s = Math.sin(t), q = Math.cos(t); PTS.push([o[0] - v[0] * RAD * q + u[0] * RAD * s, o[1] - v[1] * RAD * q + u[1] * RAD * s]); } } }
const AT = [0]; for (let i = 1; i <= PTS.length; i++) { const a = PTS[i - 1], b = PTS[i % PTS.length]; AT.push(AT[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
export const LENGTH = AT[PTS.length], wrap = (s) => ((s % LENGTH) + LENGTH) % LENGTH, KERB = { x: 4, z: 3.0 }, BODY = { w: 0.98, l: 2.4 };
// a place on the round and the way the road runs there (dx, dz)
export function point(s) { s = wrap(s); let a = 0, b = PTS.length; while (b - a > 1) { const m = (a + b) >> 1; if (AT[m] <= s) a = m; else b = m; } const p = PTS[a], q = PTS[(a + 1) % PTS.length], l = AT[a + 1] - AT[a] || 1, k = (s - AT[a]) / l; return { x: p[0] + (q[0] - p[0]) * k, z: p[1] + (q[1] - p[1]) * k, dx: (q[0] - p[0]) / l, dz: (q[1] - p[1]) / l }; }
export const S0 = (() => { let best = 0, d = 1e9; for (let s = 0; s < LENGTH; s += 0.05) { const p = point(s); const e = Math.hypot(p.x - KERB.x, p.z - Z0); if (e < d) { d = e; best = s; } } return best; })(); // the kerb, measured along the round
export const ahead = (a, b) => wrap(b - a);
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
// how far beside its lane a car drives: out to pass the car at the kerb (-), in to stop there (+)
export function beside(car, busy) { if (car.kerb) return 0.6 * car.kerb; const v = ahead(S0 - 56 - 22, car.s) - 22, van = -3.75 * smooth((v + 14.5) / 9) * smooth((14.5 - v) / 9); if (van || !busy) return van; const d = ahead(S0 - 22, car.s) - 22; return -2.0 * smooth((d + 15) / 8) * smooth((15 - d) / 8); }
export function pose(car, busy) { const p = point(car.s), q = point(car.s + 1.2), r = point(car.s - 1.2), o = beside(car, busy), a = beside({ ...car, s: wrap(car.s + 1.2) }, busy), h = Math.atan2(-(q.z - r.z + (car.kerb ? 0 : (a - o) * 2)), q.x - r.x); return { x: p.x - p.dz * o, z: p.z + p.dx * o, h }; }
// one step. things: {x, z, r} on the road; cars ahead keep their distance. Returns the metres driven.
export function drive(car, dt, things, cars, busy) {
  const p = pose(car, busy), dx = Math.cos(p.h), dz = -Math.sin(p.h), turn = Math.abs(point(car.s + 5).dx - point(car.s).dx) + Math.abs(point(car.s + 5).dz - point(car.s).dz); let want = turn > 0.2 ? 4.2 : 7, stop = 1e9;
  for (const t of things) { const a = (t.x - p.x) * dx + (t.z - p.z) * dz, b = Math.abs(-(t.x - p.x) * dz + (t.z - p.z) * dx); if (a > 0 && a < 11 && b < BODY.w + (t.r || 0.5)) stop = Math.min(stop, a - BODY.l - 1.2); }
  for (const c of cars) if (c !== car && c.state !== 'kerb') { const g = ahead(car.s, c.s); if (g < 14) stop = Math.min(stop, g - 6); }
  if (car.state === 'come') stop = Math.min(stop, ahead(car.s, S0) > LENGTH / 2 ? 0 : ahead(car.s, S0));
  want = Math.min(want, Math.sqrt(2 * 3.5 * Math.max(0, stop))); car.v += Math.max(-9 * dt, Math.min(2.6 * dt, want - car.v)); if (car.v < 0.02 && want < 0.05) car.v = 0; const d = Math.min(car.v * dt, Math.max(0, stop)); car.s = wrap(car.s + d); car.held = stop < 0.4 ? (car.held || 0) + dt : 0;
  if (car.state === 'come') { car.kerb = smooth(1 - ahead(car.s, S0) / 14); if (ahead(car.s, S0) < 0.06 || ahead(car.s, S0) > LENGTH - 1) { car.s = S0; car.v = 0; car.kerb = 1; car.state = 'kerb'; } } else if (car.kerb) { car.kerb = Math.max(0, car.kerb - d / 9); }
  return d;
}
// nobody stands inside a car: the nearest place beside it, or null
export function aside(p, x, z, gap = 0.4) { const c = Math.cos(p.h), s = -Math.sin(p.h), a = (x - p.x) * c + (z - p.z) * s, b = -(x - p.x) * s + (z - p.z) * c, l = BODY.l + gap, w = BODY.w + gap; if (Math.abs(a) >= l || Math.abs(b) >= w) return null; const [u, v] = w - Math.abs(b) <= l - Math.abs(a) ? [a, b < 0 ? -w : w] : [a < 0 ? -l : l, b]; return [p.x + u * c - v * s, p.z + u * s + v * c]; }
