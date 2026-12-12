// Protects saved progress that cannot be read back completely.
// If stored text is unparseable, unreadable, or validation would drop data, the original text is
// copied once to a timestamped recovery key BEFORE any normalized state is written over it.
// If that copy cannot be made, writes to the original key stay blocked so nothing is lost.
export const RECOVERY_SUFFIX = '-recovery-v1';

export function readStored(storage, key) {
  let raw;
  try { raw = storage.getItem(key); } catch { return { raw: null, unreadable: true, parsed: null }; }
  if (raw === null || raw === undefined) return { raw: null, unreadable: false, parsed: null };
  try { return { raw, unreadable: false, parsed: JSON.parse(raw) }; }
  catch { return { raw, unreadable: true, parsed: null }; }
}

// Returns { ok: boolean, backupKey?: string }. ok === false means writes to key must not happen.
export function protect(storage, key, stored, lossy) {
  if (stored.raw === null && !stored.unreadable) return { ok: true };
  if (!stored.unreadable && !lossy) return { ok: true };
  if (stored.raw === null) return { ok: false };
  try {
    const base = key + RECOVERY_SUFFIX + '-' + Date.now();
    let backupKey = base;
    for (let i = 1; storage.getItem(backupKey) !== null; i++) backupKey = base + '-' + i;
    storage.setItem(backupKey, stored.raw);
    return { ok: true, backupKey };
  } catch {
    return { ok: false };
  }
}
