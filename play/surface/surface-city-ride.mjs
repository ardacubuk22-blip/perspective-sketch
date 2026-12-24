// Riding: how the horse moves at every speed, and what it does when you call it, sit on it or leave it.
// One horse, two places: it waits in the town and it belongs to the wanderer in the City of Long Shadows.
import { stroll } from './surface-city-walk.mjs?v=9';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k, ramp = (v, P) => { let i = 0; while (i < P.length - 2 && v > P[i + 1][0]) i++; const [a, x] = P[i], [b, y] = P[i + 1]; return mix(x, y, clamp((v - a) / (b - a))); };
export const TOP = 9.4, SEAT = 1.60; // metres a second at full stretch; height of the rider's hips
// one step in metres, and the share of it a hoof stays on the ground: the reach of a leg is the same at every speed, the flight grows
export const stride = (v) => ramp(v, [[0, 1.42], [1.4, 1.42], [3.6, 2.3], [6, 3.1], [10, 4.3]]), hold = (v) => clamp(0.90 / stride(v), 0.2, 0.63);
// when each leg sets down, as parts of a step: walk (four beats), trot (two, crosswise), canter (three)
export function beats(v) { const t = clamp((v - 1.7) / 0.9), c = clamp((v - 4.6) / 1.2), m = (w, r, k) => mix(mix(w, r, t), k, c); return { hindL: 0, foreL: m(0.25, 0.5, 0.38), hindR: m(0.5, 0.5, 0.36), foreR: m(0.75, 1, 0.70) }; }
export function reach(l1, l2, dz, dy, bend) { const d = clamp(Math.hypot(dz, dy), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.002), a = Math.atan2(dz, dy), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), c = Math.acos(clamp((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d), -1, 1)); return [a + b * bend, a - c * bend]; }
const ease = (t) => t * t * (3 - 2 * t);
export function step(p, h) { p = ((p % 1) + 1) % 1; if (p < h) return { z: 0.5 - p / h, up: 0, air: 0 }; const u = (p - h) / (1 - h); return { z: -0.5 + ease(u), up: Math.sin(Math.PI * Math.pow(u, 0.85)), air: u }; }

