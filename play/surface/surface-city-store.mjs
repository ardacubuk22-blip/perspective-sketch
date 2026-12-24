// The city sketchbook: kept in IndexedDB (no eight-sketch ceiling, strokes stay editable).
// The first sketchbook (localStorage, eight PNGs) is copied in and never rewritten, so nothing can be lost by upgrading.
export const LEGACY = 'ps-city-sketchbook-v1', GONE = 'ps-city-sketchbook-gone-v1';
const DB = 'ps-city-art', STORE = 'sketches';
export const safeImage = (v) => typeof v === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 6e6;
export const valid = (x) => !!x && typeof x.id === 'string' && safeImage(x.image) && Number.isFinite(x.date);
function arrayRecord(storage, key, check) {
  let raw = null;
  try {
    raw = storage.getItem(key) ?? null;
    if (raw === null) return { status: 'missing', raw, entries: [] };
    const v = JSON.parse(raw);
    return { status: Array.isArray(v) && v.every(check) ? 'ready' : 'blocked', raw,
      entries: Array.isArray(v) ? v.filter(check) : [] };
  } catch { return { status: 'blocked', raw, entries: [] }; }
}
const validId = id => typeof id === 'string' && id.length > 0;
function replaceArray(storage, key, before, check, next) {
  const current = arrayRecord(storage, key, check);
  if (before.status === 'blocked' || current.status === 'blocked' || current.raw !== before.raw) return false;
  try {
    const raw = JSON.stringify(next);
    storage.setItem(key, raw);
    return storage.getItem(key) === raw;
  } catch { return false; }
}

// IndexedDB as three promises; the tests stand a plain Map in its place
export function indexed(factory = globalThis.indexedDB) {
  let db;
  const open = () => db ||= new Promise((ok, no) => {
    const r = factory.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
  }).catch((e) => { db = null; throw e; });
  const run = async (mode, act) => {
    const d = await open();
    return new Promise((ok, no) => { const t = d.transaction(STORE, mode), q = act(t.objectStore(STORE)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
  };
  return { all: () => run('readonly', (s) => s.getAll()), put: (x) => run('readwrite', (s) => s.put(x)), add: (x) => run('readwrite', (s) => s.add(x)), del: (id) => run('readwrite', (s) => s.delete(id)) };
}

export function makeBook(local, db) {
  const removedRecord = () => arrayRecord(local, GONE, validId);
  const legacyRecord = () => arrayRecord(local, LEGACY, valid);
  const gone = () => new Set(removedRecord().entries);
  const legacy = () => legacyRecord().entries.filter(x => !gone().has(x.id));
  async function list() {
    let kept = [];
    try {
      kept = (await db.all()).filter(valid);
      const have = new Set(kept.map(x => x.id));
      const removal = removedRecord();
      for (const x of legacy()) if (!have.has(x.id)) {
        kept.push(x); have.add(x.id);
        // Actual IndexedDB uses add, so migration cannot overwrite an existing ID.
        if (removal.status !== 'blocked') try { await (db.add ? db.add(x) : db.put(x)); } catch { /* original stays in localStorage */ }
      }
    } catch { kept = legacy(); }
    const removed = gone(), byId = new Map(kept.filter(x => !removed.has(x.id)).map(x => [x.id, x]));
    return [...byId.values()].sort((a, b) => b.date - a.date);
  }
  // true only when an identical sketch ID is recoverable; fallback keeps the full entry.
  async function add(entry) {
    if (!valid(entry) || !validId(entry.id)) return false;
    const removed = removedRecord();
    if (removed.status === 'blocked' || removed.entries.includes(entry.id) || legacyRecord().entries.some(x => x.id === entry.id)) return false;
    let wrote = false;
    try {
      if ((await db.all()).some(x => x.id === entry.id)) return false;
      await (db.add ? db.add(entry) : db.put(entry)); wrote = true;
      return (await db.all()).some(x => x.id === entry.id && x.image === entry.image);
    } catch (error) { if (wrote || error?.name === 'ConstraintError') return false; }
    const old = legacyRecord(), currentRemoved = removedRecord();
    if (old.status === 'blocked' || currentRemoved.status === 'blocked' || currentRemoved.entries.includes(entry.id)
        || old.entries.length >= 8 || old.entries.some(x => x.id === entry.id)) return false;
    return replaceArray(local, LEGACY, old, valid, [entry, ...old.entries]);
  }
  async function remove(id) {
    if (!validId(id)) return false;
    const before = removedRecord();
    if (before.status === 'blocked') return false;
    if (!before.entries.includes(id) && !replaceArray(local, GONE, before, validId, [...before.entries, id])) return false;
    try { await db.del(id); } catch { /* the mark above already hides it */ }
    return true;
  }
  return { list, add, remove };
}
