// Stamp brushes (like Procreate stamp / texture brushes): a small picture is pressed again and
// again along the stroke, each copy turned and scattered a little, tinted with the chosen colour.
// Pictures are drawn in code in white on transparency, so any colour can be used and nothing is downloaded.

export const STAMPS = [
  { id: 'lace', name: 'Lace', step: 0.55, size: 1.0, spin: 1, scatter: 0.12 },
  { id: 'embroidery', name: 'Embroidery', step: 0.32, size: 0.9, spin: 0.5, scatter: 0.35 },
  { id: 'daisy', name: 'Flowers', step: 0.9, size: 0.85, spin: 1, scatter: 0.3 },
  { id: 'sparkle', name: 'Sparkles', step: 1.1, size: 0.8, spin: 0.25, scatter: 0.6 },
  { id: 'charcoal', name: 'Charcoal', step: 0.18, size: 0.7, spin: 1, scatter: 0.12 },
  { id: 'hatch', name: 'Hatching', step: 0.35, size: 0.8, spin: 0, scatter: 0.05 },
  // v31 · pressed flowers: drawn in their own colours (not tinted); 'meadow' scatters a mix of them
  { id: 'meadow', name: 'Pressed flowers', step: 1.15, size: 0.95, spin: 1, scatter: 0.45, color: true, mix: ['pdaisy', 'pdelphinium', 'phydrangea', 'ppoppy', 'pcosmos', 'pbuttercup', 'ppetal', 'pleaf'] },
  { id: 'pdaisy', name: 'Daisy', step: 1.0, size: 0.9, spin: 1, scatter: 0.25, color: true },
  { id: 'pdelphinium', name: 'Delphinium', step: 1.0, size: 0.9, spin: 1, scatter: 0.25, color: true },
  { id: 'phydrangea', name: 'Hydrangea', step: 1.0, size: 0.9, spin: 1, scatter: 0.25, color: true },
  { id: 'ppoppy', name: 'Poppy', step: 1.0, size: 0.9, spin: 1, scatter: 0.25, color: true },
  { id: 'pcosmos', name: 'Cosmos', step: 1.0, size: 0.9, spin: 1, scatter: 0.25, color: true },
  { id: 'pbuttercup', name: 'Buttercup', step: 1.0, size: 0.9, spin: 1, scatter: 0.25, color: true },
  { id: 'ppetal', name: 'Petal', step: 0.9, size: 0.8, spin: 1, scatter: 0.3, color: true },
  { id: 'pleaf', name: 'Leaf', step: 0.9, size: 0.85, spin: 1, scatter: 0.3, color: true },
];
export const CELL = 128; // pixels per stamp in the atlas

