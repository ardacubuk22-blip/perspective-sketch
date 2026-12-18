// node play/surface/surface-stamps-test.mjs
import { STAMPS, stampLayout, liquifyPush } from './surface-stamps.mjs';
import assert from 'node:assert/strict';
const path = Array.from({ length: 40 }, (_, i) => [i * 0.1, 0, 0.2]);
for (const st of STAMPS) {
  const L = stampLayout(path, st.id, 0.2);
  assert.ok(L.length >= 3, st.id + ' places copies');
  assert.ok(L.every((q) => [q.u, q.v, q.s, q.a].every(Number.isFinite) && (st.mix ? st.mix.includes(STAMPS[q.k].id) : q.k === STAMPS.indexOf(st))), st.id + ' valid');
  assert.ok(L.every((q) => Math.abs(q.v) <= 0.2 * st.scatter + 1e-9), st.id + ' scatter stays in its band');
}
assert.equal(stampLayout([[0, 0, 0.1]], 'sparkle', 0.1).length, 1, 'a tap presses one stamp');
// liquify: a straight two-point line bends where you push, far points stay
const line = [[-1, 0, 0.03], [1, 0, 0.03]];
const out = liquifyPush(line, 0, -0.05, 0, 0.3, 0.4);
assert.ok(out && out.length > 4, 'long segment is split so it can bend');
const mid = out.reduce((b, q) => (Math.abs(q[0]) < Math.abs(b[0]) ? q : b));
assert.ok(mid[1] > 0.2, 'centre moved with the drag: ' + mid[1]);
assert.deepEqual(out[0], [-1, 0, 0.03]); assert.deepEqual(out[out.length - 1], [1, 0, 0.03]);
assert.equal(liquifyPush(line, 0, 5, 0, 0.3, 0.4), null, 'nothing near the brush, nothing changes');
console.log('Surface stamp and liquify checks passed · ' + STAMPS.length + ' stamps');
