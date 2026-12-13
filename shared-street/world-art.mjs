// Artist World — visual language v1 (Claude, WORLD-01 art direction).
// Paints infrastructure only: ground, water, streets, sidewalks, parks, trees, lamps, shadows and EMPTY plots.
// It never draws architecture. Buildings come only from artists' published work.
// Pure string output, no SVG filters, no images, no network: cheap on low-end phones.
// Reads ChatGPT's registry (world-districts.mjs); does not change IDs, ownership or camera.

export const BASE = Object.freeze({
  paper: '#f4efe4', ink: '#23332f', ink2: '#4a5a54', pencil: '#8a7d63',
  meadow: '#d9e3c4', meadowWash: '#c8d7ad',
  water: '#9cc3c4', waterDeep: '#79a9ad', waterLight: '#cfe3df',
  road: '#cbbfa6', roadEdge: '#a89a7e', roadLine: '#f3ecd8', walk: '#e7dfcb',
  shadow: '#23332f', shadowOpacity: 0.13,           // one sun, from the north-west
  sun: [-1, -1.35],                                 // shadows fall down-right by this vector × height
  lamp: '#f2ce87', plot: '#fbf7ec',
});

// Every district shares BASE and changes only ground, path, accent and its signature motif.
export const DISTRICT_STYLES = Object.freeze({
  'garden-street': { name: 'Garden Street', mood: 'Peaceful, planted, lived-in', ground: '#c9d8ad', ground2: '#b5c994', path: '#b7846c', accent: '#a26a6e', tree: ['#7b9366', '#a9bd86'], treeForm: 'round', flowers: ['#a26a6e', '#d8ab45', '#efccde'], motif: 'Hedges, wildflower borders, brick front walks', rule: 'Homes and small studios; artists choose flowers and paving' },
  'modern-district': { name: 'Modern District', mood: 'Calm, precise, open courtyards', ground: '#dcd8cc', ground2: '#c9c5b8', path: '#8e989a', accent: '#3f7480', tree: ['#6f8d78', '#9db3a1'], treeForm: 'column', flowers: ['#c9c5b8'], motif: 'Paving grid, reflecting pools, columnar street trees', rule: 'Contemporary architecture; proposed declared cap 12 floors' },
  'village-quarter': { name: 'Village Quarter', mood: 'Warm, slow, handmade', ground: '#dccb98', ground2: '#c9b47a', path: '#b9a27c', accent: '#b0633f', tree: ['#8a9a5b', '#b4bd7a'], treeForm: 'round', flowers: ['#b0633f', '#e0b84f'], motif: 'Curving cobble lanes, orchards, dry-stone walls, a well square', rule: 'Low houses, barns, workshops; irregular plots' },
  'creative-heights': { name: 'Creative Heights', mood: 'Elevated, airy, dusk light', ground: '#c6d0c2', ground2: '#a9b8b0', path: '#9d93b4', accent: '#6c5f92', tree: ['#6f8477', '#93a596'], treeForm: 'round', flowers: ['#9d93b4', '#d8c7e6'], motif: 'Terraced contours, stair paths, lookout points', rule: 'Tall and experimental work on hillside terraces' },
  'artist-quarter': { name: 'Artist Quarter', mood: 'Lively, crafted, waterside', ground: '#e2d3b6', ground2: '#d3c4a8', path: '#c4ab86', accent: '#a2464f', tree: ['#7b8f6a', '#a8b58e'], treeForm: 'round', flowers: ['#a2464f', '#e2a15a'], motif: 'Canal, small bridges, plazas, blank mural walls', rule: 'Galleries, ateliers and street art on shared walls' },
  'free-design-district': { name: 'Free Design District', mood: 'Open, unruled, experimental', ground: '#ece3cf', ground2: '#ddd2ba', path: '#c9bea6', accent: '#3d5a80', tree: ['#86977f', '#b0bca7'], treeForm: 'round', flowers: ['#3d5a80'], motif: 'Survey grid only, parcels of any size, no style rule', rule: 'No architectural restrictions beyond safety and ownership' },
});

// ---------- tiny helpers ----------
const f = n => Math.round(n * 10) / 10;
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const attrs = o => Object.entries(o).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => `${k}="${esc(v)}"`).join(' ');
const el = (tag, o, inner = '') => inner === null ? `<${tag} ${attrs(o)}/>` : `<${tag} ${attrs(o)}>${inner}</${tag}>`;
const one = (tag, o) => `<${tag} ${attrs(o)}/>`;

