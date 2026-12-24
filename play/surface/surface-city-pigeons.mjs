// Pigeons of the avenue: colourful ones with patterned wings, and some plump white ones with two dot eyes (Sakine's kind).
// They peck along the pavements, step round people and fly up when someone comes close.
import { stroll } from './surface-city-walk.mjs?v=9';

const PAINT = [0x2f9c8c, 0xe75480, 0x7a3fb0, 0xb8e04a, 0xf0a030, 0x3b7fd6], WING = [0xffffff, 0xffe066, 0xff8fb1, 0x1f2d4a];

export function createPigeons({ THREE, group, map, camera, me, spots, kit, rnd = Math.random, count = 16 }) {
  const { part, at, ball } = kit, cone = new THREE.ConeGeometry(0.025, 0.1, 6), tail = new THREE.BoxGeometry(0.09, 0.02, 0.2);
  const birds = [], root = new THREE.Group(); group.add(root);
  for (let i = 0; i < count; i++) {
    const white = i % 4 === 0, c = PAINT[Math.floor(rnd() * PAINT.length)], w = white ? 0xf7f5f2 : c;
    const bodyList = [[ball(0.16, 12, 9), w, at(0, 0.2, 0, white ? 1.25 : 1, white ? 1.05 : 0.8, white ? 1.1 : 1.35)], [tail, white ? 0xe8e4df : c, at(0, 0.22, -0.26)]];
    if (!white) bodyList.push([ball(0.12, 10, 8), WING[Math.floor(rnd() * WING.length)], at(0, 0.23, -0.04, 0.7, 0.35, 1.1)]);
    const headList = [[ball(0.09, 10, 8), w, at(0, 0.36, 0.14)], [cone, 0xd9a441, at(0, 0.34, 0.25, 1, 1, 1, Math.PI / 2, 0, 0)], [ball(0.022, 6, 5), 0x1a1a1a, at(-0.045, 0.4, 0.2)], [ball(0.022, 6, 5), 0x1a1a1a, at(0.045, 0.4, 0.2)]];
    if (white) headList.push([ball(0.035, 6, 5), 0xff9db0, at(-0.07, 0.34, 0.2)], [ball(0.035, 6, 5), 0xff9db0, at(0.07, 0.34, 0.2)]);
    const g = new THREE.Group(), body = part(bodyList), head = part(headList); g.add(body, head); root.add(g);
    const p = spots[Math.floor(rnd() * spots.length)], q = map.nearest(p[0] + (rnd() - 0.5) * 6, p[1] + (rnd() - 0.5) * 6) || { x: p[0], z: p[1] };
    birds.push({ g, body, head, x: q.x, z: q.z, h: rnd() * 6.28, v: 0, tx: q.x, tz: q.z, state: 'walk', t: 0, pace: 0.5 + rnd() * 0.4, phase: rnd() * 9, lift: 0 });
  }
  const pick = (o) => { const p = spots[Math.floor(rnd() * spots.length)], q = map.nearest(p[0] + (rnd() - 0.5) * 8, p[1] + (rnd() - 0.5) * 8); if (q) { o.tx = q.x; o.tz = q.z; } o.state = 'walk'; o.t = 4 + rnd() * 6; };
  // true while anything is moving or pecking
  function tick(dt, now) {
    let busy = false; const cx = camera.position.x, cz = camera.position.z;
    for (const o of birds) {
      const d = Math.hypot(o.x - cx, o.z - cz); o.g.visible = d < 80 && d > 0.8; if (!o.g.visible) continue; busy = true;
      const near = Math.hypot(o.x - me.x, o.z - me.z); o.t -= dt; const ph = now / 1000 + o.phase;
      if (o.state !== 'flee' && near < 2.6) { o.state = 'flee'; o.t = 1.3; const a = Math.atan2(o.x - me.x, o.z - me.z), q = map.nearest(o.x + Math.sin(a) * 6, o.z + Math.cos(a) * 6); if (q) { o.tx = q.x; o.tz = q.z; } }
      if (o.state === 'flee') { stroll(o, dt, map, { drive: { h: Math.atan2(o.tx - o.x, o.tz - o.z), v: 2.4 } }); o.lift = Math.sin(Math.PI * Math.min(1, Math.max(0, 1.3 - o.t) / 1.3)) * 0.7; if (o.t <= 0) { o.state = 'walk'; o.t = 2; o.lift = 0; } }
      else if (o.state === 'walk') { stroll(o, dt, map, { drive: { h: Math.atan2(o.tx - o.x, o.tz - o.z), v: o.pace } }); if (Math.hypot(o.tx - o.x, o.tz - o.z) < 0.4 || o.t <= 0) { if (rnd() < 0.5) { o.state = 'peck'; o.t = 1.5 + rnd() * 2.5; } else pick(o); } }
      else if (o.state === 'peck') { if (o.t <= 0) pick(o); }
      const walking = o.state === 'walk' || o.state === 'flee';
      o.g.position.set(o.x, o.lift, o.z); o.g.rotation.y = o.h; o.g.rotation.z = walking ? Math.sin(ph * 9) * 0.03 : 0;
      o.body.position.y = walking ? Math.abs(Math.sin(ph * 9)) * 0.025 : 0;
      const peck = o.state === 'peck'; o.head.position.set(0, peck ? -0.14 : 0, peck ? 0.1 : 0);
    }
    return busy;
  }
  return { tick, birds, show(v) { root.visible = v; } };
}
