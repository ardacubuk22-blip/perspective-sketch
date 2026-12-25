// The Bridge of Two Skies: what stands where along the bridge, and which canvases you have painted.
export const KEY = 'ps-skies-v1', LEN = 132, TEAR = 57, DUSK = 104, SEA = -2.2;
// at: where you paint, look: the wonder it wakes (x, height, z)
export const WONDERS = [
  { id: 'voice', at: [2.5, 17], look: [-15, 9, 28], say: 'The whole sky heard it' },
  { id: 'wave', at: [2.5, 34], look: [-6, 7, 48], say: 'The sea stands up and bends over the bridge' },
  { id: 'rain', at: [-5.6, 66], look: [2, 14, 84], say: 'It rains umbrellas' },
  { id: 'pear', at: [5.6, 75], look: [0, 8, 85], say: 'It was hungry for more room' },
  { id: 'train', at: [-2.5, 97], look: [-14, 9, 106], say: 'One red stroke, and the train is across' },
  { id: 'island', at: [5.2, 121], look: [30, 13, 126], say: 'The island lets go of the sea' },
];
// how far you may walk to the left and right
export const half = (z) => (z < 62 ? 2.2 : z < 94 ? 6.6 : z < 118 ? 2.2 : 5.4);
export const FILM = [[0, [0, 3.4, 3], [-3, 6, 40]], [6, [1.6, 2.3, 13], [-14, 8.6, 28]], [12, [-1, 2.6, 19], [-15, 11.5, 28]], [17, [1.4, 2.4, 27], [-3, 6.5, 48]], [23, [0.4, 2.2, 42], [0, 4.4, 62]], [28, [0, 2.8, 55], [0, 6.5, 80]], [33, [-2.6, 2.4, 63], [1, 13, 84]], [39, [3, 2.2, 70], [0, 7.6, 85]], [44, [-1.6, 2.4, 79], [0, 8, 104]], [47.5, [1.2, 2.6, 93.2], [-5, 9.6, 104]], [52.5, [0.6, 2.6, 94.4], [2, 10.4, 104]], [56.5, [-2, 3, 110], [27, 12, 126]], [61, [0, 3, 112], [0, 8.5, 150]], [68, [0, 8, 101], [0, 10.5, 150]]];
export const clean = (a) => WONDERS.map((w) => (Array.isArray(a) && a.includes(w.id) ? 1 : 0));
export const load = (s) => { try { return clean(JSON.parse(s.getItem(KEY))); } catch { return clean(null); } };
export const save = (s, lit) => { try { s.setItem(KEY, JSON.stringify(WONDERS.filter((_, i) => lit[i]).map((w) => w.id))); return true; } catch { return false; } };
// in the film each wonder wakes as the camera comes to it, and the sun last of all
export const filmWake = (t) => [9, 17.5, 30.5, 37.5, 46, 53, 60.5].map((a) => { const k = Math.min(1, Math.max(0, (t - a) / 3.6)); return k * k * (3 - 2 * k); });
