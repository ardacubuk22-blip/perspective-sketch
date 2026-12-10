// Claude's independent adversarial review of ChatGPT's First Stroke candidate (c4182dc).
// Realistic finger behaviours on a 369x492 CSS-px stage (393px phone), VP at (0.5, 0.42).
import { assessRoad } from '../first-stroke-road.mjs';
import { assessGuided } from '../first-stroke-guided-v03.mjs';
import { createFirstStroke } from '../first-stroke-state.mjs';

const VW = { widthCss: 369, heightCss: 492 }, VP = { x: .5, y: .42 };
const line = (a, b, n = 30, f = () => [0, 0]) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [dx, dy] = f(t); return { x: a.x + (b.x - a.x) * t + dx, y: a.y + (b.y - a.y) * t + dy, tMs: i * 16 }; });
const toward = (start, t) => ({ x: start.x + (VP.x - start.x) * t, y: start.y + (VP.y - start.y) * t });
const rows = [];
const check = (name, got, expectPass, note) => rows.push({ name, verdict: got.verdict, reason: got.reason, angle: got.angleDeg == null ? null : +got.angleDeg.toFixed(2), ok: (got.verdict === 'pass') === expectPass, note });

// ---------- S6 road ----------
const L0 = { x: .2, y: .99 };
check('road: clean line to the point', assessRoad({ viewport: VW, vp: VP, points: line(L0, toward(L0, .97)) }), true);
check('road: overshoots the green dot by 3% of horizon→bottom (one fingertip)', assessRoad({ viewport: VW, vp: VP, points: line(L0, toward(L0, 1.05)) }), true, 'aiming AT the dot and overshooting is the natural gesture');
check('road: overshoots by 8%', assessRoad({ viewport: VW, vp: VP, points: line(L0, toward(L0, 1.14)) }), true);
check('road: finger-lift hook at the top (12px sideways over last 4%)', assessRoad({ viewport: VW, vp: VP, points: line(L0, toward(L0, .9), 40, t => t > .96 ? [(t - .96) / .04 * 12 / 369, 0] : [0, 0]) }), true);
check('road: gentle hand wobble ±2px', assessRoad({ viewport: VW, vp: VP, points: line(L0, toward(L0, .85), 60, t => [Math.sin(t * 25) * 2 / 369, 0]) }), true);
check('road: reaches only 45% of the way to the point', assessRoad({ viewport: VW, vp: VP, points: line(L0, toward(L0, .45)) }), false, 'v0.4 contract: approach >=65% of bottom-to-horizon distance; 45% hints');
check('road: drawn from the point downward (reverse)', assessRoad({ viewport: VW, vp: VP, points: line(toward(L0, .95), L0) }), true);
check('road: aimed 9° off', (() => { const e = { x: .5 + .14, y: .42 }; return assessRoad({ viewport: VW, vp: VP, points: line(L0, { x: L0.x + (e.x - L0.x) * .95, y: L0.y + (e.y - L0.y) * .95 }) }); })(), false);
check('road: starts 6% above the page bottom (phone edge gesture zone)', assessRoad({ viewport: VW, vp: VP, points: line({ x: .2, y: .93 }, toward({ x: .2, y: .93 }, .95)) }), true, 'Android back-gesture zones make people start a little higher');

// ---------- S1/S2 guided v0.3 ----------
const G = [{ x: .148, y: .983, tMs: 0 }, { x: .359, y: .652, tMs: 0 }];
const gl = (n, f) => line(G[0], G[1], n, f);
check('guided: clean trace', assessGuided({ viewport: VW, guide: G, pointerType: 'touch', points: gl(30) }), true);
check('guided: traced, then continued along the road edge to the point', assessGuided({ viewport: VW, guide: G, pointerType: 'touch', points: line(G[0], { x: .5, y: .42 }, 50) }), true, 'the street edge visibly continues; following it is correct behaviour');
check('guided: two short careful strokes are one stroke each (first covers 55%)', assessGuided({ viewport: VW, guide: G, pointerType: 'touch', points: line(G[0], { x: G[0].x + (G[1].x - G[0].x) * .55, y: G[0].y + (G[1].y - G[0].y) * .55 }) }), false, 'expected hint: correct');
check('guided: one going-over (forward then back over the line)', assessGuided({ viewport: VW, guide: G, pointerType: 'touch', points: [...gl(30), ...gl(30).reverse()] }), true, 'retracing once is how artists confirm a line');
check('guided: zig-zag scribble across the corridor', assessGuided({ viewport: VW, guide: G, pointerType: 'touch', points: gl(80, t => [Math.sin(t * 120) * 12 / 369, 0]) }), false);

// ---------- state controller robustness ----------
const st = [];
{
  const c = createFirstStroke(); let s = c.snapshot();
  c.dispatch({ type: 'skip', stateId: s.stateId }); s = c.snapshot();
  c.dispatch({ type: 'stroke.start', stateId: s.stateId, strokeId: 'a', pointerId: 1 });
  c.dispatch({ type: 'stroke.end', stateId: s.stateId, strokeId: 'a', pointerId: 1 });
  const bad = c.dispatch({ type: 'assess.result', stateId: s.stateId, strokeId: 'a', target: 'right', verdict: 'hint' });
  const next = c.dispatch({ type: 'stroke.start', stateId: s.stateId, strokeId: 'b', pointerId: 1 });
  st.push({ name: 'adapter sends a wrong target once → can the learner still draw?', firstRejected: bad.reason, nextStart: next.ok ? 'ok' : next.reason, ok: next.ok });
}
{
  const c = createFirstStroke(); let s = c.snapshot();
  c.dispatch({ type: 'skip', stateId: s.stateId }); s = c.snapshot();
  c.dispatch({ type: 'stroke.start', stateId: s.stateId, strokeId: 'a', pointerId: 1 });
  c.dispatch({ type: 'stroke.end', stateId: s.stateId, strokeId: 'a', pointerId: 1 });
  // the scorer throws (e.g. degenerate guide after a resize) and no assess.result is ever sent
  const stuck = c.dispatch({ type: 'stroke.start', stateId: s.stateId, strokeId: 'b', pointerId: 1 });
  st.push({ name: 'v0.4 contract: no result → still pending until abandon', nextStart: stuck.ok ? 'ok' : stuck.reason, ok: !stuck.ok });
  const ab = c.dispatch({ type: 'abandon', stateId: s.stateId, strokeId: 'a' });
  const next = c.dispatch({ type: 'stroke.start', stateId: s.stateId, strokeId: 'c', pointerId: 1 });
  st.push({ name: 'explicit abandon releases the stroke → next attempt allowed', abandon: ab.ok ? 'ok' : ab.reason, nextStart: next.ok ? 'ok' : next.reason, ok: ab.ok && next.ok });
}
console.log(JSON.stringify(rows, null, 1));
console.log(JSON.stringify(st, null, 1));
console.log('geometry/UX expectations met:', rows.filter(r => r.ok).length + '/' + rows.length, '| state recoverability:', st.filter(r => r.ok).length + '/' + st.length);
