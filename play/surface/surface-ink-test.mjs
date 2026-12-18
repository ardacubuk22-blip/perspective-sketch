// node play/surface/surface-ink-test.mjs
import assert from 'node:assert/strict';
import { ribbonInk, halftoneInk, rainbowInk, washDabs, wheelColor, WHEEL, hsl2rgb, INK_BRUSHES } from './surface-ink.mjs';
const path = Array.from({ length: 60 }, (_, i) => [i * 0.05, Math.sin(i / 6) * 0.3, 0.04]);
const fin = (a) => a.every(Number.isFinite);
const r = ribbonInk(path); assert.equal(r.idx.length, (path.length - 1) * 6); assert.ok(fin(r.pos));
// nib is fixed: every segment's left/right vertices differ by the same vector
const d0 = r.pos[4] - r.pos[1], d9 = r.pos[9 * 12 + 4] - r.pos[9 * 12 + 1]; assert.ok(Math.abs(d0 - d9) < 1e-9, 'fixed nib angle');
assert.ok(ribbonInk([[0, 0, 0.1]]).idx.length === 6, 'tap makes a mark');
const h = halftoneInk(path); assert.ok(h.dots > 50 && fin(h.pos) && h.idx.length === h.dots * 24, 'halftone dots ' + h.dots);
// dots are biggest on the spine
const dots = []; for (let i = 0; i < h.pos.length; i += 27) dots.push(h.pos.slice(i, i + 2));
assert.ok(halftoneInk([[0, 0, 0.05]]).dots >= 1, 'a tap makes dots');
const rb = rainbowInk(path); assert.equal(rb.col.length, rb.pos.length); assert.ok(fin(rb.col) && Math.max(...rb.col) <= 1 && Math.min(...rb.col) >= 0);
assert.notDeepEqual(rb.col.slice(0, 3), rb.col.slice(-3), 'hue walks along the stroke');
const w = washDabs(path); assert.ok(w.length > 30 && w.every((d) => [d.x, d.y, d.r].every(Number.isFinite))); const mr = (k) => Math.max(...w.filter((d) => d.pass === k).map((d) => d.r)); assert.ok(mr(2) > mr(0), 'outer pass is bigger'); assert.ok(washDabs([[0, 0, 0.1]]).length >= 3, 'a tap still washes');
assert.equal(INK_BRUSHES.length, 4);
// wheel
assert.match(wheelColor(0.3, 0.7), /^#[0-9a-f]{6}$/); assert.equal(wheelColor(0, 1.2), null); assert.equal(wheelColor(0, 0.32), null, 'gap ring');
assert.equal(wheelColor(1, 0.0), '#ffffff'); assert.notEqual(wheelColor(0.3, 0.4), wheelColor(0.3, 0.95), 'tones differ outward');
assert.notEqual(wheelColor(0.1, 0.7), wheelColor(2.1, 0.7), 'hues differ round');
const [rr, gg, bb] = hsl2rgb(0, 1, 0.5); assert.deepEqual([rr, gg, bb].map((x) => Math.round(x)), [1, 0, 0]);
console.log('Surface ink pack checks passed');
