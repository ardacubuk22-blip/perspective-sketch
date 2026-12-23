// Walking in the city: a way round the houses for the little figures, and a camera that walks along behind yours.
export const TOWN = { w: 220, h: 420, ox: -110, oz: -110, at: [0, 0] }; // one cell per square metre; 'at' is a place that is surely open

// bytes: height x 0.25 m in the upper bits, bit 0 = it stands on the ground and stops a walker
export function makeMap(bytes, bounds = { x: 95, z0: -64, z1: 300 }, grid = TOWN) {
  const { w: N, h: M, ox: OX, oz: OZ } = grid, cellX = (v) => Math.min(N - 1, Math.max(0, Math.floor(v - OX))), cellZ = (v) => Math.min(M - 1, Math.max(0, Math.floor(v - OZ)));
  const shut = new Uint8Array(N * M), top = new Float32Array(N * M); let area = null;
  for (let i = 0; i < N * M; i++) { shut[i] = bytes ? bytes[i] & 1 : 0; top[i] = bytes ? (bytes[i] >> 1) * 0.25 : 0; }
  const inside = (x, z) => x >= -bounds.x && x <= bounds.x && z >= bounds.z0 && z <= bounds.z1;
  // the open ground that belongs together with the avenue; rooms closed in by walls are not part of it
  function fill() {
    area = new Uint8Array(N * M); const q = [cellZ(grid.at[1]) * N + cellX(grid.at[0])]; area[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % N, z = (i - x) / N; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, w = z + b, j = w * N + u; if (u < 0 || w < 0 || u >= N || w >= M || area[j] || shut[j] || !inside(u + OX + 0.5, w + OZ + 0.5)) continue; area[j] = 1; q.push(j); } }
  }
  const open = (x, z) => { if (!area) fill(); return !!area[cellZ(z) * N + cellX(x)]; };
  const block = (x0, z0, x1, z1, h) => { for (let z = cellZ(z0); z <= cellZ(z1); z++) for (let x = cellX(x0); x <= cellX(x1); x++) { shut[z * N + x] = 1; top[z * N + x] = Math.max(top[z * N + x], h); } area = null; };
  // a straight way, wide enough for a body: the middle line and one on each side
  const clear = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az) || 1, n = Math.ceil(d / 0.2), sx = -(bz - az) / d * 0.35, sz = (bx - ax) / d * 0.35; for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, w = i === n ? 0 : 1; if (!open(x, z) || (w && (!open(x + sx, z + sz) || !open(x - sx, z - sz)))) return false; } return true; };
  function nearest(x, z) {
    if (open(x, z)) return { x, z }; const cx = cellX(x), cz = cellZ(z);
    let best = null, bd = 1e9; for (let r = 1; r < 60; r++) { if (best && r > bd + 1) break; for (let a = -r; a <= r; a++) for (const [u, w] of [[cx + a, cz - r], [cx + a, cz + r], [cx - r, cz + a], [cx + r, cz + a]]) { if (u < 0 || w < 0 || u >= N || w >= M) continue; const px = u + OX + 0.5, pz = w + OZ + 0.5, d = Math.hypot(px - x, pz - z); if (d < bd && open(px, pz)) { bd = d; best = { x: px, z: pz }; } } }
    return best;
  }
  // the corners to walk by, ending at the wanted place (or the nearest open ground to it)
  function path(ax, az, bx, bz) {
    const end = nearest(bx, bz), from = nearest(ax, az); if (!end || !from) return [];
    if (clear(ax, az, end.x, end.z)) return [end];
    const S = cellZ(from.z) * N + cellX(from.x), E = cellZ(end.z) * N + cellX(end.x), g = new Float32Array(N * M).fill(1e9), back = new Int32Array(N * M).fill(-1), done = new Uint8Array(N * M), ex = E % N, ez = (E - ex) / N;
    const heap = [], push = (i, f) => { let k = heap.push([f, i]) - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return r[1]; };
    g[S] = 0; push(S, 0);
    while (heap.length) {
      const i = pop(); if (done[i]) continue; done[i] = 1; if (i === E) break; const x = i % N, z = (i - x) / N;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const u = x + a, w = z + b, j = w * N + u; if (u < 0 || w < 0 || u >= N || w >= M || !area[j] || done[j]) continue; if (a && b && (!area[z * N + u] || !area[w * N + x])) continue;
        let near = 0; for (const k of [j - 1, j + 1, j - N, j + N]) if (!area[k]) near = 0.6; // keep a little away from walls
        const c = g[i] + Math.hypot(a, b) + near; if (c < g[j]) { g[j] = c; back[j] = i; push(j, c + Math.hypot(u - ex, w - ez)); }
      }
    }
    if (E !== S && back[E] < 0) return [];
    const pts = []; for (let i = E; i >= 0 && i !== S; i = back[i]) pts.push({ x: i % N + OX + 0.5, z: Math.floor(i / N) + OZ + 0.5 }); pts.reverse(); if (pts.length) pts[pts.length - 1] = end; else pts.push(end);
    const out = []; let px = from.x, pz = from.z, k = 0;
    while (k < pts.length) { let far = k; for (let j = Math.min(pts.length - 1, k + 120); j > k; j--) if (clear(px, pz, pts[j].x, pts[j].z)) { far = j; break; } out.push(pts[far]); px = pts[far].x; pz = pts[far].z; k = far + 1; }
    return out;
  }
  // how far the eye can stand back from the person before a house is in between
  function reach(x, y, z, r, theta, phi) {
    const s = Math.sin(phi), dx = s * Math.sin(theta), dy = Math.cos(phi), dz = s * Math.cos(theta);
    for (let d = 1.2; d < r + 1; d += 0.5) { const u = x + dx * d, w = z + dz * d; if (u <= OX + 1 || w <= OZ + 1 || u >= OX + N - 1 || w >= OZ + M - 1) break; const h = top[cellZ(w) * N + cellX(u)]; if (h > 2.2 && h > y + dy * d - 0.3) return Math.max(3, d - 1.2); }
    return r;
  }
  // the first house wall a line of sight meets, in metres from the eye
  function wall(o, d, max) { for (let t = 0.5; t < max; t += 0.35) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < 0) return max; if (x <= OX + 1 || z <= OZ + 1 || x >= OX + N - 1 || z >= OZ + M - 1) continue; const h = top[cellZ(z) * N + cellX(x)]; if (h > 2.2 && y < h) return t; } return max; }
  return { open, clear, wall, block, path, reach, nearest };
}

