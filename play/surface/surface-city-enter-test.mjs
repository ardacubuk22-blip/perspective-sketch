// node play/surface/surface-city-enter-test.mjs — the entrance of the city: addresses, geometry and the order of things
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { onPicture, pick, step, GUIDES } from './surface-city-enter-draw.mjs';
const at = (f) => new URL(f, import.meta.url), read = (f) => fs.readFileSync(at(f), 'utf8'), html = read('index.html');
// everything index.html asks for in advance is exactly what the modules ask for, or it would be loaded twice
const listed = JSON.parse(/\[('surface\.js[^\]]*)\]\.forEach/.exec(html)[0].replace('.forEach', '').replaceAll("'", '"')), seen = new Set();
(function walk(u) { if (seen.has(u)) return; seen.add(u); if (u.startsWith('..')) return; const s = read(u.split('?')[0]); for (const m of s.matchAll(/(?:^|\n|;)\s*(?:import|export)\s[^;'"]*?from\s*'(\.{1,2}\/[^']+)'/g)) walk(m[1].replace(/^\.\//, '')); for (const m of s.matchAll(/import\('\.\/(surface-city(?:-people)?\.mjs\?v=\d+)'\)/g)) walk(m[1]); })(/src="\.\/(surface\.js\?v=[^"]+)"/.exec(html)[1]);
assert.deepEqual([...listed].sort(), [...seen].sort()); for (const u of listed) assert.ok(fs.existsSync(at(u.split('?')[0])), u);
const town = read('surface-city-town.mjs'), gal = read('surface-city-gallery.mjs'); for (const n of /const names = \[(.*?)\]/.exec(town)[1].replace(/['\s]/g, '').split(',')) assert.ok(new RegExp('[ \']' + n + '[ \']').test(/\('light-build[^)]*\)/.exec(html)[0]), n);
assert.ok(town.includes("'?v=3'") && town.includes("pic('light-build-day-s'") && /gallery\/.*\?v=2|\?v=2/.test(gal));
// the drawing lies on the town: the same shape of screen changes nothing, the middle stays the middle
for (const p of [[0.3, -0.8], [-1, 1], [0, 0]]) { const q = onPicture(...p, 0.6, 0.6); assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-3); }
for (const a of [0.42, 0.46, 0.56]) { const [x, y] = onPicture(1, 1, a, 0.6); assert.ok(x < 1 && y < 1.03, 'a phone sees no edge'); }
assert.equal(pick(390, 844), 'tall'); assert.equal(pick(1440, 900), 'wide');
for (const k of ['tall', 'wide']) { const g = GUIDES[k], l = JSON.parse(read('enter/' + k + '.json')).lines; assert.ok(l.length > 1000 && l.every((s) => s[0] + s[1] <= 254 && s.length >= 7 && s.length % 2)); for (const q of g.guides) assert.ok(Math.hypot(q[0] - g.vp[0] * g.w, q[1] - g.vp[1] * g.h) < 3, 'starts in the vanishing point'); for (const n of ['-day', '-night']) assert.ok(fs.statSync(at('enter/' + k + n + '.webp')).size < 200000); }
// time: never opens before the city is there; opens soon after; a quick city still gets its drawing
const run = (o, sec, ready) => { const s = { t0: 0, rule: 0, line: 0, wash: 0, open: 0, progress: 0.5, finish: false, hurry: false, colour: true, lines: true, ...o }; let t = 0; while (t < sec && s.open < 1.15) { if (t >= ready) s.finish = true; step(s, 1 / 60, t * 1000); t += 1 / 60; } return { ...s, t }; };
assert.equal(run({}, 60, 1e9).open, 0); assert.ok(run({}, 60, 1e9).wash < 1); const quick = run({}, 60, 0), slow = run({}, 60, 12), tap = run({ hurry: true }, 60, 0); assert.ok(quick.t > 4 && quick.t < 7, 'quick ' + quick.t); assert.ok(slow.t - 12 < 3, 'slow ' + slow.t); assert.ok(tap.t < quick.t - 1); assert.ok(run({ colour: false }, 60, 5).open > 1);
console.log('city entrance: ok', { quick: +quick.t.toFixed(1), afterReady: +(slow.t - 12).toFixed(1), tapped: +tap.t.toFixed(1), files: listed.length });
