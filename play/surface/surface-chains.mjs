// Chain and jewellery brushes (like Procreate chain-link brush packs): the stroke is a path,
// and links are placed along it. Pure geometry so it can be tested without a browser.
// Output is flat page coordinates (u, v, z) with a per-vertex colour, so the same mesh works
// on flat, folded and bent pages and exports to .glb.

export const CHAINS = [
  { id: 'balls-tight', name: 'Ball chain tight' },
  { id: 'balls', name: 'Ball chain' },
  { id: 'balls-loose', name: 'Ball chain loose' },
  { id: 'pearls', name: 'Pearls' },
  { id: 'circle', name: 'Circle links' },
  { id: 'oval', name: 'Cable chain' },
  { id: 'square', name: 'Square links' },
  { id: 'eight', name: '∞ links' },
  { id: 'rope', name: 'Rope chain' },
  { id: 'stitch', name: 'Stitches' },
];

// walk the polyline and call fn(point, angle, index) every `step`
function along(p, step, fn) {
  if (p.length === 1) { fn(p[0], 0, 0); return; }
  let acc = 0, k = 0; fn(p[0], Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), k++);
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!d) continue;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    let t = step - acc;
    while (t <= d) { fn([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d], ang, k++); t += step; }
    acc = (acc + d) % step;
  }
}

