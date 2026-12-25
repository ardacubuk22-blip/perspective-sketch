// node play/surface/surface-city-skies-test.mjs: the bridge can be walked from end to end, every canvas reached, and the door stands in the open
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { WONDERS, FILM, KEY, LEN, half, clean, load, save, filmWake } from './surface-city-skies-core.mjs';
import { makeMap } from './surface-city-walk.mjs';
import { ROOMS } from './surface-city-people-core.mjs';
import { STOPS } from './surface-city-bus-core.mjs';
assert.equal(new Set(WONDERS.map((w) => w.id)).size, 6); assert.ok(ROOMS >= 11);
const m = makeMap(null, { x: 34, z0: 0.4, z1: LEN - 2.6 }, { w: 80, h: 148, ox: -40, oz: -8, at: [0, 3] }); for (let z = 0; z < LEN; z++) for (const e of [-1, 1]) { const a = half(z + 0.5) + 0.3; m.block(e < 0 ? -39 : a, z + 0.1, e < 0 ? -a : 39, z + 0.9, 0.2); } m.block(3.1, 84.8, 3.6, 85.4, 1.4); m.block(-3.8, 126.4, -3.1, 127.6, 0.8);
for (let z = 1; z < LEN - 3; z++) assert.ok(m.open(0, z), 'a hole in the bridge at ' + z); assert.ok(!m.open(4.5, 30) && !m.open(-4.5, 110), 'nobody walks on the water'); assert.ok(m.path(0, 4, 0, 128).length);
for (const w of WONDERS) { const n = m.nearest(...w.at); assert.ok(n && Math.hypot(n.x - w.at[0], n.z - w.at[1]) < 2, w.id + ' can be reached'); }
FILM.forEach((k, i) => { assert.ok(!i || k[0] > FILM[i - 1][0]); assert.ok(k[1][1] > 1.2); assert.ok(Math.abs(k[1][0]) < half(k[1][2]) + 0.3, 'the camera stays over the bridge'); });
assert.deepEqual(clean(['pear', 'x']), [0, 0, 0, 1, 0, 0]); assert.deepEqual(clean('no'), [0, 0, 0, 0, 0, 0]); { const s = new Map(), st = { getItem: (k) => s.get(k) ?? null, setItem: (k, v) => s.set(k, v) }; assert.ok(save(st, [1, 0, 1, 0, 0, 1])); assert.deepEqual(load(st), [1, 0, 1, 0, 0, 1]); s.set(KEY, '{'); assert.deepEqual(load(st), [0, 0, 0, 0, 0, 0]); assert.equal(save({ setItem() { throw 1; } }, [1]), false); }
assert.ok(filmWake(0).every((v) => v === 0)); assert.ok(filmWake(68).every((v) => v === 1));
const town = makeMap(new Uint8Array(gunzipSync(readFileSync(new URL('city3d/walk.gz', import.meta.url))))), src = readFileSync(new URL('surface-city-worlds.mjs', import.meta.url), 'utf8'), d = src.match(/id: 'skies'.*?door: \[([-\d.]+), ([-\d.]+)\]/); assert.ok(d, 'the city knows the door'); assert.ok(town.open(93.2, +d[2]) && town.path(62, 6, 93.2, +d[2]).length, 'you can walk up to the door'); assert.ok(STOPS.find((s) => s.id === 'skies' && s.world === 11));
console.log('the bridge of two skies: ok');
