// A painted car for the street: all its pages are drawn once on one picture, so a whole car is a handful of triangles, however much is painted on it.
export const SCALE = 0.5; // drawn at 2:1
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function createCars(THREE, { size = 1024, px = 58 } = {}) {
  const U = { night: { value: 0 }, sun: { value: new THREE.Vector3(0.78, 0.66, 0.6).normalize() } };
  const mat = (map) => new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: map } }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 way; varying vec2 v; varying vec3 n; void main(){ v=uv; n=normalize(mat3(modelMatrix)*way); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    // the mark in alpha says: an artist's own drawing, leave it as it is (surface-city-paint.mjs)
    fragmentShader: `uniform sampler2D map; uniform float night; uniform vec3 sun; varying vec2 v; varying vec3 n;
      void main(){ vec4 t=texture2D(map,v); if(t.a<.5) discard; vec3 c=t.rgb/max(t.a,.01); float l=dot(normalize(n),sun)*.5+.5; vec3 day=mix(vec3(.66,.68,.80),vec3(1.05,1.01,.94),smoothstep(.22,.72,l)); vec3 dark=mix(vec3(.24,.27,.44),vec3(.52,.46,.46),smoothstep(.2,.9,l));
        gl_FragColor=vec4(c*mix(day,dark,night),1.);
        #include <colorspace_fragment>
      }` });
  function draw(doc) { // every page gets a box on the sheet, tall ones first
    const boxes = doc.planes.filter((p) => p.strokes.length).map((p) => { const b = [1e9, -1e9, 1e9, -1e9]; for (const s of p.strokes) for (const [x, y, w] of s.p) { const k = s.t === 'line' ? (w || 0.03) / 2 : 0; b[0] = Math.min(b[0], x - k); b[1] = Math.max(b[1], x + k); b[2] = Math.min(b[2], y - k); b[3] = Math.max(b[3], y + k); } if (p.cv) { const c = p.cv; b[0] = Math.max(b[0], Math.min(...c.map((q) => q[0])) - 0.8); b[1] = Math.min(b[1], Math.max(...c.map((q) => q[0])) + 0.8); b[2] = Math.max(b[2], Math.min(...c.map((q) => q[1])) - 0.8); b[3] = Math.min(b[3], Math.max(...c.map((q) => q[1])) + 0.8); } return { p, b }; });
    let k = px * size / 1024, place; for (;; k *= 0.93) { place = []; let x = 0, y = 0, row = 0, ok = true; for (const q of boxes.map((q) => ({ ...q, w: Math.ceil((q.b[1] - q.b[0]) * k) + 6, h: Math.ceil((q.b[3] - q.b[2]) * k) + 6 })).sort((a, b) => b.h - a.h)) { if (x + q.w > size) { x = 0; y += row; row = 0; } if (y + q.h > size || q.w > size) { ok = false; break; } place.push({ ...q, x, y }); x += q.w; row = Math.max(row, q.h); } if (ok) break; }
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
    for (const q of place) { g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); g.translate(q.x + 3 - q.b[0] * k, q.y + 3 + q.b[3] * k); g.scale(k, -k); for (const s of q.p.strokes) { g.globalAlpha = (s.o ?? 100) / 100; g.beginPath(); s.p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (s.t === 'fill') { g.fillStyle = s.c; g.fill(); } else { if (s.p.length === 1) g.lineTo(s.p[0][0] + 1e-3, s.p[0][1]); g.strokeStyle = s.c; g.lineWidth = Math.max(0.03, s.p[Math.floor(s.p.length / 2)][2] || 0.03); g.stroke(); } } g.restore(); }
    return { c, k, place };
  }
  function make(doc) {
    const { c, k, place } = draw(doc), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.premultiplyAlpha = true;
    const m = mat(map), obj = new THREE.Group(), sets = [[], [], [], [], []], hubs = []; for (const q of place) { const w = q.p.w; sets[w == null ? 4 : w].push(q); if (w != null && q.p.k && Math.abs(q.p.U[1]) < 1e-6 && Math.abs(q.p.V[1]) > 0.99 && !hubs[w]) hubs[w] = q.p.O.map((v) => v * SCALE); }
    const mesh = (list, hub) => { const P = [], T = [], N = [], I = []; for (const { p, b, x, y } of list) { const o = P.length / 3, n = cross(p.U, p.V); for (const [u, v] of [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]]) { for (let i = 0; i < 3; i++) P.push((p.O[i] + p.U[i] * u + p.V[i] * v) * SCALE - hub[i]); T.push((x + 3 + (u - b[0]) * k) / size, 1 - (y + 3 + (b[3] - v) * k) / size); N.push(...n); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('way', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const q = new THREE.Mesh(g, m); q.position.set(...hub); obj.add(q); return q; };
    const shell = mesh(sets[4], [0, 0, 0]), wheels = [0, 1, 2, 3].map((i) => mesh(sets[i], hubs[i] || [0, 0, 0]));
    return { obj, shell, wheels, sheet: { canvas: c, map, place, k }, roll(d) { for (const w of wheels) w.rotation.z -= d / 0.34; }, free() { obj.removeFromParent(); for (const q of [shell, ...wheels]) q.geometry.dispose(); m.dispose(); map.dispose(); } };
  }
  return { make, setNight(v) { U.night.value = v; }, draw };
}