export async function loadMap(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('walk map');
  const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (b.length !== TOWN.w * TOWN.h) throw new Error('walk map size'); return b;
}

const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clampTo = (v, m) => Math.max(-m, Math.min(m, v));
// a spring that never overshoots: smooth to start, smooth to stop. s = { v } keeps the speed between frames
export function ease(s, x, to, time, dt, max = Infinity) {
  if (dt <= 0) return x; const w = 2 / time, q = w * dt, e = 1 / (1 + q + 0.48 * q * q + 0.235 * q * q * q), d = clampTo(x - to, max * time), goal = x - d, t = (s.v + w * d) * dt;
  s.v = (s.v - w * t) * e; return goal + (d + t) * e;
}

// How a person walks: sets off gently, turns in a curve, hurries when the way is long and slows down before standing still.
// o: { x, z, h, v, way: [{x, z}…] }  drive: { h, v } while a hand steers instead
export function stroll(o, dt, map, { drive = null, pace = 2.1, hurry = 4, kick = 2.4, brake = 2.2 } = {}) {
  if (o.v === undefined) { o.v = 0; o.w = { v: 0 }; } const ox = o.x, oz = o.z, open = (x, z) => !map || map.open(x, z); let far = 0;
  if (drive) {
    o.way = []; o.h = turn(o.h + clampTo(turn(drive.h - o.h) * (1 - Math.exp(-dt * 8)), 5 * dt)); const want = drive.v * Math.max(0.15, Math.cos(turn(drive.h - o.h)));
    o.v += clampTo(want - o.v, (want > o.v ? Math.max(4.5, kick) : Math.max(8, kick * 1.6)) * dt); const s = o.v * dt * (drive.back ? -1 : 1), nx = o.x + Math.sin(o.h) * s, nz = o.z + Math.cos(o.h) * s;
    if (open(nx, nz)) { o.x = nx; o.z = nz; } else if (open(nx, o.z)) o.x = nx; else if (open(o.x, nz)) o.z = nz; // slide along the wall
  } else if (o.way && o.way.length) {
    const near = (q) => Math.hypot(q.x - o.x, q.z - o.z);
    while (o.way.length > 1 && (near(o.way[0]) < 0.15 || (near(o.way[0]) < 1 + o.v * 0.45 && (!map || map.clear(o.x, o.z, o.way[1].x, o.way[1].z))))) o.way.shift();
    let px = o.x, pz = o.z; for (const q of o.way) { far += Math.hypot(q.x - px, q.z - pz); px = q.x; pz = q.z; }
    o.fast = far > (o.fast ? 7 : kick > 4 ? 9 : 24); const q = o.way[0], d = near(q), to = Math.atan2(q.x - o.x, q.z - o.z), off = turn(to - o.h);
    let want = Math.min(o.fast ? hurry : pace, Math.sqrt(2 * brake * far) + 0.12) * Math.max(0.12, Math.cos(clampTo(off, 1.45)));
    o.v += clampTo(want - o.v, (want > o.v ? kick : Math.max(5, brake * 2)) * dt); o.h = turn(o.h + clampTo(off * (1 - Math.exp(-dt * 7)), (kick > 4 ? 6.5 : 4.2) * dt));
    const s = Math.min(o.v * dt, far); let a = Math.abs(turn(to - o.h)) > 0.9 || d < 0.5 ? to : o.h, nx = o.x + Math.sin(a) * s, nz = o.z + Math.cos(a) * s;
    if (!open(nx, nz) || Math.hypot(q.x - nx, q.z - nz) > d + 0.001) { const k = Math.min(1, s / (d || 1)); nx = o.x + (q.x - o.x) * k; nz = o.z + (q.z - o.z) * k; }
    if (!open(nx, nz) && open(o.x, o.z)) { if (open(nx, o.z) && Math.abs(nx - o.x) > s * 0.3) nz = o.z; else if (open(o.x, nz) && Math.abs(nz - o.z) > s * 0.3) nx = o.x; } // a fast runner slides round the corner
    o.x = nx; o.z = nz; if (o.way.length === 1 && near(q) < 0.03) { o.x = q.x; o.z = q.z; o.way = []; }
  } else { o.v = Math.max(0, o.v - 5 * dt); if (o.v < 0.02) o.v = 0; }
  o.far = far; o.gone = Math.hypot(o.x - ox, o.z - oz); o.moving = o.gone > 1e-5;
  // where the walker is looking: a few steps ahead along the way, so a camera can turn before the corner
  o.aim = o.h; if (!drive && o.way && o.way.length) { let left = 2.2 + o.v * 0.7, x = o.x, z = o.z; for (const q of o.way) { const d = Math.hypot(q.x - x, q.z - z); if (d >= left) { x += (q.x - x) * left / d; z += (q.z - z) * left / d; left = 0; break; } left -= d; x = q.x; z = q.z; } if (Math.hypot(x - o.x, z - o.z) > 0.8) o.aim = Math.atan2(x - o.x, z - o.z); }
  return o;
}

