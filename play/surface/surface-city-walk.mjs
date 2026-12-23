// Walking in the city: a way round the houses for the little figures, and a camera that walks along behind yours.
export const N = 220, O = -110; // one cell per square metre
const cell = (v) => Math.min(N - 1, Math.max(0, Math.floor(v - O)));

// bytes: height x 0.25 m in the upper bits, bit 0 = it stands on the ground and stops a walker
export function makeMap(bytes, bounds = { x: 95, z0: -64, z1: 95 }) {
  const shut = new Uint8Array(N * N), top = new Float32Array(N * N); let area = null;
  for (let i = 0; i < N * N; i++) { shut[i] = bytes ? bytes[i] & 1 : 0; top[i] = bytes ? (bytes[i] >> 1) * 0.25 : 0; }
  const inside = (x, z) => x >= -bounds.x && x <= bounds.x && z >= bounds.z0 && z <= bounds.z1;
  // the open ground that belongs together with the avenue; rooms closed in by walls are not part of it
  function fill() {
    area = new Uint8Array(N * N); const q = [cell(0) * N + cell(0)]; area[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % N, z = (i - x) / N; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, w = z + b, j = w * N + u; if (u < 0 || w < 0 || u >= N || w >= N || area[j] || shut[j] || !inside(u + O + 0.5, w + O + 0.5)) continue; area[j] = 1; q.push(j); } }
  }
  const open = (x, z) => { if (!area) fill(); return !!area[cell(z) * N + cell(x)]; };
  const block = (x0, z0, x1, z1, h) => { for (let z = cell(z0); z <= cell(z1); z++) for (let x = cell(x0); x <= cell(x1); x++) { shut[z * N + x] = 1; top[z * N + x] = Math.max(top[z * N + x], h); } area = null; };
  // a straight way, wide enough for a body: the middle line and one on each side
  const clear = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az) || 1, n = Math.ceil(d / 0.2), sx = -(bz - az) / d * 0.35, sz = (bx - ax) / d * 0.35; for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, w = i === n ? 0 : 1; if (!open(x, z) || (w && (!open(x + sx, z + sz) || !open(x - sx, z - sz)))) return false; } return true; };
  function nearest(x, z) {
    if (open(x, z)) return { x, z }; const cx = cell(x), cz = cell(z);
    let best = null, bd = 1e9; for (let r = 1; r < 60; r++) { if (best && r > bd + 1) break; for (let a = -r; a <= r; a++) for (const [u, w] of [[cx + a, cz - r], [cx + a, cz + r], [cx - r, cz + a], [cx + r, cz + a]]) { if (u < 0 || w < 0 || u >= N || w >= N) continue; const px = u + O + 0.5, pz = w + O + 0.5, d = Math.hypot(px - x, pz - z); if (d < bd && open(px, pz)) { bd = d; best = { x: px, z: pz }; } } }
    return best;
  }
  // the corners to walk by, ending at the wanted place (or the nearest open ground to it)
  function path(ax, az, bx, bz) {
    const end = nearest(bx, bz), from = nearest(ax, az); if (!end || !from) return [];
    if (clear(ax, az, end.x, end.z)) return [end];
    const S = cell(from.z) * N + cell(from.x), E = cell(end.z) * N + cell(end.x), g = new Float32Array(N * N).fill(1e9), back = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), ex = E % N, ez = (E - ex) / N;
    const heap = [], push = (i, f) => { let k = heap.push([f, i]) - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return r[1]; };
    g[S] = 0; push(S, 0);
    while (heap.length) {
      const i = pop(); if (done[i]) continue; done[i] = 1; if (i === E) break; const x = i % N, z = (i - x) / N;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const u = x + a, w = z + b, j = w * N + u; if (u < 0 || w < 0 || u >= N || w >= N || !area[j] || done[j]) continue; if (a && b && (!area[z * N + u] || !area[w * N + x])) continue;
        let near = 0; for (const k of [j - 1, j + 1, j - N, j + N]) if (!area[k]) near = 0.6; // keep a little away from walls
        const c = g[i] + Math.hypot(a, b) + near; if (c < g[j]) { g[j] = c; back[j] = i; push(j, c + Math.hypot(u - ex, w - ez)); }
      }
    }
    if (E !== S && back[E] < 0) return [];
    const pts = []; for (let i = E; i >= 0 && i !== S; i = back[i]) pts.push({ x: i % N + O + 0.5, z: Math.floor(i / N) + O + 0.5 }); pts.reverse(); if (pts.length) pts[pts.length - 1] = end; else pts.push(end);
    const out = []; let px = from.x, pz = from.z, k = 0;
    while (k < pts.length) { let far = k; for (let j = Math.min(pts.length - 1, k + 120); j > k; j--) if (clear(px, pz, pts[j].x, pts[j].z)) { far = j; break; } out.push(pts[far]); px = pts[far].x; pz = pts[far].z; k = far + 1; }
    return out;
  }
  // how far the eye can stand back from the person before a house is in between
  function reach(x, y, z, r, theta, phi) {
    const s = Math.sin(phi), dx = s * Math.sin(theta), dy = Math.cos(phi), dz = s * Math.cos(theta);
    for (let d = 1.2; d < r + 1; d += 0.5) { const u = x + dx * d, w = z + dz * d; if (Math.abs(u) >= 109 || Math.abs(w) >= 109) break; const h = top[cell(w) * N + cell(u)]; if (h > 2.2 && h > y + dy * d - 0.3) return Math.max(3, d - 1.2); }
    return r;
  }
  return { open, block, path, reach, nearest };
}

