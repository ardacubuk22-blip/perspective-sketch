// Claude: independent angle checks for the S6 road scorer (v0.5), built without reading ChatGPT's test.
// Lines are constructed in CSS px: start at a bottom anchor, heading rotated exactly `deg` from the anchor→VP direction.
import { assessRoad } from '../first-stroke-road.mjs';
const VP = { x: .5, y: .42 };
let fails = 0; const say = (ok, m) => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + m); };
function line(VW, start, deg, frac, n = 40, wob = 0) {
  const dx = (VP.x - start.x) * VW.widthCss, dy = (VP.y - start.y) * VW.heightCss, th = deg * Math.PI / 180;
  const rx = dx * Math.cos(th) - dy * Math.sin(th), ry = dx * Math.sin(th) + dy * Math.cos(th);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n * frac, w = wob * Math.sin(i * 1.7) / VW.widthCss; return { x: start.x + rx * t / VW.widthCss + w, y: start.y + ry * t / VW.heightCss, tMs: i * 16 }; });
}
const views = [{ widthCss: 369, heightCss: 492 }, { widthCss: 300, heightCss: 400 }, { widthCss: 900, heightCss: 1200 }];
const starts = [{ x: .2, y: .99 }, { x: .82, y: .97 }, { x: .05, y: .9 }];
// 1. Reported angle equals true misaim, for any length, side, aspect and direction.
let maxErr = 0;
for (const VW of views) for (const s of starts) for (const frac of [.7, .8, .95]) for (const deg of [-11, -5, 0, 2, 5, 8, 11]) for (const rev of [false, true]) {
  const p = line(VW, s, deg, frac); const r = assessRoad({ viewport: VW, vp: VP, points: rev ? p.reverse() : p });
  if (r.angleDeg != null) maxErr = Math.max(maxErr, Math.abs(r.angleDeg - Math.abs(deg)));
}
say(maxErr < 1e-6, `reported angle = true misaim across 3 aspects × 3 starts × 3 lengths × 7 angles × 2 directions (max error ${maxErr.toExponential(1)}°)`);
// 2. Verdict boundaries.
const VW = views[0], s0 = starts[0];
for (const [deg, want] of [[0, 'pass'], [5.9, 'pass'], [6, 'pass'], [6.1, 'hint'], [11.9, 'hint'], [12, 'hint'], [12.1, 'retry']]) {
  const r = assessRoad({ viewport: VW, vp: VP, points: line(VW, s0, deg, .8) });
  say(r.verdict === want, `${deg}° → ${r.verdict} (want ${want}), reported ${r.angleDeg?.toFixed(3)}`);
}
{ const r = assessRoad({ viewport: VW, vp: VP, points: line(VW, s0, 20, 1) }); say(r.verdict === 'retry', `20° full-length → ${r.verdict} ${r.angleDeg?.toFixed(1)}° (a short 20° line is caught as 'short' first, by design)`); }
// 3. Natural hand wobble (±2 px) must not change the verdict of a 4° line.
say(assessRoad({ viewport: VW, vp: VP, points: line(VW, s0, 4, .8, 60, 2) }).verdict === 'pass', 'wobbly 4° line still passes');
// 4. Short line close to VP: the old centroid metric amplified this most.
const r4 = assessRoad({ viewport: VW, vp: VP, points: line(VW, s0, 5, .97) });
say(r4.verdict === 'pass' && Math.abs(r4.angleDeg - 5) < 1e-6, `long 5° line nearly reaching the point → ${r4.verdict} ${r4.angleDeg?.toFixed(3)}°`);
console.log(fails ? `FAILURES: ${fails}` : 'all angle expectations met'); process.exitCode = fails ? 1 : 0;
