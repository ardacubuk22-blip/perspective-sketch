// The Waking Night: where things stand on the frozen lake, and what has been lit.
export const KEY = 'ps-night-v1', LEN = 132;
export const half = (z) => 13.5 + 3.2 * Math.sin(z * 0.07 + 1) + 1.6 * Math.sin(z * 0.17);
export const HALF = '(13.5+3.2*sin(z*.07+1.)+1.6*sin(z*.17))';
// candle: where you light it. at: the wonder it wakes, size: how much ground that takes
export const WONDERS = [
  { id: 'sleeper', candle: [9.5, 22], at: [20, 29], size: 3.2, say: 'The sleeper stirs' },
  { id: 'watcher', candle: [-10, 43], at: [-22, 50], size: 3.4, say: 'The tree has seen you' },
  { id: 'spiral', candle: [10, 64], at: [25, 71], size: 7.6, say: 'A hundred small flames' },
  { id: 'braid', candle: [-10, 86], at: [-24, 93], size: 4.2, say: 'The sparks are going home' },
  { id: 'river', candle: [3.6, 108], at: [0, 121], size: 4.6, say: 'The colours climb out of the ice' },
];
export const HOUSES = [[-27, 12, 7, 9, 0.5], [-33, 24, 6, 7, 0.2], [-25, 71, 6.5, 8, 0.35], [31, 49, 7, 9, -0.4], [27, 96, 6.5, 8.5, -0.5], [35, 106, 6, 7, -0.2], [29, 11, 6, 7, -0.6]];
export const FILM = [[0, [0, 2.6, 4], [0, 4.4, 40]], [5, [-3, 2.0, 15], [14, 4.4, 30]], [10, [6, 3.2, 21], [20.5, 5.4, 29.5]], [15, [2, 2.6, 36], [-20, 7.5, 50]], [20, [-7, 4.4, 44], [-22, 9, 50.5]], [25, [-3, 2.2, 55], [22, 8.5, 71]], [30, [5, 6.4, 60], [25, 11, 71]], [35, [3, 2.4, 77], [-23, 10, 93]], [40, [-6, 3.4, 84], [-24, 14, 93]], [45, [2, 2.2, 97], [0, 9, 124]], [51, [0, 1.7, 88], [0, 20, 128]], [58, [0, 5.5, 60], [0, 19, 128]]];
export const clean = (a) => WONDERS.map((w) => (Array.isArray(a) && a.includes(w.id) ? 1 : 0));
export const load = (s) => { try { return clean(JSON.parse(s.getItem(KEY))); } catch { return clean(null); } };
export const save = (s, lit) => { try { s.setItem(KEY, JSON.stringify(WONDERS.filter((_, i) => lit[i]).map((w) => w.id))); return true; } catch { return false; } };
// in the film each wonder wakes as the camera comes to it, and the moon last of all
export const filmWake = (t) => [6.5, 16.5, 26, 36, 45.5, 50.5].map((a) => { const k = Math.min(1, Math.max(0, (t - a) / 3)); return k * k * (3 - 2 * k); });