// The camera that walks along, in three views: from behind, from the front, or through the walker's own eyes.
// It gives way to fingers: a turn or a zoom by hand is kept.
export const MODES = ['behind', 'front', 'eyes'];
export function makeFollow({ cam, carry, apply, touching, map, tall, calm, eyes = 1.64, onMode = () => {} }) {
  let on = false, t = 0, mode = 'behind', far = { behind: 0, front: 0 }, clearR = 1e9, free = 0, last = null, e = 0, off = null;
  const sp = { th: { v: 0 }, ph: { v: 0 }, r: { v: 0 }, e: { v: 0 }, x: { v: 0 }, y: { v: 0 }, z: { v: 0 }, l: { v: 0 } }; let lead = 0;
  let size = 1; const near = (m) => far[m] || size * (m === 'front' ? (tall() ? 8 : 6.5) : (tall() ? 9.5 : 8)), rest = () => { for (const k in sp) sp[k].v = 0; };
  const f = {
    get on() { return on; }, get mode() { return mode; }, get eye() { return e; },
    start() { if (!on) { t = 0; rest(); off = null; last = null; e = 0; clearR = 1e9; if (cam.r <= 30 && size === 1 && mode !== 'eyes') far[mode] = Math.max(5, cam.r); } on = true; free = 0; },
    // how far to stand back: 1 in the street, less in a room, more behind a bus
    resize(k) { if (k === size) return; size = k; far = { behind: 0, front: 0 }; clearR = 1e9; },
    stop() { on = false; cam.eyes = null; cam.look = 1; e = 0; },
    set(m) { if (!MODES.includes(m)) return; mode = m; free = 0; clearR = 1e9; t = Math.min(t, 0.5); f.start(); onMode(m); },
    // p: {x, z, aim, v, moving, bob, busy (steered or strolling)}; returns true while the view is changing
    step(p, dt) {
      if (!on) return false; t += dt; const n = touching();
      if (last) {
        if (Math.abs(cam.theta - last.theta) > 0.003 || Math.abs(cam.phi - last.phi) > 0.003) { free = 2.6; sp.th.v = sp.ph.v = 0; }
        if (Math.abs(cam.r / last.r - 1) > 0.004) { if (mode === 'eyes') { if (cam.r > 6.2) f.set('behind'); } else { far[mode] = Math.max(5, Math.min(cam.r, 60)); clearR = 1e9; } sp.r.v = 0; }
        if (off && !cam.eyes) { off.x += cam.target.x - last.x; off.y += cam.target.y - last.y; off.z += cam.target.z - last.z; }
      }
      if (free && !n && p.busy) { free = Math.max(0, free - dt); }
      const E = mode === 'eyes', was = [cam.theta, cam.phi, cam.r, cam.target.x, cam.target.y, cam.target.z];
      if (!free && !n) {
        if (!calm || E || !last) { let want = mode === 'front' ? p.aim : p.aim + Math.PI; if (p.hold && mode === 'front') { want = cam.theta; const R = near(mode), see = (a) => (map() ? map().reach(p.x, p.mid || 1.6, p.z, R, a, cam.phi) : R); if (see(want) < R - 1) for (let i = 1; i < 13; i++) { const s = [1, -1].map((k) => cam.theta + k * i * 0.25).find((a) => see(a) >= R - 0.5); if (s !== undefined) { want = s; break; } } } if (p.moving || !p.still || t < 3) cam.theta = ease(sp.th, cam.theta, cam.theta + turn(want - cam.theta), E ? 0.42 : t < 2.5 ? 0.85 : 0.62, dt, E ? 2.4 : 2); }
        cam.phi = ease(sp.ph, cam.phi, cam.brush ? (cam.brush.tilt || (E ? 1.40 : 1.06)) : E ? (p.look || 1.535) : mode === 'front' ? 1.42 : p.tilt || 1.37, 0.7, dt);
      }
      e = ease(sp.e, e, E ? 1 : 0, 0.42, dt); if (E && e > 0.9985) e = 1; if (!E && e < 0.0015) e = 0;
      const r = E ? 5 : near(mode), c = E || !map() ? r : map().reach(p.x, p.mid || 1.6, p.z, r, cam.theta, cam.phi); clearR = c < clearR ? c : clearR + (c - clearR) * (1 - Math.exp(-dt * 1.4));
      if (n < 2) cam.r = Math.exp(ease(sp.r, Math.log(cam.r), Math.log(Math.min(r, clearR)), clearR < r - 0.2 && t > 2 ? 0.22 : 0.55, dt));
      lead = ease(sp.l, lead, mode === 'behind' ? Math.min(0.9, p.v * 0.22) : 0, 0.8, dt);
      const s = Math.sin(cam.phi), dx = s * Math.sin(cam.theta) * cam.r, dy = Math.cos(cam.phi) * cam.r, dz = s * Math.cos(cam.theta) * cam.r, bob = calm ? 0 : p.bob || 0, hx = p.x + Math.sin(p.aim) * 0.1, hy = (p.eye || eyes + 0.05) + bob, hz = p.z + Math.cos(p.aim) * 0.1;
      const wx = (p.x + Math.sin(p.aim) * lead) * (1 - e) + (hx - dx) * e, wy = (p.mid || 1.5) * (1 - e) + (hy - dy) * e, wz = (p.z + Math.cos(p.aim) * lead) * (1 - e) + (hz - dz) * e;
      if (!off) off = { x: cam.target.x - wx, y: cam.target.y - wy, z: cam.target.z - wz };
      if (n < 2) for (const k of ['x', 'y', 'z']) off[k] = Math.abs(off[k]) < 1e-4 ? 0 : ease(sp[k], off[k], 0, 0.6, dt);
      const inside = e === 1 && Math.hypot(off.x, off.y, off.z) < 0.02; cam.eyes = inside ? { x: hx, y: hy, z: hz } : null; cam.look = e > 0.5 ? -1 : 1; if (inside) off = { x: 0, y: 0, z: 0 };
      carry(wx + off.x - cam.target.x, wy + off.y - cam.target.y, wz + off.z - cam.target.z);
      const now = [cam.theta, cam.phi, cam.r, cam.target.x, cam.target.y, cam.target.z], changed = now.some((v, i) => Math.abs(v - was[i]) > 2e-4);
      if (changed) apply(); last = { theta: cam.theta, phi: cam.phi, r: cam.r, x: cam.target.x, y: cam.target.y, z: cam.target.z };
      if (!changed && !p.moving && t > 1.5 && !E && !n) f.stop();
      return changed;
    },
  };
  return f;
}