export async function loadMap(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('walk map');
  const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (b.length !== N * N) throw new Error('walk map size'); return b;
}

const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// The camera that follows. It carries the view along, turns it to look where the person walks, and gives way to fingers:
// a turn or a zoom by hand is kept until the next walk.
export function makeFollow({ cam, carry, apply, touching, map, tall, calm }) {
  const EYE = 1.75; let on = false, t = 0, r = 0, clearR = 1e9, free = false, last = null;
  const near = () => (tall() ? 13 : 10);
  return {
    get on() { return on; },
    start() { if (!on) t = 0; on = true; free = false; last = null; r = cam.r > 30 ? near() : cam.r; clearR = 1e9; },
    stop() { on = false; },
    // p: {x, z, moving, h (heading), far (metres still to walk), dx, dz (moved this frame)}; returns true while the view is moving
    step(p, dt) {
      if (!on) return false; t += dt;
      if (last) { if (Math.abs(cam.theta - last.theta) > 0.004 || Math.abs(cam.phi - last.phi) > 0.004) free = true; if (Math.abs(cam.r / last.r - 1) > 0.004) { r = Math.min(cam.r, 60); clearR = 1e9; } }
      if (touching() > 1) { carry(p.dx, 0, p.dz); last = null; return true; }
      const ramp = Math.min(1, t / 0.9), soft = ramp * ramp * (3 - 2 * ramp), k = 1 - Math.exp(-dt * 5 * soft);
      const gx = p.x - cam.target.x - p.dx, gy = EYE - cam.target.y, gz = p.z - cam.target.z - p.dz;
      const step = soft; carry(p.dx * step + (gx + p.dx * (1 - step)) * k, gy * k, p.dz * step + (gz + p.dz * (1 - step)) * k);
      let left = Math.hypot(p.x - cam.target.x, EYE - cam.target.y, p.z - cam.target.z), a = 0, b = 0;
      if (!free && !touching()) {
        if (p.moving && p.far > 1.5 && !calm) { a = turn(p.h + Math.PI - cam.theta); const s = a * (1 - Math.exp(-dt * 2.4 * soft)), m = 1.7 * dt; cam.theta += Math.max(-m, Math.min(m, s)); }
        b = 1.33 - cam.phi; if (cam.phi > 1.12 && cam.phi < 1.45) b = 0; cam.phi += b * (1 - Math.exp(-dt * 2.6 * soft));
      }
      const c = map() ? map().reach(p.x, EYE, p.z, r, cam.theta, cam.phi) : r; clearR = c < clearR ? c : clearR + (c - clearR) * (1 - Math.exp(-dt * 1.6));
      const want = Math.min(r, clearR), z = Math.log(want / cam.r); cam.r *= Math.exp(z * (1 - Math.exp(-dt * (z < 0 && t > 1.5 ? 9 : 3) * soft)));
      apply(); last = { theta: cam.theta, phi: cam.phi, r: cam.r };
      if (!p.moving && t > 1 && left < 0.02 && Math.abs(z) < 0.004 && Math.abs(b) < 0.01) on = false;
      return true;
    },
  };
}