// Hand-painted edge without filters: jittered closed curve around a rectangle.
export function blobPath(x, y, w, h, r, jit = 6, seed = 1, n = 18) {
  const rand = rng(seed), pts = [], cx = x + w / 2, cy = y + h / 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const k = 1 / Math.max(Math.abs(c) / (w / 2), Math.abs(s) / (h / 2));      // ray hits rectangle edge
    const soft = Math.min(1, (Math.abs(c) * Math.abs(s)) * 4) * r * 0.3;      // round the corners
    const d = k - soft + (rand() - 0.5) * jit;
    pts.push([cx + c * d, cy + s * d]);
  }
  let p = `M${f((pts[0][0] + pts[n - 1][0]) / 2)} ${f((pts[0][1] + pts[n - 1][1]) / 2)}`;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; p += `Q${f(a[0])} ${f(a[1])} ${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`; }
  return p + 'Z';
}
// Watercolor wash = base + offset lighter layer + soft darker rim. Three cheap paths, no filter.
export function wash(d, d2, fill, fill2, rim, opacity = 1) {
  return one('path', { d, fill, opacity }) + one('path', { d: d2, fill: fill2, opacity: 0.45 }) + one('path', { d, fill: 'none', stroke: rim, 'stroke-opacity': 0.22, 'stroke-width': 2 });
}
const shadowOff = h => [BASE.sun[0] * -h * 0.5, BASE.sun[1] * -h * 0.5];

export function tree(x, y, r, st, rand, form = st.treeForm) {
  const [sx, sy] = shadowOff(r);
  if (form === 'column') {
    return one('ellipse', { cx: f(x + sx), cy: f(y + sy), rx: f(r * 0.55), ry: f(r * 0.9), fill: BASE.shadow, opacity: BASE.shadowOpacity })
      + one('ellipse', { cx: f(x), cy: f(y), rx: f(r * 0.55), ry: f(r), fill: st.tree[0] })
      + one('ellipse', { cx: f(x - r * 0.15), cy: f(y - r * 0.3), rx: f(r * 0.28), ry: f(r * 0.55), fill: st.tree[1], opacity: 0.7 });
  }
  const rr = r * (0.85 + rand() * 0.3);
  return one('circle', { cx: f(x + sx), cy: f(y + sy), r: f(rr), fill: BASE.shadow, opacity: BASE.shadowOpacity })
    + one('circle', { cx: f(x), cy: f(y), r: f(rr), fill: st.tree[0], opacity: 0.92 })
    + one('circle', { cx: f(x - rr * 0.28), cy: f(y - rr * 0.3), r: f(rr * 0.55), fill: st.tree[1], opacity: 0.65 });
}
export function lamp(x, y) {
  return el('g', { class: 'lod-d lamp' }, one('circle', { cx: x, cy: y, r: 11, fill: 'url(#aw-glow)' }) + one('circle', { cx: x, cy: y, r: 1.8, fill: BASE.ink }));
}
// Empty construction plot = a blank sheet with stakes and faint perspective guides. An invitation, not a building.
export function emptyPlot(p, st, label, planned, extra = {}) {
  const { x, y, w, h } = p, [sx, sy] = shadowOff(4), hz = y + h * 0.4, vx = x + w / 2;
  const stake = (cx, cy, dx, dy) => one('path', { d: `M${cx + dx * 7} ${cy}H${cx}V${cy + dy * 7}`, fill: 'none', stroke: BASE.pencil, 'stroke-width': 1.4 });
  return el('g', { 'data-plot-id': p.id, class: 'plot', ...extra },
    one('rect', { x: x + sx, y: y + sy, width: w, height: h, rx: 6, fill: BASE.shadow, opacity: 0.08 })
    + one('rect', { x, y, width: w, height: h, rx: 6, fill: BASE.plot, stroke: BASE.pencil, 'stroke-width': 1.2, 'stroke-dasharray': planned ? '3 5' : '6 4' })
    + el('g', { class: 'lod-d', opacity: 0.55 },
      one('line', { x1: x + 8, y1: hz, x2: x + w - 8, y2: hz, stroke: st.accent, 'stroke-width': 0.8 })
      + one('path', { d: `M${x + 10} ${y + h - 10}L${vx} ${hz}L${x + w - 10} ${y + h - 10}`, fill: 'none', stroke: BASE.pencil, 'stroke-width': 0.8, 'stroke-dasharray': '2 3' })
      + one('circle', { cx: vx, cy: hz, r: 2, fill: st.accent }))
    + el('g', { class: 'lod-d' }, stake(x + 3, y + 3, 1, 1) + stake(x + w - 3, y + 3, -1, 1) + stake(x + 3, y + h - 3, 1, -1) + stake(x + w - 3, y + h - 3, -1, -1))
    + el('text', { x: vx, y: y + h - 14, 'text-anchor': 'middle', class: 'plot-label' }, esc(label)));
}

