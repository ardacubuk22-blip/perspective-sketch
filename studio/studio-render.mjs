import {paintReference} from './studio-reference.mjs?v=architecture-pro-3-webkit1';
import {paintDimension,paintSymbol} from './studio-pro-drafting.mjs?v=architecture-pro-2';
import {paintArchitectureFill} from './studio-architecture-pro.mjs';
// Studio renderer v0.3 (Claude, art direction). Pure canvas drawing; no app state.
// All functions work in device pixels with a document->device affine X = {a,b,c,d,e,f,s,minW}
// (x' = a x + c y + e, y' = b x + d y + f; s = uniform scale). Rotation and zoom keep grain anchored to the paper.
// Layers composite in isolation: each layer's ink and eraser commands are replayed into a transparent
// scratch surface, then that surface is drawn once with the layer's opacity. Eraser never reaches other layers.

import { ART_BRUSHES, ART_WIDTH, FLATTEN, paintArt, paintWatercolour, fillPaper } from './studio-brushes.mjs?v=1';
export const PAPER = '#F7F4EC';
export const DEFAULT_WIDTH = { pencil: 4, pen: 3, line: 3, eraser: 30, ...ART_WIDTH };
const PENCIL_ALPHA = 0.86;           // graphite never reaches full ink density
const GRAIN_TILE = 128;             // document units per grain tile (grain belongs to the paper, not the screen)

// ---------- deterministic graphite grain ----------
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let grainAlpha = null;
function grain() {
  if (grainAlpha) return grainAlpha;
  const n = GRAIN_TILE, r = rng(20261211), a = new Float32Array(n * n);
  // Two octaves of tileable value noise for paper tooth, plus sparse bright pits where graphite skips.
  const octave = (cell, amp) => {
    const g = n / cell, v = Array.from({ length: g * g }, r);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const at = (i, j) => v[((j % g) * g) + (i % g)];
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx, bot = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
      a[y * n + x] += (top + (bot - top) * sy) * amp;
    }
  };
  // Fine paper tooth: small cells dominate, so the grain reads as graphite, not as blotches.
  octave(4, .42); octave(2, .33); octave(1, .25);
  for (let i = 0; i < a.length; i++) {
    let v = .2 + .95 * a[i];                         // mean ~.68: paper shows through between tooth peaks
    if (r() < .012) v *= .45;                        // rare single-unit pits
    a[i] = Math.max(.12, Math.min(1, v));
  }
  return (grainAlpha = a);
}
const patternCache = new Map();
function grainPattern(ctx, color) {
  let p = patternCache.get(color);
  if (p) return p;
  const n = GRAIN_TILE, cv = makeCanvas(n, n), c = cv.getContext('2d'), img = c.createImageData(n, n), g = grain();
  const rr = parseInt(color.slice(1, 3), 16), gg = parseInt(color.slice(3, 5), 16), bb = parseInt(color.slice(5, 7), 16);
  for (let i = 0; i < n * n; i++) { img.data[i * 4] = rr; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = bb; img.data[i * 4 + 3] = Math.round(g[i] * 255); }
  c.putImageData(img, 0, 0);
  p = ctx.createPattern(cv, 'repeat'); patternCache.set(color, p);
  return p;
}

export function makeCanvas(w, h) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(Math.max(1, w), Math.max(1, h)) : Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height: Math.max(1, h) });
  return c;
}
export function sizeCanvas(c, w, h) { if (c.width !== w) c.width = w; if (c.height !== h) c.height = h; }