const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// draw stamp `id` into a CELL×CELL area at (ox, oy) of a 2D context
export function drawStamp(g, id, ox = 0, oy = 0) {
  const S = CELL, c = S / 2;
  g.save(); g.translate(ox, oy); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  if (id === 'lace') {
    // doily: a ring of petals with eyelet holes, a scalloped edge and a centre
    g.lineWidth = 3;
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.beginPath(); g.ellipse(c + Math.cos(a) * 26, c + Math.sin(a) * 26, 15, 8, a, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(c + Math.cos(a) * 26, c + Math.sin(a) * 26, 3, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2, r = 52 + Math.sin(a * 16) * 4; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.stroke();
    g.beginPath(); g.arc(c, c, 9, 0, Math.PI * 2); g.lineWidth = 4; g.stroke();
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * 45, c + Math.sin(a) * 45, 2.2, 0, Math.PI * 2); g.fill(); }
  } else if (id === 'embroidery') {
    // a patch of satin stitches crossing at different angles, with a few knots
    for (let k = 0; k < 46; k++) {
      const a = (rnd(k, 1) < 0.5 ? 0.6 : -0.9) + (rnd(k, 2) - 0.5) * 0.5, L = 14 + rnd(k, 3) * 22;
      const x = c + (rnd(k, 4) - 0.5) * 70, y = c + (rnd(k, 5) - 0.5) * 70; if (Math.hypot(x - c, y - c) > 42) continue;
      g.globalAlpha = 0.55 + rnd(k, 6) * 0.45; g.lineWidth = 1.6 + rnd(k, 7) * 2;
      g.beginPath(); g.moveTo(x - Math.cos(a) * L / 2, y - Math.sin(a) * L / 2); g.lineTo(x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2); g.stroke();
    }
    g.globalAlpha = 1; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(c + (rnd(k, 8) - 0.5) * 60, c + (rnd(k, 9) - 0.5) * 60, 2.5, 0, Math.PI * 2); g.fill(); }
  } else if (id === 'daisy') {
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.ellipse(c + Math.cos(a) * 24, c + Math.sin(a) * 24, 20, 12, a, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(c, c, 12, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.65; g.beginPath(); g.arc(c, c, 9, 0, Math.PI * 2); g.fill();
  } else if (id === 'sparkle') {
    const star = (x, y, r, w) => { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, rr = k % 2 ? r * w : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
    const gr = g.createRadialGradient(c, c, 0, c, c, 56); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.fillStyle = '#fff'; star(c, c, 54, 0.12); star(c + 30, c - 26, 12, 0.2);
  } else if (id === 'charcoal') {
    // grainy dab: many tiny specks, denser at the centre
    for (let k = 0; k < 700; k++) { const r = Math.sqrt(rnd(k, 1)) * 52, a = rnd(k, 2) * Math.PI * 2; g.globalAlpha = 0.25 + rnd(k, 3) * 0.6 * (1 - r / 60); g.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r * 0.75, 1.5 + rnd(k, 4) * 2, 1.5 + rnd(k, 5) * 2); }
  } else if (id[0] === 'p' && PRESSED[id]) {
    drawPressed(g, id, c);
  } else if (id === 'hatch') {
    g.lineWidth = 2.4; for (let k = -5; k <= 5; k++) { g.globalAlpha = 0.6 + rnd(k + 9, 1) * 0.4; g.beginPath(); g.moveTo(c + k * 9 - 24, c + 40); g.lineTo(c + k * 9 + 24, c - 40); g.stroke(); }
  }
  g.restore();
}

// pressed flowers: flat, slightly translucent petals with a darker vein or centre, in their real colours
const PRESSED = { pdaisy: 1, pdelphinium: 1, phydrangea: 1, ppoppy: 1, pcosmos: 1, pbuttercup: 1, ppetal: 1, pleaf: 1 };
function drawPressed(g, id, c) {
  const petals = (n, len, wid, dist, fill, edge, rot = -Math.PI / 2) => {
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + rot; g.globalAlpha = 0.92; g.fillStyle = fill; g.strokeStyle = edge; g.lineWidth = 1.6;
      g.beginPath(); g.ellipse(c + Math.cos(a) * dist, c + Math.sin(a) * dist, len, wid, a, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.globalAlpha = 1;
  };
  const disc = (r, fill, edge) => { g.fillStyle = fill; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 1.5; g.stroke(); } };
  if (id === 'pdaisy') { petals(12, 24, 6.5, 28, '#fbf7ee', '#d9d0bd'); disc(11, '#e8a823', '#8a5a12'); }
  else if (id === 'pdelphinium') { petals(5, 22, 13, 20, '#4a46b8', '#2a2680'); petals(5, 9, 6, 12, '#7a74e0', '#4a46b8', -Math.PI / 2 + 0.6); disc(5, '#f2f0ff'); }
  else if (id === 'phydrangea') { petals(4, 21, 17, 21, '#b48be8', '#7a52b8', -Math.PI / 4); disc(5, '#f4e9ff', '#7a52b8'); }
  else if (id === 'ppoppy') { petals(4, 27, 24, 17, '#d6121f', '#8d0a14', -Math.PI / 4); disc(13, '#3b0a12'); disc(7, '#1a0306'); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillStyle = '#f1d04a'; g.beginPath(); g.arc(c + Math.cos(a) * 20, c + Math.sin(a) * 20, 2.2, 0, Math.PI * 2); g.fill(); } }
  else if (id === 'pcosmos') { petals(4, 25, 18, 20, '#f2a6b3', '#c4687b', -Math.PI / 4); petals(4, 9, 6, 8, '#f9cbd3', '#c4687b'); disc(5, '#f0b429'); }
  else if (id === 'pbuttercup') { petals(5, 22, 20, 18, '#f7d21e', '#b89400'); disc(9, '#c18c00'); disc(4, '#7d5a00'); }
  else if (id === 'ppetal') { g.fillStyle = '#e9758f'; g.strokeStyle = '#a63e5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(c - 34, c); g.bezierCurveTo(c - 20, c - 30, c + 24, c - 30, c + 36, c); g.bezierCurveTo(c + 24, c + 26, c - 20, c + 26, c - 34, c); g.fill(); g.stroke(); g.strokeStyle = 'rgba(166,62,90,.5)'; g.lineWidth = 1.2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(c - 30, c); g.quadraticCurveTo(c, c + k * 8, c + 30, c + k * 3); g.stroke(); } }
  else if (id === 'pleaf') { g.fillStyle = '#6aa56a'; g.strokeStyle = '#2f6a38'; g.lineWidth = 2; g.beginPath(); g.moveTo(c - 40, c + 4); g.bezierCurveTo(c - 18, c - 38, c + 22, c - 34, c + 42, c - 2); g.bezierCurveTo(c + 20, c + 30, c - 18, c + 34, c - 40, c + 4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(c - 40, c + 4); g.quadraticCurveTo(c, c - 4, c + 42, c - 2); g.stroke(); }
}

// where the copies go: centre (u, v), size and angle of each stamp along the stroke
export function stampLayout(points, id, unit) {
  const st = STAMPS.find((s) => s.id === id) || STAMPS[0], step = Math.max(unit * st.step, 1e-4), out = [];
  const put = (q, ang, i) => {
    const off = (rnd(i, 11) - 0.5) * 2 * st.scatter * unit, s = unit * st.size * (0.8 + rnd(i, 12) * 0.4) * ((q[2] || unit) / (points[0][2] || unit)) ** 0.5;
    out.push({ u: q[0] - Math.sin(ang) * off, v: q[1] + Math.cos(ang) * off, s, a: ang + (rnd(i, 13) - 0.5) * Math.PI * 2 * st.spin, k: st.mix ? STAMPS.findIndex((x) => x.id === st.mix[Math.floor(rnd(i, 14) * st.mix.length) % st.mix.length]) : STAMPS.indexOf(st) });
  };
  if (points.length === 1) { put(points[0], 0, 0); return out; }
  let acc = 0, n = 0; put(points[0], Math.atan2(points[1][1] - points[0][1], points[1][0] - points[0][0]), n++);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!d) continue;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); let t = step - acc;
    while (t <= d) { const f = t / d; put([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], ang, n++); t += step; }
    acc = (acc + d) % step;
  }
  return out;
}

// Liquify (push): move every point within radius r of (u, v) along the drag (du, dv), with a soft falloff.
// Long straight segments are split first so a single drag can bend them.
export function liquifyPush(points, u, v, du, dv, r) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const q = points[i];
    if (i) {
      const p = points[i - 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(d / (r * 0.1));
      const near = Math.min(Math.hypot(p[0] - u, p[1] - v), Math.hypot(q[0] - u, q[1] - v)) < r + d;
      if (near) for (let k = 1; k < n; k++) { const f = k / n; out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]); }
    }
    out.push(q.slice());
  }
  let moved = false;
  for (const q of out) {
    const d = Math.hypot(q[0] - u, q[1] - v); if (d >= r) continue;
    const f = (1 - (d / r) ** 2) ** 2; // smooth bump: full at the centre, zero at the edge
    q[0] += du * f; q[1] += dv * f; moved = true;
  }
  return moved ? out : null;
}
