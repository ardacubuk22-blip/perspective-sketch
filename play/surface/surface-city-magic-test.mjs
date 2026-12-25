// node play/surface/surface-city-magic-test.mjs: the magic brush grows by art, one step at a time
import assert from 'node:assert/strict';
import { STAGES, WAYS, counts, power, stageOf, progress, strength, clear, cleanCast, seen, mark, KEY } from './surface-city-magic-core.mjs';
import { DAILY, jobs } from './surface-city-daily-core.mjs';
const store = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
assert.deepEqual(counts(store()), { duel: 0, night: 0, skies: 0, lesson: 0, daily: 0, car: 0, commission: 0 }); assert.equal(stageOf(0), 1);
STAGES.forEach((s, i) => { assert.equal(stageOf(s.at), i + 1); if (i) { assert.equal(stageOf(s.at - 1), i); assert.ok(s.at > STAGES[i - 1].at); } });
assert.equal(power(counts(store({ 'ps-illusions-v1': '["film-9"]' }))), 10); assert.equal(power(counts(store({ 'ps-illusions-v1': '{' }))), 0);
const ids = jobs('2026-12-25').map((j) => j.thing), s = store({ [DAILY]: JSON.stringify({ v: 1, days: { '2026-12-25': ids }, paint: {} }), 'ps-city-living-v1': '{"done":["avenue"],"active":null}' }); assert.equal(counts(s).daily, 3); assert.equal(counts(s).commission, 1); assert.equal(power(counts(s)), 55); assert.equal(stageOf(55), 3);
assert.equal(power({ lesson: 500 }), 50, 'lessons alone do not wake everything'); assert.ok(WAYS.every((w) => w.each > 0));
assert.deepEqual([progress(35).k, progress(35).left, progress(999).next], [0, 35, null]);
for (let k = 0; k < 6; k++) for (let g = k + 1; g < 6; g++) { const a = strength(k, g), b = strength(k, g + 1); assert.ok(b.size > a.size && b.n >= a.n && a.n > 0); }
assert.equal(clear(() => true, 0, 0, 1).h, 1); { const c = clear((x, z) => z < 2, 0, 0, 0); assert.ok(c.L > 6 && Math.cos(c.h) < 0.6, 'turns away from a wall'); } assert.equal(clear(() => false, 0, 0, 0).L, 0);
const ok = { id: 'a', k: 1, s: 2, x: 1, z: 2, h: 0, l: 5, q: 3 }; assert.ok(cleanCast(ok)); for (const bad of [null, { ...ok, k: 2 }, { ...ok, s: 9 }, { ...ok, x: NaN }, { ...ok, x: 999 }, { ...ok, id: 1 }, { ...ok, l: 99 }, { ...ok, k: 0.5 }]) assert.equal(cleanCast(bad), null); assert.ok(cleanCast({ id: 'a', k: -1, s: 4 }));
{ const t = store(); assert.equal(seen(t).seen, 0); assert.ok(mark(t, { seen: 3, open: true })); assert.deepEqual(seen(t), { seen: 3, open: true }); assert.equal(seen(store({ [KEY]: 'x' })).seen, 0); assert.equal(mark({ setItem() { throw 1; } }, { seen: 1 }), false); }
console.log('magic brush: ok');
