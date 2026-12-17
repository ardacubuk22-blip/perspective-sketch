// Surface bucket fill: tap inside lines you drew and the enclosed area fills.
// Works on the page's own 2D coordinates (u, v), so it is the same on flat, folded and bent pages.
// Small gaps in the outline are closed by `gap` (world units), like Procreate's ColorDrop threshold.

export function bucketRegion(strokes, seed, { gap = 0.06, maxCells = 360000 } = {}) {
  const lines = strokes.filter((s) => s.t === 'line' && s.p && s.p.length > 0);
  if (!lines.length) return null;
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, wSum = 0, wN = 0;
  for (const s of lines) for (const q of s.p) {
    u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]);
    wSum += q[2] || 0; wN++;
  }
  const [su, sv] = seed;
  if (su <= u0 || su >= u1 || sv <= v0 || sv >= v1) return null; // outside every outline: nothing encloses it
  const span = Math.max(u1 - u0, v1 - v0);
  let c = Math.max(span / 500, gap / 3, 1e-4);
  while (((u1 - u0) / c + 4) * ((v1 - v0) / c + 4) > maxCells) c *= 1.25;
  const pad = 2, W = Math.ceil((u1 - u0) / c) + pad * 2 + 1, H = Math.ceil((v1 - v0) / c) + pad * 2 + 1;
  const ox = u0 - pad * c, oy = v0 - pad * c;
  const wall = new Uint8Array(W * H);
  // ink: every cell whose centre lies within (half width + gap) of a segment
  for (const s of lines) {
    const p = s.p;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[Math.min(i + 1, p.length - 1)];
      const r = Math.max(((a[2] || 0) + (b[2] || 0)) / 4, c * 0.5) + gap / 2;
      const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r - ox) / c)), x1 = Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) + r - ox) / c));
      const y0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r - oy) / c)), y1 = Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + r - oy) / c));
      const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, r2 = r * r;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = ox + x * c, py = oy + y * c;
        let t = L2 ? ((px - a[0]) * dx + (py - a[1]) * dy) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = a[0] + dx * t - px, ey = a[1] + dy * t - py;
        if (ex * ex + ey * ey <= r2) wall[y * W + x] = 1;
      }
    }
  }
  const sx = Math.round((su - ox) / c), sy = Math.round((sv - oy) / c);
  if (wall[sy * W + sx]) return null; // tapped on a line
  // flood fill; reaching the border means the outline is open
  const fill = new Uint8Array(W * H), stack = [sy * W + sx]; fill[sy * W + sx] = 1; let count = 0;
  while (stack.length) {
    const i = stack.pop(), x = i % W, y = (i - x) / W; count++;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) return null;
    for (const j of [i - 1, i + 1, i - W, i + W]) if (!fill[j] && !wall[j]) { fill[j] = 1; stack.push(j); }
  }
  // grow under the ink (by the gap plus half a line) so no paper shows along the edge
  const grow = Math.max(1, Math.round((gap / 2 + (wN ? wSum / wN : 0) * 0.5) / c)) + 2;
  let cur = fill;
  for (let k = 0; k < grow; k++) {
    const nx = cur.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (cur[i] || !wall[i]) continue;
      if (cur[i - 1] || cur[i + 1] || cur[i - W] || cur[i + W]) nx[i] = 1;
    }
    cur = nx;
  }
  const ring = traceOutline(cur, W, H);
  if (!ring || ring.length < 3) return null;
  const pts = simplify(ring.map(([x, y]) => [ox + x * c, oy + y * c]), c * 0.75);
  return pts.length >= 3 ? { poly: pts, cells: count, cell: c } : null;
}

// Moore-neighbour tracing of the outer boundary of a 0/1 mask (holes are ignored on purpose)
function traceOutline(m, W, H) {
  let start = -1;
  for (let i = 0; i < m.length; i++) if (m[i]) { start = i; break; }
  if (start < 0) return null;
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
  const sx = start % W, sy = (start - sx) / W, out = [[sx, sy]];
  let x = sx, y = sy, d = 6, guard = W * H * 4;
  do {
    let found = false;
    for (let k = 0; k < 8; k++) {
      const nd = (d + 6 + k) % 8, nx = x + dirs[nd][0], ny = y + dirs[nd][1];
      if (at(nx, ny)) { x = nx; y = ny; d = nd; found = true; break; }
    }
    if (!found) break;
    out.push([x, y]);
  } while ((x !== sx || y !== sy) && --guard > 0);
  out.pop();
  return out;
}

