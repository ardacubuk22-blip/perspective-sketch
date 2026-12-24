// Does a commissioned sketch actually use perspective? Judged from the raw strokes, with room for a shaky hand.
// The same numbers for finger, pencil and mouse; creative commissions are not judged for geometry at all.
const deg = (r) => r * 180 / Math.PI;

function simplify(p, tol) { // Ramer–Douglas–Peucker: a corner drawn in one stroke becomes its edges
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], len = Math.hypot(bx - ax, by - ay);
  let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = len ? Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / len : Math.hypot(p[i][0] - ax, p[i][1] - ay);
    if (d > far) { far = d; at = i; }
  }
  return far <= tol ? [p[0], p[p.length - 1]] : [...simplify(p.slice(0, at + 1), tol).slice(0, -1), ...simplify(p.slice(at), tol)];
}

// rubbed-out parts of a line are not judged
export function visible(strokes) {
  const out = [];
  strokes.forEach((s, i) => {
    if (s.erase) return;
    const rubbers = strokes.slice(i + 1).filter((e) => e.erase);
    let run = [];
    const end = () => { if (run.length > 1) out.push({ p: run }); run = []; };
    for (const p of s.p || []) if (rubbers.some((e) => e.p.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= (e.w || 8) / 2))) end(); else run.push(p);
    end();
  });
  return out;
}

export function segments(strokes, w, h) {
  const diag = Math.hypot(w, h), out = [];
  for (const s of strokes) {
    if (s.erase || !s.p || s.p.length < 2) continue;
    const q = simplify(s.p, diag * .012);
    if (q.length > 9) continue; // a scribble, not edges
    for (let i = 1; i < q.length; i++) {
      const [x1, y1] = q[i - 1], [x2, y2] = q[i], len = Math.hypot(x2 - x1, y2 - y1);
      if (len < diag * .07) continue;
      const a = Math.abs(deg(Math.atan2(y2 - y1, x2 - x1))), tilt = Math.min(a, 180 - a);
      out.push({ x1, y1, x2, y2, len, tilt, kind: tilt <= 4.5 ? 'flat' : tilt >= 82 ? 'up' : 'depth' });
    }
  }
  return out;
}

// how far (degrees) a segment's direction is from pointing at v
function miss(s, v) {
  const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2;
  const a = Math.abs(deg(Math.atan2(s.y2 - s.y1, s.x2 - s.x1) - Math.atan2(v[1] - my, v[0] - mx))) % 180;
  return Math.min(a, 180 - a);
}
// two strokes along one line are one edge, not two
const sameLine = (a, b) => miss(a, [b.x1, b.y1]) < 3 && miss(a, [b.x2, b.y2]) < 3;
const distinct = (list) => list.reduce((keep, s) => (keep.some((k) => sameLine(k, s) && sameLine(s, k)) ? keep : [...keep, s]), []);

// best vanishing point on the horizon, voted by the depth edges
function vanishing(depth, horizon) {
  const slope = (horizon.y2 - horizon.y1) / ((horizon.x2 - horizon.x1) || 1), y = (x) => horizon.y1 + slope * (x - horizon.x1);
  let best = { support: [], error: 1e9, v: null };
  for (const s of depth) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, den = dy - slope * dx;
    if (Math.abs(den) < 1e-6) continue;
    const t = (y(s.x1) - s.y1) / den, x = s.x1 + t * dx, v = [x, y(x)];
    const support = distinct(depth.filter((o) => miss(o, v) <= 6)), error = support.reduce((n, o) => n + miss(o, v), 0);
    if (support.length > best.support.length || (support.length === best.support.length && error < best.error)) best = { support, error, v };
  }
  return best;
}

const no = (hint) => ({ ok: false, hint });
export function judge(job, strokes, w, h) {
  const ink = visible(strokes);
  if (job !== 'avenue' && job !== 'corner') { // a study: enough drawing, any style
    const total = ink.reduce((n, s) => n + s.p.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - s.p[i][0], p[1] - s.p[i][1]), 0), 0);
    return ink.length >= 6 && total >= w * 2 ? { ok: true } : no('Your study needs a little more: draw the main shapes, then add a few details.');
  }
  const all = segments(ink, w, h);
  const horizons = all.filter((s) => s.kind === 'flat' && Math.abs(s.x2 - s.x1) >= w * .35).sort((a, b) => b.len - a.len).slice(0, 6);
  if (!horizons.length) return no('Draw the horizon first: one long, level line at your eye height.');
  const depth = all.filter((s) => s.kind === 'depth');
  if (depth.length < 2) return no('Now add the edges that go into the distance, each as one straight line toward the horizon.');
  let hint = 'Aim both road edges toward the same point on the horizon.';
  for (const horizon of horizons) {
    const first = vanishing(depth, horizon);
    if (first.support.length < 2) continue;
    if (job === 'avenue') {
      if (distinct(depth.filter((s) => first.support.some((o) => miss(s, first.v) <= 6 || sameLine(o, s)))).length < distinct(depth).length * .6) { hint = 'Several depth lines miss your vanishing point. Redraw them toward the same point.'; continue; }
      return { ok: true, v: [first.v] };
    }
    const second = vanishing(depth.filter((s) => miss(s, first.v) > 6), horizon);
    if (second.support.length < 2 || Math.abs(second.v[0] - first.v[0]) < w * .3) { hint = 'A corner needs two vanishing points, far apart on the horizon, with two edges going to each.'; continue; }
    if (!all.some((s) => s.kind === 'up')) return no('Add the upright corner of the building, straight up and down.');
    return { ok: true, v: [first.v, second.v] };
  }
  return no(hint);
}
