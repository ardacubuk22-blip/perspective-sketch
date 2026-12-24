// node play/surface/surface-city-room-test.mjs
import assert from 'node:assert/strict';
import { balance, buy, hang, load, ROOM } from './surface-city-room-core.mjs';
const s = { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = v; } };
assert.equal(balance(s), 0); assert.equal(buy(s, 'frame'), 'short');
s.s['ps-city-living-v1'] = JSON.stringify({ done: ['avenue'] });
assert.equal(buy(s, 'frame'), 'ok'); assert.equal(buy(s, 'frame'), 'owned'); assert.equal(buy(s, 'plant'), 'ok'); assert.equal(balance(s), 10);
assert.equal(buy(s, 'desk'), 'short'); assert.equal(buy(s, 'x'), 'unknown'); assert.equal(balance(s), 10);
hang(s, 'a'); hang(s, 'b'); assert.deepEqual(load(s).hung, ['b'], 'one place without the gallery wall');
assert.equal(buy({ getItem: (k) => s.getItem(k), setItem() { throw 1; } }, 'paint'), 'short');
s.s[ROOM] = 'broken'; assert.equal(balance(s), 45); assert.equal(buy({ getItem: (k) => s.getItem(k), setItem() { throw 1; } }, 'frame'), 'unsaved');
console.log('atelier ledger: ok');
