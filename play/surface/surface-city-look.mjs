// Artist City scenery: sun, shade, painted ground, facades, trees, lamps, river and night.
// Everything here is the backdrop. Artists' drawings are never recoloured or redrawn.
const SIZE = 320, PX = 2048, K = PX / SIZE; // the painted ground covers -160..160 metres
const SUN = [-0.75, -0.5];                    // shadow metres per metre of height (one sun for the whole city)
import { soft as softBlend } from './surface-city-paint.mjs?v=2';
export const RIVER = { z0: -152, z1: -124 };

function hull(p) {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (l) => { const o = []; for (const q of l) { while (o.length > 1 && turn(o[o.length - 2], o[o.length - 1], q) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
  return [...half(p), ...half([...p].reverse())];
}

export function createLook({ THREE, scene, base, roads, blocks, parks, trees, lamps }) {
  let seed = 41; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const tinted = []; // [material, dayColor, nightColor]
  const mat = (opts, night = 0x55628c) => { const m = new THREE.MeshBasicMaterial(opts); tinted.push([m, m.color.clone(), m.color.clone().multiply(new THREE.Color(night))]); return m; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texture = (c, repeat) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // ---------- painted ground ----------
  const gc = canvas(PX, PX), g = gc.getContext('2d');
  const X = (x) => (x + SIZE / 2) * K;
  const rect = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(X(x0), X(z0), (x1 - x0) * K, (z1 - z0) * K); };
  const speck = (x0, z0, x1, z1, colors, n, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(X(x0 + rnd() * (x1 - x0)), X(z0 + rnd() * (z1 - z0)), 1 + rnd() * s, 1 + rnd() * s); } };
  rect(-160, -160, 160, 160, '#e9e1cb');
  for (let i = 0; i < 260; i++) { // watercolour blooms
    const x = X((rnd() - 0.5) * SIZE), y = X((rnd() - 0.5) * SIZE), r = (6 + rnd() * 18) * K, green = rnd() < 0.55;
    const wash = g.createRadialGradient(x, y, 0, x, y, r); wash.addColorStop(0, green ? 'rgba(136,166,112,.20)' : 'rgba(214,180,128,.18)'); wash.addColorStop(1, 'rgba(136,166,112,0)');
    g.fillStyle = wash; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speck(-160, -160, 160, 160, ['rgba(110,96,70,.16)', 'rgba(255,255,245,.45)'], 26000);
  // river with stone banks
  const R = RIVER;
  rect(-160, R.z0 - 3, 160, R.z1 + 3, '#cdbf9c');
  const water = g.createLinearGradient(0, X(R.z0), 0, X(R.z1)); water.addColorStop(0, '#6f9fa6'); water.addColorStop(0.5, '#93bdbd'); water.addColorStop(1, '#76a6a9');
  g.fillStyle = water; g.fillRect(0, X(R.z0), PX, (R.z1 - R.z0) * K);
  g.strokeStyle = 'rgba(240,252,248,.6)'; g.lineWidth = 2;
  for (let i = 0; i < 420; i++) { const x = rnd() * PX, y = X(R.z0 + 2 + rnd() * (R.z1 - R.z0 - 4)), w = 8 + rnd() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4, x + w, y); g.stroke(); }
  // lawns and parks
  for (const p of parks) {
    rect(p.x - 6.5, p.z - 6.5, p.x + 6.5, p.z + 6.5, '#adc08d'); speck(p.x - 6.5, p.z - 6.5, p.x + 6.5, p.z + 6.5, ['#7f9d68', '#d6dfae'], 420, 3);
    rect(p.x - 6.5, p.z - 0.7, p.x + 6.5, p.z + 0.7, '#e3d6b4');
    g.fillStyle = '#e3d6b4'; g.beginPath(); g.arc(X(p.x), X(p.z), 3.6 * K, 0, 7); g.fill();
    g.fillStyle = '#86b4b8'; g.beginPath(); g.arc(X(p.x), X(p.z), 2.6 * K, 0, 7); g.fill();
    g.strokeStyle = '#f4f8f0'; g.lineWidth = 2; g.beginPath(); g.arc(X(p.x), X(p.z), 1.5 * K, 0.4, 2.6); g.stroke();
  }
  // pavements, then asphalt, then markings
  const paving = (x0, z0, x1, z1) => {
    rect(x0, z0, x1, z1, '#dbcfb0'); g.strokeStyle = 'rgba(120,104,74,.28)'; g.lineWidth = 1;
    g.beginPath();
    for (let x = x0; x <= x1; x += 1.25) { g.moveTo(X(x), X(z0)); g.lineTo(X(x), X(z1)); }
    for (let z = z0; z <= z1; z += 1.25) { g.moveTo(X(x0), X(z)); g.lineTo(X(x1), X(z)); }
    g.stroke();
  };
  for (const [x0, z0, x1, z1] of roads) paving(x0 - 2.5, z0 - 2.5, x1 + 2.5, z1 + 2.5);
  for (const [x0, z0, x1, z1] of roads) { rect(x0, z0, x1, z1, '#8f918a'); speck(x0, z0, x1, z1, ['rgba(50,56,56,.2)', 'rgba(225,228,215,.18)'], Math.round((x1 - x0) * (z1 - z0) * 0.8)); }
  for (const [x0, z0, x1, z1] of roads) {
    const horiz = x1 - x0 > z1 - z0;
    if (horiz) for (let x = x0 + 2; x < x1 - 2; x += 6) rect(x, (z0 + z1) / 2 - 0.18, x + 3, (z0 + z1) / 2 + 0.18, '#f4ead0');
    else for (let z = z0 + 2; z < z1 - 2; z += 6) rect((x0 + x1) / 2 - 0.18, z, (x0 + x1) / 2 + 0.18, z + 3, '#f4ead0');
  }
  for (const x of [-84, 84]) for (const z of [-48, 0, 48]) for (let k = -3.4; k < 3.5; k += 1.4) { // crossings
    rect(x + k, z - 7, x + k + 0.7, z - 4.6, '#f6eed8'); rect(x + k, z + 4.6, x + k + 0.7, z + 7, '#f6eed8');
  }
  // all building shadows as one path, so overlaps never darken twice
  g.beginPath();
  for (const b of blocks) {
    const c = [[b.x - b.w / 2, b.z - b.d / 2], [b.x + b.w / 2, b.z - b.d / 2], [b.x + b.w / 2, b.z + b.d / 2], [b.x - b.w / 2, b.z + b.d / 2]];
    const h = hull([...c, ...c.map(([x, z]) => [x + b.h * SUN[0], z + b.h * SUN[1]])]);
    h.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z)))); g.closePath();
  }
  g.fillStyle = 'rgba(52,66,98,.24)'; g.fill();
  for (const b of blocks) { g.shadowColor = 'rgba(40,44,58,.5)'; g.shadowBlur = 14; g.fillStyle = '#b9ad90'; g.fillRect(X(b.x - b.w / 2), X(b.z - b.d / 2), b.w * K, b.d * K); g.shadowBlur = 0; }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), mat({ map: texture(gc), polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.renderOrder = -2; base.add(ground);

  // ---------- facades: watercolour walls with drawn windows, lit from the same sun ----------
  const facade = (night) => {
    const c = canvas(128, 128), f = c.getContext('2d');
    f.fillStyle = night ? '#000' : '#fff'; f.fillRect(0, 0, 128, 128);
    for (const [x, y, lit] of [[14, 20, true], [76, 20, false]]) {
      if (night) { if (lit) { f.fillStyle = '#ffd98a'; f.fillRect(x, y, 38, 64); } continue; }
      f.fillStyle = '#7f9ba3'; f.fillRect(x, y, 38, 64); f.fillStyle = '#c4dbda'; f.fillRect(x + 4, y + 4, 12, 30);
      f.strokeStyle = '#4b443e'; f.lineWidth = 4; f.strokeRect(x, y, 38, 64); f.lineWidth = 2; f.beginPath(); f.moveTo(x + 19, y); f.lineTo(x + 19, y + 64); f.moveTo(x, y + 30); f.lineTo(x + 38, y + 30); f.stroke();
      f.fillStyle = '#efe6cf'; f.fillRect(x - 4, y + 64, 46, 7);
    }
    return c;
  };
  const geo = (pos, uv, col) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col) o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return o; };
  const PALETTE = [0xf4d9c6, 0xf1e5c8, 0xf6dfa9, 0xd3e3cf, 0xdcd8ea, 0xf0cdbd, 0xcfe0e4].map((c) => new THREE.Color(c));
  const wall = { pos: [], uv: [], col: [] }, roof = { pos: [], col: [] }, glow = { pos: [], uv: [] };
  const quad = (to, a, b, c, d) => to.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const b of blocks) {
    const tint = PALETTE[Math.floor(rnd() * PALETTE.length)];
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, h = b.h;
    const sides = [[[x0, z1], [x1, z1], b.w, 0.88], [[x1, z1], [x1, z0], b.d, 1.0], [[x1, z0], [x0, z0], b.w, 0.55], [[x0, z0], [x0, z1], b.d, 0.62]];
    for (const [p, q, len, light] of sides) {
      const nu = Math.max(1, Math.round(len / 4.4)), nv = Math.max(1, Math.round(h / 3.6));
      quad(wall.pos, [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]);
      quad(wall.uv, [0, 0], [nu, 0], [nu, nv], [0, nv]);
      const top = tint.clone().multiplyScalar(light), foot = top.clone().multiplyScalar(0.74).toArray();
      quad(wall.col, foot, foot, top.toArray(), top.toArray());
      if (rnd() < 0.7) { const nx = (q[1] - p[1]) / len * -0.04, nz = (q[0] - p[0]) / len * 0.04; quad(glow.pos, [p[0] + nx, 0, p[1] + nz], [q[0] + nx, 0, q[1] + nz], [q[0] + nx, h, q[1] + nz], [p[0] + nx, h, p[1] + nz]); quad(glow.uv, [0, 0], [nu, 0], [nu, nv], [0, nv]); }
    }
    const cap = tint.clone().lerp(new THREE.Color(rnd() < 0.4 ? 0xb9674a : 0xfffaf0), 0.55).toArray();
    quad(roof.pos, [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]); quad(roof.col, cap, cap, cap, cap);
  }
  const both = THREE.DoubleSide, off = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  base.add(new THREE.Mesh(geo(wall.pos, wall.uv, wall.col), mat({ map: texture(facade(false), true), vertexColors: true, side: both, ...off })));
  base.add(new THREE.Mesh(geo(roof.pos, null, roof.col), mat({ vertexColors: true, side: both, ...off })));
  const lit = new THREE.Mesh(geo(glow.pos, glow.uv), new THREE.MeshBasicMaterial({ map: texture(facade(true), true), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: both }));
  lit.visible = false; base.add(lit);

  // ---------- trees and street lamps (instanced, so hundreds stay cheap) ----------
  const dummy = new THREE.Object3D();
  const instanced = (geometry, material, list, place) => { const m = new THREE.InstancedMesh(geometry, material, list.length); list.forEach((it, i) => { dummy.position.set(0, 0, 0); dummy.scale.set(1, 1, 1); place(it, dummy, m, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); base.add(m); return m; };
  const crown = new THREE.IcosahedronGeometry(1, 1);
  { const p = crown.attributes.position, c = [], sun = new THREE.Vector3(0.75, 1, 0.5).normalize(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const lum = 0.62 + 0.48 * Math.max(0, v.dot(sun)); c.push(lum, lum, lum); }
    crown.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const greens = [0x9fbc7c, 0x86a86f, 0xb7c884, 0x7fa383, 0xd5b074].map((c) => new THREE.Color(c));
  instanced(crown, mat({ vertexColors: true }), trees, (t, d, m, i) => { d.position.set(t.x, 2.1 + t.r, t.z); d.scale.set(t.r, t.r * 1.12, t.r); m.setColorAt(i, greens[Math.floor(rnd() * greens.length)]); });
  instanced(new THREE.CylinderGeometry(0.14, 0.2, 2.8, 5), mat({ color: 0x7c6350 }), trees, (t, d) => d.position.set(t.x, 1.4, t.z));
  instanced(new THREE.CircleGeometry(1, 14), new THREE.MeshBasicMaterial({ color: 0x33415e, transparent: true, opacity: 0.26, depthWrite: false }), trees, (t, d) => { d.position.set(t.x - 1.7, -0.05, t.z - 1.1); d.rotation.set(-Math.PI / 2, 0, 0); d.scale.set(t.r * 1.5, t.r, 1); });
  dummy.rotation.set(0, 0, 0);
  instanced(new THREE.CylinderGeometry(0.09, 0.13, 4.2, 5), mat({ color: 0x3f4c4c }, 0x9aa4c4), lamps, (l, d) => { d.rotation.set(0, 0, 0); d.position.set(l.x, 2.1, l.z); });
  instanced(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe7ab }), lamps, (l, d) => d.position.set(l.x, 4.35, l.z));
  const halo = canvas(64, 64), h2 = halo.getContext('2d'), hg = h2.createRadialGradient(32, 32, 0, 32, 32, 32);
  hg.addColorStop(0, 'rgba(255,226,150,.95)'); hg.addColorStop(1, 'rgba(255,200,100,0)'); h2.fillStyle = hg; h2.fillRect(0, 0, 64, 64);
  const haloTex = texture(halo);
  const halos = new THREE.Points(geo(lamps.flatMap((l) => [l.x, 4.35, l.z])), new THREE.PointsMaterial({ map: haloTex, size: 7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const pools = instanced(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }), lamps, (l, d) => { d.position.set(l.x, -0.03, l.z); d.rotation.set(-Math.PI / 2, 0, 0); });
  halos.visible = pools.visible = false; base.add(halos);

  // ---------- soft contact shadow under each artist building ----------
  const soft = canvas(128, 128), s2 = soft.getContext('2d');
  s2.shadowColor = 'rgba(38,48,78,.75)'; s2.shadowBlur = 22; s2.shadowOffsetX = 200; s2.fillStyle = '#000'; s2.fillRect(-176, 30, 80, 70);
  const softMat = new THREE.MeshBasicMaterial({ map: texture(soft), transparent: true, depthWrite: false, opacity: 0.7 });
  if (document.body.classList.contains('city-painted')) softBlend(THREE, softMat, false);
  const under = new THREE.Group(); scene.add(under);
  function contact(list) {
    for (const c of [...under.children]) { under.remove(c); c.geometry.dispose(); }
    for (const b of list) { const p = new THREE.Mesh(new THREE.PlaneGeometry(b.w * 1.6, b.d * 1.6), softMat); p.rotation.x = -Math.PI / 2; p.position.set(b.x - 1, 0.02, b.z - 0.7); under.add(p); }
  }

  function setNight(night) {
    for (const [m, day, dark] of tinted) m.color.copy(night ? dark : day);
    lit.visible = halos.visible = pools.visible = night;
    document.body.classList.toggle('city-night', night);
  }
  return { setNight, contact, tint: (m, night = 0x7885b0) => tinted.push([m, m.color.clone(), m.color.clone().multiply(new THREE.Color(night))]) };
}
