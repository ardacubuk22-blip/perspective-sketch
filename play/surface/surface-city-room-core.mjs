// Private atelier. Completed commissions and owned items remain the sources of earned/spent credits.
import { inspect as inspectGarage, earned, spent as paidForParts } from './surface-garage-core.mjs?v=1';
import { inspect as inspectDaily, earned as dailyPay } from './surface-city-daily-core.mjs?v=1';
import { inspect as inspectCommissions, coins } from './surface-city-living-core.mjs?v=2';
export const ROOM = 'ps-city-room-v1';
export const ITEMS = [
  { id: 'frame', name: 'Picture frame', price: 15, note: 'A wooden frame for your drawing' },
  { id: 'plant', name: 'Studio plant', price: 20, note: 'Something green by the window' },
  { id: 'paint', name: 'Wall colour', price: 25, note: 'A warm terracotta wall' },
  { id: 'desk', name: 'New desk', price: 60, note: 'A wider oak desk with a lamp' },
  { id: 'wall', name: 'Gallery wall', price: 100, note: 'Room for three drawings' }
];
const known = id => ITEMS.some(i => i.id === id);
const artId = id => typeof id === 'string' && id.length > 0;
export function clean(raw) {
  return { owned: ITEMS.map(i => i.id).filter(id => Array.isArray(raw?.owned) && raw.owned.includes(id)),
    hung: Array.isArray(raw?.hung) ? [...new Set(raw.hung.filter(artId))].slice(0, 3) : [] };
}
export function inspectRoom(storage) {
  let raw = null;
  try {
    raw = storage.getItem(ROOM) ?? null;
    if (raw === null) return { status: 'missing', raw, room: clean(null) };
    const data = JSON.parse(raw);
    const supported = data && typeof data === 'object' && !Array.isArray(data)
      && Object.keys(data).every(k => k === 'owned' || k === 'hung')
      && Array.isArray(data.owned) && data.owned.every(known)
      && Array.isArray(data.hung) && data.hung.every(artId) && data.hung.length <= 3;
    return { status: supported ? 'ready' : 'blocked', raw, room: clean(data) };
  } catch { return { status: 'blocked', raw, room: clean(null) }; }
}
export function load(storage) { return inspectRoom(storage).room; }
const spent = room => room.owned.reduce((n, id) => n + ITEMS.find(i => i.id === id).price, 0);
export function wallet(storage) {
  const commission = inspectCommissions(storage), room = inspectRoom(storage), garage = inspectGarage(storage), daily = inspectDaily(storage);
  const blocked = commission.status === 'blocked' || room.status === 'blocked' || garage.status === 'blocked' || daily.status === 'blocked';
  return { blocked, room, commission, credits: blocked ? null : Math.max(0, coins(commission.state) + earned(garage.state) + dailyPay(daily.state) - spent(room.room) - paidForParts(garage.state)) };
}
export function balance(storage) { return wallet(storage).credits ?? 0; }
function save(storage, before, room) {
  const current = inspectRoom(storage);
  if (current.status === 'blocked' || before.raw !== current.raw || current.room.owned.some(id => !room.owned.includes(id))) return false;
  try { storage.setItem(ROOM, JSON.stringify(clean(room))); return true; } catch { return false; }
}
// A compare-before-write guard; localStorage does not offer atomic cross-tab transactions.
export function buy(storage, id) {
  const item = ITEMS.find(i => i.id === id);
  if (!item) return 'unknown';
  const before = wallet(storage), room = before.room.room;
  if (before.blocked) return 'blocked';
  if (room.owned.includes(id)) return 'owned';
  if (before.credits < item.price) return 'short';
  const current = inspectCommissions(storage);
  if (current.status === 'blocked' || current.raw !== before.commission.raw) return 'unsaved';
  return save(storage, before.room, { ...room, owned: [...room.owned, id] }) ? 'ok' : 'unsaved';
}
export function hang(storage, sketch) {
  const before = inspectRoom(storage), room = before.room;
  if (before.status === 'blocked' || !artId(sketch)) return false;
  const places = room.owned.includes('wall') ? 3 : 1;
  return save(storage, before, { ...room, hung: [sketch, ...room.hung.filter(x => x !== sketch)].slice(0, places) });
}
