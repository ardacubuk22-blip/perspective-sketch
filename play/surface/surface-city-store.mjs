// The city sketchbook: kept in IndexedDB (no eight-sketch ceiling, strokes stay editable).
// The first sketchbook (localStorage, eight PNGs) is copied in and never rewritten, so nothing can be lost by upgrading.
export const LEGACY = 'ps-city-sketchbook-v1', GONE = 'ps-city-sketchbook-gone-v1';
const DB = 'ps-city-art', STORE = 'sketches';
export const safeImage = (v) => typeof v === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 6e6;
export const valid = (x) => !!x && typeof x.id === 'string' && safeImage(x.image) && Number.isFinite(x.date);
const json = (s, k) => { try { const v = JSON.parse(s.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } };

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
  return { all: () => run('readonly', (s) => s.getAll()), put: (x) => run('readwrite', (s) => s.put(x)), del: (id) => run('readwrite', (s) => s.delete(id)) };
}

export function makeBook(local, db) {
  const gone = () => new Set(json(local, GONE));
  const legacy = () => json(local, LEGACY).filter((x) => valid(x) && !gone().has(x.id));
  async function list() {
    let kept = [];
    try {
      kept = (await db.all()).filter(valid);
      const have = new Set(kept.map((x) => x.id));
      for (const x of legacy()) if (!have.has(x.id)) { kept.push(x); have.add(x.id); try { await db.put(x); } catch { /* still safe where it was */ } }
    } catch { /* no database here: the old sketches are still shown */ kept = legacy(); }
    const removed = gone(), byId = new Map(kept.filter((x) => !removed.has(x.id)).map((x) => [x.id, x]));
    return [...byId.values()].sort((a, b) => b.date - a.date);
  }
  // true only when the sketch can be read back
  async function add(entry) {
    if (!valid(entry)) return false;
    try { await db.put(entry); return (await db.all()).some((x) => x.id === entry.id); } catch { /* private window: fall back */ }
    const old = json(local, LEGACY);
    if (old.length >= 8) return false;
    try { local.setItem(LEGACY, JSON.stringify([{ id: entry.id, image: entry.image, date: entry.date }, ...old])); return true; } catch { return false; }
  }
  async function remove(id) {
    try { local.setItem(GONE, JSON.stringify([...gone().add(id)])); } catch { return false; }
    try { await db.del(id); } catch { /* the mark above already hides it */ }
    return true;
  }
  return { list, add, remove };
}