export function chainGeometry(points, style, unit, rgb, z = 0.004) {
  const pos = [], col = [], idx = [];
  const shade = (k) => [Math.min(1, rgb[0] * k), Math.min(1, rgb[1] * k), Math.min(1, rgb[2] * k)];
  const push = (x, y, c) => { pos.push(x, y, z); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; };
  // filled ellipse
  const disc = (cx, cy, rx, ry, ang, c, n = 18) => {
    const o = push(cx, cy, c), ca = Math.cos(ang), sa = Math.sin(ang);
    for (let j = 0; j <= n; j++) { const t = j / n * Math.PI * 2, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry; push(cx + ex * ca - ey * sa, cy + ex * sa + ey * ca, c); if (j) idx.push(o, o + j, o + j + 1); }
  };
  // elliptical ring with thickness th
  const ring = (cx, cy, rx, ry, th, ang, c, n = 22) => {
    const ca = Math.cos(ang), sa = Math.sin(ang), o = pos.length / 3;
    for (let j = 0; j <= n; j++) {
      const t = j / n * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t);
      for (const [r1, r2] of [[rx + th / 2, ry + th / 2], [Math.max(rx - th / 2, th * 0.2), Math.max(ry - th / 2, th * 0.2)]]) { const ex = ct * r1, ey = st * r2; push(cx + ex * ca - ey * sa, cy + ex * sa + ey * ca, c); }
      if (j) { const k = o + (j - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  };
  // rectangle outline with thickness
  const rectRing = (cx, cy, hw, hh, th, ang, c) => {
    const ca = Math.cos(ang), sa = Math.sin(ang), P = (x, y) => [cx + x * ca - y * sa, cy + x * sa + y * ca];
    const outer = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], inner = outer.map(([x, y]) => [x - Math.sign(x) * th, y - Math.sign(y) * th]);
    const o = pos.length / 3;
    for (let j = 0; j < 4; j++) { push(...P(...outer[j]), c); push(...P(...inner[j]), c); }
    for (let j = 0; j < 4; j++) { const a = o + j * 2, b = o + ((j + 1) % 4) * 2; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  const bar = (x0, y0, x1, y1, th, c) => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * th / 2, ny = dx / L * th / 2;
    const o = push(x0 + nx, y0 + ny, c); push(x0 - nx, y0 - ny, c); push(x1 + nx, y1 + ny, c); push(x1 - nx, y1 - ny, c);
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  };
  const u = unit, dark = shade(0.72), base = shade(1), light = shade(1.28), hi = [Math.min(1, rgb[0] * 0.4 + 0.6), Math.min(1, rgb[1] * 0.4 + 0.6), Math.min(1, rgb[2] * 0.4 + 0.6)];
  const wire = () => { for (let i = 1; i < points.length; i++) bar(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1], u * 0.16, dark); };
  switch (style) {
    case 'balls-tight': case 'balls': case 'balls-loose': {
      const step = { 'balls-tight': 1.05, balls: 1.7, 'balls-loose': 2.6 }[style] * u;
      if (style !== 'balls-tight') wire();
      along(points, step, (q) => { disc(q[0], q[1], u * 0.48, u * 0.48, 0, base); disc(q[0] - u * 0.14, q[1] + u * 0.14, u * 0.15, u * 0.15, 0, hi, 8); });
      break;
    }
    case 'pearls':
      along(points, u * 2.5, (q) => { disc(q[0], q[1], u * 1.15, u * 1.15, 0, dark, 24); disc(q[0] - u * 0.06, q[1] + u * 0.06, u * 1.0, u * 1.0, 0, light, 24); disc(q[0] - u * 0.38, q[1] + u * 0.38, u * 0.3, u * 0.3, 0, hi, 10); });
      break;
    case 'circle':
      along(points, u * 1.45, (q, a, i) => ring(q[0], q[1], u * 0.9, u * 0.9, u * 0.24, a, i % 2 ? dark : base));
      break;
    case 'oval': // cable chain: flat oval links alternate with links seen edge-on
      along(points, u * 1.55, (q, a, i) => { if (i % 2) bar(q[0] - Math.cos(a) * u * 1.05, q[1] - Math.sin(a) * u * 1.05, q[0] + Math.cos(a) * u * 1.05, q[1] + Math.sin(a) * u * 1.05, u * 0.3, dark); else ring(q[0], q[1], u * 1.1, u * 0.6, u * 0.24, a, base); });
      break;
    case 'square':
      along(points, u * 1.5, (q, a, i) => { rectRing(q[0], q[1], u * 0.62, u * 0.46, u * 0.2, a, i % 2 ? dark : base); bar(q[0] + Math.cos(a) * u * 0.55, q[1] + Math.sin(a) * u * 0.55, q[0] + Math.cos(a) * u * 0.95, q[1] + Math.sin(a) * u * 0.95, u * 0.18, dark); });
      break;
    case 'eight':
      along(points, u * 1.6, (q, a) => { const nx = -Math.sin(a) * u * 0.42, ny = Math.cos(a) * u * 0.42; ring(q[0] + nx, q[1] + ny, u * 0.36, u * 0.36, u * 0.17, a, base, 16); ring(q[0] - nx, q[1] - ny, u * 0.36, u * 0.36, u * 0.17, a, light, 16); });
      break;
    case 'rope': // twisted rope chain: tilted oval links packed tightly, alternating tone
      along(points, u * 0.5, (q, a, i) => ring(q[0], q[1], u * 0.85, u * 0.42, u * 0.2, a + 0.75, i % 2 ? dark : light, 18));
      break;
    case 'stitch':
      along(points, u * 1.1, (q, a, i) => { const L = u * 0.55, nx = -Math.sin(a + 0.6), ny = Math.cos(a + 0.6); bar(q[0] - nx * L, q[1] - ny * L, q[0] + nx * L, q[1] + ny * L, u * 0.16, base); });
      break;
    default: return null;
  }
  return pos.length ? { pos, col, idx } : null;
}

// Pen-pressure transfer (Photoshop "Transfer", Procreate "Pressure → opacity"):
// thin parts of a stroke (light pressure) are more transparent.
export function transferAlpha(points, min = 0.25) {
  let mx = 0; for (const q of points) mx = Math.max(mx, q[2] || 0);
  if (!mx) return points.map(() => 1);
  return points.map((q) => min + (1 - min) * Math.min(1, (q[2] || 0) / mx));
}