// ---------- paths ----------
export const affine = (s, ox = 0, oy = 0, minW = 1) => ({ a: s, b: 0, c: 0, d: s, e: ox, f: oy, s, minW });
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, pressure: (a.pressure + b.pressure) / 2 });
function smoothPath(c, pts, X) {
  const P = (p) => [X.a * p.x + X.c * p.y + X.e, X.b * p.x + X.d * p.y + X.f];
  c.beginPath(); c.moveTo(...P(pts[0]));
  if (pts.length === 2) { c.lineTo(...P(pts[1])); return; }
  for (let i = 1; i < pts.length - 1; i++) { const m = mid(pts[i], pts[i + 1]); c.quadraticCurveTo(...P(pts[i]), ...P(m)); }
  c.lineTo(...P(pts.at(-1)));
}
function bounds(pts, X, pad) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { const x = X.a * p.x + X.c * p.y + X.e, y = X.b * p.x + X.d * p.y + X.f; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x: Math.floor(x0 - pad), y: Math.floor(y0 - pad), w: Math.ceil(x1 - x0 + 2 * pad) + 1, h: Math.ceil(y1 - y0 + 2 * pad) + 1 };
}
const widthOf = (st) => (st.style ? st.style.width : DEFAULT_WIDTH[st.tool] || 3);

// Pencil: opaque shape with pressure-driven width on a small scratch, then masked by paper-anchored grain.
const pencilScratch = { cv: null };
function paintPencil(c, st, X) {
  const pts = st.points, base = Math.max(widthOf(st) * X.s, X.minW);
  const wAt = (p) => Math.max(X.minW, base * (.55 + .9 * p.pressure));
  const b = bounds(pts, X, base * 1.5 + 2);
  const cw = c.canvas.width, ch = c.canvas.height;
  // Clip the scratch box to the target so huge off-page strokes never allocate huge buffers.
  const bx = Math.max(0, b.x), by = Math.max(0, b.y), bw = Math.min(cw, b.x + b.w) - bx, bh = Math.min(ch, b.y + b.h) - by;
  if (bw <= 0 || bh <= 0) return;
  if (!pencilScratch.cv) pencilScratch.cv = makeCanvas(bw, bh);
  const S = pencilScratch.cv;
  if (S.width < bw || S.height < bh) { S.width = Math.max(S.width, bw); S.height = Math.max(S.height, bh); }
  const s = S.getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, bw, bh);
  s.translate(-bx, -by);
  s.strokeStyle = '#000'; s.fillStyle = '#000'; s.lineCap = 'round'; s.lineJoin = 'round';
  const P = (p) => [X.a * p.x + X.c * p.y + X.e, X.b * p.x + X.d * p.y + X.f];
  // Each piece is a quadratic between midpoints, so curves stay smooth while width follows pressure.
  const pass = (wf) => {
    if (pts.length === 2) { s.lineWidth = wf(mid(pts[0], pts[1])); s.beginPath(); s.moveTo(...P(pts[0])); s.lineTo(...P(pts[1])); s.stroke(); return; }
    let from = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const to = i === pts.length - 1 ? pts[i] : mid(pts[i], pts[i + 1]);
      s.lineWidth = wf(pts[i]); s.beginPath(); s.moveTo(...P(from));
      if (i === pts.length - 1) s.lineTo(...P(to)); else s.quadraticCurveTo(...P(pts[i]), ...P(to));
      s.stroke(); from = to;
    }
  };
  // Coverage map: the whole shape at partial cover (the grain then breaks up the edge),
  // then a dense core whose width grows with pressure. Opaque passes, so joints never double up.
  // A broad lead fades out in several steps, like the side of a real pencil; a thin line needs only one.
  const steps = widthOf(st) > 14 ? 7 : widthOf(st) > 6 ? 5 : 1, keep = steps > 1 ? .8 : .45;
  for (let k = 0; k < steps; k++) {
    pass((p) => wAt(p) * (1 - (1 - (.25 + .55 * p.pressure)) * k / steps));
    s.globalCompositeOperation = 'destination-out'; s.globalAlpha = 1 - keep; s.fillRect(bx, by, bw, bh);
    s.globalAlpha = 1; s.globalCompositeOperation = 'source-over';
  }
  pass((p) => Math.max(X.minW * .8, wAt(p) * (.25 + .55 * p.pressure)));
  // Grain: keep the stroke shape, take colour and alpha from the paper-anchored tile.
  s.globalCompositeOperation = 'source-in';
  const pat = grainPattern(s, st.style ? st.style.color : '#2E3238');
  pat.setTransform(new DOMMatrix([X.a, X.b, X.c, X.d, X.e, X.f]));
  s.fillStyle = pat; s.fillRect(bx, by, bw, bh);
  s.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = PENCIL_ALPHA * (st.alpha ?? 1) * (st.style?.opacity ?? 1);
  c.drawImage(S, 0, 0, bw, bh, bx, by, bw, bh);
  c.globalAlpha = 1;
}

