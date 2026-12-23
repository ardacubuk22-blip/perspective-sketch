import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
import { makeMap, makeFollow, stroll, TOWN } from './surface-city-walk.mjs';
const b = new Uint8Array(gunzipSync(readFileSync(new URL('city3d/walk.gz', import.meta.url)))); assert.equal(b.length, TOWN.w * TOWN.h);
const m = makeMap(b), ok = (p, ax, az) => { let x = ax, z = az; for (const q of p) { const d = Math.hypot(q.x - x, q.z - z), n = Math.ceil(d / 0.3); for (let i = 1; i <= n; i++) assert.ok(m.open(x + (q.x - x) * i / n, z + (q.z - z) * i / n), 'through a wall at ' + [x, z, q.x, q.z]); x = q.x; z = q.z; } return [x, z]; };
assert.ok(m.open(0, 0)); assert.ok(!m.open(0, -36), 'inside a house is closed');
assert.equal(m.path(0, 0, 20, 2).length, 1);
let worst = 0; for (const [x, z] of [[0, -48], [0, 48], [-88, 90], [84, -60], [-30, 72], [60, 68], [90, 0], [-94, 7]]) { const t = performance.now(), p = m.path(0, 0, x, z); worst = Math.max(worst, performance.now() - t); assert.ok(p.length, 'no way to ' + [x, z]); const e = ok(p, 0, 0); assert.ok(Math.hypot(e[0] - x, e[1] - z) < 3, 'ends near ' + [x, z] + ' got ' + e); }
const h = m.path(0, 0, 0, -36); ok(h, 0, 0); assert.ok(h.length, 'a tap on a house walks to its wall');
assert.ok(m.reach(0, 1.75, -46, 14, 0, 1.33) < 8, 'a house behind the walker pulls the eye in'); assert.equal(m.reach(0, 1.75, 0, 13, Math.PI / 2, 1.33), 13);

// walking: gentle start and stop, no jumps, never through a wall, always arrives
let far = 0; for (const [ax, az, x, z] of [[0, 0, 40, 2], [0, 0, 0, -48], [0, 0, -88, 90], [60, 5, -77, -44], [-40, -43, 30, 52], [10, 0, 12, 1]]) {
  const o = { x: ax, z: az, h: 2, way: m.path(ax, az, x, z) }, end = o.way[o.way.length - 1]; let v = 0, h = o.h, n = 0;
  for (; n < 60 * 120 && (o.way.length || o.v > 0); n++) { const px = o.x, pz = o.z, dt = n % 7 ? 1 / 60 : 1 / 25; stroll(o, dt, m); assert.ok(m.open(o.x, o.z) || Math.hypot(o.x - end.x, o.z - end.z) < 0.5, 'in a wall ' + [o.x, o.z]); assert.ok(Math.hypot(o.x - px, o.z - pz) <= 4.05 * dt + 0.031); assert.ok(o.v - v < 2.5 * dt, 'sudden start'); assert.ok(Math.abs(Math.atan2(Math.sin(o.h - h), Math.cos(o.h - h))) <= 4.3 * dt, 'spun round'); v = o.v; h = o.h; }
  assert.ok(Math.hypot(o.x - end.x, o.z - end.z) < 0.1, 'did not arrive ' + [x, z, o.x, o.z]); far = Math.max(far, n / 60);
}
{ const o = { x: 0, z: -28, h: Math.PI, way: [] }; for (let i = 0; i < 300; i++) { stroll(o, 1 / 60, m, { drive: { h: Math.PI + 0.5, v: 3 } }); assert.ok(m.open(o.x, o.z), 'joystick through a wall'); } assert.ok(o.x < -3, 'slides along the wall'); }
// the camera in its three views
const mk = () => { const cam = { target: { x: -30, y: 3, z: -7 }, r: 170, theta: 1.4, phi: 1.36 }; let fingers = 0; const f = makeFollow({ cam, carry(x, y, z) { cam.target.x += x; cam.target.y += y; cam.target.z += z; }, apply() { if (cam.eyes) { const s = Math.sin(cam.phi) * 5; cam.target.x = cam.eyes.x - s * Math.sin(cam.theta); cam.target.y = cam.eyes.y - 5 * Math.cos(cam.phi); cam.target.z = cam.eyes.z - s * Math.cos(cam.theta); } }, touching: () => fingers, map: () => m, tall: () => true, calm: false }); return { cam, f }; };
const eye = (c) => [c.target.x + c.r * Math.sin(c.phi) * Math.sin(c.theta), c.target.y + c.r * Math.cos(c.phi), c.target.z + c.r * Math.sin(c.phi) * Math.cos(c.theta)], ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
{ const { cam, f } = mk(), o = { x: 60, z: 0, h: -Math.PI / 2, way: m.path(60, 0, -70, 0) }; f.start(); let pe = eye(cam), pv = null, worst = 0;
  const run = (sec, check) => { for (let i = 0; i < sec * 60; i++) { stroll(o, 1 / 60, m, { pace: 1.75, hurry: 1.75 }); f.step({ x: o.x, z: o.z, aim: o.aim, v: o.v, moving: o.moving, bob: 0 }, 1 / 60); const e = eye(cam), v = e.map((q, k) => (q - pe[k]) * 60); if (pv && check) worst = Math.max(worst, Math.hypot(...v.map((q, k) => q - pv[k])) * 60); pe = e; pv = v; } };
  run(6); assert.ok(pe[0] - o.x > 6 && Math.abs(ang(cam.theta - Math.PI / 2)) < 0.05, 'behind'); f.set('front'); run(6); assert.ok(o.x - pe[0] > 5 && Math.abs(ang(cam.theta + Math.PI / 2)) < 0.05, 'in front ' + (o.x - pe[0]));
  f.set('eyes'); run(5); assert.ok(Math.hypot(pe[0] - o.x, pe[2] - o.z) < 0.2 && Math.abs(pe[1] - 1.69) < 0.03, 'in the head ' + pe); assert.ok(cam.eyes && cam.look === -1); worst = 0; run(3, true); assert.ok(worst < 0.5, 'shakes while walking: ' + worst);
  cam.theta += 0.6; const kept = cam.theta; run(2); assert.equal(cam.theta, kept, 'a look to the side is kept'); f.set('behind'); run(6); assert.ok(pe[0] - o.x > 6 && !cam.eyes); 
  run(80); assert.equal(f.on, false, 'comes to rest'); }
console.log('city walk: all checks passed, slowest way ' + worst.toFixed(1) + ' ms, longest walk ' + far.toFixed(0) + ' s');
