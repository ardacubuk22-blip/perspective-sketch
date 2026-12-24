// Small jobs of the day: three things on the street that somebody wants painted, on the spot. No screen here, so it can be tested.
export const DAILY = 'ps-city-daily-v1', MANY = 3, BONUS = 15, FULL = 0.6, MAX = 420;
// what can be painted and where it stands (metres; turn 0 looks to the south)
export const THINGS = [
  { id: 'bin-w', kind: 'bin', name: 'litter bin', pay: 10, x: -30, z: -5.3, turn: 0 }, { id: 'bench-n', kind: 'bench', name: 'bench', pay: 15, x: -9, z: -5.4, turn: 0 },
  { id: 'post', kind: 'post', name: 'letter box', pay: 12, x: 16, z: -5.3, turn: 0 }, { id: 'fountain', kind: 'fountain', name: 'little fountain', pay: 20, x: 37, z: -5.45, turn: 0 },
  { id: 'planter', kind: 'planter', name: 'flower tub', pay: 12, x: -13, z: 5.35, turn: Math.PI }, { id: 'power', kind: 'power', name: 'power box', pay: 15, x: 35, z: 5.35, turn: Math.PI },
  { id: 'bench-s', kind: 'bench', name: 'bench', pay: 15, x: -35, z: 5.4, turn: Math.PI }, { id: 'bin-e', kind: 'bin', name: 'litter bin', pay: 10, x: 15, z: 5.3, turn: Math.PI },
];
export const PAINTS = [['#d5392b', 'warm'], ['#ef7d2d', 'warm'], ['#f5c22e', 'warm'], ['#ec7fa3', 'warm'], ['#4f9a5b', 'cool'], ['#2fa6a3', 'cool'], ['#3f86c9', 'cool'], ['#27458f', 'cool'], ['#7a4fb0', 'cool'], ['#fffaf0', ''], ['#2f2b33', '']];
const PEOPLE = ['Ines', 'Omar', 'Lucía', 'Hugo', 'Yuki', 'Nadia', 'Pavel', 'Amara', 'Leyla', 'Jonas'];
const RULES = [
  { id: 'warm', t: 'Two warm colours', ask: 'Make it warm, like the last hour of the day.', ok: (c) => c.filter((x) => side(x) === 'warm').length >= 2 && !c.some((x) => side(x) === 'cool') },
  { id: 'cool', t: 'Two cool colours', ask: 'Make it cool, like shade and water.', ok: (c) => c.filter((x) => side(x) === 'cool').length >= 2 && !c.some((x) => side(x) === 'warm') },
  { id: 'both', t: 'A warm and a cool colour', ask: 'Put a warm colour next to a cool one, so that they wake each other up.', ok: (c) => c.some((x) => side(x) === 'warm') && c.some((x) => side(x) === 'cool') },
  { id: 'many', t: 'Four colours', ask: 'As many colours as you dare. At least four, please.', ok: (c) => c.length >= 4 },
];
export const side = (i) => PAINTS[i]?.[1] || '';
export const thingOf = (id) => THINGS.find((t) => t.id === id) || null;
export const dayOf = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// the same three jobs for everybody on the same day; never the same thing two days running
function mix(day) { let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const number = (day) => Math.round(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 864e5);
export function jobs(day) { const r = mix(day), n = number(day), pick = [n * 3, n * 3 + 1, n * 3 + 2].map((k) => [0, 4, 2, 6, 3, 5, 1, 7][((k % 8) + 8) % 8]), who = PEOPLE.slice(); return pick.map((i) => { const rule = RULES[Math.floor(r() * RULES.length)], name = who.splice(Math.floor(r() * who.length), 1)[0], t = THINGS[i]; return { thing: t.id, who: name, rule: rule.id, pay: t.pay, ask: 'This ' + t.name + ' is still blank paper. ' + rule.ask, look: r() }; }); }
export const wishes = (job, s) => { const rule = RULES.find((q) => q.id === job.rule); return [{ k: 'full', t: 'Cover it', n: Math.min(100, Math.round(s.full / FULL * 100)), ok: s.full >= FULL }, { k: 'rule', t: rule.t, ok: rule.ok(s.colours) }]; };

// ---------- paint: one splash is [x, y, z, radius, colour, seed, kind] in centimetres; kind 1 runs down ----------
export const splash = (p, r, c, seed, kind) => [...p.map((v) => Math.round(v * 100) + 0), Math.round(r * 100), c, seed & 1023, kind ? 1 : 0];
export function cleanPaint(raw) { if (!Array.isArray(raw)) return []; return raw.slice(0, MAX).filter((s) => Array.isArray(s) && s.length === 7 && s.every((v) => Number.isInteger(v)) && s.slice(0, 3).every((v) => Math.abs(v) <= 200) && s[3] >= 3 && s[3] <= 60 && PAINTS[s[4]] && s[5] >= 0 && s[5] < 1024).map((s) => [...s.slice(0, 6), s[6] ? 1 : 0]); }
// how much is covered and which colours can really be seen; spots = places spread evenly over the thing
export function look(spots, paint) { const n = new Map(); let full = 0; for (const q of spots) { let c = -1; for (let i = paint.length - 1; i >= 0; i--) { const s = paint[i], r = s[3] * 0.9; if ((q[0] * 100 - s[0]) ** 2 + (q[1] * 100 - s[1]) ** 2 + (q[2] * 100 - s[2]) ** 2 < r * r) { c = s[4]; break; } } if (c >= 0) { full++; n.set(c, (n.get(c) || 0) + 1); } } return { full: spots.length ? full / spots.length : 0, colours: [...n].filter(([, k]) => k >= spots.length * 0.05).map(([c]) => c).sort((a, b) => a - b) }; }

// ---------- the record: days with the jobs done, and the paint on every thing ----------
const DAY = /^\d{4}-\d{2}-\d{2}$/, valid = (day, ids) => DAY.test(day) && Array.isArray(ids) && ids.every((x) => thingOf(x));
export function clean(raw) {
  const days = {}, paint = {}; if (raw && raw.days && typeof raw.days === 'object') for (const [d, ids] of Object.entries(raw.days)) if (valid(d, ids)) { const today = jobs(d).map((j) => j.thing); days[d] = [...new Set(ids)].filter((x) => today.includes(x)); }
  if (raw && raw.paint && typeof raw.paint === 'object') for (const t of THINGS) { const p = raw.paint[t.id]; if (p && DAY.test(p.d) && Array.isArray(p.p)) paint[t.id] = { d: p.d, p: cleanPaint(p.p) }; } return { v: 1, days, paint };
}
export function inspect(storage) { let raw = null; try { raw = storage.getItem(DAILY) ?? null; if (raw === null) return { status: 'missing', raw, state: clean(null) }; const d = JSON.parse(raw), good = d && d.v === 1 && d.days && typeof d.days === 'object' && !Array.isArray(d.days) && Object.entries(d.days).every(([k, v]) => valid(k, v)) && d.paint && typeof d.paint === 'object'; return { status: good ? 'ready' : 'blocked', raw, state: clean(d) }; } catch { return { status: 'blocked', raw, state: clean(null) }; } }
export const earnedOn = (ids) => ids.reduce((n, x) => n + thingOf(x).pay, 0) + (ids.length >= MANY ? BONUS : 0);
export const earned = (s) => Object.values(s.days).reduce((n, ids) => n + earnedOn(ids), 0);
function write(storage, b, next) { try { if ((storage.getItem(DAILY) ?? null) !== b.raw) return false; storage.setItem(DAILY, JSON.stringify(next)); return true; } catch { return false; } }
export function keep(storage, id, paint, day = dayOf()) { const b = inspect(storage); if (b.status === 'blocked' || !thingOf(id)) return false; const all = { ...b.state.paint, [id]: { d: day, p: cleanPaint(paint) } }; return write(storage, b, { ...b.state, paint: all }); }
// what the job pays now: 0 when it was done before or is not one of today's
export function finish(storage, id, paint, day = dayOf()) { const b = inspect(storage), j = jobs(day).find((q) => q.thing === id); if (b.status === 'blocked') return -1; if (!j) return 0; const had = b.state.days[day] || []; if (had.includes(id)) return 0; const now = [...had, id]; return write(storage, b, { ...b.state, days: { ...b.state.days, [day]: now }, paint: { ...b.state.paint, [id]: { d: day, p: cleanPaint(paint) } } }) ? earnedOn(now) - earnedOn(had) : -1; }
// the paint to show today: a thing that somebody asks for again starts as blank paper
export function shown(state, id, day = dayOf()) { const p = state.paint[id]; if (!p) return []; return p.d !== day && jobs(day).some((j) => j.thing === id) ? [] : p.p; }