// Feathered brush: bounded, overlapping rounded bands, with deterministic replay.
// No large temporary buffers or per-pixel work. Layer opacity controls overall intensity.
function paintSoft(c, st, X) {
 const width=Math.max(X.minW, widthOf(st)*X.s);
 c.lineCap='round';c.lineJoin='round';c.strokeStyle=st.style.color;
 smoothPath(c,st.points,X);
 const bands=20;
 for(let i=0;i<bands;i++){
  const t=(i+.5)/bands,falloff=t*t*(3-2*t);
  c.lineWidth=Math.max(X.minW,width*(1-i/bands));
  c.globalAlpha=(.012+.15*falloff)*(st.style.opacity??1);
  c.stroke();
 }
}
// A color-to-transparent wash across the document. All endpoints are in document coordinates.
function paintWash(c,st,X){
 const a=st.points[0],b=st.points.at(-1),p=(q)=>[X.a*q.x+X.c*q.y+X.e,X.b*q.x+X.d*q.y+X.f],u=p(a),v=p(b);
 const radius=Math.hypot(v[0]-u[0],v[1]-u[1]);if(!(radius>1e-6)||!Number.isFinite(radius))return;
 const g=st.tool==='gradient-radial'?c.createRadialGradient(...u,0,...u,radius):c.createLinearGradient(...u,...v);
 const color=st.style.color,rr=parseInt(color.slice(1,3),16),gg=parseInt(color.slice(3,5),16),bb=parseInt(color.slice(5,7),16);
 g.addColorStop(0,color);g.addColorStop(1,'rgba('+rr+','+gg+','+bb+',0)');
 c.fillStyle=g;c.fillRect(0,0,c.canvas.width,c.canvas.height);
}
// Small reusable surfaces for marks that must be flattened before they meet the layer. Nested use takes the next one.
const pool = []; let depth = 0;
function flatten(c, st, X, alpha, paint) {
  const pad = widthOf(st) * X.s * (st.tool === 'glow' ? 3.6 : 1.8) + 3, b = bounds(st.points, X, pad);
  const bx = Math.max(0, b.x), by = Math.max(0, b.y), bw = Math.min(c.canvas.width, b.x + b.w) - bx, bh = Math.min(c.canvas.height, b.y + b.h) - by;
  if (bw <= 0 || bh <= 0) return;
  const S = pool[depth] ||= makeCanvas(bw, bh);
  if (S.width < bw || S.height < bh) { S.width = Math.max(S.width, bw); S.height = Math.max(S.height, bh); }
  const s = S.getContext('2d'); s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, S.width, S.height);
  depth++; try { paint(s, { ...X, e: X.e - bx, f: X.f - by }); } finally { depth--; s.restore(); }
  c.globalAlpha = alpha; c.drawImage(S, 0, 0, bw, bh, bx, by, bw, bh); c.globalAlpha = 1;
}
export function paintStroke(c, st, X) {
  const pts = st.points;
  if (!pts || pts.length < 2) return;
  const art = ART_BRUSHES.includes(st.tool), op = st.style?.opacity ?? 1;
  if (art && !st.style) return;
  c.save();
  if (st.cuts?.length || (op < 1 && FLATTEN.has(st.tool))) {
    const { cuts, ...plain } = st, whole = { ...plain, style: st.style && { ...st.style, opacity: undefined } };
    flatten(c, st, X, op, (s, Y) => { paintStroke(s, whole, Y); for (const k of cuts || []) paintStroke(s, { tool: 'eraser', points: k.points, style: { width: k.width } }, Y); });
    c.restore(); return;
  }
  if (st.tool === 'wash') { flatten(c, st, X, .72 * op, (s, Y) => { s.transform(Y.a, Y.b, Y.c, Y.d, Y.e, Y.f); paintWatercolour(s, st); }); c.restore(); return; }
  if (art) { c.globalAlpha = op; c.transform(X.a, X.b, X.c, X.d, X.e, X.f); paintArt(c, st); c.restore(); return; }
  if (op < 1 && st.tool !== 'eraser') c.globalAlpha = op;
  if(st.tool==='soft'){if(st.style)paintSoft(c,st,X);c.restore();return;}
  if(st.tool==='gradient-linear'||st.tool==='gradient-radial'){if(st.style)paintWash(c,st,X);c.restore();return;}
  if(st.tool === 'fill'){
    if(['dimension','arch-symbol'].includes(st.style?.kind)){c.transform(X.a,X.b,X.c,X.d,X.e,X.f);(st.style.kind==='dimension'?paintDimension:paintSymbol)(c,pts,st.style);c.restore();return;}
    if(paintArchitectureFill(c,st,X)){c.restore();return;}
    c.fillStyle=st.style.color;c.beginPath();
    for(const [i,p] of pts.entries()){
      const x=X.a*p.x+X.c*p.y+X.e,y=X.b*p.x+X.d*p.y+X.f;
      if(i)c.lineTo(x,y);else c.moveTo(x,y);
    }
    c.closePath();c.fill();c.restore();return;
  }
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (st.tool === 'pencil') { paintPencil(c, st, X); c.restore(); return; }
  if (st.tool === 'eraser') {
    c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000';
    c.lineWidth = Math.max(widthOf(st) * X.s, X.minW);
    smoothPath(c, pts, X); c.stroke(); c.restore(); return;
  }
  // Pen and ruler line: technical pen. Constant width (engineering line weight), crisp, fully opaque.
  c.strokeStyle = st.style ? st.style.color : '#1D2A3A';
  c.lineWidth = Math.max(widthOf(st) * X.s, X.minW);
  if (st.tool === 'line') { c.lineCap = 'butt'; const q0 = pts[0], q1 = pts.at(-1); c.beginPath(); c.moveTo(X.a * q0.x + X.c * q0.y + X.e, X.b * q0.x + X.d * q0.y + X.f); c.lineTo(X.a * q1.x + X.c * q1.y + X.e, X.b * q1.x + X.d * q1.y + X.f); }
  else smoothPath(c, pts, X);
  c.stroke(); c.restore();
}

