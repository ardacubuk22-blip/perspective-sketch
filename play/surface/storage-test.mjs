// node play/surface/storage-test.mjs
import assert from 'node:assert/strict';
import { openSketch } from './storage.mjs';

const key = 'test', first = { planes: [{ id: 1 }] }, next = { planes: [{ id: 2 }] };
const old = new Map([[key, JSON.stringify(first)], [key + '-ref', 'photo']]);
globalThis.localStorage = {
  getItem: k => old.get(k) ?? null,
  setItem: (k, v) => old.set(k, v)
};
const fallback = await openSketch(key);
assert.deepEqual(fallback.drawing, first);
await fallback.write(next);
assert.deepEqual((await openSketch(key)).drawing, next);
const set = localStorage.setItem;
localStorage.setItem = () => { throw Error('quota'); };
await assert.rejects(fallback.write(first), /quota/);
localStorage.setItem = set;

// Simulate a transaction abort without committing either record.
const data = new Map();
let fail = false;
const db = {
  transaction() {
    const pending = new Map();
    const tx = { objectStore: () => ({
      get: k => ({ result: data.get(k) }),
      put: (v, k) => pending.set(k, structuredClone(v))
    }) };
    queueMicrotask(() => {
      if (fail) { tx.error = Error('abort'); tx.onabort(); return; }
      pending.forEach((v, k) => data.set(k, v));
      tx.oncomplete();
    });
    return tx;
  }
};
globalThis.indexedDB = { open() {
  const request = { result: db };
  queueMicrotask(() => request.onsuccess());
  return request;
}};
const migrated = await openSketch(key);
assert.deepEqual(migrated.drawing, next);
await migrated.write(first);
assert.equal(data.get('photo'), 'photo');
fail = true;
await assert.rejects(migrated.write(next, 'changed'), /abort/);
fail = false;
const restored = await openSketch(key);
assert.equal(restored.photo, 'photo');
assert.deepEqual(restored.drawing, first);
await restored.write(next, 'changed');
assert.equal((await openSketch(key)).photo, 'changed');
delete globalThis.indexedDB;
await assert.rejects(openSketch(key), /unavailable/);
console.log('Sketch storage checks passed');
