// The camera inside a museum. It works like a person with a film camera: it glides along the hall behind (or in front of) you,
// and when you stand at a painting it steps back until the whole painting is in the picture, with you beside it.
// It moves the eye itself, not a point around the walker, so it can never end up inside a wall.
import { ease } from './surface-city-walk.mjs?v=9';
export const HALF = 6.4, END = 49.45, START = 0.55, SLABS = [16.5, 33.5], ARCH = 1.95;
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// how far to the side the eye may be at this place: narrow in the arches, wide in the rooms, without a step in between
export const side = (z) => { let m = HALF; for (const s of SLABS) m = Math.min(m, ARCH + Math.max(0, Math.abs(z - s) - 0.85) * 1.7); return m; };
export const free = (x, z) => z >= START - 1e-6 && z <= END + 1e-6 && Math.abs(x) <= HALF + 1e-6 && !SLABS.some((s) => Math.abs(z - s) < 0.85 && Math.abs(x) > ARCH + 1e-6);
export const roomOf = (z) => (z < SLABS[0] ? 0 : z < SLABS[1] ? 1 : 2);
// metres of open air from a point in a direction
export function air(x, z, dx, dz, max) { let d = 0; while (d < max && free(x + dx * (d + 0.1), z + dz * (d + 0.1))) d += 0.1; return Math.min(d, max); }

// where the walker stands beside a painting, and where the eye stands to see it whole. spot: {x, z, nx, nz, W, H, y}, z from the hall's front wall
export function stand(s, eyes, tan, aspect) {
  const ux = s.nz, uz = -s.nx, small = s.W < 2.8, inX = (v) => clamp(v, -5.9, 5.9), inZ = (v) => clamp(v, 1.1, 48.9); // u: along the wall, to the right as you look at it
  if (eyes) { const d = clamp(Math.max((s.W / 2 + 0.25) * 1.2 / (tan * aspect), (s.H / 2 + 0.3) / (tan * 0.7)), 1.8, Math.abs(s.nx) ? 10.5 : 13); return { x: inX(s.x + s.nx * d), z: inZ(s.z + s.nz * d) }; }
  let k = -1; const off = small ? s.W / 2 + 0.42 : s.W / 2 - 0.45, at = (q) => [s.x + s.nx * 1.35 + ux * off * q, s.z + s.nz * 1.35 + uz * off * q]; let [x, z] = at(k); if (!free(x, z) || Math.abs(x) > 5.95) { k = 1; [x, z] = at(k); } return { x: inX(x), z: inZ(z), k };
}
export function shot(s, tan, aspect, k = 1) {
  const ux = s.nz, uz = -s.nx, small = s.W < 2.8, half = (small ? s.W / 2 + 0.66 : s.W / 2 + 0.34) * 1.24, mid = small ? 0.34 * k : 0; // 1.24: the painter's lens trims the edges; // small works: room for you at the side
  const want = Math.max(half / (tan * aspect), (s.H / 2 + 0.25) / (tan * 0.60)), D = clamp(want, 2.6, s.nx ? 12.6 : s.W > 4 ? 22 : 13), wide = aspect > 1;
  let x = s.x + s.nx * D + ux * mid, z = s.z + s.nz * D + uz * mid; z = clamp(z, START, END); x = clamp(x, -side(z), side(z));
  return { x, y: clamp(s.y - (wide ? 0.06 : 0.17) * D * tan, 1.05, 3.2), z, th: Math.atan2(s.nx, s.nz), ph: Math.PI / 2 };
}
// where the eye goes while you walk: behind you or in front of you, turned aside when a wall is too near
export function trail(p, mode, dist, th = p.h) { // from the front the camera keeps the side it is on: it is you who turns to it
  const back = mode === 'front' ? th : p.h + Math.PI; let best = null;
  for (let i = 0; i <= 12; i++) for (const q of i ? [1, -1] : [1]) { const a = back + q * i * 0.2, d = air(p.x, p.z, Math.sin(a), Math.cos(a), dist), cost = i * 0.2 + Math.max(0, dist - d) * 1.1; if (!best || cost < best.cost - 0.02) best = { a, d, cost }; }
  const d = Math.max(0.9, best.d - 0.15), y = 1.62 + d * 0.13; return { x: p.x + Math.sin(best.a) * d, y, z: p.z + Math.cos(best.a) * d, th: best.a, ph: Math.PI / 2 - Math.atan2(y - 1.42, d) };
}

