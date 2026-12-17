// node play/surface/surface-bucket-test.mjs
import { bucketRegion, buildGLB } from './surface-bucket.mjs';
import assert from 'node:assert/strict';
const line = (pts, w = 0.03) => ({ t: 'line', p: pts.map(([u, v]) => [u, v, w]) });
const area = (p) => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
// 1. a box made of four separate strokes with slightly overshooting corners
const box = [line([[-2.05, -1], [2.05, -1]]), line([[2, -1.05], [2, 1.05]]), line([[2.05, 1], [-2.05, 1]]), line([[-2, 1.05], [-2, -1.05]])];
let r = bucketRegion(box, [0, 0]); assert.ok(r, 'box fills'); const A = area(r.poly);
assert.ok(A > 7.6 && A < 8.6, 'box area ≈ 8, got ' + A); assert.ok(r.poly.length < 40, 'outline simplified: ' + r.poly.length);
// 2. tapping outside the box does nothing
assert.equal(bucketRegion(box, [3, 0]), null);
// 3. a box with a small gap still fills (gap tolerance), a big gap does not
const gapBox = (g) => [line([[-2, -1], [2, -1]]), line([[2, -1], [2, 1]]), line([[2, 1], [-2, 1]]), line([[-2, 1], [-2, -1 + g]])];
assert.ok(bucketRegion(gapBox(0.04), [0, 0], { gap: 0.06 }), 'small gap closes');
assert.equal(bucketRegion(gapBox(0.8), [0, 0], { gap: 0.06 }), null, 'open outline does not leak');
// 4. a freehand closed circle and a window inside a wall: tap between them fills the ring area's outer shape
const circ = line(Array.from({ length: 80 }, (_, i) => [Math.cos(i / 79 * 2 * Math.PI) * 1.5, Math.sin(i / 79 * 2 * Math.PI) * 1.5]));
r = bucketRegion([circ], [0.2, 0.1]); assert.ok(r); const C = area(r.poly); assert.ok(Math.abs(C - Math.PI * 2.25) < 0.5, 'circle area ' + C);
// 5. two rooms side by side: each tap fills only its room
const rooms = [...box, line([[0, -1.05], [0, 1.05]])];
const L = area(bucketRegion(rooms, [-1, 0]).poly), R = area(bucketRegion(rooms, [1, 0]).poly);
assert.ok(L > 3.6 && L < 4.6 && R > 3.6 && R < 4.6, 'rooms ' + L + ' ' + R);
// 6. glb writer: valid header and JSON chunk
const glb = buildGLB([{ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], color: [1, 0, 0] }]);
const dv = new DataView(glb.buffer); assert.equal(dv.getUint32(0, true), 0x46546C67); assert.equal(dv.getUint32(8, true), glb.length);
const jl = dv.getUint32(12, true), js = JSON.parse(new TextDecoder().decode(glb.slice(20, 20 + jl)));
assert.equal(js.meshes.length, 1); assert.equal(js.accessors[0].count, 3);
const t0 = performance.now(); const many = []; for (let i = 0; i < 300; i++) many.push(line(Array.from({ length: 40 }, (_, k) => [Math.cos(k + i) * 3, Math.sin(k * 1.3 + i) * 3])));
bucketRegion([...box, ...many], [0, 0]); const ms = performance.now() - t0;
console.log('Surface bucket and glb checks passed · busy page fill ' + ms.toFixed(0) + ' ms');