// Ramer-Douglas-Peucker on a closed ring
function simplify(pts, eps) {
  if (pts.length < 8) return pts;
  let far = 0, fd = -1;
  for (let i = 1; i < pts.length; i++) { const d = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const half = (a) => rdp(a, eps);
  const A = half(pts.slice(0, far + 1)), B = half(pts.slice(far).concat([pts[0]]));
  return A.slice(0, -1).concat(B.slice(0, -1));
}
function rdp(p, eps) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9;
  let idx = 0, md = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs(dx * (a[1] - p[i][1]) - dy * (a[0] - p[i][0])) / L; if (d > md) { md = d; idx = i; } }
  if (md <= eps) return [a, b];
  return rdp(p.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(p.slice(idx), eps));
}

// minimal binary glTF (.glb) writer: one node per mesh, unlit colour materials
export function buildGLB(meshes) {
  const bins = [], json = { asset: { version: '2.0', generator: 'Perspective Sketch Surface' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [], extensionsUsed: ['KHR_materials_unlit'] };
  let off = 0;
  const view = (arr, target) => { const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); const pad = (4 - (b.byteLength % 4)) % 4; json.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: b.byteLength, target }); bins.push(b); if (pad) bins.push(new Uint8Array(pad)); off += b.byteLength + pad; return json.bufferViews.length - 1; };
  meshes.forEach((m, k) => {
    const pos = Float32Array.from(m.positions), n = pos.length / 3; if (n < 3) return;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { mn[j] = Math.min(mn[j], pos[i * 3 + j]); mx[j] = Math.max(mx[j], pos[i * 3 + j]); }
    json.accessors.push({ bufferView: view(pos, 34962), componentType: 5126, count: n, type: 'VEC3', min: mn, max: mx });
    const attrs = { POSITION: json.accessors.length - 1 };
    if (m.colors) { const col = Float32Array.from(m.colors); json.accessors.push({ bufferView: view(col, 34962), componentType: 5126, count: n, type: 'VEC3' }); attrs.COLOR_0 = json.accessors.length - 1; }
    const idx = Uint32Array.from(m.indices || [...Array(n).keys()]);
    json.accessors.push({ bufferView: view(idx, 34963), componentType: 5125, count: idx.length, type: 'SCALAR' });
    const [r, g, b] = m.color || [0.2, 0.2, 0.2], a = m.opacity ?? 1;
    json.materials.push({ pbrMetallicRoughness: { baseColorFactor: [r, g, b, a], metallicFactor: 0, roughnessFactor: 1 }, doubleSided: true, alphaMode: a < 1 ? 'BLEND' : 'OPAQUE', extensions: { KHR_materials_unlit: {} } });
    json.meshes.push({ name: m.name || 'stroke_' + (k + 1), primitives: [{ attributes: attrs, indices: json.accessors.length - 1, material: json.materials.length - 1 }] });
    json.nodes.push({ mesh: json.meshes.length - 1, name: m.name || 'stroke_' + (k + 1) }); json.scenes[0].nodes.push(json.nodes.length - 1);
  });
  if (!json.meshes.length) return null;
  json.buffers.push({ byteLength: off });
  let js = new TextEncoder().encode(JSON.stringify(json)); const jp = (4 - (js.length % 4)) % 4;
  if (jp) { const t = new Uint8Array(js.length + jp); t.set(js); t.fill(0x20, js.length); js = t; }
  const total = 12 + 8 + js.length + 8 + off, out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, js.length, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20);
  let p = 20 + js.length; dv.setUint32(p, off, true); dv.setUint32(p + 4, 0x004E4942, true); p += 8;
  for (const b of bins) { out.set(b, p); p += b.byteLength; }
  return out;
}