// moves the bones of the horse. land(leg, x, z, strength) is called when a hoof comes down
export function gait(horse, land = () => {}) {
  const B = horse.by; let ph = 0, v = 0, run = 0, hx = 0, lean = 0, lastH = null; const down = {}; const out = { y: 0, pitch: 0, roll: 0, run: 0 };
  const leg = (b1, b2, r1, r2, dz, dy, k) => { const [a, c] = reach(Math.hypot(...r1), Math.hypot(...r2), dz, dy, k), t1 = -(a - Math.atan2(r1[1], -r1[0])), t2 = -(c - Math.atan2(r2[1], -r2[0])); b1.rotation.x = t1; b2.rotation.x = t2 - t1; return t2; };
  return (x, z, h, speed, dt, t, look = 0) => {
    v += (speed - v) * (1 - Math.exp(-dt * 9)); const C = stride(v), H = hold(v), go = clamp(v / 1.0), O = beats(v); ph += v * dt / C; run += (clamp((v - 4.4) / 2.6) - run) * (1 - Math.exp(-dt * 4)); const trot = clamp((v - 1.7) / 0.9) * (1 - run), S = C * H * go;
    const w = lastH === null || dt <= 0 ? 0 : turn(h - lastH) / Math.max(dt, 1e-3); lastH = h; lean += (clamp(-w * v * 0.018, -0.16, 0.16) - lean) * (1 - Math.exp(-dt * 5));
    const c1 = ph * TAU, bob = go * ((1 - run) * (0.010 + 0.030 * trot) * Math.cos(c1 * 2 + 0.6) + run * 0.065 * Math.cos(c1 - 0.9)), pitch = go * ((1 - run) * 0.010 * Math.sin(c1 * 2) + run * 0.075 * Math.sin(c1 - 0.5)), roll = 0.014 * go * (1 - run) * Math.sin(c1) + lean;
    const R = horse.base, body = B.body, dr = 0.035 + 0.015 * run - bob; R.position.set(x, 0, z); R.rotation.y = h; body.position.y = body.userData.rest.y - dr; body.rotation.set(pitch, 0, roll);
    for (const [n, sx] of [['L', 1], ['R', -1]]) {
      { const o = O['fore' + n], f = step(ph + o, H), F = B['fore' + n], r = F.userData.rest, q = f.z * S, sh = q * 0.36, lift = 0.17 + 0.05 * trot + 0.13 * run, dz = -pitch * r.z; F.position.set(r.x, r.y, r.z + sh); const a = leg(F, B['fcan' + n], [-0.49, 0.045], [-0.44, 0], q - sh + 0.045, 1.05 - dr + dz + sx * roll * 0.15 - (0.12 + f.up * lift * go), 1); B['fhoof' + n].rotation.x = -a - pitch + (f.air ? (1.0 + 0.4 * run) * Math.sin(Math.PI * Math.min(1, f.air * 1.15)) * go : f.z < -0.36 ? (-0.36 - f.z) * 3 * go : 0); }
      { const o = O['hind' + n], f = step(ph + o, H), G = B['hind' + n], r = G.userData.rest, q = f.z * S, hs = q * 0.16, lift = 0.13 + 0.05 * trot + 0.12 * run, dz = -pitch * r.z; G.position.set(r.x, r.y, r.z + hs); const fem = 0.26 + q * 0.42 + f.up * (0.20 + 0.12 * run) * go, l0 = Math.hypot(0.38, 0.10), t0 = -(fem - Math.atan2(0.10, 0.38)); G.rotation.x = t0; const kz = Math.sin(fem) * l0, ky = Math.cos(fem) * l0, l1 = [-0.26, -0.20], l2 = [-0.40, 0.035], [a, b] = reach(Math.hypot(...l1), Math.hypot(...l2), q - hs - 0.065 - kz, 1.14 - dr + dz + sx * roll * 0.15 - ky - (0.10 + f.up * lift * go), -1), u1 = -(a - Math.atan2(l1[1], -l1[0])), u2 = -(b - Math.atan2(l2[1], -l2[0])); B['gask' + n].rotation.x = u1 - t0; B['hcan' + n].rotation.x = u2 - u1; B['hhoof' + n].rotation.x = -u2 - pitch + (f.air ? 0.8 * Math.sin(Math.PI * Math.min(1, f.air * 1.2)) * go : 0); }
      for (const [k, fz] of [['fore', 0.6], ['hind', -0.6]]) { const i = Math.floor(ph + O[k + n]); if (down[k + n] !== undefined && i > down[k + n] && go > 0.3) land(k + n, x + Math.sin(h) * fz + Math.cos(h) * sx * 0.16, z + Math.cos(h) * fz - Math.sin(h) * sx * 0.16, go * (0.55 + 0.45 * run), run); down[k + n] = i; }
    }
    const nod = go * mix(Math.sin(c1 * 2 + 0.8), Math.sin(c1 - 0.2) * 1.6, run); hx += (clamp(look, -1.1, 1.1) * (1 - run) + clamp(w * 0.16, -0.3, 0.3) * go - hx) * (1 - Math.exp(-dt * 2.5));
    B.neck1.rotation.set(0.045 * nod + 0.02 * Math.sin(t * 0.7) + 0.20 * run - pitch * 0.6, hx * 0.25, -roll * 0.5); B.neck2.rotation.set(0.030 * nod + 0.10 * run, hx * 0.30, 0); B.head.rotation.set(-0.050 * nod + 0.05 * Math.sin(t * 0.43) * (1 - run) - 0.20 * run, hx * 0.30 + 0.05 * Math.sin(t * 0.31) * (1 - run), 0.03 * Math.sin(t * 0.5));
    B.tail1.rotation.set(0.05 * Math.sin(t * 0.9) + 0.18 * trot + 0.62 * run + 0.06 * run * Math.sin(c1), 0, 0.10 * Math.sin(t * 1.3) + 0.05 * go * Math.sin(c1)); B.tail2.rotation.set(0.10 * Math.sin(t * 1.1 + 1) + 0.12 * trot + 0.25 * run + 0.10 * run * Math.sin(c1 - 1), 0, 0.16 * Math.sin(t * 1.3 - 0.9)); horse.flush();
    out.y = -dr; out.pitch = pitch; out.roll = roll; out.run = run; out.trot = trot; out.beat = c1; return out;
  };
}

