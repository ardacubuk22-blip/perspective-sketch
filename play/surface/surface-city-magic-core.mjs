// The magic brush: six powers, woken one by one by the art you make. Nothing is counted twice and nothing is bought:
// the power is read from the records the city already keeps (lessons, jobs of the day, cars, commissions, the duel).
import { inspect as daily } from './surface-city-daily-core.mjs?v=1';
import { inspect as garage } from './surface-garage-core.mjs?v=1';
import { inspect as commissions } from './surface-city-living-core.mjs?v=2';
import { lessonsDone } from './surface-city-game.mjs?v=7';
export const KEY = 'ps-city-magic-v1', RANGE = 90;
export const STAGES = [
  { id: 'vine', name: 'Vine', at: 0, wait: 0.9, text: 'A rose vine races along the street' },
  { id: 'bloom', name: 'Bloom', at: 10, wait: 0.9, text: 'Flowers taller than you' },
  { id: 'gourd', name: 'Gourd', at: 35, wait: 1.2, text: 'Striped fruit falls and rolls' },
  { id: 'glass', name: 'Mirrors', at: 70, wait: 1.4, text: 'A ball of mirrors bursts and floats' },
  { id: 'night', name: 'Night', at: 115, wait: 3.4, text: 'Turn day into night, and back' },
  { id: 'whirl', name: 'Whirl', at: 170, wait: 7, text: 'Everything at once' },
];
export const WAYS = [
  { id: 'duel', name: 'Watch the duel', where: 'Blue door, fountain square', each: 10, max: 1 },
  { id: 'night', name: 'Wake the night', where: 'Red door, fountain square', each: 5, max: 5 },
  { id: 'skies', name: 'Paint the two skies', where: 'Red door by the river', each: 5, max: 6 },
  { id: 'lesson', name: 'Finish a lesson', where: 'Learn', each: 5, max: 10 },
  { id: 'daily', name: 'Do a job of the day', where: 'On the avenue', each: 10, max: 1e4 },
  { id: 'car', name: 'Paint a car', where: 'Art garage', each: 25, max: 1e4 },
  { id: 'commission', name: 'Draw a commission', where: 'Studio', each: 25, max: 1e4 },
];
export function counts(storage, kid = false) {
  const get = (f) => { try { return f() || 0; } catch { return 0; } };
  return {
    duel: get(() => { const a = JSON.parse(storage.getItem('ps-illusions-v1')); return Array.isArray(a) && a.includes('film-9') ? 1 : 0; }),
    night: get(() => { const a = JSON.parse(storage.getItem('ps-night-v1')); return Array.isArray(a) ? Math.min(5, new Set(a).size) : 0; }),
    skies: get(() => { const a = JSON.parse(storage.getItem('ps-skies-v1')); return Array.isArray(a) ? Math.min(6, new Set(a).size) : 0; }),
    lesson: get(() => lessonsDone(storage, kid).filter(Boolean).length),
    daily: get(() => Object.values(daily(storage).state.days).reduce((n, l) => n + l.length, 0)),
    car: get(() => Object.keys(garage(storage).state.cars).length),
    commission: get(() => commissions(storage).state.done.length),
  };
}
export const power = (c) => WAYS.reduce((n, w) => n + Math.min(w.max, c[w.id] || 0) * w.each, 0);
export const stageOf = (p) => STAGES.reduce((n, s, i) => (p >= s.at ? i + 1 : n), 1);
export function progress(p) { const s = stageOf(p), a = STAGES[s - 1], b = STAGES[s]; return b ? { stage: s, next: b, left: b.at - p, k: (p - a.at) / (b.at - a.at) } : { stage: s, next: null, left: 0, k: 1 }; }
// how much one power does at a stage: the older the power, the more it has grown
export function strength(kind, stage) { const up = Math.max(0, stage - 1 - kind); return { n: kind === 0 ? [1, 1, 2, 2, 3, 3][up] : kind === 1 ? [1, 2, 3, 4, 5][up] ?? 5 : kind === 2 ? [1, 2, 3, 3][up] ?? 3 : kind === 3 ? [24, 32, 40][up] ?? 40 : 1, size: 1 + 0.09 * up }; }
// the best way to send the magic: straight on if there is room, otherwise the freest way beside it
export function clear(open, x, z, h, want = 10) {
  const run = (a) => { let d = 0; while (d < want && open(x + Math.sin(a) * (d + 0.5), z + Math.cos(a) * (d + 0.5))) d += 0.5; return d; };
  let best = { h, L: run(h) }; if (best.L >= want * 0.4) return best;
  for (const e of [0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { const L = run(h + e); if (L > best.L + 1.5) best = { h: h + e, L }; if (best.L >= want * 0.7) break; }
  return best;
}
// what another artist sends: a cast (k 0-5) or only the brush in the hand (k -1)
export function cleanCast(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !Number.isInteger(d.k) || d.k < -1 || d.k > 5 || !Number.isInteger(d.s) || d.s < 1 || d.s > 6 || d.k >= d.s) return null;
  if (d.k < 0) return { id: d.id, k: -1, s: d.s };
  if (![d.x, d.z, d.h, d.l].every((v) => typeof v === 'number' && Number.isFinite(v)) || Math.abs(d.x) > 130 || d.z < -90 || d.z > 340 || d.l < 0 || d.l > 12) return null;
  return { id: d.id, k: d.k, s: d.s, x: d.x, z: d.z, h: d.h % (Math.PI * 2), l: d.l, q: Number.isInteger(d.q) ? d.q & 1023 : 1 };
}
export function seen(storage) { try { const d = JSON.parse(storage.getItem(KEY)); return d && Number.isInteger(d.seen) && d.seen >= 1 && d.seen <= 6 ? { seen: d.seen, open: !!d.open } : { seen: 0, open: false }; } catch { return { seen: 0, open: false }; } }
export function mark(storage, s) { try { storage.setItem(KEY, JSON.stringify({ seen: s.seen, open: !!s.open })); return true; } catch { return false; } }
