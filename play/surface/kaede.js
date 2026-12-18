// Café Kaede — a Kyoto machiya-style kissaten with a maple garden.
// A native Surface drawing: every mark is an editable brush stroke or fill on a page (plane).
// Units are metres, +Y up, the storefront faces +Z. Wall pages use (u, v) = (along the wall, up).
export function kaede(opts = {}) {
  const night = !!opts.night, bare = !!opts.bare; // bare = the house alone, for clean elevations
  let seed = 311, pl;
  const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const TAU = Math.PI * 2;
  const doc = { next: 1, active: 1, name: 'Café Kaede', mode: 'pro', brush: 'pen', size: 4, color: '#2a2320', opacity: 100, guides: false, solidInk: true, planes: [] };

  const ink = '#2a2320', char = '#2c2723', charL = '#40372f', cedar = '#9a6a3d', cedarL = '#c18a52', cedarD = '#5a3b27';
  const plaster = '#eee3ca', plasterS = '#d8c8a8', glow = '#f8cd7c', glowL = '#ffe9b4', glowD = '#f0b062';
  const indigo = '#243a5e', indigoL = '#3a5683', red = '#c23a2b', redL = '#e2563b', redD = '#8c2217';
  const roofA = '#58636e', roofB = '#4e5963', roofL = '#7c8793', roofD = '#39414a';
  const moss = '#7a9650', mossD = '#4f6e3a', stone = '#b4ada0', stoneL = '#cbc4b6', stoneD = '#8b857a';
  const ivory = '#fff3d4', gold = '#e0a94e';
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, -1];

  function plane(name, O, U = X, V = Y, group = 2) {
    pl = { id: doc.next++, kind: doc.planes.length ? 'card' : 'root', name, O, U, V, group, strokes: [], ext: [999, -999, 999, -999] };
    doc.planes.push(pl); wall = null; return pl;
  }
  const EMIT = new Set(['#f8cd7c', '#ffe9b4', '#f0b062', '#fbd98f', '#ffd27a', '#ffe9a8', '#fffbe0', '#fff0b0', '#fff0c8', '#fff7dc', '#ffe8b0', '#ffecb9', '#ffcf7a', '#fff3d4', '#f8d48a', '#c23a2b', '#e2563b', '#fff1b8', '#e0a94e']);
  const tone = (c) => { if (!night || EMIT.has(c)) return c; const n = parseInt(c.slice(1), 16), f = [.34, .38, .56]; return '#' + [16, 8, 0].map((sh, i) => Math.min(255, Math.round(((n >> sh) & 255) * f[i] + [6, 10, 22][i])).toString(16).padStart(2, '0')).join(''); };
  // lay(k): a sibling page k·6 mm in front of the current wall, so details never fight their background for depth
  let wall = null;
  function lay(k) {
    const w = wall || pl, n = [w.U[1] * w.V[2] - w.U[2] * w.V[1], w.U[2] * w.V[0] - w.U[0] * w.V[2], w.U[0] * w.V[1] - w.U[1] * w.V[0]];
    const q = plane(w.name + ' · layer ' + k, w.O.map((v, i) => +(v + n[i] * .006 * k).toFixed(4)), w.U, w.V, w.group); wall = w; return q;
  }
  function put(t, c, p, o = 100) { // p = [[u, v, width], …]
    c = tone(c); if (night && o < 100 && EMIT.has(c)) o = Math.min(70, Math.round(o * 2.4));
    p = p.map(([x, y, w]) => [+x.toFixed(4) + 0, +y.toFixed(4) + 0, +(w ?? .02).toFixed(4)]);
    pl.strokes.push({ t, c, o, p });
    const a = pl.ext; for (const [x, y] of p) { a[0] = Math.min(a[0], x); a[1] = Math.max(a[1], x); a[2] = Math.min(a[2], y); a[3] = Math.max(a[3], y); }
  }
  const mark = (t, c, p, w = .02, o = 100) => put(t, c, p.map(([x, y]) => [x, y, w]), o);
  const line = (p, c = ink, w = .023, o = 100) => mark('line', c, p, w, o);
  const seg = (a, b, x, y, c = ink, w = .023, o = 100) => line([[a, b], [x, y]], c, w, o);
  // tapered stroke: width runs from w0 to w1 along the path
  function taper(p, c, w0, w1) { const n = p.length - 1 || 1; put('line', c, p.map(([x, y], i) => [x, y, w0 + (w1 - w0) * i / n])); }
  function poly(p, c, e = ink, w = .022, o = 100) { mark('fill', c, p, .02, o); if (e) line([...p, p[0]], e, w); }
  const box = (x, y, w, h, c, e = ink, t) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, e, t);
  const arc = (x, y, w, h, a = 0, b = TAU, n = 16) => Array.from({ length: n + 1 }, (_, i) => [x + w * Math.cos(a + (b - a) * i / n), y + h * Math.sin(a + (b - a) * i / n)]);
  const dot = (x, y, w, h, c, e = null, o = 100, t = .018) => poly(arc(x, y, w, h, 0, TAU, 14).slice(0, -1), c, e, t, o);
  const pick = (a) => a[Math.floor(rand() * a.length) % a.length];

  // five-lobed maple leaf, ~12 points; s = radius, r = rotation
  const LEAF = [[270, .16], [345, .5], [8, .3], [40, .82], [64, .4], [90, 1], [116, .4], [140, .82], [172, .3], [195, .5], [235, .28]];
  const LOBES = [[90, 1, 15], [138, .84, 14], [42, .84, 14], [196, .5, 12], [-16, .5, 12]];
  const bigLeaf = (x, y, s, r) => Array.from({ length: 60 }, (_, i) => {
    const a = 270 + i * 6; let k = .2;
    for (const [c, h, w] of LOBES) { let d = Math.abs(((a - c + 540) % 360) - 180); d = Math.min(d, 360 - d); if (d < w) k = Math.max(k, .2 + (h - .2) * Math.pow(1 - d / w, 1.2)); }
    k *= 1 + .06 * Math.cos(a * Math.PI / 180 * 9); if (Math.abs(a % 360 - 270) < 14) k = Math.min(k, .12 + Math.abs(a % 360 - 270) * .01);
    const t = (a + r) * Math.PI / 180; return [x + Math.cos(t) * k * s, y + Math.sin(t) * k * s];
  });
  const leafPts = (x, y, s, r = 0) => s >= .14 ? bigLeaf(x, y, s, r) : LEAF.map(([a, k]) => { const t = (a + r) * Math.PI / 180; return [x + Math.cos(t) * k * s, y + Math.sin(t) * k * s]; });
  const leaf = (x, y, s, c, r = 0, e = null) => poly(leafPts(x, y, s, r), c, e, .012);

  // simple stroke font, 4 × 8 grid, written top to bottom
  const GLYPH = {
    K: [[[0, 0], [0, 8]], [[4, 8], [0, 3.6]], [[1.1, 4.7], [4, 0]]],
    A: [[[0, 0], [2, 8], [4, 0]], [[.8, 3], [3.2, 3]]],
    E: [[[4, 8], [0, 8], [0, 0], [4, 0]], [[0, 4], [3, 4]]],
    D: [[[0, 0], [0, 8], [2, 8], [3.5, 7], [4, 5.5], [4, 2.5], [3.5, 1], [2, 0], [0, 0]]],
    S: [[[4, 7], [3, 8], [1, 8], [0, 7], [0, 5.6], [1, 4.6], [3, 3.5], [4, 2.5], [4, 1], [3, 0], [1, 0], [0, 1]]],
    I: [[[2, 8], [2, 0]]],
    T: [[[0, 8], [4, 8]], [[2, 8], [2, 0]]],
    C: [[[4, 6.6], [3, 8], [1, 8], [0, 6.6], [0, 1.4], [1, 0], [3, 0], [4, 1.4]]],
    O: [[[1, 8], [3, 8], [4, 6.6], [4, 1.4], [3, 0], [1, 0], [0, 1.4], [0, 6.6], [1, 8]]],
    F: [[[4, 8], [0, 8], [0, 0]], [[0, 4], [3, 4]]],
    M: [[[0, 0], [0, 8], [2, 3.5], [4, 8], [4, 0]]],
    B: [[[0, 0], [0, 8], [2.6, 8], [3.6, 7.2], [3.6, 5], [2.6, 4.2], [0, 4.2]], [[2.6, 4.2], [4, 3.4], [4, 1], [3, 0], [0, 0]]],
    G: [[[4, 6.6], [3, 8], [1, 8], [0, 6.6], [0, 1.4], [1, 0], [3, 0], [4, 1.4], [4, 3.8], [2.2, 3.8]]],
    H: [[[0, 0], [0, 8]], [[4, 0], [4, 8]], [[0, 4], [4, 4]]],
    L: [[[0, 8], [0, 0], [4, 0]]],
    N: [[[0, 0], [0, 8], [4, 0], [4, 8]]],
    P: [[[0, 0], [0, 8], [3, 8], [4, 7], [4, 5], [3, 4], [0, 4]]],
    R: [[[0, 0], [0, 8], [3, 8], [4, 7], [4, 5], [3, 4], [0, 4]], [[2.2, 4], [4, 0]]],
    U: [[[0, 8], [0, 1.4], [1, 0], [3, 0], [4, 1.4], [4, 8]]],
    V: [[[0, 8], [2, 0], [4, 8]]],
    W: [[[0, 8], [1, 0], [2, 5], [3, 0], [4, 8]]],
    Y: [[[0, 8], [2, 4]], [[4, 8], [2, 4]], [[2, 4], [2, 0]]],
    Z: [[[0, 8], [4, 8], [0, 0], [4, 0]]],
    X: [[[0, 8], [4, 0]], [[0, 0], [4, 8]]],
    '0': [[[1, 8], [3, 8], [4, 6.6], [4, 1.4], [3, 0], [1, 0], [0, 1.4], [0, 6.6], [1, 8]]],
    '1': [[[1, 6.5], [2, 8], [2, 0]]],
    '2': [[[0, 6.6], [1, 8], [3, 8], [4, 6.6], [4, 5.4], [0, 0], [4, 0]]],
    '3': [[[0, 7], [1, 8], [3, 8], [4, 7], [4, 5.4], [3, 4.3], [1.6, 4.3]], [[3, 4.3], [4, 3.2], [4, 1], [3, 0], [1, 0], [0, 1]]],
    '4': [[[3, 0], [3, 8], [0, 2.6], [4, 2.6]]],
    '5': [[[4, 8], [0, 8], [0, 4.6], [2.6, 5], [4, 3.8], [4, 1.2], [3, 0], [1, 0], [0, 1]]],
    '6': [[[4, 7.4], [3, 8], [1, 8], [0, 6.8], [0, 1.4], [1, 0], [3, 0], [4, 1.4], [4, 3.2], [3, 4.2], [1, 4.2], [0, 3.2]]],
    '7': [[[0, 8], [4, 8], [1.5, 0]]],
    '8': [[[1, 4.2], [0, 5.2], [0, 7], [1, 8], [3, 8], [4, 7], [4, 5.2], [3, 4.2], [1, 4.2], [0, 3.2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 3.2], [3, 4.2]]],
    '9': [[[4, 4.8], [3, 3.8], [1, 3.8], [0, 4.8], [0, 7], [1, 8], [3, 8], [4, 7], [4, 1.4], [3, 0], [1, 0], [0, 1]]],
    '-': [[[0, 4], [3, 4]]], '.': [[[1.5, 0], [2, 0]]], '/': [[[0, 0], [4, 8]]],
  };
  function vtext(str, x, y, h, c, w) { // y = top of first letter; letters stack downward
    for (const ch of str) { const g = GLYPH[ch], s = h / 8; if (g) for (const path of g) line(path.map(([a, b]) => [x + (a - 2) * s, y - h + b * s]), c, w); y -= h * 1.4; }
  }
  let planMode = false; // on the plan sheet v runs down the screen, so glyphs grow toward smaller v
  function htext(str, x, y, h, c, w) { // y = baseline, x = left
    const s = h / 8, sg = planMode ? -1 : 1; for (const ch of str) { const g = GLYPH[ch]; if (g) for (const path of g) line(path.map(([a, b]) => [x + a * s, y + sg * b * s]), c, w); x += h * (ch === ' ' ? .5 : .74); }
  }
  const tw = (str, h) => str.length * h * .74 - h * .2; // text width
  const label = (str, cx, y, h, c = ink, w = .018) => {
    if (planMode && h < .22) { const t = tw(str, h); box(cx - t / 2 - .05, y - h - .05, t + .1, h + .1, '#fbf7ea', null); }
    htext(str, cx - tw(str, h) / 2, y, h, c, w);
  };

  // roof of curved clay tiles: columns of round tiles with courses; the eave edge is capped with round ends
  function tileRoof(w, len, tw = .2) {
    box(0, 0, w, len, roofD, ink, .04);
    const n = Math.round(w / tw), step = w / n, rows = Math.round(len / .26);
    for (let i = 0; i < n; i++) {
      const x = i * step;
      box(x + step * .1, .02, step * .8, len - .02, i % 2 ? roofA : roofB, null);
      seg(x + step * .27, .05, x + step * .27, len - .03, roofL, .018, 70);
      seg(x + step * .1, .02, x + step * .1, len - .02, roofD, .014);
    }
    for (let j = 1; j < rows; j++) { const y = j * len / rows; seg(0, y, w, y, roofD, j % 3 ? .02 : .03); if (j % 3 === 0) seg(0, y + .03, w, y + .03, roofL, .014, 55); }
    for (let i = 0; i < n; i++) { const x = i * step + step / 2; poly(arc(x, .05, step * .43, .05, Math.PI, TAU, 6), '#8a95a0', ink, .012); }
    seg(0, 0, w, 0, ink, .05); seg(0, len, w, len, ink, .05);
  }

  if (!bare) {
  // ───────────────────────── Garden ground (three thin layers so flat marks never fight for depth) ─────────────────────────
  const ROCKS = [[-5.6, 4.4, .55], [-3.0, 4.9, .33], [5.6, 4.6, .42]];
  plane('Garden ground', [0, -.03, 0], X, [0, 0, 1], 0);
  box(-8.5, -4.2, 17.5, 10.6, '#e4dac3', ink, .04);
  for (let k = 0; k < 33; k++) { const v = 1.5 + k * .14; seg(-8.1, v, 8.3, v, '#cdbfa3', .014); }
  for (const [x, z, r] of ROCKS) for (let k = 4; k >= 1; k--) line(arc(x, z, r + k * .28, (r + k * .28) * .5, 0, TAU, 40), '#bfb092', .02);
  plane('Paving and stones', [0, -.018, 0], X, [0, 0, 1], 0);
  box(-4, -.05, 8, 1.6, '#bdb6a8', ink, .035);
  for (let j = 0; j < 4; j++) { const v = -.05 + j * .4; seg(-4, v, 4, v, '#9a9488', .016); for (let i = 0; i < 9; i++) seg(-3.6 + i * .9 + (j % 2) * .45, v, -3.6 + i * .9 + (j % 2) * .45, v + .4, '#9a9488', .012); }
  for (const [x, z, r] of ROCKS) { poly(arc(x, z, r, r * .55, 0, TAU, 14).slice(0, -1), stone, ink, .03); poly(arc(x - r * .12, z - r * .14, r * .55, r * .26, 0, TAU, 12).slice(0, -1), stoneL, null); }
  for (const [x, z, s2] of [[.05, 2.0, 1], [-.2, 2.8, .95], [.2, 3.6, 1.05], [-.05, 4.4, .95], [.15, 5.2, 1]]) {
    poly(arc(x, z, .48 * s2, .27 * s2, 0, TAU, 16).slice(0, -1), '#aaa396', ink, .028);
    poly(arc(x - .04, z - .04, .36 * s2, .17 * s2, 0, TAU, 12).slice(0, -1), stoneL, null);
  }
  plane('Moss and fallen leaves', [0, -.006, 0], X, [0, 0, 1], 0);
  for (let i = 0; i < 16; i++) { const x = -8 + rand() * 16.3, z = -4 + rand() * 3.8, w = .22 + rand() * .3; dot(x, z, w, w * .55, pick([moss, '#8aa65c', '#6f8b49']), null); }
  for (let i = 0; i < 34; i++) { const x = -4 + rand() * 8, z = .1 + rand() * 1.3; if (rand() < .6) dot(x, z, .2 + rand() * .2, .06 + rand() * .06, pick([moss, mossD, '#8aa65c']), null); }
  for (let i = 0; i < 90; i++) { const x = 1.5 + rand() * 7, z = -2 + rand() * 7.5; leaf(x, z, .09 + rand() * .06, pick([red, redL, '#e98a33', '#f0b04a', '#b13122']), rand() * 360, null); }
  for (let i = 0; i < 18; i++) { const x = -1.5 + rand() * 3, z = 1.8 + rand() * 3.8; leaf(x, z, .08 + rand() * .05, pick([red, redL, '#e98a33']), rand() * 360, null); }

  plane('Light pools', [0, -.002, 0], X, [0, 0, 1], 0);
  for (const [x, z, a, b] of [[.1, 1.15, 2.6, .85], [-1.9, 1.0, 1.4, .55], [2.6, 1.0, 1.3, .5]]) for (let k = 0; k < 3; k++) dot(x, z, a * (1 - k * .28), b * (1 - k * .28), '#ffcf7a', null, night ? 11 : 5);

  }
  // ───────────────────────── Ground-floor facade ─────────────────────────
  plane('Facade · charred cedar', [-3.5, 0, 0], X, Y, 2);
  box(0, 0, 7, 3.2, char, ink, .05);
  for (let i = 0; i < 37; i++) seg(.1 + i * .19, .2, .1 + i * .19, 3.18, charL, .012);
  for (let i = 0; i < 150; i++) { const x = .05 + rand() * 6.9, y = .3 + rand() * 2.8; seg(x, y, x, y + .05 + rand() * .22, pick(['#4a4037', '#352e28', '#51463b']), .012); }
  box(0, 0, 7, .2, '#77716a', ink, .03);
  for (let i = 0; i < 13; i++) seg(.1 + i * .54, 0, .1 + i * .54, .2, '#58534c', .014);
  // openings: coloured grounds first, on a layer in front of the wall
  lay(1);
  box(.4, .55, 2.1, 2.2, glow, ink, .03); box(.4, 1.9, 2.1, .85, glowL, null); box(.4, 1.1, 2.1, .8, '#fbd98f', null);
  box(2.76, 0, 1.68, 2.52, cedar, ink, .035); box(2.88, .78, 1.44, 1.6, glow, ink, .022); box(2.88, 1.7, 1.44, .68, glowL, null); box(2.88, .08, 1.44, .66, '#8d5d36', ink, .02);
  box(4.68, .72, 2.04, 1.98, '#8e5d36', ink, .03); box(4.73, .76, 1.94, .4, '#a97442', ink, .014);
  for (const x0 of [4.74, 5.71]) { box(x0, 1.16, .95, 1.48, '#fff0c8', ink, .018); box(x0, 1.9, .95, .74, '#fff7dc', null); }
  box(.14, 2.78, 6.72, .14, '#6b4a33', ink, .02);                   // lintel over the openings
  for (const u of [.09, 2.66, 4.56, 6.91]) { box(u - .09, .2, .18, 2.98, cedarD, null); seg(u - .05, .22, u - .05, 3.15, cedar, .016); }
  box(2.55, 0, 2.1, .1, '#9b948a', ink, .02); box(4.4, .2, 2.5, .08, cedarD, ink, .02);
  // details inside the openings
  lay(2);
  box(.4, .55, 2.1, .72, '#8d5a35', ink, .022); seg(.4, 1.27, 2.5, 1.27, '#d9a56c', .03);
  for (let i = 0; i < 11; i++) seg(.52 + i * .19, .6, .52 + i * .19, 1.22, '#6e4527', .012);
  for (const v of [2.0, 2.4]) { seg(.45, v, 2.45, v, cedarD, .04); for (let i = 0; i < 9; i++) box(.6 + i * .2, v + .04, .08 + rand() * .05, .12 + rand() * .1, pick(['#fff3d4', '#c9754a', '#7a4a2e', '#e9d3a0']), null); }
  for (const x of [.85, 1.45, 2.05]) { seg(x, 2.75, x, 2.42, cedarD, .014); poly([[x - .11, 2.42], [x + .11, 2.42], [x + .07, 2.28], [x - .07, 2.28]], '#4a3426', null); dot(x, 2.22, .1, .1, '#fffbe0', null); }
  poly([[1.35, 1.27], [1.35, 1.6], [1.5, 1.78], [1.65, 1.6], [1.65, 1.27]], '#4a3a30', null); dot(1.5, 1.88, .09, .11, '#4a3a30', null);   // barista
  box(1.25, 1.27, .5, .08, '#fff3d4', null); dot(1.9, 1.34, .07, .05, ivory, ink, 100, .01);
  for (const u of [3.36, 3.84]) seg(u, .78, u, 2.38, cedarD, .035);
  for (const v of [1.3, 1.85]) seg(2.88, v, 4.32, v, cedarD, .028);
  for (let i = 0; i < 6; i++) seg(2.88 + i * .24, .08, 2.88 + i * .24, .74, '#6e4527', .012);
  dot(4.2, 1.1, .04, .04, gold, ink, 100, .01);
  for (let i = 0; i < 10; i++) seg(4.73 + i * .2, .76, 4.73 + i * .2, 1.16, '#7d5230', .012);
  for (const x0 of [4.74, 5.71]) {
    for (let i = 1; i < 6; i++) seg(x0 + i * .95 / 6, 1.16, x0 + i * .95 / 6, 2.64, '#8a6a45', .014);
    for (let j = 1; j < 8; j++) seg(x0, 1.16 + j * .185, x0 + .95, 1.16 + j * .185, '#8a6a45', .014);
  }
  taper([[5.1, 1.16], [5.04, 1.4], [5.18, 1.62], [5.12, 1.82]], '#3a2c22', .05, .02);                                 // bonsai silhouette
  box(4.98, 1.16, .26, .12, '#3a2c22', null, 100);
  lay(3);                                                              // translucent marks: halos, silhouettes behind paper
  for (const x of [.85, 1.45, 2.05]) dot(x, 2.15, .3, .24, '#fff0b0', null, 40);
  for (const [a, b, r] of [[4.98, 1.9, .16], [5.2, 1.84, .15], [5.1, 2.02, .14]]) dot(a, b, r, r * .6, '#3d4a2e', null, 78);
  dot(6.2, 1.36, .13, .15, '#3a2c22', null, 70); poly([[6.0, 1.16], [6.4, 1.16], [6.3, 1.9], [6.1, 1.9]], '#3a2c22', null, .01, 38);

  plane('Door lattice', [-3.5, 0, .1], X, Y, 3);
  for (let i = 0; i < 25; i++) seg(.46 + i * .083, .52, .46 + i * .083, 2.78, '#7d4f2e', .034);
  box(.36, .48, 2.18, .07, cedarD, ink, .016); box(.36, 2.74, 2.18, .07, cedarD, ink, .016);
  for (const u of [.4, 2.46]) box(u - .02, .48, .07, 2.33, cedarD, null);

  plane('Noren curtain', [-3.5, 0, .17], X, Y, 3);
  seg(2.7, 2.6, 4.5, 2.6, '#3a2a20', .05); for (const u of [2.78, 3.6, 4.42]) dot(u, 2.6, .03, .03, gold, ink, 100, .01);
  for (let i = 0; i < 3; i++) {
    const x0 = 2.8 + i * .57, sway = .035 * (i - 1);
    poly([[x0, 2.58], [x0 + .53, 2.58], [x0 + .54 + sway, 1.55], [x0 + .01 + sway, 1.55]], i === 1 ? indigoL : indigo, ink, .02);
    for (let k = 1; k < 4; k++) seg(x0 + .11 * k + sway * .4, 2.54, x0 + .11 * k + sway, 1.6, i === 1 ? '#4b6a9a' : indigoL, .012, 70);
    seg(x0 + .02 + sway, 1.62, x0 + .52 + sway, 1.62, ivory, .03);
  }
  lay(1); dot(3.6, 2.12, .27, .27, ivory, null); lay(2); leaf(3.6, 2.1, .2, indigo, 0, null);

  // lanterns
  for (const [x, z] of [[-1.2, .85], [1.55, .85]]) {
    plane('Paper lantern', [x, 0, z], X, Y, 4);
    dot(0, 2.28, .5, .5, '#ffd27a', null, 16); dot(0, 2.28, .34, .34, '#ffe9a8', null, 18);
    seg(0, 3.0, 0, 2.62, ink, .014);
    box(-.1, 2.6, .2, .06, ink, null);
    poly(arc(0, 2.3, .22, .33, 0, TAU, 18).slice(0, -1), red, ink, .02);
    poly(arc(-.06, 2.32, .09, .26, 0, TAU, 12).slice(0, -1), redL, null);
    for (let k = -3; k <= 3; k++) { const y = 2.3 + k * .09, w = .22 * Math.sqrt(Math.max(0, 1 - (k * .09 / .33) ** 2)); line([[-w, y], [0, y - .025], [w, y]], redD, .012); }
    box(-.1, 1.94, .2, .06, ink, null); seg(0, 1.94, 0, 1.84, ink, .014);
    leaf(.03, 2.3, .09, ivory, 0, null);
  }

  // hanging sign
  plane('Sign bracket', [-3.28, 3.0, 0], [0, 0, 1], Y, 5);
  line([[0, 0], [.82, 0]], cedarD, .06); line([[.1, -.34], [.82, -.04]], cedarD, .04); dot(.82, -.04, .03, .03, gold, ink, 100, .01);
  plane('Kanban sign', [-3.28, 0, .82], X, Y, 5);
  for (const x of [-.18, .18]) seg(x, 2.96, x, 2.7, ink, .014);
  box(-.3, 1.0, .6, 1.72, '#3a2a20', ink, .03);
  box(-.26, 1.04, .52, 1.64, '#3a2a20', ivory, .012);
  vtext('KAEDE', 0, 2.62, .19, ivory, .026);
  dot(0, 1.2, .11, .11, red, null); leaf(0, 1.2, .09, ivory, 0, null);

  // ───────────────────────── Eave roof (hisashi) ─────────────────────────
  plane('Eave roof', [-3.9, 3.36, -.2], X, [0, -.3, .9539], 6);
  tileRoof(7.8, 1.2, .2);
  box(0, 0, 7.8, .02, ink, null);
  seg(0, 1.2, 7.8, 1.2, ink, .05);

  // ───────────────────────── Upper floor ─────────────────────────
  plane('Upper wall · plaster', [-3.5, 3.36, -.2], X, Y, 2);
  box(0, 0, 7, 2.08, plaster, ink, .05);
  for (let i = 0; i < 90; i++) { const x = .1 + rand() * 6.6, y = .2 + rand() * 1.7; seg(x, y, x + .06 + rand() * .2, y, rand() < .5 ? '#f7efdb' : '#dccdb0', .02); }
  box(0, 0, 7, .15, cedarD, ink, .02); box(0, 1.92, 7, .16, cedarD, ink, .02);
  for (const u of [.09, 2.66, 4.56, 6.91]) box(u - .07, .15, .14, 1.78, cedarD, null);
  lay(1);
  for (const x0 of [.75, 4.95]) { box(x0 - .06, .46, 1.52, 1.18, '#f8f1de', ink, .03); box(x0 + .06, .58, 1.28, .94, '#33261e', ink, .018); }
  dot(3.6, 1.0, .5, .5, cedarD, ink, 100, .03); dot(3.6, 1.0, .4, .4, '#ffe8b0', null);
  lay(2);
  for (const x0 of [.75, 4.95]) { for (let j = 0; j < 10; j++) seg(x0 + .08, .64 + j * .09, x0 + 1.32, .64 + j * .09, '#dac9a3', .04); seg(x0 - .06, .46, x0 + 1.46, .46, plasterS, .03); }
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; seg(3.6, 1.0, 3.6 + Math.cos(a) * .4, 1.0 + Math.sin(a) * .4, '#8a6a45', .014); }
  line(arc(3.6, 1.0, .22, .22), '#8a6a45', .014); line(arc(3.6, 1.0, .4, .4), cedarD, .03);

  // ───────────────────────── Main roof ─────────────────────────
  plane('Roof · front slope', [-3.9, 5.05, .6], X, [0, .477, -.8788], 6);
  tileRoof(7.8, 3.983, .21);
  box(0, 3.78, 7.8, .2, roofD, ink, .03); for (let i = 0; i < 40; i++) seg(i * .195, 3.78, i * .195, 3.98, roofL, .018);
  box(0, 3.6, 7.8, .08, roofB, ink, .02);
  plane('Roof · back slope', [-3.9, 5.05, -6.4], X, [0, .477, .8788], 6);
  tileRoof(7.8, 3.983, .21); box(0, 3.78, 7.8, .2, roofD, ink, .03); seg(0, 3.983, 7.8, 3.983, ink, .05);
  for (const sx of [-1, 1]) {
    plane('Ridge end', [sx * 3.95, 6.82, -2.9], [0, 0, -1], Y, 6);
    poly([[-.28, 0], [.28, 0], [.3, .2], [-.3, .2]], roofD, ink, .02);
    poly([[-.2, .2], [.2, .2], [.18, .34], [.05, .55], [-.07, .68], [-.12, .55], [-.17, .36]], '#6a7682', ink, .02);
    seg(0, .24, 0, .5, roofL, .014);
  }

  // ───────────────────────── East side wall + gable ─────────────────────────
  plane('East wall', [3.5, 0, 0], Z, Y, 2);
  poly([[0, 0], [5.6, 0], [5.6, 5.43], [2.9, 6.9], [0, 5.33]], plaster, ink, .05);
  box(0, 0, 5.6, 3.3, char, ink, .045);
  for (let i = 0; i < 8; i++) seg(.2 + i * .72, .2, .2 + i * .72, 3.28, charL, .04);
  box(0, 0, 5.6, .2, '#77716a', ink, .03);
  box(0, 3.3, 5.6, .14, cedarD, ink, .02);
  for (const u of [.09, 1.9, 3.7, 5.51]) box(u - .08, .2, .16, 3.1, cedarD, null);
  box(2.0, 1.55, 1.5, .55, glow, ink, .03); for (let i = 1; i < 12; i++) seg(2.0 + i * .125, 1.55, 2.0 + i * .125, 2.1, '#7d4f2e', .026);
  box(.5, 1.0, 1.0, 1.6, glow, ink, .03); for (let i = 1; i < 4; i++) seg(.5 + i * .25, 1.0, .5 + i * .25, 2.6, cedarD, .03); for (let j = 1; j < 5; j++) seg(.5, 1.0 + j * .32, 1.5, 1.0 + j * .32, cedarD, .026);
  for (let i = 0; i < 70; i++) { const x = .1 + rand() * 5.3, y = 3.5 + rand() * 1.9; if (y < 5.3 + Math.min(x, 5.6 - x) * .55) seg(x, y, x + .07 + rand() * .2, y, rand() < .5 ? '#f7efdb' : '#dccdb0', .02); }
  for (const [a, b, c, d] of [[2.9, 3.44, 2.9, 6.8], [.1, 5.33, 2.9, 4.2], [5.5, 5.4, 2.9, 4.2], [.1, 3.44, 5.5, 3.44]]) seg(a, b, c, d, cedarD, .09);
  dot(2.9, 4.6, .3, .3, '#ffe8b0', ink, 100, .03); line(arc(2.9, 4.6, .3, .3), cedarD, .04);
  for (const [a, b] of [[2.6, 4.6], [3.2, 4.6]]) seg(a, 4.6, b, 4.6, '#8a6a45', .012); seg(2.9, 4.3, 2.9, 4.9, '#8a6a45', .012);
  plane('East verge · barge board', [3.92, 0, 0], Z, Y, 6);
  poly([[-.6, 5.0], [2.9, 6.9], [6.4, 5.0], [6.4, 4.84], [2.9, 6.72], [-.6, 4.84]], '#2c2723', ink, .03);
  poly([[-.6, 5.0], [2.9, 6.9], [6.4, 5.0], [6.4, 5.07], [2.9, 6.97], [-.6, 5.07]], '#7c8793', ink, .016);
  plane('West wall', [-3.5, 0, -5.6], [0, 0, 1], Y, 2);
  poly([[0, 0], [5.6, 0], [5.6, 5.33], [2.7, 6.9], [0, 5.43]], plaster, ink, .05); box(0, 0, 5.6, 3.3, char, ink, .045);
  plane('Back wall', [3.5, 0, -5.6], [-1, 0, 0], Y, 2);
  box(0, 0, 7, 3.3, char, ink, .045); box(0, 3.3, 7, 2.1, plaster, ink, .045);

  if (!bare) {
  // ───────────────────────── Maple trees ─────────────────────────
  const PAL = [['#f6b13f', '#f0953a', '#e8702f'], ['#e8622c', '#d7452b', '#c53a28'], ['#b4302a', '#962925', '#7a2024']];
  function tree(label, x, z, S, a0, shift) {
    const crown = [[-.7, 3.2, 1.0, .55], [1.0, 3.5, 1.15, .6], [-1.9, 3.9, .95, .5], [.2, 4.2, 1.25, .66], [2.0, 4.15, .95, .5], [-.9, 4.8, .95, .52], [1.0, 4.95, .85, .46], [-.1, 5.5, .75, .42], [-2.7, 3.1, .6, .34], [2.8, 3.3, .65, .34]];
    for (let c = 0; c < 3; c++) {
      const a = a0 + c * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a);
      plane(label + ' ' + (c + 1), [x, 0, z], [ca, 0, -sa], Y, 12);
      const T = (p) => p.map(([u, v]) => [u * S, v * S]);
      taper(T([[0, 0], [.05, .7], [-.12, 1.5], [-.35, 2.3], [-.62, 3.0]]), '#4a3a30', .42 * S, .1 * S);
      taper(T([[.04, .4], [.3, 1.4], [.62, 2.3], [.95, 3.15]]), '#4f3e33', .26 * S, .07 * S);
      taper(T([[-.35, 2.3], [-1.2, 3.0], [-1.9, 3.5]]), '#4a3a30', .12 * S, .04 * S);
      taper(T([[.62, 2.3], [1.4, 3.1], [2.1, 3.6]]), '#4a3a30', .11 * S, .04 * S);
      taper(T([[-.12, 1.5], [-.5, 1.7], [-1.3, 2.4]]), '#4a3a30', .1 * S, .035 * S);
      seg(-.1 * S, .1 * S, -.06 * S, 1.3 * S, '#6a5444', .035 * S);
      for (const [ux, vy, rx, ry] of crown) {
        const cx = ux * S + (rand() - .5) * .3 * S, cy = vy * S, X1 = rx * S, Y1 = ry * S;
        poly(arc(cx, cy, X1 * .82, Y1 * .8, 0, TAU, 14).slice(0, -1), cy > 4.4 * S ? '#c64a2a' : '#8d2a26', null);
        poly(arc(cx + X1 * .1, cy - Y1 * .25, X1 * .66, Y1 * .5, 0, TAU, 12).slice(0, -1), cy > 4.4 * S ? '#b83828' : '#7a2024', null);
        const n = Math.round(80 * S + 26);
        for (let i = 0; i < n; i++) {
          const th = rand() * TAU, r = Math.sqrt(rand()) * 1.08, u = cx + X1 * r * Math.cos(th), v = cy + Y1 * r * Math.sin(th);
          const t = Math.min(1, Math.max(0, (v - cy + Y1) / (2 * Y1) + (rand() - .5) * .45 + (cy / S - 3.6) * .05));
          const row = PAL[t > .66 ? 0 : t > .33 ? 1 : 2];
          leaf(u, v, (.12 + rand() * .1) * S, pick(row), rand() * 360, null);
        }
        for (let i = 0; i < 5; i++) { const th = rand() * TAU, u = cx + X1 * .85 * Math.cos(th), v = cy + Y1 * .85 * Math.sin(th); leaf(u, v, (.12 + rand() * .06) * S, pick(PAL[0]), rand() * 360, ink); }
      }
    }
  }
  tree('Maple (garden)', 6.5, -1.9, .92, .35, 1);
  tree('Maple (corner)', -7.4, -.8, .6, 1.1, 2);

  // ───────────────────────── Stone lantern ─────────────────────────
  for (const [a, name] of [[0, 'Stone lantern A'], [Math.PI / 2, 'Stone lantern B']]) {
    plane(name, [3.7, 0, 2.7], [Math.cos(a), 0, -Math.sin(a)], Y, 8);
    poly([[-.28, 0], [.28, 0], [.24, .1], [-.24, .1]], stoneD, ink, .022);
    box(-.1, .1, .2, .52, stone, ink, .022); seg(-.04, .14, -.04, .58, stoneL, .02);
    poly([[-.3, .62], [.3, .62], [.26, .72], [-.26, .72]], stoneL, ink, .022);
    box(-.2, .72, .4, .38, stone, ink, .022);
    box(-.1, .8, .2, .22, glowL, ink, .016); dot(0, .91, .3, .3, '#ffd27a', null, 30);
    poly([[-.46, 1.1], [.46, 1.1], [.28, 1.3], [-.28, 1.3]], stoneD, ink, .025);
    poly([[-.28, 1.3], [.28, 1.3], [.06, 1.42], [-.06, 1.42]], stone, ink, .02);
    dot(0, 1.48, .07, .09, stoneL, ink, 100, .014);
  }

  // ───────────────────────── Bench and red parasol ─────────────────────────
  plane('Red felt bench', [-6.2, 0, 2.5], X, Y, 9);
  for (const x of [-.8, .8]) box(x - .05, 0, .1, .42, cedarD, ink, .018);
  poly([[-.92, .44], [.92, .44], [.92, .2], [-.92, .2]], '#c0392b', ink, .026);
  poly([[-.92, .26], [.92, .26], [.92, .2], [-.92, .2]], redD, null);
  plane('Bench seat', [-6.2, .44, 2.5], X, [0, 0, 1], 9);
  box(-.92, -.25, 1.84, .5, '#d4503a', ink, .024);
  for (let i = 1; i < 6; i++) seg(-.92 + i * .307, -.25, -.92 + i * .307, .25, '#b6402e', .014);
  plane('Nodate parasol', [-5.3, 0, 2.5], X, Y, 9);
  seg(0, .04, 0, 2.62, '#6b4a33', .06); box(-.18, 0, .36, .12, stoneD, ink, .02);
  {
    const apex = [0, 2.7], rim = arc(0, 1.98, 1.35, .32, Math.PI, TAU, 12);
    for (let i = 0; i < 12; i++) poly([apex, rim[i], rim[i + 1]], i % 2 ? '#c8412d' : '#d9503a', ink, .014);
    line(rim, ink, .03); seg(apex[0], apex[1], rim[0][0], rim[0][1], ink, .03); seg(apex[0], apex[1], rim[12][0], rim[12][1], ink, .03);
    dot(0, 2.72, .06, .06, gold, ink, 100, .012);
  }
  plane('Tea on bench', [-6.6, .44, 2.5], X, Y, 9);
  poly([[-.2, 0], [.2, 0], [.17, .26], [-.17, .26]], '#2f4a63', ink, .014); line(arc(.22, .13, .08, .07, -1.5, 1.5, 6), ink, .016);
  poly([[.5, 0], [.9, 0], [.88, .05], [.52, .05]], cedar, ink, .012);
  poly([[.55, .05], [.62, .05], [.6, .13], [.57, .13]], ivory, ink, .01);
  // sleeping cat
  plane('Cat', [-5.4, .44, 2.5], X, Y, 9);
  poly([[-.2, 0], [.2, 0], [.26, .12], [.2, .22], [.04, .26], [-.14, .22], [-.24, .1]], '#2a2420', null);
  poly(arc(.2, .24, .09, .08, 0, TAU, 10).slice(0, -1), '#2a2420', null);
  poly([[.13, .3], [.16, .38], [.21, .31]], '#2a2420', null); poly([[.2, .31], [.26, .38], [.28, .29]], '#2a2420', null);
  line([[-.22, .06], [-.34, .08], [-.4, .16], [-.36, .22]], '#2a2420', .045);

  // ───────────────────────── Bamboo screen + grove ─────────────────────────
  plane('Bamboo screen', [-6.0, 0, .62], X, Y, 10);
  for (let i = 0; i < 28; i++) { const x = i * .055 + .03, h = 1.65 + .75 * Math.pow(i / 27, 1.7); seg(x, 0, x, h, i % 2 ? '#a9bf66' : '#93ad54', .05); seg(x - .012, 0, x - .012, h, '#d1dd8f', .012, 80); }
  for (const v of [.55, 1.25, 1.95]) { seg(-.02, v, 1.6, v, '#6b4a33', .06); for (let k = 0; k < 4; k++) dot(.14 + k * .44, v, .035, .035, '#2a2420', null); }
  for (const x of [.01, 1.57]) box(x - .04, 0, .08, 2.45, '#5a3b27', ink, .018);
  function bamboo(x, z, a, n, h0) {
    plane('Bamboo grove', [x, 0, z], [Math.cos(a), 0, -Math.sin(a)], Y, 11);
    for (let i = 0; i < n; i++) {
      const u = (i - n / 2) * .27 + rand() * .15, H = h0 + rand() * 1.4, lean = (rand() - .5) * .35;
      const path = [[u, 0], [u + lean * .3, H * .35], [u + lean * .7, H * .7], [u + lean, H]];
      taper(path, '#a6c15f', .12, .06); taper(path.map(([a2, b]) => [a2 - .028, b]), '#d4e093', .02, .012);
      taper(path.map(([a2, b]) => [a2 + .04, b]), '#6c8b3b', .025, .012);
      for (let k = 1; k < 11; k++) { const b = k * H / 11, a2 = u + lean * (b / H); seg(a2 - .06, b, a2 + .06, b, '#4e6a2b', .02); }
      for (let k = 0; k < 4; k++) {
        const b = H * (.62 + .09 * k) + rand() * .2, a2 = u + lean * (b / H);
        for (let q = 0; q < 6; q++) { const d = (q - 2.5) * .34 + (rand() - .5) * .2, L = .5 + rand() * .35; poly([[a2, b], [a2 + Math.sin(d) * L * .5 - .03, b - Math.cos(d) * L * .3 + .08], [a2 + Math.sin(d) * L, b - Math.abs(Math.cos(d)) * L * .35], [a2 + Math.sin(d) * L * .5 + .03, b - Math.cos(d) * L * .3 + .02]], pick(['#5d8a3c', '#78a447', '#3f6b33', '#93b956']), null); }
      }
    }
  }
  bamboo(-6.6, -3.0, .2, 8, 5.2); bamboo(-6.6, -3.0, 1.0, 7, 4.8);


  // ───────────────────────── Tsukubai (stone basin) and drifting leaves ─────────────────────────
  plane('Tsukubai', [-2.4, 0, 2.7], X, Y, 8);
  poly([[-.3, 0], [.3, 0], [.28, .34], [-.28, .34]], stone, ink, .026); poly([[-.26, .04], [-.1, .04], [-.12, .3], [-.24, .3]], stoneL, null);
  poly(arc(0, .34, .28, .1, 0, TAU, 14).slice(0, -1), stoneL, ink, .022); poly(arc(0, .335, .21, .07, 0, TAU, 12).slice(0, -1), '#3f5a64', null);
  seg(-.12, .345, .1, .33, '#9fc3cf', .012);
  taper([[.46, .72], [.28, .6], [.04, .45]], '#a6c15f', .08, .07); seg(.46, .72, .46, .02, '#8aa84e', .06);                // bamboo spout and post
  seg(.04, .44, .04, .36, '#9fc3cf', .014, 80);
  for (const [x, w] of [[-.46, .13], [.58, .16], [-.36, .09]]) dot(x, .06, w, w * .6, stoneD, ink, 100, .014);
  dot(-.2, .02, .38, .12, moss, null); dot(.3, .02, .3, .1, mossD, null);
  plane('Drifting leaves', [2.2, 0, 3.6], X, Y, 12);
  for (let i = 0; i < 30; i++) leaf(rand() * 7.5, .6 + rand() * 4.6, .08 + rand() * .06, pick([red, redL, '#e98a33', '#f0b04a']), rand() * 360, null);

  }
  if (!bare) {
  // ───────────────────────── Ground-floor plan (a separate sheet, far to the east) ─────────────────────────
  plane('Ground floor plan', [40, 0, 0], X, [0, 0, 1], 1); planMode = true;
  const wallK = '#2a2320', paper = '#f6f0e1';
  box(-9.2, -7.6, 18.4, 14.0, paper, ink, .05);
  label('CAFE KAEDE', 0, -6.95, .5, ink, .05); label('GROUND FLOOR PLAN   1:100', 0, -6.4, .22, '#6b625b', .026);
  // garden: gravel with rake lines, stepping stones, rocks, trees (as drawn in the model)
  box(-8.6, .2, 17.2, 5.4, '#e4dac3', ink, .03);
  for (let k = 0; k < 23; k++) seg(-8.5, .5 + k * .22, 8.5, .5 + k * .22, '#cdbfa3', .012);
  box(-4, 0, 8, 1.6, '#bdb6a8', ink, .025); for (let i = 1; i < 8; i++) seg(-4 + i, 0, -4 + i, 1.6, '#9a9488', .012);
  for (const [x, z, s] of [[.05, 2.0, 1], [-.2, 2.8, .95], [.2, 3.6, 1.05], [-.05, 4.4, .95], [.15, 5.2, 1]]) poly(arc(x, z, .48 * s, .27 * s, 0, TAU, 16).slice(0, -1), '#aaa396', ink, .02);
  for (const [x, z, r] of [[-5.6, 4.4, .55], [-3.0, 4.9, .33], [5.6, 4.6, .42]]) { for (let k = 3; k >= 1; k--) line(arc(x, z, r + k * .28, r + k * .28, 0, TAU, 40), '#bfb092', .014); poly(arc(x, z, r, r * .8, 0, TAU, 14).slice(0, -1), stone, ink, .02); }
  for (const [x, z, r] of [[6.5, -1.9, 2.1], [-7.4, -.8, 1.3]]) { poly(arc(x, z, r, r * .85, 0, TAU, 18).slice(0, -1), '#f0a46b', ink, .025); poly(arc(x - r * .1, z - r * .1, r * .62, r * .5, 0, TAU, 14).slice(0, -1), '#e07a4a', null); dot(x, z, .22, .22, '#4a3a30', ink, 100, .02); for (let i = 0; i < 9; i++) { const a = rand() * TAU, q = rand() * r * .8; leaf(x + Math.cos(a) * q, z + Math.sin(a) * q * .85, .2, pick(['#f0953a', '#e8702f', '#a82a25']), rand() * 360, null); } }
  poly(arc(-2.4, 2.7, .3, .3, 0, TAU, 14).slice(0, -1), stone, ink, .02); dot(-2.4, 2.7, .2, .2, '#3f5a64', null);
  poly(arc(3.7, 2.7, .25, .25, 0, TAU, 8).slice(0, -1), stoneD, ink, .02); poly(arc(3.7, 2.7, .14, .14, 0, TAU, 8).slice(0, -1), stoneL, null);
  box(-7.1, 2.1, 1.85, .8, '#d4503a', ink, .02); poly(arc(-5.3, 2.5, 1.35, 1.35, 0, TAU, 24).slice(0, -1), '#e0735a', ink, .02);
  for (let i = 0; i < 12; i++) seg(-5.3, 2.5, -5.3 + Math.cos(i * Math.PI / 6) * 1.35, 2.5 + Math.sin(i * Math.PI / 6) * 1.35, redD, .01, 70);
  box(-6.0, .5, 1.6, .24, '#93ad54', ink, .02);
  for (let i = 0; i < 7; i++) dot(-7.2 + i * .28, -2.5 + (i % 3) * .3, .12, .12, '#7a9b3f', ink, 100, .01);
  label('GARDEN', 0, 5.3, .3, '#6b625b', .03); label('STEPPING STONES', 1.5, 3.6, .15, '#6b625b', .016); label('NODATE PARASOL', -5.3, 3.95, .15, '#6b625b', .016); label('TSUKUBAI', -2.4, 3.35, .15, '#6b625b', .016); label('MAPLE', 6.5, .45, .17, '#6b625b', .018); label('BAMBOO SCREEN', -5.2, 1.15, .13, '#6b625b', .014);
  // rooms (floor finishes)
  box(-3.5, -5.6, 7, 5.6, '#e8d9b5', null);                                     // timber floor
  box(-.9, -1.7, 2.0, 1.7, '#cdbf9f', null);                                    // doma: earth floor at the entrance
  box(1.1, -3.3, 2.4, 3.3, '#f1efc9', null);                                    // raised tatami room
  for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) { const x = 1.2 + c * 1.1, z = -.05 - r * 1.1; box(x, z - 1.05, 1.05, 1.05, '#d4d9a1', ink, .014); for (let i = 1; i < 6; i++) seg(x + .02, z - 1.05 + i * .175, x + 1.03, z - 1.05 + i * .175, '#bcc487', .01); }
  box(-.4, -4.9, 1.5, 1.4, '#a8bf80', ink, .03);                                // tsuboniwa (inner courtyard)
  for (let i = 0; i < 6; i++) dot(-.1 + rand() * 1.0, -4.6 - rand() * .7, .15, .1, pick([moss, mossD]), null);
  poly(arc(.35, -4.2, .52, .52, 0, TAU, 16).slice(0, -1), '#d7552e', ink, .02, 78); dot(.35, -4.2, .07, .07, '#4a3a30', ink, 100, .012); poly(arc(-.05, -4.65, .22, .18, 0, TAU, 8).slice(0, -1), stone, ink, .014);
  // walls (poché)
  const W = .2;
  poly([[-3.6, .1], [3.6, .1], [3.6, -5.7], [-3.6, -5.7]], wallK, null); poly([[-3.4, -.1], [3.4, -.1], [3.4, -5.5], [-3.4, -5.5]], '#e8d9b5', null);
  poly([[-.9, -1.7], [1.1, -1.7], [1.1, -.1], [-.9, -.1]], '#cdbf9f', null); poly([[1.1, -3.3], [3.4, -3.3], [3.4, -.1], [1.1, -.1]], '#f1efc9', null);
  for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) { const x = 1.2 + c * 1.1, z = -.2 - r * 1.1; box(x, z - 1.0, 1.05, 1.05, '#d4d9a1', ink, .014); for (let i = 1; i < 6; i++) seg(x + .02, z - 1.0 + i * .175, x + 1.03, z - 1.0 + i * .175, '#bcc487', .01); }
  poly([[-.4, -3.55], [1.1, -3.55], [1.1, -4.9], [-.4, -4.9]], '#a8bf80', ink, .03);
  for (let i = 0; i < 7; i++) dot(-.1 + rand() * 1.0, -3.8 - rand() * .9, .15, .1, pick([moss, mossD]), null);
  poly(arc(.35, -4.2, .5, .5, 0, TAU, 16).slice(0, -1), '#d7552e', ink, .02, 78); dot(.35, -4.2, .07, .07, '#4a3a30', ink, 100, .012); poly(arc(-.05, -4.65, .22, .18, 0, TAU, 8).slice(0, -1), stone, ink, .014);
  // interior partitions
  for (const [a, b, c2, d] of [[-3.4, -2.95, -.6, -2.95], [-.6, -2.95, -.6, -5.5], [1.1, -3.3, 1.1, -3.55], [1.1, -4.9, 1.1, -5.5], [1.1, -3.3, 3.4, -3.3], [2.3, -3.3, 2.3, -5.5], [-.4, -3.55, -.4, -4.9]]) seg(a, b, c2, d, wallK, .16);
  // facade wall with openings
  for (const [x0, x1] of [[-3.5, -3.1], [-1.0, -.7], [.9, 1.2], [3.2, 3.5]]) box(x0, -.1, x1 - x0, .2, wallK, null);
  for (const [x0, x1] of [[-3.1, -1.0], [1.2, 3.2]]) { box(x0, -.04, x1 - x0, .08, glowL, wallK, .02); seg(x0, -.1, x0, .1, wallK, .03); seg(x1, -.1, x1, .1, wallK, .03); }
  line(arc(-.7, .0, .0, .0), ink, .01); seg(-.7, 0, .9, 0, '#8d5d36', .09); for (const x of [-.7, .9]) seg(x, -.1, x, .1, wallK, .04);
  // fittings: window bar, stools, counter, kitchen, stair, WC
  box(-3.1, -.62, 2.1, .36, cedar, ink, .02);
  for (let i = 0; i < 6; i++) dot(-2.85 + i * .38, -.92, .13, .13, '#a8442f', ink, 100, .012);
  box(-3.3, -2.5, 2.7, .55, cedar, ink, .022); box(-2.3, -2.5, .5, .55, '#46515a', ink, .016);
  for (let i = 0; i < 5; i++) dot(-3.0 + i * .5, -1.95 + .22, .14, .14, '#a8442f', ink, 100, .012);
  for (const [x, z] of [[-3.3, -3.0], [-3.3, -3.6], [-3.3, -4.2]]) box(x, z - .5, 2.6, .5, '#cfc6b4', ink, .016);
  box(-3.3, -5.4, 2.6, .5, '#cfc6b4', ink, .016);
  dot(-2.0, -4.3, .22, .22, '#89a8b4', ink, 100, .014);
  for (let i = 0; i < 9; i++) seg(2.4, -3.45 - i * .22, 3.3, -3.45 - i * .22, ink, .018); seg(2.4, -3.35, 2.4, -5.5, ink, .02); line([[2.85, -5.3], [2.85, -3.6], [2.7, -3.75], [2.85, -3.6], [3.0, -3.75]], ink, .018);
  box(1.35, -4.7, .6, .5, '#cfc6b4', ink, .016); dot(1.65, -4.45, .12, .12, '#fff', ink, 100, .012);
  for (const [x, z] of [[1.9, -1.0], [2.9, -2.1]]) { box(x - .4, z - .22, .8, .44, cedar, ink, .02); for (const a of [-.58, .58]) box(x + a - .17, z - .17, .34, .34, '#bf4a38', ink, .012); }
  box(1.25, -2.9, .7, .5, cedar, ink, .02); for (const a of [-.45, .45]) box(1.6 + a - .15, -2.65 - .15, .3, .3, '#bf4a38', ink, .012);
  // door swings and sliding doors
  seg(-.7, 0, .9, 0, '#8d5d36', .09); line([[-.7, -.12], [.9, -.12]], ink, .012); line([[.05, .1], [.9, .1]], ink, .012);
  box(-.9, -1.7, 2, .06, '#8d5d36', ink, .01);
  // labels
  label('ENTRANCE', .1, -.9, .17, ink, .02); label('DOMA', .1, -1.35, .13, '#6b625b', .015); label('WINDOW BAR', -2.05, -.2, .13, ink, .015); label('COFFEE BAR', -1.95, -3.0 + .55 - .02, .16, ink, .018);
  label('KITCHEN', -2.05, -4.05, .17, ink, .02); label('TATAMI ROOM', 2.3, -.15 - 2.9, .15, ink, .018); label('ZASHIKI', 2.3, -3.15, .12, '#6b625b', .014);
  label('TSUBONIWA', .35, -5.2, .12, ink, .014); label('STAIR UP', 2.85, -5.55 + .2, .1, ink, .012); label('WC', 1.65, -4.85, .1, ink, .014);
  label('SEATS 26', -2.0, -1.45, .13, '#6b625b', .014);
  // dimensions + north + scale
  seg(-3.5, 6.0, 3.5, 6.0, ink, .015); for (const x of [-3.5, 3.5]) seg(x, 5.9, x, 6.1, ink, .015);
  label('7.0 M', 0, 6.3, .14, ink, .014);
  seg(-4.25, 0, -4.25, -5.6, ink, .015); for (const z of [0, -5.6]) seg(-4.35, z, -4.15, z, ink, .015); label('5.6 M', -4.65, -2.9, .14, ink, .014);
  poly([[7.9, -6.6], [8.25, -5.7], [7.9, -5.95], [7.55, -5.7]], ink, ink, .01); label('N', 7.9, -5.45, .26, ink, .028);
  box(5.8, 5.7, 2.0, .1, ink, null); box(6.8, 5.7, 1.0, .1, paper, ink, .01); label('0       2 M', 6.8, 6.2, .12, ink, .012);
  }
  return doc;
}