export function makeHallCam({ cam, camera, apply, touching, base, calm }) {
  const S = {}; let E = null, last = null, held = 0, scale = 1, was = null; const spring = (k) => (S[k] = S[k] || { v: 0 }), rest = () => { for (const k in S) S[k].v = 0; };
  const read = () => { const s = Math.sin(cam.phi) * cam.r; return { x: cam.target.x + s * Math.sin(cam.theta), y: cam.target.y + Math.cos(cam.phi) * cam.r, z: cam.target.z + s * Math.cos(cam.theta) - base, th: cam.theta, ph: cam.phi }; };
  function put(p) {
    const s = Math.sin(E.ph), fx = -s * Math.sin(E.th), fy = -Math.cos(E.ph), fz = -s * Math.cos(E.th), to = (p.x - E.x) * fx + (p.z - E.z) * fz, r = Math.max(0.4, Math.min(Math.max(1.2, to), air(E.x, E.z, -Math.sin(E.th), -Math.cos(E.th), 12))); // turn around the walker's depth
    cam.eyes = null; cam.look = 1; cam.theta = E.th; cam.phi = E.ph; cam.r = r; cam.target.set(E.x + fx * r, E.y + fy * r, E.z + fz * r + base); apply(); last = { th: cam.theta, ph: cam.phi, r: cam.r, x: cam.target.x, z: cam.target.z };
  }
  return {
    stop() { E = null; last = null; held = 0; scale = 1; was = null; }, get on() { return !!E; }, get held() { return held > 0; },
    again() { held = 0; scale = 1; },
    // p: {x, z (from the front wall), h: heading, moving, mode, spot, k}; returns true while the view changes
    step(p, dt, jump) {
      const n = touching(), tan = Math.tan(camera.fov * Math.PI / 360); if (!E || jump) { E = read(); rest(); last = null; }
      if (last) { // fingers go first
        if (Math.abs(cam.r / last.r - 1) > 0.004) { scale = clamp(scale * cam.r / last.r, 0.35, 1.5); if (n) cam.r = last.r; }
        if (Math.abs(cam.theta - last.th) > 0.003 || Math.abs(cam.phi - last.ph) > 0.003) { held = 1.6; E = read(); E.y = clamp(E.y, 0.5, 4.6); rest(); }
      }
      if (n && held) { const q = side(E.z); E.x = clamp(E.x, -q, q); E.z = clamp(E.z, START, END); put(p); return true; }
      if (held && p.moving) held = Math.max(0, held - dt); if (held) { if (was) { E.x += p.x - was.x; E.z += p.z - was.z; E.x = clamp(E.x, -side(E.z), side(E.z)); E.z = clamp(E.z, START, END); } const moved = !was || p.x !== was.x || p.z !== was.z; was = { x: p.x, z: p.z }; if (moved) put(p); return moved; }
      was = { x: p.x, z: p.z }; const s = p.spot, near = s && roomOf(clamp(s.z + s.nz * 0.6, 0.1, 49)) === roomOf(p.z), G = near ? shot(s, tan, camera.aspect, p.k) : trail(p, p.mode, 3.5 * scale, E.th), T = near ? 1.25 : 0.95, V = near ? 3.6 : 4.4;
      if (near && scale !== 1) { G.x = s.x + (G.x - s.x) * scale; G.z = s.z + (G.z - s.z) * scale; G.y = s.y + (G.y - s.y) * scale; }
      if (jump || calm) { E = { ...G, th: E.th + turn(G.th - E.th) }; rest(); } else {
        const o = { ...E }; E.x = ease(spring('x'), E.x, G.x, T, dt, V); E.y = ease(spring('y'), E.y, G.y, T, dt, 3); E.z = ease(spring('z'), E.z, G.z, T, dt, V);
        E.th = ease(spring('th'), E.th, E.th + turn(G.th - E.th), near ? 1.05 : 0.85, dt, 1.7); E.ph = ease(spring('ph'), E.ph, G.ph, 1, dt, 1);
        if (!near) { const dx = E.x - p.x, dz = E.z - p.z, d = Math.hypot(dx, dz) || 1, g = Math.max(0, 2.1 - d) * (1 - Math.exp(-dt * 9)); E.x += dx / d * g; E.z += dz / d * g; } // give way to someone who walks towards the camera
        E.z = clamp(E.z, START, END); const q = side(E.z); E.x = clamp(E.x, -q, q);
        if (['x', 'y', 'z', 'th', 'ph'].every((k) => Math.abs(E[k] - o[k]) < 2e-4) && last && !p.moving) return false;
      }
      put(p); return true;
    },
  };
}
