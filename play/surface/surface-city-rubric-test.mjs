// node play/surface/surface-city-rubric-test.mjs
import assert from 'node:assert/strict';
import { judge } from './surface-city-rubric.mjs';
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const W = 800, H = 600;
const line = (a, b, shake = 2) => ({ p: Array.from({ length: 30 }, (_, i) => [a[0] + (b[0] - a[0]) * i / 29 + (rnd() - .5) * shake, a[1] + (b[1] - a[1]) * i / 29 + (rnd() - .5) * shake]) });
const to = (from, v, t) => [from[0] + (v[0] - from[0]) * t, from[1] + (v[1] - from[1]) * t];
const V = [430, 260], horizon = line([40, 260], [760, 262]);
const road = [line([80, 580], to([80, 580], V, .8)), line([720, 580], to([720, 580], V, .8))];
assert.equal(judge('avenue', [horizon, ...road], W, H).ok, true, 'a street');
for (let i = 0; i < 40; i++) assert.equal(judge('avenue', [line([40, 260], [760, 260], 4), line([80, 580], to([80, 580], V, .7), 4), line([760, 90], to([760, 90], V, .6), 4)], W, H).ok, true, 'shaky hand ' + i);
assert.equal(judge('avenue', road, W, H).ok, false, 'no horizon');
assert.equal(judge('avenue', [horizon, road[0], line([720, 580], [700, 300])], W, H).ok, false, 'edges that do not meet on the horizon');
assert.equal(judge('avenue', [horizon, road[0], road[0]], W, H).ok, false, 'the same edge twice');
assert.equal(judge('avenue', [line([10, 10], [60, 80]), line([100, 90], [140, 200])], W, H).ok, false, 'two unrelated lines (the old rule passed these)');
let passed = 0;
for (let n = 0; n < 200; n++) { let x = 400, y = 300; const scribble = Array.from({ length: 4 }, () => ({ p: Array.from({ length: 120 }, () => [x = Math.max(0, Math.min(W, x + (rnd() - .5) * 90)), y = Math.max(0, Math.min(H, y + (rnd() - .5) * 90))]) })); if (judge('avenue', scribble, W, H).ok) passed++; }
assert.ok(passed === 0, 'scribbles passed: ' + passed);
const L = [-60, 250], R = [860, 250], h2 = line([20, 250], [780, 250]), up = line([400, 130], [400, 480]);
const box = [h2, up, ...[[400, 130], [400, 480]].flatMap((c) => [line(c, to(c, L, .4)), line(c, to(c, R, .4))])];
assert.equal(judge('corner', box, W, H).ok, true, 'a corner building');
assert.equal(judge('corner', box.filter((s) => s !== up), W, H).ok, false, 'no upright');
assert.equal(judge('corner', [horizon, up, ...road], W, H).ok, false, 'one point is not a corner');
assert.equal(judge('river', [line([0, 0], [9, 9])], W, H).ok, false);
assert.equal(judge('river', Array.from({ length: 6 }, (_, i) => line([20, 90 * i + 20], [600, 90 * i + 40])), W, H).ok, true);
console.log('commission rubric: ok');
