// node play/surface/surface-chains-test.mjs
import { CHAINS, chainGeometry, transferAlpha } from './surface-chains.mjs';
import assert from 'node:assert/strict';
const path = Array.from({ length: 50 }, (_, i) => [i * 0.1, Math.sin(i / 8) * 0.5, 0.06]);
for (const c of CHAINS) {
  const g = chainGeometry(path, c.id, 0.06, [0.8, 0.6, 0.2]);
  assert.ok(g && g.idx.length >= 3, c.id + ' makes triangles');
  assert.equal(g.pos.length, g.col.length, c.id + ' colour per vertex');
  const n = g.pos.length / 3; assert.ok(g.idx.every((i) => i >= 0 && i < n), c.id + ' indices in range');
  assert.ok(g.pos.every(Number.isFinite), c.id + ' finite');
  // links stay close to the drawn path
  let far = 0; for (let i = 0; i < n; i++) { const x = g.pos[i * 3], y = g.pos[i * 3 + 1]; let d = 1e9; for (const q of path) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y)); far = Math.max(far, d); }
  assert.ok(far < 0.06 * 1.6, c.id + ' stays on the path, max ' + far.toFixed(3));
}
assert.ok(chainGeometry([[0, 0, 0.05]], 'pearls', 0.05, [1, 1, 1]), 'a tap places one link');
const a = transferAlpha([[0, 0, 0.01], [0, 0, 0.04], [0, 0, 0.02]]);
assert.ok(a[1] === 1 && a[0] < a[2] && a[0] >= 0.25, 'light pressure is fainter');
console.log('Surface chain brush checks passed · ' + CHAINS.length + ' styles');
