// v27 · street brushes: one drawn stroke becomes a group of ordinary ink lines.
// Wires: drag from one pole top to the next, three cables sag between them.
// Pole: drag from the foot up, a tapered pole with two cross-arms and insulators.
// Railing: draw along the ground line, a top rail, a foot rail and posts at even steps.
// Page "up" is +v. Each result is a list of point lists [[u, v, w], ...] drawn with the normal pen.

const lerp = (a, b, t) => a + (b - a) * t;

// even spacing along a polyline (keeps the first and last point)
export function resample(p, step) {
  if (p.length < 2) return p.map((q) => [q[0], q[1]]);
  const out = [[p[0][0], p[0][1]]]; let acc = 0;
  for (let i = 1; i < p.length; i++) {
    let [ax, ay] = [p[i - 1][0], p[i - 1][1]]; const [bx, by] = [p[i][0], p[i][1]];
    let d = Math.hypot(bx - ax, by - ay);
    while (acc + d >= step) { const t = (step - acc) / d; ax = lerp(ax, bx, t); ay = lerp(ay, by, t); out.push([ax, ay]); d = Math.hypot(bx - ax, by - ay); acc = 0; }
    acc += d;
  }
  const last = p[p.length - 1]; const e = out[out.length - 1];
  if (Math.hypot(last[0] - e[0], last[1] - e[1]) > step * 0.25) out.push([last[0], last[1]]); else out[out.length - 1] = [last[0], last[1]];
  return out;
}

export function wireLines(p, w) {
  const A = p[0], B = p[p.length - 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 1e-3) return [];
  const sag = L * 0.07, gap = Math.max(w * 5, L * 0.025), out = [];
  for (let k = 0; k < 3; k++) {
    const line = [], s = sag * (1 + k * 0.18);
    for (let i = 0; i <= 28; i++) { const t = i / 28; line.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t) - k * gap - 4 * s * t * (1 - t), w * 0.6]); }
    out.push(line);
  }
  return out;
}

export function poleLines(p, w) {
  const A = p[0], B = p[p.length - 1], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < 1e-3) return [];
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux, at = (t, s = 0) => [A[0] + dx * t + nx * s, A[1] + dy * t + ny * s];
  const out = [];
  const pole = []; for (let i = 0; i <= 8; i++) { const t = i / 8, q = at(t); pole.push([q[0], q[1], w * lerp(3.2, 2.0, t)]); } out.push(pole);
  for (const [t, half] of [[0.9, 0.2], [0.8, 0.14]]) {
    const a = at(t, -L * half), b = at(t, L * half); out.push([[a[0], a[1], w * 1.5], [b[0], b[1], w * 1.5]]);
    for (const s of [-L * half * 0.9, L * half * 0.9, 0]) { if (s === 0 && t < 0.85) continue; const c = at(t, s), d = at(t + 0.03, s); out.push([[c[0], c[1], w * 1.8], [d[0], d[1], w * 1.8]]); }
  }
  // a small transformer box hanging under the lower arm
  const b0 = at(0.6, L * 0.035), b1 = at(0.72, L * 0.035), b2 = at(0.72, L * 0.1), b3 = at(0.6, L * 0.1);
  out.push([b0, b1, b2, b3, b0].map((q) => [q[0], q[1], w * 1.1]));
  return out;
}

export function railLines(p, w, h) {
  const step = h * 0.42, path = resample(p, step / 3); if (path.length < 2) return [];
  const top = path.map((q) => [q[0], q[1] + h, w * 1.6]), foot = path.map((q) => [q[0], q[1] + h * 0.14, w * 1.1]);
  const out = [top, foot]; let acc = 0, n = 0;
  for (let i = 0; i < path.length; i++) {
    if (i > 0) acc += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (i === 0 || i === path.length - 1 || acc >= step - 1e-9) { const big = n % 4 === 0 || i === path.length - 1; out.push([[path[i][0], path[i][1], w * (big ? 1.8 : 1)], [path[i][0], path[i][1] + h * (big ? 1.08 : 1), w * (big ? 1.8 : 1)]]); acc = 0; n++; }
  }
  return out;
}

export const BUILDERS = { wire: wireLines, pole: poleLines, rail: railLines };
