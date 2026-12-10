// Claude: analytically constructed angle boundaries for the S6 road scorer (v0.4).
// Each line is built in CSS pixels, rotated exactly `deg` away from the true direction to the VP,
// starts at the bottom-left, and stops at 80% of the way. Records what the scorer reports.
// Known bias (for ChatGPT to review): angleDeg is measured from the stroke CENTROID to the VP,
// so reported tilt grows faster than the true misaim. This test locks the current values so any
// change is deliberate.
import { assessRoad } from '../first-stroke-road.mjs';

const VW = { widthCss: 369, heightCss: 492 }, VP = { x: .5, y: .42 }, L0 = { x: .2, y: .99 };
const rotated = deg => {
  const dx = (VP.x - L0.x) * VW.widthCss, dy = (VP.y - L0.y) * VW.heightCss, th = deg * Math.PI / 180;
  return { rx: dx * Math.cos(th) - dy * Math.sin(th), ry: dx * Math.sin(th) + dy * Math.cos(th) };
};
const pts = deg => { const { rx, ry } = rotated(deg); return Array.from({ length: 41 }, (_, i) => { const t = i / 40 * .8; return { x: L0.x + rx * t / VW.widthCss, y: L0.y + ry * t / VW.heightCss, tMs: i * 16 }; }); };

const expected = { 0: ['pass', 0], 3: ['pass', 5.00], 6: ['hint', 9.97], 9: ['retry', 14.91], 12: ['retry', 19.78], 15: ['retry', 24.58] };
let failures = 0;
for (const [deg, [verdict, angle]] of Object.entries(expected)) {
  const r = assessRoad({ viewport: VW, vp: VP, points: pts(+deg) });
  const reported = r.angleDeg == null ? null : +r.angleDeg.toFixed(2);
  const ok = r.verdict === verdict && (reported == null ? angle == null : Math.abs(reported - angle) < .02);
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} true misaim ${String(deg).padStart(2)}° -> ${r.verdict}/${r.reason} reported ${reported}° (expected ${verdict} ${angle}°)`);
}
// Monotonicity: a larger true misaim must never report a smaller angle.
const seq = [0, 3, 6, 9, 12, 15].map(d => assessRoad({ viewport: VW, vp: VP, points: pts(d) }).angleDeg ?? 0);
const mono = seq.every((v, i) => i === 0 || v >= seq[i - 1]);
if (!mono) failures++;
console.log(`${mono ? 'ok  ' : 'FAIL'} reported angle is monotonic in true misaim`);
console.log(failures ? `FAILURES: ${failures}` : 'all boundary expectations met');
process.exitCode = failures ? 1 : 0;
