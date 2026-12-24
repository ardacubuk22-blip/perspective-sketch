// node play/surface/surface-templates-test.mjs — ready buildings: complete, small enough to share, and really changeable
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { TEMPLATES, PARTS, partStrokes, templateOf, changes, under, recolour, mixOf, shade } from './surface-templates.mjs';
for (const t of TEMPLATES) {
  const d = t.make(), sides = new Set(d.planes.map((p) => p.f)); assert.ok(d.planes.length <= 80 && JSON.stringify(d).length < 500000, t.id + ' fits the city (80 pages, 1.5 MB with the artist\'s own work)');
  for (const f of ['front', 'right', 'back', 'left', 'top']) assert.ok(sides.has(f), t.id + ' has ' + f); assert.equal(new Set(d.planes.map((p) => p.id)).size, d.planes.length);
  for (const f of ['front', 'right', 'back', 'left']) assert.ok(d.planes.some((p) => p.f === f && p.strokes.some((s) => s.L)), t.id + ' wall ' + f);
  for (const p of d.planes) { assert.ok(p.strokes.length && p.sh > 0.5 && p.sh <= 1 && p.ext.every(Number.isFinite), t.id + ' ' + p.name); for (const s of p.strokes) assert.ok(/^#[0-9a-f]{6}$/.test(s.c) && (s.L || /^t/.test(s.g)) && s.p.flat().every(Number.isFinite)); }
  assert.equal(changes(d), 0); assert.ok(fs.existsSync(new URL('templates/' + t.id + '.webp', import.meta.url)));
}
const d = templateOf('canal').make(), front = d.planes[0], hit = under(front.strokes, 3.4, 3.7); assert.ok(hit.s.L); const old = hit.s.c;
assert.ok(recolour(d.planes, front, hit.s, '#f2b63d', false) > 20, 'bricks follow the wall'); assert.equal(changes(d), 1); assert.ok(d.planes[2].strokes.some((s) => s.c === old), 'the back is untouched');
hit.s.c = old; recolour(d.planes, front, hit.s, '#f2b63d', true); assert.ok(!d.planes.some((p) => p.strokes.some((s) => s.L && s.c === old)), 'all sides');
const g = front.strokes.find((s) => s.g).g; front.strokes = front.strokes.filter((s) => s.g !== g); assert.equal(changes(d), 2); front.strokes.push(...partStrokes(0, 3, 3).map((s) => ({ ...s, g: 'u1' }))); assert.equal(changes(d), 3); front.strokes.push({ t: 'line', c: '#000000', p: [[0, 0, 0.1], [1, 1, 0.1]] }); assert.equal(changes(d), 4);
PARTS.forEach((p, i) => assert.ok(partStrokes(i, 0, 0).length > 3, p[1])); assert.equal(mixOf(shade('#3f7f8c', 0.82), '#3f7f8c'), 0.82); assert.equal(changes({ planes: [] }), 0);
console.log('ready buildings: ok', TEMPLATES.length);
