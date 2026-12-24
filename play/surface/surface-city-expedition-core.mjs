// Local, offline-first game progress. Never touches the city's shared data or drawing storage.
export const KEY = 'ps-city-expedition-v1';
export const MUSEUM_IDS = ['vangogh', 'davinci', 'vermeer', 'monet'];
export const MUSEUM_NAMES = ['Van Gogh', 'Leonardo', 'Vermeer', 'Monet'];
export const MISSIONS = [
  { id: 'sketch', title: 'First street sketch', hint: 'Stop anywhere, open Sketch and finish a drawing.', target: 1, xp: 60, event: 'sketch', action: 'Sketch' },
  { id: 'gallery', title: 'Gallery visitor', hint: 'Enter the Vanishing Point Gallery and browse its artists.', target: 1, xp: 30, event: 'gallery', action: 'Gallery' },
  { id: 'bus', title: 'Across the river', hint: 'Complete a bus trip to the Museum Quarter or another stop.', target: 1, xp: 30, event: 'bus', action: 'Bus' },
  { id: 'museum', title: 'Museum collector', hint: 'Visit all four museums in the quarter.', target: 4, xp: 100, event: 'museum', action: 'Museums' },
  { id: 'work', title: 'An artist’s eye', hint: 'Open three different paintings at full scale.', target: 3, xp: 60, event: 'work', action: 'Museums' },
  { id: 'building', title: 'Leave your mark', hint: 'Draw a building in Surface and place it on a city plot.', target: 1, xp: 80, event: 'building', action: 'Build' },
  { id: 'letters', title: 'The Lost Letters', hint: 'Follow the sound of the pen and find the seven letters of Van Gogh.', target: 7, xp: 200, event: 'letter', action: 'Letters' },
  { id: 'hosted', title: 'First live exhibition', hint: 'Host a reviewed exhibition and receive a confirmed visitor check-in.', target: 1, xp: 50, event: 'hosted', action: 'Events' }
];
export const MAX_ENTRIES = 8;
const EVENTS = Object.fromEntries(MISSIONS.map(m => [m.event, m.target]));
const LIMITS = { sketch: MAX_ENTRIES, gallery: 1, bus: 1, museum: 4, work: 3, building: 8, letter: 7, hosted: 1 };
const safeId = v => typeof v === 'string' && v.length > 0 && v.length <= 220;
const validEventId = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function clean(raw) {
  const state = { v: 1, events: {} };
  if (!raw || raw.v !== 1 || !raw.events || typeof raw.events !== 'object') return state;
  for (const type of Object.keys(EVENTS)) {
    const values = raw.events[type]; if (!Array.isArray(values)) continue;
    state.events[type] = [...new Set(values.filter(v => safeId(v) && (type !== 'museum' || MUSEUM_IDS.includes(v)) && (type !== 'hosted' || validEventId(v))))].slice(0, LIMITS[type]);
  }
  return state;
}
export function record(raw, type, id) {
  const state = clean(raw);
  if (!Object.hasOwn(EVENTS, type) || !safeId(id) || (type === 'hosted' && !validEventId(id)) || (type === 'museum' && !MUSEUM_IDS.includes(id))) return { state, changed: false };
  const ids = state.events[type] || (state.events[type] = []);
  if (ids.includes(id) || ids.length >= LIMITS[type]) return { state, changed: false };
  ids.push(id); return { state, changed: true };
}
export function stats(raw) {
  const { events } = clean(raw);
  const missions = MISSIONS.map(m => { const count = Math.min(m.target, (events[m.event] || []).length); return { ...m, count, done: count === m.target }; });
  return { missions, xp: missions.reduce((n, m) => n + (m.done ? m.xp : 0), 0), done: missions.filter(m => m.done).length, stamps: MUSEUM_IDS.map((id, i) => ({ id, name: MUSEUM_NAMES[i], visited: (events.museum || []).includes(id) })) };
}
export function load(storage) { try { return clean(JSON.parse(storage.getItem(KEY))); } catch { return clean(null); } }
export function save(storage, state) { try { storage.setItem(KEY, JSON.stringify(clean(state))); return true; } catch { return false; } }
