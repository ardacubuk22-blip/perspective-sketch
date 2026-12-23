// The Vanishing Point Gallery: the building at the end of Artist Avenue.
// Nested pointed arches shrink at one fixed ratio toward a window of light, so the architecture itself is a one-point perspective.
// Light is baked into vertex colours (one set for day, one for night), which keeps it cheap on phones.
const FRONT = -112, N = 11, RATIO = 0.925;
export const SITE = { x0: -158, x1: -90, z: 41 }; // the city keeps this ground free
const FRAMES = 14;

import { inked, marked, soft } from './surface-city-paint.mjs?v=2';

export function createGallery({ THREE, scene, renderer, redraw, painted = false }) {
  const root = new THREE.Group(); root.name = 'city-gallery'; scene.add(root);
  const C = (h) => new THREE.Color(h), IVORY = C(0xfdf4e1), GOLD = C(0xe0ab4c), TEAL = C(0x1c7480), AQUA = C(0x8fd3cd), GLOW = C(0xffd48a), SHELL = C(0xf0e4cb);
  const SUN = new THREE.Vector3(0.75, 1, 0.5).normalize();
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texture = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const nightList = [];

  // ---------- a small mesh builder with baked day and night light ----------
  function builder() {
    const pos = [], uv = [], day = [], dark = [];
    const v = (p, n, base, warm, t) => {
      const l = Math.max(0, n[0] * SUN.x + n[1] * SUN.y + n[2] * SUN.z), foot = 0.86 + 0.14 * Math.min(1, p[1] / 5);
      const d = 0.6 + 0.4 * l; // shade leans blue, sun leans warm
      pos.push(...p); uv.push(...(t || [0, 0]));
      day.push(base.r * d * foot * (0.95 + 0.07 * l) + warm * 0.10, base.g * d * foot + warm * 0.06, base.b * d * foot * (1.07 - 0.11 * l) + warm * 0.01);
      const m = 0.2 + 0.12 * l;
      dark.push(base.r * m * 0.62 + GLOW.r * base.r * warm * 0.95, base.g * m * 0.76 + GLOW.g * base.g * warm * 0.85, base.b * m * 1.25 + GLOW.b * base.b * warm * 0.7);
    };
    const quad = (P, Ns, Bs, Ws, Ts) => { for (const i of [0, 1, 2, 0, 2, 3]) v(P[i], Ns[i], Bs[i], Ws[i], Ts && Ts[i]); };
    const mesh = (opts = {}) => {
      const g = new THREE.BufferGeometry(), A = (a, n) => new THREE.Float32BufferAttribute(a, n);
      g.setAttribute('position', A(pos, 3)); g.setAttribute('uv', A(uv, 2)); const a = A(day, 3), b = A(dark, 3); g.setAttribute('color', a);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...opts })); m.layers.enable(1); root.add(m);
      nightList.push((n) => g.setAttribute('color', n ? b : a)); return m;
    };
    return { quad, mesh };
  }

  // ---------- the arch: straight legs, then a curve that closes in a point ----------
  const SEG = 26;
  function profile(w, h) {
    const sp = h * 0.36, pts = [[w, 0], [w, sp * 0.5]];
    for (let i = 0; i <= SEG; i++) { const s = i / SEG; pts.push([w * (1 - s * s), sp + (h - sp) * s]); }
    return [...pts, ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  }
  function normals(p) { return p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }); }
  const stone = builder(), tiles = builder();
  // place(axial, lateral, up) lets the same arch stand on the axis or along the curved arcade
  function ring(place, dir, a0, a1, w, h, t, inner0, inner1, warm, tiled = true) {
    const O = profile(w, h), I = profile(w - t, h - t * 1.35), nO = normals(O); let run = 0;
    const mix = (k) => O.map((o, i) => [o[0] + (I[i][0] - o[0]) * k, o[1] + (I[i][1] - o[1]) * k]);
    const c1 = mix(0.26), c2 = mix(0.84), fn = dir(1, 0, 0);
    for (let i = 0; i < O.length - 1; i++) {
      const j = i + 1, len = Math.hypot(O[j][0] - O[i][0], O[j][1] - O[i][1]);
      const P = (a, p) => place(a, p[0], p[1]), n1 = dir(0, nO[i][0], nO[i][1]), n2 = dir(0, nO[j][0], nO[j][1]), m1 = n1.map((q) => -q), m2 = n2.map((q) => -q), F4 = [fn, fn, fn, fn], f = (x) => [x, x, x, x];
      const am = a0 + (a1 - a0) * 0.1, up = (q) => Math.min(1, q[1] / h), sh = (q) => SHELL.clone().lerp(AQUA, 0.62 * Math.pow(up(q), 2.2)), s1 = tiled ? sh(O[i]) : IVORY, s2 = tiled ? sh(O[j]) : IVORY;
      stone.quad([P(a0, O[i]), P(a0, O[j]), P(am, O[j]), P(am, O[i])], [n1, n2, n2, n1], f(tiled ? GOLD : IVORY), f(0.12));
      stone.quad([P(am, O[i]), P(am, O[j]), P(a1, O[j]), P(a1, O[i])], [n1, n2, n2, n1], [s1, s2, s2.clone().multiplyScalar(0.86), s1.clone().multiplyScalar(0.86)], f(0.03));
      stone.quad([P(a0, I[i]), P(a0, I[j]), P(a1, I[j]), P(a1, I[i])], [m1, m2, m2, m1], [inner0, inner0, inner1, inner1], [warm * 0.8, warm * 0.8, warm, warm]);
      stone.quad([P(a0, O[i]), P(a0, O[j]), P(a0, c1[j]), P(a0, c1[i])], F4, f(IVORY), f(warm * 0.35));
      const u0 = run / (t * 0.58), u1 = (run + len) / (t * 0.58);
      (tiled ? tiles : stone).quad([P(a0 + 0.02, c1[i]), P(a0 + 0.02, c1[j]), P(a0 + 0.02, c2[j]), P(a0 + 0.02, c2[i])], F4, f(tiled ? C(0xffffff) : IVORY), f(warm * 0.6), [[u0, 1], [u1, 1], [u1, 0], [u0, 0]]);
      stone.quad([P(a0 + 0.1, c2[i]), P(a0 + 0.1, c2[j]), P(a0 + 0.1, I[j]), P(a0 + 0.1, I[i])], F4, f(GOLD), f(warm + 0.15));
      run += len;
    }
  }
  const axis = (cz) => [(a, l, u) => [a, u, cz + l], (a, l, u) => [a, u, l]];
  function telescope(cz, front, w, h, n, step, first) {
    const [place, dir] = axis(cz), out = []; let x = front, W = w, H = h;
    for (let i = 0; i < n; i++) {
      const t = i === 0 ? W * first : W * 0.066, k = i / (n - 1), k2 = (i + 1) / (n - 1);
      const inner = (q) => TEAL.clone().lerp(AQUA, Math.min(1, q * 1.15)).lerp(GLOW, Math.max(0, q - 0.55) * 0.9);
      ring(place, dir, x, x - step - 0.12, W, H, t, inner(k), inner(k2), 0.22 + k * 0.8);
      out.push({ x, w: W - t, h: H - t * 1.35, step }); x -= step;
      const nw = (W - t) * 0.988, nh = (H - t * 1.35) * 0.988; W = nw; H = nh; step *= RATIO;
    }
    return { rings: out, end: x, w: W, h: H, cz };
  }
  const nave = telescope(0, FRONT, 15.5, 28, N, 4.5, 0.15);
  const aisles = [-1, 1].map((s) => telescope(s * 21.4, FRONT - 3.5, 7.6, 14.2, 8, 3, 0.13));

  // the arcade: two arms of equal arches on a gentle arc, opening toward the avenue
  const plinths = [];
  for (const s of [-1, 1]) {
    const M = 7, at = (k) => { const f = 1.62 - 1.27 * k / M; return [-111.5 + 20 * Math.cos(f), s * (14.5 + 20 * Math.sin(f))]; };
    for (let i = 0; i <= M; i++) plinths.push(at(i));
    for (let i = 0; i < M; i++) {
      const p = at(i), q = at(i + 1), c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      let t = [q[0] - p[0], q[1] - p[1]]; const len = Math.hypot(...t); t = t.map((v) => v / len);
      let n = [-t[1], t[0]]; if (n[0] * (-104 - c[0]) + n[1] * -c[1] < 0) n = n.map((v) => -v); // face the pool
      ring((a, l, u) => [c[0] + n[0] * a + t[0] * l, u, c[1] + n[1] * a + t[1] * l], (a, l, u) => [n[0] * a + t[0] * l, u, n[1] * a + t[1] * l], 0.42, -0.42, len / 2 + 0.16, 8.4 - i * 0.22, 0.42, AQUA, TEAL, 0.32, false);
    }
  }

  // stepped base and gold finials
  const box = (x0, x1, z0, z1, y0, y1, c, w) => {
    const f = (v) => [v, v, v, v];
    stone.quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], f([0, 1, 0]), f(c), f(w));
    for (const [a, b, n] of [[[x1, z0], [x1, z1], [1, 0, 0]], [[x0, z0], [x0, z1], [-1, 0, 0]], [[x0, z1], [x1, z1], [0, 0, 1]], [[x0, z0], [x1, z0], [0, 0, -1]]]) stone.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], f(n), f(c), f(w));
  };
  for (let i = 0; i < 3; i++) box(nave.end - 1.2 + i * 0.3, FRONT + 2.1 - i * 0.7, -17 + i * 0.4, 17 - i * 0.4, 0.05, 0.22 + i * 0.2, IVORY, 0.12);
  for (const [x, z] of plinths) { box(x - 0.62, x + 0.62, z - 0.62, z + 0.62, 0.05, 0.75, IVORY, 0.12); box(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0.75, 0.9, GOLD, 0.3); }
  const cone = (x, y, z, r, h) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832, n = [Math.cos(a), 0.3, Math.sin(a)]; stone.quad([[x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x, y + h, z], [x, y + h, z]], [n, n, n, n], [GOLD, GOLD, GOLD, GOLD], [0.4, 0.4, 0.4, 0.4]); } };
  cone(FRONT - 0.6, 27.7, 0, 0.32, 4); for (const s of [-1, 1]) cone(FRONT - 4, 14, s * 21.4, 0.22, 2.4);

  // ---------- tile band: eight-point stars ----------
  { const c = canvas(128, 128), g = c.getContext('2d'); g.fillStyle = '#1d7a84'; g.fillRect(0, 0, 128, 128);
    const star = (x, y, r, fill) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, q = i % 2 ? r * 0.7 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 4; g.strokeStyle = '#f0c871'; g.stroke(); };
    for (const x of [0, 128]) for (const y of [0, 128]) star(x, y, 38, '#8ed0c8');
    star(64, 64, 52, '#fbf1da'); star(64, 64, 26, '#2f98a0'); star(64, 64, 9, '#f0c871');
    g.fillStyle = '#f0c871'; g.fillRect(0, 0, 128, 5); g.fillRect(0, 123, 128, 5);
    tiles.mesh({ map: texture(c, true) }); }
  stone.mesh();

  // ---------- the window of light at the vanishing point ----------
  function windowTexture() {
    const c = canvas(512, 768), g = c.getContext('2d'), cx = 256, cy = 330; const bg = g.createRadialGradient(cx, cy, 10, cx, cy, 480); bg.addColorStop(0, '#fffdf0'); bg.addColorStop(0.25, '#ffe9ae'); bg.addColorStop(0.6, '#8fd6cf'); bg.addColorStop(1, '#2b8d98'); g.fillStyle = bg; g.fillRect(0, 0, 512, 768);
    g.strokeStyle = '#b98232'; g.lineWidth = 5;
    for (let r = 1; r < 9; r++) for (let i = 0; i < 16; i++) { const a = (i + (r % 2) / 2) / 16 * 6.2832, R = r * 58, s = R * 0.2 + 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - s * 1.3), cy + Math.sin(a) * (R - s * 1.3)); g.lineTo(cx + Math.cos(a + 0.19) * R, cy + Math.sin(a + 0.19) * R); g.lineTo(cx + Math.cos(a) * (R + s * 1.3), cy + Math.sin(a) * (R + s * 1.3)); g.lineTo(cx + Math.cos(a - 0.19) * R, cy + Math.sin(a - 0.19) * R); g.closePath(); g.fillStyle = ['rgba(255,214,120,.5)', 'rgba(64,170,178,.42)', 'rgba(224,122,84,.36)'][(r + i) % 3]; g.fill(); g.stroke(); }
    g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fillStyle = '#fffef6'; g.fill(); g.stroke(); return texture(c);
  }
  const winTex = windowTexture();
  for (const e of [nave, ...aisles]) {
    const p = profile(e.w, e.h), s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ShapeGeometry(s), q = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < q.count; i++) u.setXY(i, 0.5 + q.getX(i) / (2 * e.w), q.getY(i) / e.h);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: winTex, side: THREE.DoubleSide })); m.rotation.y = Math.PI / 2; m.position.set(e.end + 0.05, 0, e.cz); m.layers.enable(1); root.add(m);
  }
  const haloC = canvas(128, 128); { const g = haloC.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,240,196,.95)'); r.addColorStop(0.35, 'rgba(255,214,140,.35)'); r.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
  const haloT = texture(haloC), add = { map: haloT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), new THREE.MeshBasicMaterial({ ...add, opacity: 0.55 })); halo.rotation.y = Math.PI / 2; halo.position.set(nave.end + 3, nave.h * 0.52, 0); halo.layers.enable(1); halo.userData.keep = true; if (painted) soft(THREE, halo.material, true); root.add(halo);
  // small gold lights in the vault, like stars
  { const s = []; let sd = 9; const rnd = () => ((sd = sd * 16807 % 2147483647) / 2147483647);
    for (const r of nave.rings) for (let i = 0; i < 16; i++) { const k = 0.12 + rnd() * 0.86, sp = r.h * 0.36, z = r.w * (1 - k * k) * 0.965 * (rnd() < 0.5 ? -1 : 1); s.push(r.x - 0.3 - rnd() * (r.step - 0.5), sp + (r.h - sp) * k - 0.25, z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: haloT, size: 0.75, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.layers.enable(1); p.userData.keep = true; if (painted) soft(THREE, p.material, true); root.add(p); }

  // ---------- forecourt and nave floor: paving lines that run to the same point ----------
  const K = 15, W = 68 * K, H = 82 * K, fc = canvas(W, H), g = fc.getContext('2d'), X = (x) => (x - SITE.x0) * K, Z = (z) => (z + SITE.z) * K;
  g.fillStyle = '#a9bd8a'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { g.fillStyle = ['#8fa872', '#c3d09c', '#b2c391'][i % 3]; g.fillRect((i * 7919) % W, (i * 104729) % H, 2, 2); }
  g.fillStyle = '#eee2c6'; g.beginPath(); g.ellipse(X(-103.5), Z(0), 13.4 * K, 36 * K, 0, 0, 7); g.fill(); g.fillRect(X(-100), Z(-10), 11 * K, 20 * K); g.fillRect(X(nave.end - 2), Z(-29.5), (FRONT + 2 - nave.end) * K, 59 * K);
  g.save(); g.beginPath(); g.ellipse(X(-103.5), Z(0), 13 * K, 35.5 * K, 0, 0, 7); g.rect(X(-100), Z(-10), 11 * K, 20 * K); g.clip(); g.strokeStyle = 'rgba(150,118,66,.5)'; g.lineWidth = 1.5;
  for (let z = -90; z <= 90; z += 3) { g.beginPath(); g.moveTo(X(nave.end), Z(0)); g.lineTo(X(-88), Z(z)); g.stroke(); }
  for (let x = -90, d = 2.6; x > -118; x -= d, d *= 0.93) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); } g.restore();
  g.fillStyle = 'rgba(48,62,96,.2)'; g.filter = 'blur(12px)'; g.fillRect(X(nave.end) + 14, Z(28), (FRONT - nave.end) * K, 7 * K); g.filter = 'none';
  const tint = (m, night) => { const d = m.color.clone(), n = d.clone().multiply(C(night)); nightList.push((on) => m.color.copy(on ? n : d)); return m; };
  const flat = (w, d, m, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); root.add(p); return p; };
  flat(68, 82, tint(new THREE.MeshBasicMaterial({ map: texture(fc) }), 0x65709a), (SITE.x0 + SITE.x1) / 2, 0.05, 0);
  { const c = canvas(1024, 768), f = c.getContext('2d'), q = f.createLinearGradient(0, 0, 1024, 0); q.addColorStop(0, '#fff0c8'); q.addColorStop(0.4, '#eadcc0'); q.addColorStop(1, '#c9d2c4'); f.fillStyle = q; f.fillRect(0, 0, 1024, 768);
    f.strokeStyle = 'rgba(160,112,46,.65)'; f.lineWidth = 2.5; for (let z = -9; z <= 9; z++) { f.beginPath(); f.moveTo(0, 384 + z * 9); f.lineTo(1024, 384 + z * 42); f.stroke(); }
    for (let x = 1024, d = 86; x > 0; x -= d, d *= 0.92) { f.beginPath(); f.moveTo(x, 0); f.lineTo(x, 768); f.stroke(); }
    const L = FRONT - nave.end; flat(L, 27, tint(new THREE.MeshBasicMaterial({ map: texture(c) }), 0xb99a78), (FRONT + nave.end) / 2, 0.65, 0); }

  // ---------- the pool: a true mirror of the gallery only ----------
  const rt = new THREE.WebGLRenderTarget(640, 640, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), tm = new THREE.Matrix4();
  eye.layers.set(1);
  const water = new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture }, tm: { value: tm }, deep: { value: C(0x4f979f) }, sky: { value: C(0xb7d9da) } },
    vertexShader: 'uniform mat4 tm; varying vec4 q; varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; q=tm*p; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 deep,sky; varying vec4 q; varying vec3 w; void main(){ vec2 r=vec2(sin(w.x*2.1+sin(w.z*1.3))*.0009,0.); vec2 u=q.xy/q.w+r; vec4 c=vec4(0.); for(int i=-3;i<=3;i++){ float k=float(i); vec4 t=texture2D(map,u+vec2(k*.0016,k*.0075)); float o=step(.0004,t.a); c+=vec4(t.rgb*o,o); t=texture2D(map,u+vec2(-k*.0016,k*.0075+.0037)); o=step(.0004,t.a); c+=vec4(t.rgb*o,o); } c.rgb/=max(c.a,1.); c.a/=14.; vec3 v=normalize(cameraPosition-w); float f=pow(1.-max(v.y,0.),2.); vec3 b=mix(deep,sky,f); gl_FragColor=vec4(mix(b,c.rgb,c.a*(.4+.45*f)),PAINT);\n#include <colorspace_fragment>\n}' });
  const poolShape = new THREE.Shape(); poolShape.moveTo(-6, -4.2); poolShape.lineTo(5, -4.2); poolShape.quadraticCurveTo(7.4, -3, 8, 0); poolShape.quadraticCurveTo(7.4, 3, 5, 4.2); poolShape.lineTo(-6, 4.2);
  water.fragmentShader = water.fragmentShader.replace('PAINT', painted ? 'min(.42,gl_FragCoord.w)' : '1.');
  const pool = new THREE.Mesh(new THREE.ShapeGeometry(poolShape, 12), water); pool.rotation.x = -Math.PI / 2; pool.position.set(-102.5, 0.16, 0); pool.userData.keep = true; root.add(pool);
  const rim = new THREE.Mesh(new THREE.ShapeGeometry(poolShape, 12), tint(new THREE.MeshBasicMaterial({ color: 0xfaf0da }), 0x7885b0)); rim.rotation.x = -Math.PI / 2; rim.scale.set(1.1, 1.14, 1); rim.position.set(-102.6, 0.1, 0); root.add(rim);
  const clear = new THREE.Color();
  pool.onBeforeRender = (r, sc, cam) => {
    if (cam === eye || !cam.isPerspectiveCamera) return;
    const p = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), d = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld), y = 0.16;
    eye.up.set(0, 1, 0); eye.position.set(p.x, 2 * y - p.y, p.z); eye.lookAt(p.x + d.x, 2 * y - p.y - d.y, p.z + d.z); eye.projectionMatrix.copy(cam.projectionMatrix); eye.updateMatrixWorld();
    tm.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    const old = r.getRenderTarget(), al = r.getClearAlpha(); r.getClearColor(clear); const auto = r.autoClear;
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.autoClear = true; r.clear(); r.render(sc, eye); r.setRenderTarget(old); r.setClearColor(clear, al); r.autoClear = auto;
  };

  // cypresses, as in a Persian garden
  { const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(k, 0.62)) * 1.05 + 0.02, k * 9)); }
    const ge = new THREE.LatheGeometry(pts, 9), n = ge.attributes.normal, col = []; for (let i = 0; i < n.count; i++) { const l = 0.55 + 0.5 * Math.max(0, n.getX(i) * SUN.x + n.getY(i) * SUN.y + n.getZ(i) * SUN.z); col.push(l, l, l); } ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const at = []; for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) at.push([FRONT - 2 - i * 5.4, s * 33.5, 1 + (i % 3) * 0.12]); for (let i = 0; i < 4; i++) at.push([-95.5 - i * 0.2, s * (28.8 + i * 3.4), 0.62]); }
    const m = new THREE.InstancedMesh(ge, tint(new THREE.MeshBasicMaterial({ color: 0x5f8f6c, vertexColors: true }), 0x4d5c8a), at.length), o = new THREE.Object3D(); at.forEach(([x, z, k], i) => { o.position.set(x, 0, z); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.layers.enable(1); root.add(m); }

  // ---------- the hang: works stand on both sides of the nave, turned toward the visitor ----------
  const hang = new THREE.Group(); hang.userData.keep = true; root.add(hang); const spots = [], targets = [];
  const goldM = new THREE.MeshBasicMaterial({ color: 0xc8954a }), baseM = new THREE.MeshBasicMaterial({ color: 0xf4ead4 });
  for (let i = 0; i < FRAMES; i++) {
    const side = i % 2 ? 1 : -1, x = FRONT - 4.5 - Math.floor(i / 2) * 3.7, r = nave.rings.reduce((a, b) => (b.x >= x ? b : a), nave.rings[0]), b = 0.95;
    spots.push({ x, z: side * r.w * 0.66, n: [Math.cos(b), -side * Math.sin(b)] });
  }
  function hangWorks(list) {
    for (const c of [...hang.children]) { hang.remove(c); c.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material.map) { m.material.map.dispose(); m.material.dispose(); } }); }
    targets.length = 0;
    list.slice(0, FRAMES).forEach((w, i) => {
      const s = spots[i], o = new THREE.Group(); o.position.set(s.x, 0.65, s.z); o.rotation.y = Math.atan2(s.n[0], s.n[1]);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xfbf4e4 })), fr = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.14), goldM), mount = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xfffdf6 })), st = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.7), baseM);
      const fit = (ar) => { const W0 = Math.min(2.7, 2.7 * ar), H0 = W0 / ar, y = 1.35 + H0 / 2; pic.scale.set(W0, H0, 1); mount.scale.set(W0 + 0.3, H0 + 0.3, 1); fr.scale.set(W0 + 0.52, H0 + 0.52, 1); for (const m of [pic, mount, fr]) m.position.y = y; pic.position.z = 0.09; mount.position.z = 0.08; s.y = y + 0.65; };
      fit(1.2); st.position.y = 0.55; o.add(st, fr, mount, pic); hang.add(o); pic.userData.work = fr.userData.work = mount.userData.work = i; targets.push(pic, fr, mount);
      const im = new Image(); im.onload = () => { const k = Math.min(1, 768 / Math.max(im.width, im.height)), c = canvas(Math.max(1, im.width * k | 0), Math.max(1, im.height * k | 0)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); pic.material.map = texture(c); pic.material.color.set(0xffffff); pic.material.needsUpdate = true; fit(c.width / c.height); redraw(); };
      if (w.image) im.src = w.image; else { const c = canvas(600, 480), q = c.getContext('2d'); q.fillStyle = '#fbf4e4'; q.fillRect(0, 0, 600, 480); q.strokeStyle = '#d9773f'; q.lineWidth = 4; q.setLineDash([16, 12]); q.strokeRect(24, 24, 552, 432); q.fillStyle = '#17483e'; q.textAlign = 'center'; q.font = '600 46px Georgia,serif'; q.fillText('Your painting here', 300, 235); q.font = '28px system-ui,sans-serif'; q.fillStyle = '#a35a2a'; q.fillText('Tap to exhibit', 300, 290); im.src = c.toDataURL(); }
    });
    redraw();
  }
  const viewOf = (i, tall) => { const s = spots[i]; return { t: [s.x, s.y || 3.2, s.z], r: tall ? 7 : 5.6, theta: Math.atan2(s.n[0], s.n[1]), phi: 1.46 }; };
  const hit = new THREE.Mesh(new THREE.BoxGeometry(38, 24, 58), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(-131, 12, 0); hit.userData.gallery = true; hit.userData.keep = true; root.add(hit);

  // ---------- the finished building ----------
  // Modelled and lit in Blender (sun, sky, lamps and coloured glass, bounced light included). The light is stored in one picture for
  // day and one for night, so a phone only has to show it. The simple version above stays until this has loaded, or if it cannot.
  let isNight = false, applyLight = () => {};
  (async () => {
    if (typeof DecompressionStream === 'undefined') return;
    const at = (f) => new URL('gallery/' + f + '?v=2', import.meta.url).href, small = (navigator.deviceMemory && navigator.deviceMemory <= 3) ? '-s' : '';
    const pic = async (f, o = {}) => { const im = new Image(); im.src = at(f + '.webp'); await im.decode(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.light) t.channel = 1; t.needsUpdate = true; return t; };
    const names = ['stone', 'band', 'vault', 'roof', 'rope', 'leaf', 'glass', 'court', 'floor'];
    const res = await fetch(at('model.bin.gz')); if (!res.ok) throw new Error('model');
    const [raw, dayLight, ...pics] = await Promise.all([new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), pic('light-day' + small, { light: true }), ...names.map((k) => pic(k, { tile: !['glass', 'court', 'floor'].includes(k) }))]);
    const hl = new Uint32Array(raw, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, hl))), n = head.verts; let o = 4 + hl;
    const total = head.groups.reduce((a, q) => a + q[2], 0), index = new Uint32Array(raw, o, total); o += total * 4;
    const P = new Int16Array(raw, o, n * 3); o += n * 6; const U = new Int16Array(raw.slice(o, o + n * 4)); o += n * 4; const M = new Uint16Array(raw.slice(o, o + n * 4)); o += n * 4; const Nn = new Int8Array(raw.slice(o, o + n * 3));
    const A = (src, k, f) => { const a = new Float32Array(src.length); for (let i = 0; i < a.length; i++) a[i] = src[i] * f; return new THREE.BufferAttribute(a, k); };
    const attr = { position: A(P, 3, head.pos), uv: A(U, 2, head.uv), uv1: new THREE.BufferAttribute(M, 2, true), normal: new THREE.BufferAttribute(Nn, 3, true) };
    // what the gold and the glaze reflect: sky above, warm ground below, the sun once
    const mirror = (night) => { const c = canvas(512, 256), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 256); (night ? [[0, '#141f45'], [0.45, '#3a4a78'], [0.5, '#ffcf8a'], [0.62, '#8a6238'], [1, '#2a2430']] : [[0, '#7fb0d8'], [0.42, '#f6f3e6'], [0.5, '#fff6dc'], [0.53, '#8d7a58'], [0.75, '#cdb98e'], [1, '#6f6248']]).forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.fillRect(0, 0, 512, 256); for (let x = 0; x < 512; x += 64) { g.fillStyle = night ? 'rgba(255,214,150,.55)' : 'rgba(255,255,255,.55)'; g.fillRect(x + 8, 78, 18, 60); g.fillStyle = 'rgba(60,40,20,.35)'; g.fillRect(x + 34, 84, 16, 66); } const t = texture(c); t.mapping = THREE.EquirectangularReflectionMapping; return t; };
    const env = [mirror(false), mirror(true)], LIGHT = 2 * Math.PI, group = new THREE.Group(), lit = [];
    const map = Object.fromEntries(names.map((k, i) => [k, pics[i]]));
    for (const [k, start, count] of head.groups) {
      const g = new THREE.BufferGeometry(); for (const a in attr) g.setAttribute(a, attr[a]); g.setIndex(new THREE.BufferAttribute(index.slice(start, start + count), 1));
      let m;
      if (k === 'glass') m = new THREE.MeshBasicMaterial({ map: map.glass, side: THREE.DoubleSide });
      else if (k === 'lamp') m = new THREE.MeshBasicMaterial({ color: 0xffe2ad });
      else {
        m = new THREE.MeshBasicMaterial({ map: map[k] || null, lightMap: dayLight, lightMapIntensity: LIGHT });
        if (k === 'gold') { m.color.setRGB(1, 0.66, 0.24); m.lightMapIntensity = LIGHT * 1.3; m.envMap = env[0]; m.combine = THREE.MultiplyOperation; m.reflectivity = 0.85; }
        if (k === 'rope' || k === 'roof') { m.envMap = env[0]; m.combine = THREE.AddOperation; m.reflectivity = k === 'rope' ? 0.12 : 0.07; }
        lit.push(m);
      }
      if (painted) { if (k === 'glass' || k === 'lamp') marked(m); else inked(m, k === 'leaf' ? 'leaf' : 'plain'); }
      const mesh = new THREE.Mesh(g, m); mesh.name = 'gallery-' + k; if (k !== 'court' && k !== 'floor') mesh.layers.enable(1); group.add(mesh);
    }
    let nightLight = null;
    applyLight = async () => {
      const want = isNight; if (want && !nightLight) nightLight = await pic('light-night' + small, { light: true }).catch(() => null); if (want !== isNight) return;
      for (const m of lit) { m.lightMap = want && nightLight ? nightLight : dayLight; if (m.envMap) m.envMap = env[want ? 1 : 0]; if (want && !nightLight) m.color.multiplyScalar(0.4); }
      redraw();
    };
    await applyLight();
    for (const c of [...root.children]) if (!c.userData.keep) { root.remove(c); if (c.geometry) c.geometry.dispose(); }
    root.add(group); root.userData.finished = true; redraw();
  })().catch((e) => console.warn('gallery: simple version stays', e));
  return { hit, targets, hangWorks, viewOf, max: FRAMES, finished: () => !!root.userData.finished, setNight: (n) => { isNight = n; applyLight(); nightList.forEach((f) => f(n)); water.uniforms.deep.value.set(n ? 0x14264a : 0x4f979f); water.uniforms.sky.value.set(n ? 0x33456f : 0xb7d9da); halo.material.opacity = n ? 0.95 : 0.55; } };
}
