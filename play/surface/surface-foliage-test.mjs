import { foliageGeometry, FOLIAGE_LAYERS, PAPERS } from './surface-foliage.mjs';
const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } };
const path = []; for (let i = 0; i <= 30; i++) path.push([i * 0.1, Math.sin(i * 0.2) * 0.3, 0.1]);
const G = foliageGeometry(path, 0.1, [0.2, 0.45, 0.15]);
ok(G.idx.length % 3 === 0 && G.idx.every((k) => k < G.pos.length / 3), 'indices');
ok(G.leaves > 30, 'leaves ' + G.leaves);
// stays near the path (clump radius ~ 1.5 units plus leaf length)
let far = 0; for (let k = 0; k < G.pos.length; k += 3) { const x = G.pos[k], y = G.pos[k + 1]; const d = Math.min(...path.map((q) => Math.hypot(q[0] - x, q[1] - y))); far = Math.max(far, d); }
ok(far < 0.1 * 3.2, 'stays in the clump ' + far.toFixed(3));
// three tones: top leaves lighter than under leaves on average
const lum = (i) => G.col[i * 3] * 0.3 + G.col[i * 3 + 1] * 0.59 + G.col[i * 3 + 2] * 0.11, n = G.pos.length / 3, third = Math.floor(n / 3);
let lo = 0, hi = 0; for (let i = 0; i < n; i++) { if (G.pos[i * 3 + 2] < 0.004 + 5e-5) lo += lum(i) / n; if (G.pos[i * 3 + 2] > 0.004 + 1.5e-4) hi += lum(i) / n; }
ok(hi / 0.27 > lo / 0.33, 'light layer brighter');
// repeatable: same input, same leaves
const H = foliageGeometry(path, 0.1, [0.2, 0.45, 0.15]); ok(H.pos.every((x, i) => x === G.pos[i]), 'repeatable');
// a tap still makes a clump; pressure makes a bigger one
const T = foliageGeometry([[0, 0, 0.1]], 0.1, [0.2, 0.5, 0.2]); ok(T.leaves >= 6, 'tap clump');
const big = foliageGeometry(path.map((q) => [q[0], q[1], 0.2]), 0.1, [0.2, 0.45, 0.15]); const ext = (g) => Math.max(...g.pos.filter((_, i) => i % 3 === 1)) - Math.min(...g.pos.filter((_, i) => i % 3 === 1));
ok(ext(big) > ext(G) * 1.2, 'pressure widens');
ok(FOLIAGE_LAYERS.length === 3 && PAPERS.length === 4, 'tables');
console.log('Surface foliage checks passed ·', G.leaves, 'leaves on a 3-unit stroke');
