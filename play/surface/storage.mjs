// Keep drawing and photo in one transaction. Retain legacy keys for rollback.
export async function openSketch(key) {
  let db;
  try {
    db = await new Promise((resolve, reject) => {
      const req = indexedDB.open(key, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('sketch');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Never let an old local copy overwrite an existing IndexedDB drawing.
    if (localStorage.getItem(key + '-migrated')) throw Error('Sketch storage unavailable');
  }
  const legacy = () => ({
    drawing: JSON.parse(localStorage.getItem(key) || 'null'),
    photo: localStorage.getItem(key + '-ref')
  });
  if (!db) return {
    ...legacy(),
    async write(drawing, photo) {
      if (photo !== undefined) localStorage.setItem(key + '-ref', photo);
      localStorage.setItem(key, JSON.stringify(drawing));
    }
  };
  db.onversionchange = () => db.close();
  const saved = await new Promise((resolve, reject) => {
    const tx = db.transaction('sketch');
    const store = tx.objectStore('sketch');
    const drawing = store.get('drawing'), photo = store.get('photo');
    tx.oncomplete = () => resolve({ drawing: drawing.result, photo: photo.result });
    tx.onabort = () => reject(tx.error);
  });
  const initial = saved.drawing === undefined ? legacy() : saved;
  return {
    ...initial,
    async write(drawing, photo) {
      await new Promise((resolve, reject) => {
        const tx = db.transaction('sketch', 'readwrite');
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error);
        const store = tx.objectStore('sketch');
        try {
          store.put(drawing, 'drawing');
          if (photo !== undefined) store.put(photo, 'photo');
          else if (saved.photo === undefined && initial.photo) store.put(initial.photo, 'photo');
        } catch (e) { tx.abort(); reject(e); }
      });
      saved.photo = true;
      try { localStorage.setItem(key + '-migrated', '1'); } catch {}
    }
  };
}