// the horse as a being with a will: at home, called, ridden, left standing, on its way back
// S: { horse, map(), home() -> {x, z, h, v}, land, near(): the visitor }
export function steed({ horse, map, home, land, me, limit = 1e9, onHome = () => {} }) {
  const move = gait(horse, land), q0 = home(), o = { x: q0.x, z: q0.z, h: q0.h, v: 0, way: [] }; let state = 'home', wait = 0, dock = 0, from = null, up = 0, side = null, pose = null, seen = true;
  const far = () => Math.hypot(me.x - o.x, me.z - o.z), snap = () => { const q = home(); Object.assign(o, { x: q.x, z: q.z, h: q.h, v: 0, way: [] }); state = 'home'; onHome(); };
  const api = { get state() { return state; }, get at() { return o; }, far, snap, show(v) { seen = v; horse.body.visible = horse.shade.visible = v; },
    call() { if (state === 'ridden') return false; const m = map(); if (!m) return false; if (far() > 46) { const b = m.path(me.x, me.z, o.x, o.z); let left = 38, x = me.x, z = me.z; for (const p of b) { const d = Math.hypot(p.x - x, p.z - z); if (d >= left) { x += (p.x - x) * left / d; z += (p.z - z) * left / d; left = 0; break; } left -= d; x = p.x; z = p.z; } if (m.open(x, z)) { o.x = x; o.z = z; o.h = Math.atan2(me.x - x, me.z - z); o.v = 5; } } state = 'come'; o.way = m.path(o.x, o.z, me.x, me.z); return true; },
    mount(quick) { if (state === 'ridden') return; if (quick) { Object.assign(o, { x: me.x, z: me.z, h: me.h }); up = 1; side = [0, 0]; } else { side = [me.x - o.x, me.z - o.z]; up = 0; me.x = me.tx = me.forX = o.x; me.z = me.tz = me.forZ = o.z; me.h = me.aim = o.h; } me.way = []; me.v = quick ? me.v : 0; me.ride = api; state = 'ridden'; },
    // you get down on the left, or wherever there is room
    leave() { if (state !== 'ridden') return; me.ride = null; state = 'wait'; wait = 6; o.way = []; const m = map(); for (const [a, b] of [[1.15, 0.1], [-1.15, 0.1], [0, -2], [0, 2]]) { const x = o.x + Math.cos(o.h) * a + Math.sin(o.h) * b, z = o.z - Math.sin(o.h) * a + Math.cos(o.h) * b; if (!m || m.open(x, z)) { me.x = me.tx = me.forX = x; me.z = me.tz = me.forZ = z; break; } } me.way = []; me.v = 0; },
    release() { if (me.ride === api) me.ride = null; snap(); },
    // for the rider: how high, how far still from the saddle, how the back swings
    seat() { const k = ease(clamp(up)); return { k, y: SEAT + (pose ? pose.y : 0), dx: side ? side[0] * (1 - k) : 0, dz: side ? side[1] * (1 - k) : 0, hop: Math.sin(Math.PI * k) * 0.45, pitch: pose ? pose.pitch : 0, roll: pose ? pose.roll : 0, run: pose ? pose.run : 0, trot: pose ? pose.trot || 0 : 0, beat: pose ? pose.beat : 0 }; },
    step(dt, t) { // true while it is on the move
      const m = map(); let look = 0, v = 0;
      if (state === 'ridden') { up += dt / 0.55; o.x = me.x; o.z = me.z; o.h += turn(me.h - o.h) * (1 - Math.exp(-dt * 11)); v = me.v || 0; }
      else if (state === 'home') { const q = home(); o.x = q.x; o.z = q.z; o.h = q.h; v = q.v || 0; if (far() < 5) look = turn(Math.atan2(me.x - o.x, me.z - o.z) - o.h); }
      else if (state === 'dock') { dock += dt / 1.1; const q = home(), k = ease(clamp(dock)); o.x = mix(from.x, q.x, k); o.z = mix(from.z, q.z, k); o.h = from.h + turn(q.h - from.h) * k; v = 0.9 * Math.sin(Math.PI * k); if (dock >= 1) { state = 'home'; o.v = 0; onHome(); } }
      else {
        if (state === 'come' && far() < 2.5) { state = 'wait'; wait = 25; o.way = []; }
        if (state === 'come' && o.way.length) { const e = o.way[o.way.length - 1]; if (Math.hypot(e.x - me.x, e.z - me.z) > 3) o.way = m.path(o.x, o.z, me.x, me.z); } else if (state === 'come') { state = 'wait'; wait = 25; }
        if (state === 'wait') { wait -= dt; look = turn(Math.atan2(me.x - o.x, me.z - o.z) - o.h); if (far() < 3.4) wait = Math.max(wait, 4); if (wait <= 0) { const q = home(); state = 'back'; o.way = m ? m.path(o.x, o.z, q.x, q.z) : []; } }
        if (state === 'back') { const q = home(); if (far() > limit) { snap(); return false; } if (Math.hypot(q.x - o.x, q.z - o.z) < 1.6 || !o.way.length) { state = 'dock'; dock = 0; from = { x: o.x, z: o.z, h: o.h }; } }
        stroll(o, dt, m, { pace: 3.4, hurry: state === 'come' ? 8 : 5.5, kick: 3.6, brake: 3 }); v = o.v;
      }
      pose = move(o.x, o.z, o.h, v, dt, t, look); return state !== 'home' || v > 0;
    } };
  return api;
}
