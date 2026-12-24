// node play/surface/surface-city-game-test.mjs
import assert from 'node:assert/strict';
import { goal } from './surface-city-game.mjs';
const n = (k) => [0, 1, 2, 3, 4].map((i) => i < k);
assert.equal(goal({ lessons: n(0) }).main.key, 'horizon');
assert.equal(goal({ lessons: n(1) }).main.key, 'road');
assert.equal(goal({ lessons: n(2) }).main.act, 'draw'); assert.equal(goal({ lessons: n(2) }).other.key, 'volume');
assert.equal(goal({ lessons: n(2), commission: true, hung: false }).main.act, 'atelier');
assert.equal(goal({ lessons: n(2), commission: true, hung: true }).main.key, 'volume');
assert.equal(goal({ lessons: n(5), commission: true, hung: true }), null);
console.log('mira goals: ok');

assert.equal(goal({ lessons:n(2), commissionBlocked:true }).main.key,'volume');
assert.equal(goal({ lessons:n(2), commission:true, roomBlocked:true }).main.key,'volume');
assert.equal(goal({ lessons:n(5), commissionBlocked:true }),null);
console.log('mira recovery route: ok');

assert.equal(goal({lessons:n(2),active:'corner'}).main.act,'missions');
assert.equal(goal({lessons:n(5),active:'river'}).main.act,'missions');
assert.equal(goal({lessons:n(2),active:'corner',commissionBlocked:true}).main.key,'volume');
console.log('Mira resumes the active commission without replacing it');
