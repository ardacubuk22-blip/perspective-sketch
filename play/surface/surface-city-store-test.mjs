// node play/surface/surface-city-store-test.mjs — upgrading the sketchbook loses nothing
import assert from 'node:assert/strict';
import { makeBook, LEGACY } from './surface-city-store.mjs';
const png = 'data:image/png;base64,AAAA', entry = (i) => ({ id: 'e' + i, image: png, date: i });
const local = () => ({ s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = String(v); } });
const memory = () => { const m = new Map(); return { all: async () => [...m.values()], put: async (x) => m.set(x.id, x), del: async (id) => m.delete(id) }; };
const broken = { all: async () => { throw 1; }, put: async () => { throw 1; }, del: async () => { throw 1; } };
const l = local(), old = JSON.stringify(Array.from({ length: 8 }, (_, i) => entry(i))); l.s[LEGACY] = old;
const db = memory(), book = makeBook(l, db);
assert.equal((await book.list()).length, 8); assert.equal((await book.list()).length, 8, 'copied once');
assert.equal(await book.add({ ...entry(20), strokes: [] }), true, 'a full old book is no longer a wall');
assert.equal((await book.list()).length, 9); assert.equal(l.s[LEGACY], old, 'the old data is left exactly as it was');
await book.remove('e3'); assert.equal((await book.list()).some((x) => x.id === 'e3'), false, 'a removed sketch does not come back');
assert.equal(await book.add({ id: 'x', image: 'javascript:1', date: 1 }), false);
const p = local(); p.s[LEGACY] = old; const noDb = makeBook(p, broken);
assert.equal((await noDb.list()).length, 8); assert.equal(await noDb.add(entry(30)), false, 'says so instead of dropping'); assert.equal(p.s[LEGACY], old);
p.s[LEGACY] = 'broken'; assert.deepEqual(await makeBook(p, memory()).list(), []);
console.log('sketchbook store: ok');
