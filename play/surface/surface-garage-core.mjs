// The art garage: who asks for a painted car, what they want, what is saved and what it earns. No screen here, so it can be tested.
// One record on this device holds the finished cars (packed small) and the special parts that were bought. Credits are counted from it, never typed in.
export const GARAGE = 'ps-city-garage-v1';
export const JOBS = [
  { id: 'tomas', name: 'Tomás', role: 'Paper courier', coins: 60, wants: { style: null, slot: null }, ask: 'My car is still blank paper. Give it the colours of a master, one new part, and a drawing of your own. Then I drive it through the whole town.' },
  { id: 'aiko', name: 'Aiko', role: 'Sea swimmer', coins: 80, wants: { style: 'hokusai', slot: 'roof' }, ask: 'I drive to the sea every morning. I want waves like Hokusai’s, something on the roof, and a drawing only you could make.' },
  { id: 'rosa', name: 'Rosa', role: 'Jazz drummer', coins: 100, wants: { style: 'mondrian', slot: 'wing' }, ask: 'My music is all lines and beats. Make it Mondrian, give it a wing, and sign it with your own drawing.' },
];
export const jobOf = (id) => JOBS.find((j) => j.id === id) || null;
// four places on the car, each takes one part: like a puzzle, a part always clicks into its own place
export const SLOTS = [
  { id: 'wheels', name: 'Wheels', parts: [['steel', 'Steel'], ['flower', 'Flowers'], ['sun', 'Suns'], ['palette', 'Palettes', 25]] },
  { id: 'wing', name: 'Tail', parts: [['none', 'Plain'], ['duck', 'Duck tail'], ['race', 'Race wing'], ['fins', 'Shark fins', 30]] },
  { id: 'lights', name: 'Lights', parts: [['round', 'Round'], ['slim', 'Cat eyes'], ['sleepy', 'Sleepy eyes'], ['stars', 'Stars', 20]] },
  { id: 'roof', name: 'Roof', parts: [['none', 'Plain'], ['canvas', 'Canvas'], ['scoop', 'Air scoop'], ['pencil', 'Giant pencil', 35]] },
];
export const STYLES = [['', 'Paper'], ['vangogh', 'Van Gogh'], ['hokusai', 'Hokusai'], ['mondrian', 'Mondrian']];
export const START = { wheels: 'steel', wing: 'none', lights: 'round', roof: 'none' };
const partOf = (slot, id) => SLOTS.find((s) => s.id === slot)?.parts.find((p) => p[0] === id) || null;
export const priceOf = (slot, id) => partOf(slot, id)?.[2] || 0;
export const cleanKit = (k) => Object.fromEntries(SLOTS.map((s) => [s.id, k && partOf(s.id, k[s.id]) ? k[s.id] : START[s.id]]));
export const cleanStyle = (s) => (STYLES.some((q) => q[0] === s) ? s : '');
export const OWN = 3; // lines of your own that make a car yours

// what the driver asked for, point by point
export function wishes(job, state) {
  const { style, slot } = job.wants, kit = cleanKit(state.kit), name = STYLES.find((s) => s[0] === style)?.[1];
  return [
    { k: 'style', t: style ? name + '’s colours' : 'Master’s colours', ok: style ? state.style === style : !!state.style },
    { k: 'part', t: slot ? 'New ' + (slot === 'wing' ? 'tail wing' : 'roof part') : 'New part', ok: slot ? kit[slot] !== START[slot] : SLOTS.some((s) => kit[s.id] !== START[s.id]) },
    { k: 'own', t: 'Your drawing', n: Math.min(OWN, state.own || 0), ok: (state.own || 0) >= OWN },
  ];
}

// ---------- the record ----------
const bought = (x) => typeof x === 'string' && x.includes(':') && priceOf(...x.split(':')) > 0;
export function clean(raw) {
  const cars = {}; for (const j of JOBS) { const c = raw?.cars?.[j.id]; if (c && typeof c === 'object' && c.car && typeof c.car === 'object') cars[j.id] = { doc: typeof c.doc === 'string' ? c.doc : '', t: Number.isFinite(c.t) ? c.t : 0, car: c.car }; }
  return { v: 1, cars, own: Array.isArray(raw?.own) ? [...new Set(raw.own.filter(bought))] : [] };
}
// an unreadable record is never written over
export function inspect(storage) {
  let raw = null; try { raw = storage.getItem(GARAGE) ?? null; if (raw === null) return { status: 'missing', raw, state: clean(null) }; const d = JSON.parse(raw), good = d && d.v === 1 && d.cars && typeof d.cars === 'object' && !Array.isArray(d.cars) && Object.keys(d.cars).every((k) => jobOf(k)) && Array.isArray(d.own) && d.own.every(bought); return { status: good ? 'ready' : 'blocked', raw, state: clean(d) }; } catch { return { status: 'blocked', raw, state: clean(null) }; }
}
export const earned = (s) => JOBS.reduce((n, j) => n + (s.cars[j.id] ? j.coins : 0), 0);
export const spent = (s) => s.own.reduce((n, x) => n + priceOf(...x.split(':')), 0);
export const owns = (s, slot, id) => !priceOf(slot, id) || s.own.includes(slot + ':' + id);
function write(storage, before, next) { try { if ((storage.getItem(GARAGE) ?? null) !== before.raw) return false; storage.setItem(GARAGE, JSON.stringify(next)); return true; } catch { return false; } }
// 'new' the first time a job is finished (that is when it pays), 'saved' when a finished car is changed again
export function finish(storage, id, doc, car, now = Date.now()) { const b = inspect(storage); if (b.status === 'blocked' || !jobOf(id)) return ''; const first = !b.state.cars[id]; return write(storage, b, { ...b.state, cars: { ...b.state.cars, [id]: { doc, t: now, car } } }) ? (first ? 'new' : 'saved') : ''; }
export function buyPart(storage, slot, id, credits) { const b = inspect(storage), p = priceOf(slot, id); if (b.status === 'blocked') return 'blocked'; if (!p || owns(b.state, slot, id)) return 'owned'; if (!(credits >= p)) return 'short'; return write(storage, b, { ...b.state, own: [...b.state.own, slot + ':' + id] }) ? 'bought' : 'unsaved'; }
export const nextJob = (s) => JOBS.find((j) => !s.cars[j.id]) || null;