// Replay one layer into a transparent context (no opacity applied here).
export function renderLayer(ctx, layer, X, extra) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const st of layer.strokes) paintStroke(ctx, st, X);
  if (extra) paintStroke(ctx, extra, X);
}
// Composite layers bottom-to-top into target with each layer's own opacity, using one reusable scratch.
export function compositeLayers(target, layers, X, scratch) {
  const sc = scratch.getContext('2d');
  for (const l of layers) {
    if (!l.visible || !l.strokes.length) continue;
    renderLayer(sc, l, X);
    target.globalAlpha = l.opacity; target.drawImage(scratch, 0, 0); target.globalAlpha = 1;
  }
}
// Full document export, same replay path as the screen. scale 1 = 1200x1600.
export function renderDocument(project, scale, page, transparent=false, referenceImage=null) {
  const w = Math.round(page.width * scale), h = Math.round(page.height * scale);
  const out = makeCanvas(w, h), oc = out.getContext('2d'), scratch = makeCanvas(w, h);
  if(!transparent){oc.beginPath(); oc.rect(0, 0, w, h); fillPaper(oc, project.paper, affine(scale));if(project.reference?.includeInExport&&referenceImage)paintReference(oc,project.reference,page,affine(scale),referenceImage);}
  compositeLayers(oc, project.layers, affine(scale), scratch);
  scratch.width = scratch.height = 1;     // release memory early
  return out;
}

