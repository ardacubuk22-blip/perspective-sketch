// Café Kaede scene sanity checks: node play/surface/kaede-test.mjs
import { kaede } from './kaede.js';
let fail = 0;
const ok = (c, m) => { if (!c) { console.error('FAIL', m); fail++; } };
for (const o of [{}, { night: true }, { bare: true }]) {
  const d = kaede(o);
  ok(d.planes.length > 20, 'planes ' + JSON.stringify(o));
  for (const p of d.planes) {
    ok(p.strokes.length > 0, 'empty plane ' + (p.name || p.group));
    for (const s of p.strokes) ok(s.p.length >= 2 && s.p.every(q => q.every(Number.isFinite)), 'bad stroke');
  }
}
ok(kaede({ bare: true }).planes.length < kaede({}).planes.length, 'bare is smaller');
if (fail) process.exit(1);
console.log('Kaede checks passed');
