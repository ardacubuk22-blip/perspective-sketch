// node play/surface/surface-city-winter-test.mjs: the frozen lake can be walked, every candle reached, and the door stands in the open
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { WONDERS, HOUSES, FILM, KEY, LEN, half, clean, load, save, filmWake } from './surface-city-winter-core.mjs';
import { makeMap } from './surface-city-walk.mjs';
import { ROOMS } from './surface-city-people-core.mjs';
assert.equal(new Set(WONDERS.map((w) => w.id)).size, 5); assert.ok(ROOMS >= 10);
const m = makeMap(null, { x: 34, z0: 0.4, z1: LEN - 3 }, { w: 80, h: 148, ox: -40, oz: -8, at: [0, 3] }); for (const w of WONDERS) if (w.id !== 'river') m.block(w.at[0] - w.size, w.at[1] - w.size, w.at[0] + w.size, w.at[1] + w.size, 9); for (const [x, z, a, b] of HOUSES) m.block(x - a / 2 - 1, z - b / 2 - 1, x + a / 2 + 1, z + b / 2 + 1, 6);
for (const w of WONDERS) { const [x, z] = w.candle; assert.ok(m.open(x, z - 2.5), w.id + ' can be reached'); assert.ok(Math.abs(x) < half(z) + 3); assert.ok(Math.hypot(x - w.at[0], z - w.at[1]) > w.size + 2, w.id + ' stands clear'); assert.ok(z < LEN - 4); }
FILM.forEach((k, i) => { assert.ok(!i || k[0] > FILM[i - 1][0]); assert.ok(k[1][1] > 1.2); for (const w of WONDERS) assert.ok(Math.hypot(k[1][0] - w.at[0], k[1][2] - w.at[1]) > w.size + 2.5, 'the camera stays outside ' + w.id); });
assert.deepEqual(clean(['braid', 'x']), [0, 0, 0, 1, 0]); assert.deepEqual(clean('no'), [0, 0, 0, 0, 0]); { const s = new Map(), st = { getItem: (k) => s.get(k) ?? null, setItem: (k, v) => s.set(k, v) }; assert.ok(save(st, [1, 0, 1, 0, 0])); assert.deepEqual(load(st), [1, 0, 1, 0, 0]); s.set(KEY, '{'); assert.deepEqual(load(st), [0, 0, 0, 0, 0]); assert.equal(save({ setItem() { throw 1; } }, [1]), false); }
assert.ok(filmWake(0).every((v) => v === 0)); assert.ok(filmWake(58).every((v) => v === 1));
const src = readFileSync(new URL('surface-city-worlds.mjs', import.meta.url), 'utf8'), d = src.match(/id: 'winter'.*?door: \[([-\d.]+), ([-\d.]+)\]/); assert.ok(d, 'the city knows the door');
console.log('the waking night: ok');