// ---------- the shared world map (overview → district → street) ----------
export function defs() {
  return el('defs', {}, el('radialGradient', { id: 'aw-glow' },
    one('stop', { offset: '0', 'stop-color': BASE.lamp, 'stop-opacity': 0.75 }) + one('stop', { offset: '1', 'stop-color': BASE.lamp, 'stop-opacity': 0 })));
}
function avenue(y0, y1, x0, x1) {
  const mid = (y0 + y1) / 2;
  return one('rect', { x: x0, y: y0 - 6, width: x1 - x0, height: y1 - y0 + 12, fill: BASE.walk })
    + one('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: BASE.road })
    + one('line', { x1: x0, y1: y0, x2: x1, y2: y0, stroke: BASE.roadEdge, 'stroke-width': 1 }) + one('line', { x1: x0, y1: y1, x2: x1, y2: y1, stroke: BASE.roadEdge, 'stroke-width': 1 })
    + one('line', { x1: x0, y1: mid, x2: x1, y2: mid, stroke: BASE.roadLine, 'stroke-width': 1.6, 'stroke-dasharray': '10 12', class: 'lod-d' })
    + el('g', { class: 'lod-s' }, one('line', { x1: x0, y1: y0 - 3, x2: x1, y2: y0 - 3, stroke: BASE.roadEdge, 'stroke-width': 0.6, 'stroke-dasharray': '1 7', opacity: 0.6 }) + one('line', { x1: x0, y1: y1 + 3, x2: x1, y2: y1 + 3, stroke: BASE.roadEdge, 'stroke-width': 0.6, 'stroke-dasharray': '1 7', opacity: 0.6 }));
}
function river() {
  const top = 'M-600 70C-200 20 120 110 420 62S900 30 1200 76S1600 60 1800 50';
  const band = top + 'L1800 120C1500 130 1300 118 1200 124S700 82 420 112S-200 74 -600 120Z';
  const light = 'M-600 78C-200 30 120 118 420 70S900 40 1200 84S1600 70 1800 58L1800 74C1500 82 1300 92 1200 96S760 58 420 84S-200 48 -600 92Z';
  return one('path', { d: band, fill: BASE.water }) + one('path', { d: light, fill: BASE.waterLight, opacity: 0.55 })
    + one('path', { d: band, fill: 'none', stroke: BASE.waterDeep, 'stroke-width': 2, 'stroke-opacity': 0.4 })
    + el('g', { class: 'lod-d', stroke: '#ffffff', 'stroke-opacity': 0.55, 'stroke-width': 1.2, fill: 'none', 'stroke-linecap': 'round' },
      ['M160 92q14-5 28 0', 'M520 86q14-5 28 0', 'M880 74q14-5 28 0', 'M1080 100q14-5 28 0'].map(d => one('path', { d })).join(''));
}
function centralGreen(rand) {
  const st = DISTRICT_STYLES['garden-street'];
  const g = blobPath(546, 176, 108, 128, 30, 8, 11), g2 = blobPath(552, 172, 96, 110, 30, 10, 12);
  const pond = blobPath(572, 206, 56, 40, 20, 5, 13);
  let s = wash(g, g2, '#c4d6a7', '#d6e2bd', '#6f8a5f') + wash(pond, blobPath(576, 204, 46, 28, 14, 4, 14), BASE.water, BASE.waterLight, BASE.waterDeep);
  s += one('path', { d: 'M600 304V262M600 246C590 230 560 220 556 200', fill: 'none', stroke: BASE.walk, 'stroke-width': 4, 'stroke-linecap': 'round' });
  for (const [x, y] of [[562, 284], [640, 288], [632, 186], [566, 182]]) s += tree(x, y, 11, st, rand);
  s += el('text', { x: 600, y: 166, 'text-anchor': 'middle', class: 'map-label minor' }, 'Central Green');
  return el('g', { class: 'park' }, s);
}
function southMeadow(rand) {
  const st = DISTRICT_STYLES['garden-street'];
  let s = wash(blobPath(540, 372, 120, 150, 40, 10, 21), blobPath(548, 380, 100, 120, 40, 12, 22), '#cddcb2', '#dde7c6', '#6f8a5f');
  for (let i = 0; i < 6; i++) s += tree(556 + rand() * 88, 392 + rand() * 112, 9, st, rand);
  return el('g', { class: 'park' }, s);
}

function gardenInterior(d, st, rand) {
  const [x, y, w, h] = d.bounds; let s = '';
  // hedge + wildflower meadow on the top strip, brick front walks for the lower row, orchard trees along the bottom
  s += one('rect', { x: x + 24, y: y + 30, width: w - 48, height: 14, rx: 7, fill: '#8aa173', opacity: 0.85 });
  s += el('g', { class: 'lod-d' }, Array.from({ length: 34 }, () => one('circle', { cx: f(x + 30 + rand() * (w - 60)), cy: f(y + 50 + rand() * 18), r: 2.2, fill: st.flowers[Math.floor(rand() * st.flowers.length)] })).join(''));
  for (let i = 0; i < 3; i++) { const px = x + 52 + i * 125 + 53; s += one('rect', { x: px - 4, y: y + 201, width: 8, height: 29, fill: st.path, opacity: 0.75, class: 'lod-d' }); }
  s += el('g', { class: 'lod-s' }, Array.from({ length: 60 }, () => one('circle', { cx: f(x + 40 + rand() * (w - 80)), cy: f(y + 204 + rand() * 20), r: 1.7, fill: st.flowers[Math.floor(rand() * st.flowers.length)] })).join(''));
  for (let i = 0; i < 7; i++) s += tree(x + 40 + i * 64 + (rand() - 0.5) * 10, y + h - 26 + (rand() - 0.5) * 8, 12, st, rand);
  return s;
}
function modernInterior(d, st, rand) {
  const [x, y, w, h] = d.bounds; let s = '';
  // paving grid, a long reflecting pool, columnar trees in strict rhythm
  s += el('g', { class: 'lod-d', stroke: '#ffffff', 'stroke-opacity': 0.55, 'stroke-width': 0.8 },
    Array.from({ length: Math.floor((w - 60) / 24) + 1 }, (_, i) => one('line', { x1: x + 30 + i * 24, y1: y + 22, x2: x + 30 + i * 24, y2: y + h - 22 })).join('')
    + Array.from({ length: Math.floor((h - 60) / 24) + 1 }, (_, i) => one('line', { x1: x + 22, y1: y + 30 + i * 24, x2: x + w - 22, y2: y + 30 + i * 24 })).join(''));
  s += one('rect', { x: x + 52, y: y + 28, width: w - 104, height: 22, rx: 3, fill: BASE.water }) + one('rect', { x: x + 52, y: y + 28, width: w - 104, height: 8, rx: 3, fill: BASE.waterLight, opacity: 0.6 });
  s += one('rect', { x: x + 52, y: y + 28, width: w - 104, height: 22, rx: 3, fill: 'none', stroke: st.accent, 'stroke-opacity': 0.5 });
  for (let i = 0; i < 9; i++) s += tree(x + 30 + i * ((w - 60) / 8), y + h - 24, 10, st, rand, 'column');
  for (const yy of [y + 66, y + 208]) for (let i = 0; i < 2; i++) s += tree(i ? x + w - 22 : x + 22, yy + 40, 9, st, rand, 'column');
  return s;
}

/** Full map markup for a world (ChatGPT's registry). plotLocation is the registry's own placement function. */
export function paintWorld(world, plotLocation) {
  const rand = rng(world.version * 977 + 3);
  let s = defs();
  s += el('g', { class: 'ground' }, one('rect', { x: -600, y: -400, width: 2400, height: 1440, fill: BASE.meadow })
    + one('path', { d: blobPath(-40, 140, 1280, 440, 120, 30, 5, 28), fill: BASE.meadowWash, opacity: 0.55 }));
  s += el('g', { class: 'water' }, river());
  s += el('g', { class: 'streets' }, avenue(326, 345, -600, 1800));
  s += centralGreen(rand) + southMeadow(rand);
  for (const d of world.districts) {
    const st = DISTRICT_STYLES[d.id] || DISTRICT_STYLES['free-design-district'];
    const [x, y, w, h] = d.bounds, planned = d.state === 'planned';
    const ground = wash(blobPath(x, y, w, h, 26, 7, x + 1), blobPath(x + 10, y + 8, w - 26, h - 30, 26, 10, x + 2), st.ground, st.ground2, st.accent);
    const interior = d.id === 'modern-district' ? modernInterior(d, st, rand) : gardenInterior(d, st, rand);
    let plots = '';
    for (let i = 0; i < d.plots.length; i++) { const p = plotLocation(d.id, i); if (p) plots += emptyPlot(p, st, (planned ? 'Plan ' : 'Plot ') + (i + 1), planned); }
    let lamps = ''; for (let i = 0; i < 6; i++) lamps += lamp(x + 30 + i * 80, 323) + lamp(x + 70 + i * 80, 348);
    // the avenue continues through each district (one city, not islands)
    // Two label sizes: a large chip readable on a phone overview (~12px at 393px), a small one for closer views.
    const chip = (cls, cw, ch, ty) => el('g', { class: cls }, one('rect', { x: x + w / 2 - cw / 2, y: y - ch - 2, width: cw, height: ch, rx: ch / 2, fill: BASE.paper, stroke: st.accent, 'stroke-opacity': 0.55 })
      + el('text', { x: x + w / 2, y: y - ty, 'text-anchor': 'middle', class: 'map-label' }, esc(d.name)));
    const label = chip('map-label-chip lod-near', 184, 30, 11) + chip('map-label-chip big lod-o', 290, 46, 14);
    s += el('g', { 'data-district': d.id, 'data-state': d.state, class: 'district' }, ground + interior + el('g', { class: 'streets' }, avenue(326, 345, x - 2, x + w + 2)) + lamps + plots + label);
  }
  s += el('text', { x: 600, y: 600, 'text-anchor': 'middle', class: 'map-note' }, 'Streets, water and parks are shared · every building comes from an artist');
  return s;
}

// ---------- district identity vignettes (design boards) ----------
// Small, self-contained neighborhoods in each style, 400×260, empty plots only.
export function paintVignette(id, seed = 7) {
  const st = DISTRICT_STYLES[id], rand = rng(seed + id.length * 31); let s = defs();
  const W = 400, H = 260, P = (x, y, w, h, n, planned = false) => emptyPlot({ id: `${id}:sample-${n}`, x, y, w, h }, st, '', planned, { 'data-plot-id': null, 'data-sample-plot': n });
  s += one('rect', { x: 0, y: 0, width: W, height: H, fill: BASE.meadow });
  s += wash(blobPath(10, 10, W - 20, H - 20, 30, 8, seed), blobPath(22, 20, W - 50, H - 50, 30, 10, seed + 1), st.ground, st.ground2, st.accent);
  // Shared streets keep BASE road colour in every district; only lanes and footpaths take the district path colour.
  const road = (d, wdt = 16, lane = false) => one('path', { d, fill: 'none', stroke: BASE.walk, 'stroke-width': wdt + 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + one('path', { d, fill: 'none', stroke: lane ? st.path : BASE.road, 'stroke-width': wdt, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + (lane ? '' : one('path', { d, fill: 'none', stroke: BASE.roadLine, 'stroke-width': 1.2, 'stroke-dasharray': '8 10' }));
  if (id === 'garden-street') {
    s += road('M0 140H400');
    s += one('rect', { x: 26, y: 26, width: 348, height: 12, rx: 6, fill: '#8aa173' });
    for (let i = 0; i < 40; i++) s += one('circle', { cx: f(30 + rand() * 340), cy: f(44 + rand() * 12), r: 2, fill: st.flowers[i % 3] });
    [40, 160, 280].forEach((x, i) => { s += P(x, 62, 80, 62, i); s += P(x, 166, 80, 62, i + 3); });
    for (let i = 0; i < 6; i++) s += lamp(30 + i * 68, 126);
    for (let i = 0; i < 5; i++) s += tree(28 + i * 86, 244, 10, st, rand);
  } else if (id === 'modern-district') {
    s += road('M0 130H400', 18) + road('M200 0V260', 12);
    for (let i = 0; i < 15; i++) s += one('line', { x1: 32 + i * 24, y1: 26, x2: 32 + i * 24, y2: 234, stroke: '#fff', 'stroke-opacity': 0.5, 'stroke-width': 0.8 });
    s += one('rect', { x: 40, y: 22, width: 140, height: 18, rx: 2, fill: BASE.water }) + one('rect', { x: 220, y: 22, width: 140, height: 18, rx: 2, fill: BASE.water });
    [[44, 54], [232, 54], [44, 154], [232, 154]].forEach(([x, y], i) => { s += P(x, y, 124, 60, i, true); });
    for (let i = 0; i < 8; i++) s += tree(20 + i * 52, 236, 9, st, rand, 'column');
  } else if (id === 'village-quarter') {
    s += road('M-10 170C80 120 150 210 230 150S350 90 410 120', 14) + road('M230 150C240 100 200 50 220 -10', 10, true);
    s += one('path', { d: 'M20 40C120 20 150 70 196 40', fill: 'none', stroke: '#9c8c6a', 'stroke-width': 3, 'stroke-dasharray': '4 2' });
    s += one('circle', { cx: 230, cy: 150, r: 9, fill: BASE.water, stroke: '#9c8c6a', 'stroke-width': 2 });
    s += P(40, 60, 76, 58, 0) + P(132, 70, 64, 54, 1) + P(262, 34, 86, 60, 2) + P(60, 190, 70, 52, 3) + P(270, 160, 92, 66, 4);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s += tree(156 + c * 18 + r * 6, 200 + r * 16, 6, st, rand);
  } else if (id === 'creative-heights') {
    for (let i = 0; i < 5; i++) s += one('path', { d: `M${10 + i * 8} ${230 - i * 42}C120 ${200 - i * 46} 280 ${240 - i * 44} ${390 - i * 6} ${200 - i * 42}`, fill: 'none', stroke: st.accent, 'stroke-opacity': 0.35, 'stroke-width': 1.4 });
    s += road('M-10 236C120 214 240 250 410 226', 12) + road('M60 236L110 200L90 150L150 110L130 60L190 20', 8, true);
    s += Array.from({ length: 12 }, (_, i) => one('line', { x1: 60 + i * 11, y1: 250 - i * 19, x2: 70 + i * 11, y2: 252 - i * 19, stroke: BASE.ink, 'stroke-opacity': 0.25 })).join('');
    s += P(200, 170, 90, 54, 0) + P(232, 104, 84, 50, 1) + P(262, 42, 78, 46, 2) + P(20, 180, 60, 44, 3);
    for (const [x, y] of [[176, 16], [330, 210]]) s += one('circle', { cx: x, cy: y, r: 7, fill: BASE.paper, stroke: st.accent, 'stroke-width': 2 }) + one('circle', { cx: x, cy: y, r: 2, fill: st.accent });
    for (let i = 0; i < 6; i++) s += tree(340 + rand() * 40, 40 + i * 30, 8, st, rand);
  } else if (id === 'artist-quarter') {
    s += one('path', { d: 'M-10 120C100 100 300 150 410 118L410 148C300 178 100 130 -10 150Z', fill: BASE.water }) + one('path', { d: 'M-10 124C100 104 300 154 410 122L410 130C300 160 100 112 -10 132Z', fill: BASE.waterLight, opacity: 0.6 });
    for (const x of [120, 290]) s += one('rect', { x: x - 12, y: 106, width: 24, height: 58, rx: 3, fill: st.path, stroke: BASE.roadEdge });
    s += one('circle', { cx: 120, cy: 210, r: 36, fill: st.ground2, stroke: st.path, 'stroke-width': 3 });
    s += P(20, 26, 84, 62, 0) + P(124, 30, 78, 58, 1) + P(222, 24, 80, 66, 2) + P(186, 184, 90, 56, 3) + P(292, 178, 90, 60, 4);
    for (const [x, y] of [[306, 96], [24, 96]]) s += one('rect', { x, y, width: 62, height: 8, fill: '#fffdf8', stroke: st.accent, 'stroke-dasharray': '4 3' });
    s += tree(40, 210, 10, st, rand) + tree(66, 236, 9, st, rand);
  } else {
    for (let i = 0; i < 17; i++) s += one('line', { x1: i * 25, y1: 0, x2: i * 25, y2: H, stroke: st.accent, 'stroke-opacity': 0.15 });
    for (let i = 0; i < 11; i++) s += one('line', { x1: 0, y1: i * 25, x2: W, y2: i * 25, stroke: st.accent, 'stroke-opacity': 0.15 });
    s += road('M0 125H400', 12);
    s += P(25, 25, 150, 75, 0) + P(200, 25, 50, 75, 1) + P(275, 25, 100, 75, 2) + P(25, 150, 75, 85, 3) + P(125, 150, 250, 85, 4);
  }
  s += el('g', { class: 'lod-d' }, one('rect', { x: 0, y: 0, width: W, height: H, fill: 'none', stroke: BASE.ink, 'stroke-opacity': 0.08 }));
  return s;
}
