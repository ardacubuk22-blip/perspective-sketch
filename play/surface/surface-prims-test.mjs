import { SHAPES, shapeDef, measure, primLocal, samplesU, samplesV, wrapNear, spinProfile, scalePrim } from './surface-prims.mjs';
const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } };
const mk = (id) => { const d = shapeDef(id, 3); const pl = { kind: 'prim', shape: id, n: d.n, prof: d.prof, strokes: [] }; const m = measure(pl); pl.ext = [0, m.P, 0, m.L]; return pl; };

for (const s of SHAPES) { const pl = mk(s.id), m = measure(pl); ok(m.L > 0 && m.P > 0, s.id + ' size'); }

// sphere: every point at radius 1.5
{ const pl = mk('sphere'), m = measure(pl);
  for (let i = 0; i < 200; i++) { const p = primLocal(pl, Math.random() * m.P, Math.random() * m.L); const r = Math.hypot(...p); ok(Math.abs(r - 1.5) < 0.01, 'sphere radius ' + r); }
  ok(Math.abs(m.P - 2 * Math.PI * 1.5) < 0.01, 'sphere perimeter'); }

// cube: every point on the surface of a 3x3x3 box, faces facing U and N, and the side is flat and true to scale
{ const pl = mk('cube'), m = measure(pl);
  ok(Math.abs(m.P - 12) < 1e-6, 'cube perimeter ' + m.P);
  for (let i = 0; i < 300; i++) { const p = primLocal(pl, Math.random() * m.P, Math.random() * m.L), mx = Math.max(...p.map(Math.abs)); ok(Math.abs(mx - 1.5) < 1e-6, 'cube surface ' + mx); }
  // a straight line on a side stays straight and keeps its length
  const v = m.L / 2, a = primLocal(pl, 0.5, v), b = primLocal(pl, 2.5, v);
  ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) < 1e-6, 'cube side true scale');
  const mid = primLocal(pl, 1.5, v); ok(Math.abs(mid[0] - (a[0] + b[0]) / 2) < 1e-9 && Math.abs(mid[2] - (a[2] + b[2]) / 2) < 1e-9, 'cube side flat'); }

// pyramid: apex at the top, square base
{ const pl = mk('pyramid'), m = measure(pl), top = primLocal(pl, 1, m.L); ok(Math.abs(top[1] - 1.5) < 1e-9 && Math.hypot(top[0], top[2]) < 1e-9, 'apex');
  const c = primLocal(pl, 0, 0.5 * Math.SQRT2 * 1.5 + 0.0); ok(Math.abs(c[1] + 1.5) < 1e-9, 'base'); }

// donut: every point at distance r from the centre ring
{ const pl = mk('donut'), m = measure(pl);
  for (let i = 0; i < 200; i++) { const p = primLocal(pl, Math.random() * m.P, Math.random() * m.L); const d = Math.hypot(Math.hypot(p[0], p[2]) - 1.08, p[1]); ok(Math.abs(d - 0.45) < 0.01, 'donut ' + d); } }

// periodic around, corners sampled exactly
{ const pl = mk('cube'), m = measure(pl), a = primLocal(pl, 1, 1), b = primLocal(pl, 1 + m.P, 1); ok(a.every((x, i) => Math.abs(x - b[i]) < 1e-9), 'periodic');
  const us = samplesU(pl); for (let k = 0; k <= 4; k++) ok(us.some((u) => Math.abs(u - k * 3) < 1e-9), 'corner u ' + k);
  const vs = samplesV(pl); ok(vs.some((v) => Math.abs(v - measure(pl).S[1]) < 1e-9), 'corner v');
  ok(Math.abs(wrapNear(pl, 0.2, 11.9) - 12.2) < 1e-9, 'wrap across seam'); }

// spin: a half-circle drawn beside the axis gives a ball; a ring away from it gives a donut
{ const half = []; for (let i = 0; i <= 50; i++) { const a = -Math.PI / 2 + Math.PI * i / 50; half.push([1.2 * Math.cos(a) + (i === 0 || i === 50 ? 0.02 : 0), 1.2 * Math.sin(a)]); }
  const p = spinProfile(half); ok(p && p[0][0] === 0 && p[p.length - 1][0] === 0, 'spin closes on axis');
  const ring = []; for (let i = 0; i <= 60; i++) { const a = Math.PI * 2 * i / 60; ring.push([-(2 + 0.5 * Math.cos(a)), 0.5 * Math.sin(a)]); }
  const q = spinProfile(ring); ok(q && Math.min(...q.map((x) => x[0])) > 1.4, 'spin left side mirrors'); ok(q[0][0] === q[q.length - 1][0] && q[0][1] === q[q.length - 1][1], 'ring closed');
  ok(spinProfile([[0, 0], [0.01, 0.01]]) === null, 'tiny stroke refused'); }

// scaling keeps drawings attached
{ const pl = mk('sphere'); pl.strokes.push({ t: 'line', p: [[1, 1, 0.05], [2, 2, 0.05]] }); const before = primLocal(pl, 2, 2);
  scalePrim(pl, 2); const after = primLocal(pl, pl.strokes[0].p[1][0], pl.strokes[0].p[1][1]);
  ok(after.every((x, i) => Math.abs(x - before[i] * 2) < 1e-6), 'scale keeps ink on the surface'); }

console.log('Surface primitive checks passed:', SHAPES.map((s) => s.id).join(', '));
