import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { levels, createPace, createPlacer } from './surface-city-pace.mjs';
// a laptop never gets fewer than 0.8 dots per point; a phone keeps the light picture it had
for (const r of [1, 1.25, 1.5, 2, 2.5, 3]) { const l = levels(r); assert(l.every((x) => x.d >= Math.min(r, 0.8) && x.d <= 2)); for (let i = 1; i < l.length; i++) assert(l[i].d <= l[i - 1].d); }
assert.equal(levels(1)[1].d, 1); assert.equal(levels(2.5)[1].d, 1.375); assert.equal(levels(2.5).length, 2);
const run = (cost, secs, n = 3) => { const p = createPace(n); let t = 0; const seen = []; while (t < secs * 1000) { const ms = cost[p.level]; t += ms; p.frame(ms, t); seen.push(p.level); } return { p, seen }; };
assert.equal(run([16.7, 16.7, 16.7], 20).p.level, 0);                 // quick: always the finest
assert(run([50, 25, 18], 10).seen.slice(60).every((l) => l === 1));   // one step is enough
assert.equal(run([60, 40, 25], 10).p.level, 2);
{ const { seen } = run([33.4, 33.4, 33.4], 25); assert(seen.filter((l) => l === 0).length > seen.length * 0.8); } // capped at 30: detail is not given away for nothing
{ const p = createPace(2); for (let i = 0; i < 200; i++) p.frame(5000, i); assert.equal(p.level, 0); } // pauses do not count
// places are the same as three.js works out, hidden strokes included once they show
{ const make = () => { const s = new THREE.Scene(), g = new THREE.Group(), h = new THREE.Group(), a = new THREE.Mesh(), b = new THREE.Mesh(); g.add(h); h.add(a, b); s.add(g); b.visible = false; b.position.x = 2; return { s, g, h, a, b }; };
  const A = make(), B = make(), place = createPlacer(THREE), same = (k) => assert.deepEqual(A[k].matrixWorld.elements, B[k].matrixWorld.elements, k);
  const both = (f) => { f(A); f(B); place(A.s); B.s.updateMatrixWorld(); };
  both(() => {}); for (const k of 'sghab') if (k !== 'b') same(k);
  both((x) => { x.g.position.set(3, 1, 0); x.h.rotation.y = 1; }); for (const k of 'sghab') same(k);
  both((x) => { x.b.position.x = 5; }); both((x) => { x.b.visible = true; }); for (const k of 'sghab') same(k);
  both((x) => { x.a.matrixAutoUpdate = false; x.g.scale.setScalar(2); }); for (const k of 'sghab') same(k); }
console.log('city pace: levels, controller and placing passed');
