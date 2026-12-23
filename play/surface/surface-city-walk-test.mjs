import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
import { makeMap, makeFollow, N } from './surface-city-walk.mjs';
const b = new Uint8Array(gunzipSync(readFileSync(new URL('city3d/walk.gz', import.meta.url)))); assert.equal(b.length, N * N);
const m = makeMap(b), ok = (p, ax, az) => { let x = ax, z = az; for (const q of p) { const d = Math.hypot(q.x - x, q.z - z), n = Math.ceil(d / 0.3); for (let i = 1; i <= n; i++) assert.ok(m.open(x + (q.x - x) * i / n, z + (q.z - z) * i / n), 'through a wall at ' + [x, z, q.x, q.z]); x = q.x; z = q.z; } return [x, z]; };
assert.ok(m.open(0, 0)); assert.ok(!m.open(0, -36), 'inside a house is closed');
assert.equal(m.path(0, 0, 20, 2).length, 1);
let worst = 0; for (const [x, z] of [[0, -48], [0, 48], [-88, 90], [84, -60], [-30, 72], [60, 68], [90, 0], [-94, 7]]) { const t = performance.now(), p = m.path(0, 0, x, z); worst = Math.max(worst, performance.now() - t); assert.ok(p.length, 'no way to ' + [x, z]); const e = ok(p, 0, 0); assert.ok(Math.hypot(e[0] - x, e[1] - z) < 3, 'ends near ' + [x, z] + ' got ' + e); }
const h = m.path(0, 0, 0, -36); ok(h, 0, 0); assert.ok(h.length, 'a tap on a house walks to its wall');
assert.ok(m.reach(0, 1.75, -46, 14, 0, 1.33) < 8, 'a house behind the walker pulls the eye in'); assert.equal(m.reach(0, 1.75, 0, 13, Math.PI / 2, 1.33), 13);
// the view ends up behind the walker, on the person, and rests afterwards
const v = (x, y, z) => ({ x, y, z }), cam = { target: v(-30, 3, -7), r: 170, theta: 1.4, phi: 1.36 }; const carry = (x, y, z) => { cam.target.x += x; cam.target.y += y; cam.target.z += z; };
let fingers = 0; const f = makeFollow({ cam, carry, apply() {}, touching: () => fingers, map: () => m, tall: () => true, calm: false }); f.start();
const p = { x: 40, z: 0, moving: true, h: -Math.PI / 2, far: 50, dx: 0, dz: 0 }; let jump = 0, pt = cam.theta;
for (let i = 0; i < 520; i++) { const o = p.x; p.x = Math.max(-10, p.x - 6.5 / 60); p.far = p.x + 10; p.moving = p.far > 0; p.dx = p.x - o; f.step(p, 1 / 60); jump = Math.max(jump, Math.abs(cam.theta - pt)); pt = cam.theta; if (i === 300) { assert.ok(Math.hypot(cam.target.x - p.x, cam.target.z) < 0.4, 'keeps up'); assert.ok(Math.abs(cam.theta - Math.PI / 2) < 0.05, 'behind'); assert.ok(Math.abs(cam.r - 13) < 0.6, 'near ' + cam.r); } }
assert.ok(jump < 0.03); for (let i = 0; i < 400 && f.on; i++) { p.dx = 0; f.step(p, 1 / 60); } assert.equal(f.on, false, 'comes to rest');
// a turn by hand is kept during the walk
f.start(); p.moving = true; p.far = 30; p.h = Math.PI / 2; f.step(p, 1 / 60); cam.theta += 0.5; const kept = cam.theta; for (let i = 0; i < 60; i++) f.step(p, 1 / 60); assert.equal(cam.theta, kept);
console.log('city walk: all checks passed, slowest way ' + worst.toFixed(1) + ' ms');
