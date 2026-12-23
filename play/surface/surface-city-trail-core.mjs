// A line of paint drops from where you stand to where you are going. No screen here, so it can be tested.
export const STEP = 6.5, TAKE = 1.9, AHEAD = 9, SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24]; // SCALE: every next drop sounds a little higher
// way: [{x, z}…] from the walker on; the first drop lies a few steps ahead, the last one just before the goal
export function beads(x, z, way, step = STEP) {
  const out = []; let left = 4.5, px = x, pz = z, all = 0; for (const q of way) { all += Math.hypot(q.x - px, q.z - pz); px = q.x; pz = q.z; } px = x; pz = z; let gone = 0;
  for (const q of way) { const d = Math.hypot(q.x - px, q.z - pz); let u = 0; while (d - u >= left) { u += left; left = step; if (all - gone - u < 3.5) return out; const nx = (q.x - px) / d, nz = (q.z - pz) / d; out.push({ x: px + nx * u, z: pz + nz * u, nx, nz }); } left -= d - u; gone += d; px = q.x; pz = q.z; } return out;
}
// which drop do you touch? Running past one forgives the ones before it.
export function touch(list, from, x, z, reach = TAKE) { for (let i = Math.min(list.length, from + 5) - 1; i >= from; i--) if (Math.hypot(list[i].x - x, list[i].z - z) < reach) return i; return -1; }
export const lost = (list, from, x, z) => { let d = 1e9; for (let i = from; i < Math.min(list.length, from + 4); i++) d = Math.min(d, Math.hypot(list[i].x - x, list[i].z - z)); return list.length > from && d > 15; };
export const pitch = (n) => Math.pow(2, SCALE[Math.min(n, SCALE.length - 1)] / 12);
export const boost = (left) => 1 + 0.4 * Math.min(1, Math.max(0, left) / 0.8);
