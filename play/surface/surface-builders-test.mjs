// node surface-builders-test.mjs
import assert from 'node:assert/strict';
import { wireLines, poleLines, railLines, resample } from './surface-builders.mjs';

const w = 0.02;
const wires = wireLines([[0, 3, w], [1, 3.1, w], [6, 3, w]], w);
assert.equal(wires.length, 3, 'three cables');
for (const c of wires) { assert.deepEqual(c[0].slice(0, 1), [0]); assert.ok(Math.abs(c[c.length - 1][0] - 6) < 1e-9, 'ends at the second pole'); }
const mid = wires[0][14][1]; assert.ok(mid < 3 - 0.3, 'top cable sags in the middle: ' + mid);
assert.ok(wires[2][14][1] < wires[0][14][1], 'lower cables hang lower');

const pole = poleLines([[0, 0, w], [0, 5, w]], w);
assert.ok(pole.length >= 8, 'pole, arms, insulators, box: ' + pole.length);
assert.ok(pole[0][0][2] > pole[0][8][2], 'pole tapers toward the top');
const arm = pole[1]; assert.ok(Math.abs(arm[0][1] - 4.5) < 1e-9 && Math.abs(Math.abs(arm[0][0]) - 1) < 1e-9 && Math.abs(arm[0][0] + arm[1][0]) < 1e-9, 'upper arm across the pole at 90%, same length each side');

const rail = railLines([[0, 0, w], [4, 0, w]], w, 1);
const posts = rail.slice(2);
assert.equal(rail[0][0][1], 1, 'top rail at railing height');
assert.ok(posts.length >= 9 && posts.length <= 12, 'posts at even steps: ' + posts.length);
const xs = posts.map((q) => q[0][0]); for (let i = 1; i < xs.length - 1; i++) assert.ok(Math.abs(xs[i] - xs[i - 1] - 0.42) < 0.06, 'even spacing');
assert.equal(resample([[0, 0], [1, 0]], 0.25).length, 5);
assert.deepEqual(wireLines([[1, 1, w], [1, 1, w]], w), [], 'a tap makes nothing');
console.log('Surface street brush checks passed · wires', wires.length, '· pole parts', pole.length, '· railing posts', posts.length);
