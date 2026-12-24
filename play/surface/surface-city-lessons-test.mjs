// node play/surface/surface-city-lessons-test.mjs — lessons reach the city with their address intact
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { arrival, isKid, started } from './surface-city-lessons.mjs';
const store = (o) => ({ getItem: (k) => (k in o ? o[k] : null) });
assert.deepEqual(arrival('?city=1'), { open: false, lesson: -1, exhibit: null });
assert.equal(arrival('?city=1&view=city&lesson=op.horizon&lessonKey=road').lesson, 1);
assert.equal(arrival('?city=1&lesson=op.horizon').lesson, 0);
assert.deepEqual(arrival('?view=city&exhibit=volume', '#gallery'), { open: true, lesson: 2, exhibit: 'volume' });
assert.equal(arrival('?lessonKey=<x>&lesson=zzz').lesson, -1);
assert.equal(isKid(store({}), store({ 'ps-proto-v1': '{"mode":"kids"}' })), true);
assert.equal(isKid(store({}), store({ 'ps-proto-v1': 'broken' })), false);
assert.equal(started(store({}), false), false);
assert.equal(started(store({ 'ps.preview.op.horizon.draft.v1': '{"phase":2}' }), false), true);
assert.equal(started(store({ 'ps.preview.op.road': '{"n":3}' }), false), true);
assert.equal(started(store({ 'ps.preview.op.road': '{"done":true}' }), true), false);
// the old addresses keep their query and hash on the way to the city
for (const f of ['../../world/index.html', '../../city/index.html']) { const s = fs.readFileSync(new URL(f, import.meta.url), 'utf8'); assert.ok(s.includes('location.search') && s.includes('location.hash'), f); }
console.log('city lessons: ok');
