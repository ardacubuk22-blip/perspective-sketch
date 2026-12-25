// The people of the city as small solid figures: a coat, a head with hair and hat, arms and legs that really walk.
// The step length follows the distance covered, so the feet do not slide.
import { COLORS, SKIN, HAIR } from './surface-city-people-core.mjs';
import { soft } from './surface-city-paint.mjs?v=6';

export const EYES = 1.64; // height of the eyes above the street
export function createFigures(THREE) {
  const V = THREE.Vector3, C = (s) => new THREE.Color(s), sun = new V(0.78, 0.66, 0.6).normalize();
  const U = { night: { value: 0 }, mark: { value: 0 }, sun: { value: sun } };
  const skinM = new THREE.ShaderMaterial({ uniforms: U, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 c,n,o; varying float z; void main(){ c=color; o=position; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); z=gl_Position.w; }',
    fragmentShader: `uniform float night,mark; uniform vec3 sun; varying vec3 c,n,o; varying float z;
      void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; float l=dot(N,sun)*.5+.5, s=smoothstep(.34,.70,l);
        vec3 day=mix(vec3(.46,.50,.66),vec3(1.16,1.05,.88),s)*(.90+.10*N.y), dark=mix(vec3(.17,.20,.36),vec3(.46,.38,.36),smoothstep(-.3,.9,N.y+.4*N.x)); vec3 k=c*mix(day,dark,night);
        float h=abs(fract((o.x+o.y*.8+o.z*.5)*46.)-.5)*2.; k*=1.-smoothstep(.55,.95,h)*(1.-s)*.26*(1.-smoothstep(9.,20.,z))*smoothstep(1.6,4.5,z)*(1.-night*.6);
        gl_FragColor=vec4(k,mix(1.,min(.42,1./max(z,1.1)),mark));
        #include <colorspace_fragment>
      }` });
  // long evening shadow, one picture for everyone
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 128; { const g = sc.getContext('2d'), q = g.createLinearGradient(0, 128, 0, 0); q.addColorStop(0, 'rgba(18,22,52,.62)'); q.addColorStop(1, 'rgba(18,22,52,.12)'); g.fillStyle = q; g.filter = 'blur(3px)'; g.beginPath(); g.moveTo(24, 122); g.lineTo(18, 60); g.quadraticCurveTo(16, 34, 26, 30); g.arc(32, 18, 10, 2.4, 0.7); g.quadraticCurveTo(48, 34, 46, 60); g.lineTo(40, 122); g.closePath(); g.fill(); }
  const shT = new THREE.CanvasTexture(sc), shM = soft(THREE, new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), false);
  const shG = new THREE.PlaneGeometry(1.05, 2.7); shG.translate(0, 1.3, 0); shG.rotateX(-Math.PI / 2); shG.rotateY(Math.atan2(sun.x, sun.z));
  const ringM = soft(THREE, new THREE.MeshBasicMaterial({ color: 0xe07a35, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), false), ringG = new THREE.RingGeometry(0.36, 0.43, 40); ringG.rotateX(-Math.PI / 2);

  // many small pieces, one mesh for each part that moves
  function part(list) {
    const P = [], N = [], K = [], n3 = new THREE.Matrix3(), v = new V();
    for (const [geo, color, m] of list) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, c = C(color); n3.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b); } geo.dispose(); if (g !== geo) g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return new THREE.Mesh(g, skinM);
  }
  const at = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(sx, sy, sz));
  const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), rod = (r0, r1, h, s = 10) => { const g = new THREE.CylinderGeometry(r0, r1, h, s); g.translate(0, -h / 2, 0); return g; };
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 18);

  // the magic brush, taller than its painter; every stage adds something to it
  const TIP = ['#5f9e4a', '#d9364a', '#ee7a52', '#9fd0e6', '#3b3f9e', '#f2b632'];
  function wand(L, g) {
    const wood = g < 4 ? '#8a5a32' : g < 6 ? '#3a3f6a' : '#7a2f3f', wood2 = ['#a87444', '#a87444', '#f3e2bd', '#dfe6ea', '#7f8ad6', '#f2cf6a'][g - 1], gold = g > 3 ? '#e8bf55' : '#9a9384';
    for (let i = 0; i < 12; i++) L.push([rod(0.021 + 0.0006 * i, 0.0204 + 0.0006 * i, 0.171, 8), i % 2 && g > 1 ? wood2 : wood, at(0, -0.78 + 0.17 * i, 0)]);
    L.push([ball(0.034, 8, 6), gold, at(0, -0.95, 0)], [rod(0.052, 0.036, 0.13, 12), gold, at(0, 1.2, 0)], [lathe([[0.05, 0], [0.095, 0.10], [0.088, 0.2], [0.05, 0.33], [0.012, 0.44], [0, 0.46]]), '#3b2f28', at(0, 1.19, 0, 0.94, 0.72, 0.94)], [lathe([[0.075, 0], [0.098, 0.06], [0.085, 0.15], [0.045, 0.27], [0.01, 0.37], [0, 0.38]]), TIP[g - 1], at(0, 1.27, 0)]);
    if (g > 1) for (let i = 0; i < 9; i++) { const a = i * 1.9; L.push([ball(0.034, 6, 5), i % 3 === 2 ? '#d9364a' : '#4f8f45', at(Math.sin(a) * 0.036, 0.32 + i * 0.085, Math.cos(a) * 0.036, 0.8, i % 3 === 2 ? 0.8 : 1.5, 0.5, 0.5, a, 0)]); }
    if (g > 2) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; L.push([ball(0.022, 6, 5), i % 2 ? '#ee6a4e' : '#1f8c8a', at(Math.sin(a) * 0.056, 1.13, Math.cos(a) * 0.056)]); }
    if (g > 3) for (let i = 0; i < 3; i++) { const a = i * 2.094; L.push([ball(0.042, 12, 9), '#d5edf6', at(Math.sin(a) * 0.115, 1.06 + i * 0.03, Math.cos(a) * 0.115)], [ball(0.014, 6, 5), '#ffffff', at(Math.sin(a) * 0.14, 1.085 + i * 0.03, Math.cos(a) * 0.14)]); }
    if (g > 4) L.push([new THREE.TorusGeometry(0.13, 0.013, 6, 22, 4.2), '#f7e3a0', at(0, 1.27, 0, 1, 1, 1, 0, 0, 0.9)]);
    if (g > 5) for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; L.push([new THREE.ConeGeometry(0.02, 0.11, 6), '#f2cf6a', at(Math.sin(a) * 0.085, 1.27, Math.cos(a) * 0.085, 1, 1, 1, Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55)]); }
  }
  function make(look, me) {
    const skin = SKIN[look.s] || SKIN[0], hair = { '#b5452f': '#94482f' }[HAIR[look.k]] || HAIR[look.k] || HAIR[0], coat = COLORS[look.c] || COLORS[0], accent = COLORS[(look.c + 3) % COLORS.length], deep = '#' + C(coat).multiplyScalar(0.72).getHexString(), trousers = ['#4a4540', '#3b4658', '#5a4a3c'][(look.s + look.c) % 3], shoe = '#2b2523';
    const root = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(hips); hips.add(body); body.add(head); hips.position.y = 0.9; head.position.y = 0.6;
    body.add(part([
      [lathe([[0.215, -0.15], [0.222, -0.12], [0.182, 0.02], [0.165, 0.12], [0.2, 0.36], [0.19, 0.46], [0.12, 0.53], [0.055, 0.56]]), coat, at(0, 0, 0, 1, 1, 0.8)],
      [lathe([[0.176, 0], [0.184, 0.02], [0.176, 0.05]]), deep, at(0, 0.03, 0, 1.03, 1, 0.84)],
      [new THREE.BoxGeometry(0.012, 0.56, 0.012), deep, at(0, 0.17, 0.15, 1, 1, 1, 0)],
      [ball(0.014, 6, 5), accent, at(0.028, 0.28, 0.152)], [ball(0.014, 6, 5), accent, at(0.028, 0.16, 0.142)],
      [new THREE.TorusGeometry(0.082, 0.034, 8, 18), accent, at(0, 0.545, 0, 1, 1, 0.95, Math.PI / 2)], [new THREE.BoxGeometry(0.06, 0.2, 0.025), accent, at(-0.05, 0.45, 0.145, 1, 1, 1, -0.16, 0, -0.12)],
      [rod(0.05, 0.055, 0.12), skin, at(0, 0.64, 0)],
    ]));
    const bits = [[ball(0.142, 18, 14), skin, at(0, 0.14, 0, 0.94, 1.08, 0.98)], [ball(0.02, 8, 6), skin, at(0, 0.125, 0.142)], [ball(0.028, 8, 6), skin, at(0.134, 0.13, 0, 0.5, 1, 0.8)], [ball(0.028, 8, 6), skin, at(-0.134, 0.13, 0, 0.5, 1, 0.8)],
      [ball(0.0165, 8, 6), '#1d1715', at(0.05, 0.155, 0.126, 1, 1.25, 0.6)], [ball(0.0165, 8, 6), '#1d1715', at(-0.05, 0.155, 0.126, 1, 1.25, 0.6)],
      [new THREE.BoxGeometry(0.044, 0.009, 0.012), hair, at(0.05, 0.193, 0.128, 1, 1, 1, 0, 0.3, 0.1)], [new THREE.BoxGeometry(0.044, 0.009, 0.012), hair, at(-0.05, 0.193, 0.128, 1, 1, 1, 0, -0.3, -0.1)],
      [new THREE.TorusGeometry(0.032, 0.006, 5, 10, Math.PI), '#8c4a3e', at(0, 0.09, 0.128, 1, 0.7, 1, 0.12, 0, Math.PI)],
      // hair: a cap that sits back on the head, then what each style adds
      [new THREE.SphereGeometry(0.153, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, at(0, 0.152, -0.012, 0.98, 1.06, 1.02, -0.42)], [ball(0.13, 14, 10), hair, at(0, 0.15, -0.045, 1.04, 1.02, 0.9)]];
    if (look.h === 1) bits.push([ball(0.12, 14, 10), hair, at(0, 0.0, -0.075, 1.12, 1.7, 0.62)], [ball(0.05, 8, 8), hair, at(0.122, 0.06, 0.02, 0.6, 2.4, 1)], [ball(0.05, 8, 8), hair, at(-0.122, 0.06, 0.02, 0.6, 2.4, 1)]);
    if (look.h === 2) bits.push([ball(0.066, 12, 9), hair, at(0, 0.335, -0.05)]);
    if (look.h === 3) for (let i = 0; i < 16; i++) { const a = i * 2.4, k = 0.15 + (i / 16) * 0.85, y = 1 - k * 0.95, r = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(a) * r; if (z > 0.55 && y < 0.55) continue; bits.push([ball(0.055, 8, 6), hair, at(Math.sin(a) * r * 0.14, 0.15 + y * 0.15, z * 0.13 - 0.02)]); }
    if (look.h === 4) bits.push([ball(0.05, 10, 8), hair, at(0, 0.13, -0.19, 1, 2.5, 0.9, 0.25)], [ball(0.028, 8, 6), accent, at(0, 0.235, -0.165)]);
    if (look.t === 1) bits.push([ball(0.17, 18, 10), accent, at(0.03, 0.285, -0.015, 1.05, 0.36, 1.05, -0.1, 0, -0.16)], [ball(0.016, 6, 5), accent, at(0.02, 0.352, -0.01)]);
    if (look.t === 2) bits.push([ball(0.165, 18, 10), accent, at(0, 0.265, -0.01, 1, 0.5, 1.06)], [rod(0.1, 0.105, 0.014, 16), deep, at(0, 0.25, 0.13, 1, 1, 0.8, 0.12)]);
    if (look.t === 3) bits.push([new THREE.TorusGeometry(0.15, 0.017, 6, 22), accent, at(0, 0.215, -0.008, 0.98, 1.02, 1, Math.PI / 2 - 0.16)]);
    bits.push([rod(0.008, 0.008, 0.17, 6), '#e6b43a', at(0.15, 0.2, 0.09, 1, 1, 1, 1.25, 0, 0)]);
    head.add(part(bits));
    const arms = [], legs = [];
    for (const s of [1, -1]) {
      const a = new THREE.Group(), f = new THREE.Group(); a.position.set(s * 0.205, 0.45, 0); f.position.y = -0.27; a.add(part([[ball(0.062, 10, 8), coat, at(0, -0.01, 0)], [rod(0.058, 0.048, 0.28), coat, at(0, 0, 0)]]), f);
      f.add(part([[ball(0.048, 8, 6), coat, at(0, 0, 0)], [rod(0.048, 0.043, 0.2), coat, at(0, 0, 0)], [rod(0.047, 0.047, 0.03), deep, at(0, -0.18, 0)], [ball(0.042, 9, 7), skin, at(0, -0.245, 0.005, 0.8, 1.25, 1)]])); body.add(a); arms.push([a, f, s]);
      const l = new THREE.Group(), k = new THREE.Group(); l.position.set(s * 0.085, 0, 0); k.position.y = -0.43; l.add(part([[rod(0.083, 0.062, 0.44), trousers, at(0, 0, 0)]]), k);
      k.add(part([[ball(0.062, 9, 7), trousers, at(0, 0, 0)], [rod(0.062, 0.05, 0.38), trousers, at(0, 0, 0)], [ball(0.062, 10, 7), shoe, at(0, -0.418, 0.045, 0.82, 0.72, 1.75)], [new THREE.BoxGeometry(0.095, 0.022, 0.215), '#e9dcc0', at(0, -0.452, 0.045)]])); hips.add(l); legs.push([l, k, s]);
    }
    const sh = new THREE.Mesh(shG, shM); sh.renderOrder = 3; const ring = me ? new THREE.Mesh(ringG, ringM) : null; const ground = new THREE.Group(); ground.add(sh); if (ring) { ring.position.y = 0.02; ring.renderOrder = 4; ground.add(ring); }
    const all = new THREE.Group(); all.add(root, ground); let ph = Math.random() * 6, amp = 0, run = 0, dash = 0, wave = 0, lean = 0, work = 0, up = 0, busy = 0, held = null, ct = 9; const hand = arms[1][1];
    return { obj: all, solid: root, ground, phase: () => ph, amp: () => amp, working: () => (held ? work < 0.99 : work > 0.01) || busy > 0.01 || ct < 1.5,
      // put a tool in the right hand: brush, roller, pencil, spray, bucket, eraser, or nothing
      hold(kind, color) {
        if (held) { hand.remove(held); held.geometry.dispose(); held = null; } if (!kind) return; const wood = '#c08a4a', iron = '#8d9298', L = [], y = -0.27;
        if (kind === 'magic') { wand(L, color); held = part(L); held.userData.kind = kind; held.position.set(0, y, 0.02); hand.add(held); return; }
        if (kind === 'spray') L.push([rod(0.036, 0.036, 0.17, 14), color, at(0, y - 0.02, 0.02)], [rod(0.036, 0.036, 0.03, 14), '#ded8cc', at(0, y - 0.19, 0.02)], [rod(0.012, 0.012, 0.03, 8), '#3a3634', at(0, y - 0.22, 0.02)]);
        else if (kind === 'bucket') L.push([rod(0.12, 0.09, 0.2, 16), iron, at(0, y - 0.12, 0.02)], [rod(0.108, 0.1, 0.02, 16), color, at(0, y - 0.115, 0.02)], [new THREE.TorusGeometry(0.115, 0.006, 5, 16, Math.PI), iron, at(0, y - 0.12, 0.02)]);
        else if (kind === 'pencil') L.push([rod(0.034, 0.034, 1.0, 6), '#e6b43a', at(0, y + 0.42, 0.02)], [rod(0.034, 0.012, 0.09, 6), '#efcfa4', at(0, y - 0.58, 0.02)], [rod(0.012, 0.001, 0.035, 6), color, at(0, y - 0.67, 0.02)], [rod(0.035, 0.035, 0.05, 8), '#d98a86', at(0, y + 0.47, 0.02)]);
        else if (kind === 'roller') L.push([rod(0.014, 0.014, 1.02, 8), wood, at(0, y + 0.42, 0.02)], [rod(0.055, 0.055, 0.36, 14), color, at(-0.18, y - 0.66, 0.02, 1, 1, 1, 0, 0, Math.PI / 2)], [rod(0.008, 0.008, 0.1, 6), iron, at(0, y - 0.58, 0.02)]);
        else if (kind === 'eraser') L.push([rod(0.014, 0.014, 0.98, 8), wood, at(0, y + 0.42, 0.02)], [new THREE.BoxGeometry(0.24, 0.1, 0.12), '#e7a9a4', at(0, y - 0.62, 0.02)]);
        else L.push([rod(0.017, 0.022, 0.94, 8), wood, at(0, y + 0.42, 0.02)], [rod(0.034, 0.04, 0.07, 12), iron, at(0, y - 0.5, 0.02)], [rod(0.042, 0.05, 0.1, 12), '#3b2f28', at(0, y - 0.56, 0.02)], [rod(0.05, 0.012, 0.1, 12), color, at(0, y - 0.65, 0.02)]);
        held = part(L); held.userData.kind = kind; hand.add(held);
      },
      holding: () => (held ? held.userData.kind : null), tip: (v) => (held ? held.localToWorld(v.set(0, 1.42, 0)) : all.localToWorld(v.set(0, 1.6, 0.5))),
      // the great brush goes up and comes down pointing ahead
      cast() { ct = 0; },
      // the arm works while a stroke is drawn; high: the brush is up in a tree
      paint(high) { busy = 1; up += ((high ? 1 : 0) - up) * 0.2; },
      // pose for this frame: heading, speed (m/s), distance walked, waving
      pose(x, z, h, v, dist, dt, waving, bend = 0) {
        all.position.set(x, 0.05, z); root.rotation.y = h; const e = 1 - Math.exp(-dt * 7);
        amp += (Math.min(1, v / 1.25) - amp) * e; run += (Math.min(1, Math.max(0, (v - 2.7) / 1.3)) - run) * e; wave += ((waving ? 1 : 0) - wave) * e; lean += (bend - lean) * e;
        dash += (Math.min(1, Math.max(0, (v - 4.2) / 5)) - dash) * e; ph += dist / (1.42 + run * 1.05 + dash * 2.1) * Math.PI * 2; const s = Math.sin(ph), c = Math.cos(ph), T = (0.44 + run * 0.28 + dash * 0.22) * amp, t = performance.now() / 1000;
        for (const [l, k, sd] of legs) { const S = s * sd, D = c * sd; l.rotation.x = -T * S - 0.05 * amp - run * 0.12; k.rotation.x = 0.04 + amp * (0.12 + (0.78 + run * 0.75) * Math.pow(Math.max(0, D), 1.4)); }
        for (const [a, f, sd] of arms) { const S = s * sd, w = sd < 0 ? wave : 0; a.rotation.x = (T * 0.85 * S) * (1 - w); a.rotation.z = sd * (0.10 + run * 0.06) * (1 - w) - w * 2.55; f.rotation.x = -(0.16 + amp * 0.18 + run * 1.05 + amp * 0.16 * Math.max(0, -S)) * (1 - w); f.rotation.z = w * Math.sin(t * 9) * 0.45; }
        work += ((held ? 1 : 0) - work) * e; busy *= Math.exp(-dt * 2.2);
        ct += dt; if (work > 0.002 && held && held.userData.kind === 'magic') { const [a, f] = arms[1], w = work * (1 - wave), q = (p0, p1) => { const u = Math.min(1, Math.max(0, (ct - p0) / (p1 - p0))); return u * u * (3 - 2 * u); }, up2 = q(0, 0.28) * (1 - q(0.3, 0.46)), out = q(0.3, 0.46) * (1 - q(0.85, 1.4)), mix = (o, key, v) => { o.rotation[key] += (v - o.rotation[key]) * w; };
          mix(a, 'x', -0.42 + s * 0.10 * amp - up2 * 2.1 - out * 0.85); mix(a, 'z', -0.16); mix(f, 'x', -0.86 + up2 * 0.5 + out * 0.72); mix(f, 'z', 0); held.rotation.x = -(a.rotation.x + f.rotation.x + body.rotation.x) + 0.07 + s * 0.05 * amp - up2 * 0.55 + out * 1.28; held.rotation.z = -a.rotation.z + 0.05; }
        else if (work > 0.002) { const [a, f] = arms[1], w = work * (1 - wave), k = held && (held.userData.kind === 'spray' || held.userData.kind === 'bucket') ? 1 : 0, sw = Math.sin(t * 8.5) * busy, mixTo = (o, key, v) => { o.rotation[key] += (v - o.rotation[key]) * w; };
          mixTo(a, 'x', -(k ? 0.35 + busy * 0.75 : 0.28 + busy * 0.12) - up * busy * 1.75 + sw * 0.13); mixTo(a, 'z', -0.10 + sw * 0.16); mixTo(f, 'x', -(k ? 0.5 : 0.42) - up * busy * 0.25); mixTo(f, 'z', 0); }
        hips.position.y = 0.9 - amp * (0.012 + 0.032 * s * s) + run * 0.05 * Math.pow(Math.abs(c), 1.5) + (1 - amp) * 0.004 * Math.sin(t * 1.7); hips.rotation.y = -s * 0.07 * amp; hips.rotation.z = c * 0.022 * amp;
        body.rotation.y = s * 0.13 * amp; body.rotation.x = 0.03 * amp + run * 0.13 + dash * 0.16; body.rotation.z = -lean * 0.12; head.rotation.y = -s * 0.06 * amp + lean * 0.35; head.rotation.x = -run * 0.08 - 0.02 * amp * c * c;
      },
      // in the saddle: q comes from the horse (surface-city-ride.mjs). Call it after pose()
      sit(q) {
        const k = q.k, m = (o, key, v) => { o.rotation[key] += (v - o.rotation[key]) * k; }, soft = 0.35 + 0.65 * q.run, post = q.trot * 0.055 * Math.max(0, Math.sin(q.beat * 2)); // rising at the trot, going with it at the canter
        root.position.set(q.dx, q.hop, q.dz); hips.position.y += (q.y - 0.05 + post - hips.position.y) * k; hips.rotation.y *= 1 - k; hips.rotation.z = hips.rotation.z * (1 - k) + q.roll * 0.6 * k; m(body, 'x', 0.05 + q.run * 0.30 - q.pitch * soft); m(body, 'y', 0); m(head, 'x', -q.run * 0.24 + q.pitch * 0.4);
        for (const [l, n, s] of legs) { m(l, 'x', -0.92 - q.run * 0.16 + post * 2); m(l, 'z', s * 0.60); m(n, 'x', 1.02 + q.run * 0.25); m(n, 'z', -s * 0.42); }
        for (const [a, f, s] of arms) { const w = s < 0 ? wave : 0; m(a, 'x', (-0.62 - q.run * 0.35 - 0.12 * q.run * Math.sin(q.beat)) * (1 - w)); if (!w) m(a, 'z', s * 0.10); m(f, 'x', (-0.62 + q.run * 0.25) * (1 - w)); }
      }, stand() { root.position.set(0, 0, 0); for (const [l, n] of legs) { l.rotation.z = 0; n.rotation.z = 0; } },
      free() { all.traverse((m) => { if (m.isMesh && m.geometry !== shG && m.geometry !== ringG) m.geometry.dispose(); }); } };
  }
  return { make, kit: { part, at, ball, rod, lathe, skinM }, setLight() { const n = document.body.classList.contains('in-world') ? 0.4 : document.body.classList.contains('city-night') ? 1 : 0; if (U.night.value === n && this.done) return; this.done = true; U.night.value = n; U.mark.value = document.body.classList.contains('city-painted') ? 1 : 0; shM.opacity = n ? 0.35 : 0.8; } };
}
