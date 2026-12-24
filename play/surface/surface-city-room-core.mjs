// The private atelier. Credits are never stored as a number: what was earned comes from the finished
// commissions, what was spent from the things owned, so nothing can be paid or charged twice.
import { read, coins } from './surface-city-living-core.mjs?v=1';
export const ROOM = 'ps-city-room-v1';
export const ITEMS = [
  { id: 'frame', name: 'Picture frame', price: 15, note: 'A wooden frame for your drawing' },
  { id: 'plant', name: 'Studio plant', price: 20, note: 'Something green by the window' },
  { id: 'paint', name: 'Wall colour', price: 25, note: 'A warm terracotta wall' },
  { id: 'desk', name: 'New desk', price: 60, note: 'A wider oak desk with a lamp' },
  { id: 'wall', name: 'Gallery wall', price: 100, note: 'Room for three drawings' }
];
export function clean(raw) {
  return { owned: ITEMS.map((i) => i.id).filter((id) => Array.isArray(raw?.owned) && raw.owned.includes(id)), hung: Array.isArray(raw?.hung) ? raw.hung.filter((x) => typeof x === 'string').slice(0, 3) : [] };
}
export function load(storage) { try { return clean(JSON.parse(storage.getItem(ROOM))); } catch { return clean(null); } }
const save = (storage, room) => { try { storage.setItem(ROOM, JSON.stringify(clean(room))); return true; } catch { return false; } };
const spent = (room) => room.owned.reduce((n, id) => n + ITEMS.find((i) => i.id === id).price, 0);
export function balance(storage) { return Math.max(0, coins(read(storage)) - spent(load(storage))); }
// reads again at the moment of buying, so a second tab or a double tap cannot charge twice
export function buy(storage, id) {
  const item = ITEMS.find((i) => i.id === id), room = load(storage);
  if (!item) return 'unknown';
  if (room.owned.includes(id)) return 'owned';
  if (balance(storage) < item.price) return 'short';
  return save(storage, { ...room, owned: [...room.owned, id] }) ? 'ok' : 'unsaved';
}
export function hang(storage, sketch) {
  const room = load(storage), places = room.owned.includes('wall') ? 3 : 1;
  return save(storage, { ...room, hung: [sketch, ...room.hung.filter((x) => x !== sketch)].slice(0, places) });
}
