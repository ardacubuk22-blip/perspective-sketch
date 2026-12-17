import {croppedPNG} from '../world/city-object.mjs';
import {AREA_KEY,areaStorage} from './studio-area-storage.mjs?v=integrated-1';
import {AREA_LIMIT,validArea} from './studio-area.mjs';
import {facadeRepeat,normalizeMotif} from './studio-perspective-repeat.mjs?v=productivity-1';
import {bucketPolygon} from './studio-bucket.mjs';
import {TRANSFER,validPlot,validProject,cutoutOK,studioAvailable} from '../world/studio-bridge.mjs?v=city-object-1';
// Studio adapter v0.3 (beta). UI, view, rendering and art direction: Claude.
// Engine: ChatGPT studio-geometry.mjs, studio-state.mjs (v0.1) and studio-layers.mjs / studio-stabilize.mjs (v0.3).
import { LINE_ROLES } from './line-roles.mjs';
import {openLibrary,record} from './studio-library.mjs';
import { guideLines, constrainLine } from './studio-geometry.mjs';
import { graphiteSegment } from './studio-graphite-ruler.mjs';
import { curvedGuides, curvedAnchors } from './studio-curved-guides.mjs';
import { createLayerStudio, STORAGE_KEY } from './studio-layers.mjs?v=integrated-1';
import { validatePressureCurve, mapPressure } from './studio-stabilize.mjs';
import { rulerLine, rectangle, ellipse, circle, perspectiveBox, measureLine } from './studio-precision.mjs';
import { PAPER, DEFAULT_WIDTH, affine, makeCanvas, sizeCanvas, paintStroke, renderLayer, compositeLayers, renderDocument } from './studio-render.mjs?v=integrated-1';

// Page shape: a saved drawing keeps its own page; a new drawing gets the portrait shape closest to the screen,
// so phones open a tall page that fills the view instead of a small sheet floating in empty space.
const FORMATS = [{ width: 1200, height: 2100 }, { width: 1200, height: 1600 }, { width: 1600, height: 1200 }];
function savedPageSize() {
  for (const k of [AREA_KEY,'psst-project-v2', 'psst-project-v1']) {
    let raw; try { raw = localStorage.getItem(k); } catch { return { width: 1200, height: 1600 }; }
    if (raw === null) continue;
    try { const d = JSON.parse(raw); if (d && [d.width, d.height].every((v) => Number.isFinite(v) && v > 0 && v <= 8192)) return { width: d.width, height: d.height }; } catch { /* unreadable: keep the classic page, never overwrite */ }
    return { width: 1200, height: 1600 };
  }
  return null;
}
function screenPage() {
  const r = Math.max(1, innerHeight - 150) / Math.max(1, innerWidth);
  return FORMATS.reduce((a, b) => (Math.abs(Math.log(b.height / b.width / r)) < Math.abs(Math.log(a.height / a.width / r)) ? b : a));
}
// Older automated tests use the classic page; ?test&page=auto opts into screen-fitted pages.
const QS = new URLSearchParams(location.search);
const cityParam=QS.get('cityPlot'),cityPlot=cityParam!==null&&/^([0-9]|1[0-7])$/.test(cityParam)?Number(cityParam):null;
const inCity=validPlot(cityPlot),cityProject=QS.get('cityProject'),cityUpdate=QS.get('update')==='1';
const cityAccess=inCity&&studioAvailable(localStorage);
const avenueContext=inCity&&cityPlot<3&&QS.get('avenue')==='1';
const cityTransferKey=avenueContext?TRANSFER+'-avenue':TRANSFER;
const cityReturnURL=(avenueContext?'../artist-avenue/':'../world/')+'?studioPlot='+cityPlot;
const SESSION_PROJECT='psst-library-active-v1';
let libraryPromise=null,activeRecord=null,bootRecord=null,bootFailed=false,libraryBusy=false,pendingLibrarySave=Promise.resolve();
function library(){return libraryPromise||(libraryPromise=openLibrary().catch(e=>{libraryPromise=null;throw e;}));}
let sessionId=null;
if(inCity){
 // A city launch never opens the last unrelated drawing or touches the standalone session.
 try{
  if(!cityAccess)throw Error('city-studio-unavailable');
  const lib=await library();
  if(cityProject!==null){
   if(!validProject(cityProject))throw Error('invalid-project');
   bootRecord=await lib.read(cityProject);
   if(!bootRecord)throw Error('missing-project');
  }else{
   const id='p-'+crypto.randomUUID(),engine=createLayerStudio({...screenPage(),largeProject:true});
   [bootRecord]=await lib.create([record(id,(avenueContext?'Artist Avenue · plot ':'City drawing · plot ')+(cityPlot%6+1),JSON.stringify(engine.snapshot().project))]);
   QS.set('cityProject',id);history.replaceState(null,'','?'+QS.toString());
  }
 }catch{bootFailed=true;}
}else{
 try{sessionId=sessionStorage.getItem(SESSION_PROJECT);}catch{}
 if(sessionId){try{bootRecord=await (await library()).read(sessionId);if(!bootRecord)bootFailed=true;}catch{bootFailed=true;}}
}
function recordSize(r){try{const p=JSON.parse(r.raw);if([p.width,p.height].every(v=>Number.isFinite(v)&&v>0&&v<=8192))return {width:p.width,height:p.height};}catch{}return null;}
const standaloneStorage=areaStorage({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
let PAGE = (bootRecord&&recordSize(bootRecord)) || savedPageSize() || (QS.has('test') && QS.get('page') !== 'auto' ? { width: 1200, height: 1600 } : screenPage());
const PREFS_KEY = 'psst-ui-v1';
let studio = createLayerStudio({...PAGE,largeProject:!!bootRecord});
const $ = (id) => document.getElementById(id);
const view = $('view');
const names = ['paper', 'below', 'sel', 'above', 'guides'];
const cv = Object.fromEntries(names.map((n) => { const c = document.createElement('canvas'); c.dataset.layer = n; view.appendChild(c); return [n, c]; }));
const cx = Object.fromEntries(names.map((n) => [n, cv[n].getContext('2d')]));
const selCache = makeCanvas(1, 1), scratch = makeCanvas(1, 1);

const C = { stage: '#E4E0D5', grid: 'rgba(120,110,90,.26)', vp1: '#2F6F8F', vp2: '#9A4F2B', vp3: '#5B5E8F', horizon: '#2F6F8F' };
const FAMILY = { vp1: C.vp1, vp2: C.vp2, vp3: C.vp3 };
const HIT = 28, GRID_STEP = 100;

// Artistic palettes. Every swatch has a name, so colour is never the only cue.
const PALETTES = [
  ['Graphite', [['#1E2023', 'Graphite 8B'], ['#2E3238', 'Graphite 4B'], ['#454A52', 'Graphite 2B'], ['#5E646C', 'Graphite HB'], ['#7C828A', 'Graphite 2H'], ['#A2A7AD', 'Graphite 4H']]],
  ['Drawing inks', [['#111418', 'Lamp black'], ['#1D2A3A', 'Blue-black'], ['#2B3A55', 'Indigo'], ['#4A5560', "Payne's grey"], ['#5C3A21', 'Sepia'], ['#8A3B2E', 'Sanguine']]],
  ['Architect markers', [['#3F4448', 'Cool grey 90'], ['#6B7176', 'Cool grey 70'], ['#9CA1A5', 'Cool grey 40'], ['#C9CCCE', 'Cool grey 20'], ['#8D8479', 'Warm grey 60'], ['#BDB4A8', 'Warm grey 30']]],
  ['Earth and sky', [['#C99A3B', 'Yellow ochre'], ['#A0522D', 'Burnt sienna'], ['#6B4A2E', 'Burnt umber'], ['#4E6B3A', 'Sap green'], ['#2F6F8F', 'Cerulean'], ['#2C3E87', 'Ultramarine'], ['#9E2B3A', 'Alizarin'], ['#D9C8A9', 'Stone']]],
];
const TOOL_NAMES = { soft:'Soft brush', 'gradient-linear':'Linear gradient', 'gradient-radial':'Radial gradient', area:'Fill Area', sketch: 'Sketch Ruler', pencil: 'Pencil', pen: 'Technical pen', line: 'Straight line', eraser: 'Eraser' };
const HINTS = {
  soft:'Draw a feathered stroke. Adjust Size and layer opacity.',
  'gradient-linear':'Drag from full color to transparent. Use a separate layer.',
  'gradient-radial':'Drag from the center to the outer radius. Use a separate layer.',
  area:'Tap each corner, then Fill. To preserve outlines, use a layer below your ink.',
  sketch: 'Sketch Ruler: drag a straight graphite line with soft ends. Turn on Assist to follow perspective.',
  pencil: 'Pencil: graphite on paper. Press lighter for a finer line.',
  pen: 'Technical pen: even line weight for clean linework.',
  line: 'Line: drag from start to end. Assist bends it toward the vanishing point.',
  eraser: 'Eraser: removes only from the selected layer.',
};

// ---------- preferences (tool settings, not artwork) ----------
const IDENTITY = [[0, 0], [1, 1]];
const CURVES = { soft: [[0, 0], [.5, .72], [1, 1]], linear: [[0, 0], [1, 1]], firm: [[0, 0], [.5, .3], [1, 1]] };
const prefs = Object.assign({ size: { ...DEFAULT_WIDTH, sketch: 7, soft: 48, 'gradient-linear': 1, 'gradient-radial': 1 }, color: '#2E3238', recent: [], stab: 30, curve: CURVES.linear, fingerDraw: true, penPolicySet: false, shape: 'line', snapAngle: false, boxDepth: 25, toured: false, guideOpacity: 28 }, readPrefs());
function readPrefs() { try { const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); return p && typeof p === 'object' ? sanitizePrefs(p) : {}; } catch { return {}; } }
function sanitizePrefs(p) {
  const out = {}, hex = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  if (p.size && typeof p.size === 'object') { out.size = { ...DEFAULT_WIDTH, sketch: 7, soft: 48, 'gradient-linear': 1, 'gradient-radial': 1 }; for (const k in out.size) if (Number.isFinite(p.size[k]) && p.size[k] >= 1 && p.size[k] <= (k==='soft'?200:60)) out.size[k] = p.size[k]; }
  if (hex(p.color)) out.color = p.color.toUpperCase();
  if (Array.isArray(p.recent)) out.recent = p.recent.filter(hex).slice(0, 8);
  if (Number.isFinite(p.stab) && p.stab >= 0 && p.stab <= 100) out.stab = p.stab;
  if (validatePressureCurve(p.curve)) out.curve = p.curve;
  for (const k of ['fingerDraw', 'penPolicySet', 'snapAngle']) if (typeof p[k] === 'boolean') out[k] = p[k];
  if (['line', 'rect', 'ellipse', 'circle', 'box'].includes(p.shape)) out.shape = p.shape;
  if (Number.isFinite(p.boxDepth) && p.boxDepth >= 5 && p.boxDepth <= 60) out.boxDepth = p.boxDepth;
  if (Number.isInteger(p.guideOpacity) && p.guideOpacity >= 10 && p.guideOpacity <= 80) out.guideOpacity = p.guideOpacity;
  if (p.toured === true) out.toured = true;
  return out;
}
function writePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* preferences are optional */ } }

// ---------- view ----------
// One invertible document -> CSS-pixel affine V (uniform zoom, rotation, translation). Device pixels only at render.
// View changes never touch the document, saved strokes, vanishing points or export.
const ui = { sketch: false, area:false, edit: false, editOverview: false, selectedVP: 0, storageBlocked: false, sheet: null, userView: false, savedView: null, spaceDown: false };
const selectedTool = () => ui.area?'area':ui.sketch?'sketch':studio.tool();
let areaPoints=[],areaLayer=null,areaCursor=null,repeatMode=false,bucketMode=false,customMotif=null;
function repeatPolygons(){if(!repeatMode||areaPoints.length!==4)return null;const p=facadeRepeat(areaPoints,Number($('repeat-columns').value),Number($('repeat-rows').value),Number($('repeat-gap').value)/100,$('repeat-preset').value,customMotif);return p&&p.every(q=>validArea(q,PAGE.width,PAGE.height))?p:null;}
let W = 1, H = 1, dpr = 1, V = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, Vr = V, X = affine(1);
let proj = studio.snapshot().project;
let drag = null, liveQueued = false, saveTimer = 0, idleTimer = 0;
const mul = (M, N) => ({ a: M.a * N.a + M.c * N.b, b: M.b * N.a + M.d * N.b, c: M.a * N.c + M.c * N.d, d: M.b * N.c + M.d * N.d, e: M.a * N.e + M.c * N.f + M.e, f: M.b * N.e + M.d * N.f + M.f });
const inv = (M) => { const k = M.a * M.d - M.b * M.c; return { a: M.d / k, b: -M.b / k, c: -M.c / k, d: M.a / k, e: (M.c * M.f - M.d * M.e) / k, f: (M.b * M.e - M.a * M.f) / k }; };
const zoomOf = (M) => Math.hypot(M.a, M.b);
const angleOf = (M) => Math.atan2(M.b, M.a);
const apply = (M, x, y) => ({ x: M.a * x + M.c * y + M.e, y: M.b * x + M.d * y + M.f });
const about = (cx, cy, k, rot) => { const a = k * Math.cos(rot), b = k * Math.sin(rot); return { a, b, c: -b, d: a, e: cx - a * cx + b * cy, f: cy - b * cx - a * cy }; };

function fitView(includeVPs) {
  let x0 = 0, y0 = 0, x1 = PAGE.width, y1 = PAGE.height;
  if (includeVPs) {
    for (const v of proj.geometry.vps) {
      x0 = Math.min(x0, Math.max(v.x, -1.6 * PAGE.width)); x1 = Math.max(x1, Math.min(v.x, 2.6 * PAGE.width));
      y0 = Math.min(y0, Math.max(v.y, -1.2 * PAGE.height)); y1 = Math.max(y1, Math.min(v.y, 2.2 * PAGE.height));
    }
    const px = (x1 - x0) * .06, py = (y1 - y0) * .06; x0 -= px; x1 += px; y0 -= py; y1 += py;
  }
  const m = Math.min(includeVPs ? 8 : 6, W / 4, H / 4), s = Math.min((W - 2 * m) / (x1 - x0), (H - 2 * m) / (y1 - y0));
  return { a: s, b: 0, c: 0, d: s, e: (W - (x1 - x0) * s) / 2 - x0 * s, f: (H - (y1 - y0) * s) / 2 - y0 * s };
}
const fitZoom = () => zoomOf(fitView(false));
function setX() { X = { a: V.a * dpr, b: V.b * dpr, c: V.c * dpr, d: V.d * dpr, e: V.e * dpr, f: V.f * dpr, s: zoomOf(V) * dpr, minW: Math.max(1, dpr * .6) }; }
function computeView() {
  if (!ui.userView) V = fitView(ui.edit && ui.editOverview);
  setX();
}
const toScreen = (p) => apply(V, p.x, p.y);
const localXY = (e) => { const r = view.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function toDoc(e) { const [x, y] = localXY(e); return apply(inv(V), x, y); }
const onPage = (p) => p.x >= 0 && p.y >= 0 && p.x <= PAGE.width && p.y <= PAGE.height;
const clampPage = (p) => ({ x: Math.min(PAGE.width, Math.max(0, p.x)), y: Math.min(PAGE.height, Math.max(0, p.y)) });
const corners = () => [[0,0],[PAGE.width,0],[PAGE.width,PAGE.height],[0,PAGE.height]];

function resize() {
  if (drag) cancelDrag();
  gesture = null; if (touches.size) suppressTouches = true; if (tap) tap.eligible = false;
  const keep = ui.userView ? apply(inv(V), W / 2, H / 2) : null;   // keep the same spot centred
  const r = view.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2);       // cap: the screen buffers stay ~20 MB on phones
  const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
  for (const n of names) sizeCanvas(cv[n], pw, ph);
  sizeCanvas(selCache, pw, ph); sizeCanvas(scratch, pw, ph);
  if (keep) { const q = apply(V, keep.x, keep.y); V = { ...V, e: V.e + W / 2 - q.x, f: V.f + H / 2 - q.y }; }
  computeView(); rebuild();
}

// ---------- rendering ----------
function pagePath(c, M) { c.beginPath(); corners().forEach(([x, y], i) => { const p = apply(M, x, y); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.closePath(); }
function clipPage(c) { pagePath(c, X); c.clip(); }
function selected() { return proj.layers.find((l) => l.id === proj.selectedLayerId); }
function selIndex() { return proj.layers.findIndex((l) => l.id === proj.selectedLayerId); }

function renderPaper() {
  const c = cx.paper; c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = C.stage; c.fillRect(0, 0, cv.paper.width, cv.paper.height);
  c.save(); c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 12 * dpr; c.shadowOffsetY = 2 * dpr;
  c.fillStyle = PAPER; pagePath(c, X); c.fill(); c.restore();
  if (proj.grid) {
    const step = zoomOf(V) * GRID_STEP < 14 ? GRID_STEP * 4 : GRID_STEP;      // keep the grid readable when zoomed out
    c.save(); clipPage(c); c.strokeStyle = C.grid; c.lineWidth = LINE_ROLES.grid * dpr; c.beginPath();
    const L = (x0, y0, x1, y1) => { const p = apply(X, x0, y0), q = apply(X, x1, y1); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); };
    for (let gx = step; gx < PAGE.width; gx += step) L(gx, 0, gx, PAGE.height);
    for (let gy = step; gy < PAGE.height; gy += step) L(0, gy, PAGE.width, gy);
    c.stroke(); c.restore();
  }
  if (ui.edit) { c.strokeStyle = 'rgba(29,42,58,.35)'; c.lineWidth = dpr; pagePath(c, X); c.stroke(); }
}
function renderStack(which) {
  const c = cx[which], i = selIndex();
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv[which].width, cv[which].height);
  const list = which === 'below' ? proj.layers.slice(0, i) : proj.layers.slice(i + 1);
  c.save(); clipPage(c); compositeLayers(c, list, X, scratch); c.restore();
}
// Incremental preview: keep the filtered points in the UI, truncate at replaceFrom, append the delta.
const live = { token: null, cursor: 0, points: [] };
function livePreview() {
  const r = studio.previewSince(live.cursor, live.token);
  if (!r) { live.token = null; live.cursor = 0; live.points = []; return null; }
  if (r.token !== live.token) { live.token = r.token; live.points = []; }
  live.points.length = r.replaceFrom; for (const q of r.points) live.points.push(q); live.cursor = r.count;
  return { tool: r.tool, style: r.style, points: live.points, assisted: r.assisted, family: r.family };
}
function renderSelCache() { renderLayer(selCache.getContext('2d'), selected(), X); }
function drawSel() {
  const l = selected(), c = cx.sel;
  cv.sel.style.opacity = String(l.opacity);
  cv.sel.style.display = l.visible ? '' : 'none';
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.sel.width, cv.sel.height);
  c.save(); clipPage(c); c.drawImage(selCache, 0, 0);
  const a = livePreview();
  if (a) paintStroke(c, a, X);       // eraser preview erases only this layer's copy
  if (shapeDraft) for (const e of shapeDraft.edges) paintStroke(c, { tool: shapeDraft.tool ?? 'pen', points: e, style: shapeDraft.style }, X);
  if(ui.area&&!ui.edit)paintAreaDraft(c);
  c.restore();
  if (shapeDraft && !shapeDraft.ok) { c.save(); c.setLineDash([6 * dpr, 5 * dpr]); c.strokeStyle = '#B3261E'; c.lineWidth = 1.5 * dpr; for (const e of shapeDraft.edges) { c.beginPath(); e.forEach((p, i) => { const q = apply(X, p.x, p.y); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }); c.stroke(); } c.restore(); }
  if (a && a.tool === 'line' && a.assisted) {
    const q = toScreen(a.points[1]); c.fillStyle = FAMILY[a.family] || C.horizon;
    c.beginPath(); c.arc(q.x * dpr, q.y * dpr, 4.5 * dpr, 0, Math.PI * 2); c.fill();
  }
}
// Vanishing points are drawn where they are. When one is outside the view, its marker sits where the
// horizon (or, for VP3, the line from the page centre) meets the view edge, so it never leaves its line.
const FAMILY_NAME = ['VP 1', 'VP 2', 'VP 3'];
let curvedCache = { key: '', lines: [], anchors: [] };
function curved(g) {
  const key = g.mode + ':' + g.width + 'x' + g.height;
  if (curvedCache.key !== key) curvedCache = { key, lines: curvedGuides(g, { density: 5, samples: 72 }), anchors: curvedAnchors(g) };
  return curvedCache;
}
function markerPos(g, i) {
  const p=toScreen(g.vps[i]), inset=Math.min(24,W/4,H/4), xmin=inset,xmax=W-inset,ymin=inset,ymax=H-inset;
  if(p.x>=xmin&&p.x<=xmax&&p.y>=ymin&&p.y<=ymax)return {...p,off:false,to:p};
  const r=i<2?toScreen({x:PAGE.width/2,y:g.horizon}):toScreen({x:PAGE.width/2,y:PAGE.height/2});
  // Use the horizon direction itself: a one-point VP can equal the page's horizon centre.
  const direction=i<2?toScreen({x:PAGE.width/2+PAGE.width,y:g.horizon}):r;
  const dx=i<2?direction.x-r.x:r.x-p.x,dy=i<2?direction.y-r.y:r.y-p.y;
  let lo=-Infinity,hi=Infinity;
  for(const [x,d,a,b] of [[p.x,dx,xmin,xmax],[p.y,dy,ymin,ymax]]){
    if(Math.abs(d)<1e-9){if(x<a||x>b){lo=1;hi=0;break;}}
    else{const t1=(a-x)/d,t2=(b-x)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));}
  }
  if(lo<=hi&&Number.isFinite(lo)&&Number.isFinite(hi)){const t=Math.max(lo,Math.min(hi,0));return {x:p.x+dx*t,y:p.y+dy*t,off:true,to:p};}
  // No visible intersection: show a directional marker, never pretend it is on a visible horizon.
  return {x:Math.max(xmin,Math.min(xmax,p.x)),y:Math.max(ymin,Math.min(ymax,p.y)),off:true,to:p,lineOutside:true};
}
function pill(c, x, y, text, col, align = 'left') {
  c.font = '600 11.5px system-ui, sans-serif';
  const w = c.measureText(text).width + 12, h = 19, left = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  const L = Math.min(W - w - 4, Math.max(4, left)), T = Math.min(H - h - 4, Math.max(4, y - h / 2));
  c.fillStyle = 'rgba(255,255,255,.94)'; c.strokeStyle = col; c.lineWidth = 1;
  c.beginPath(); c.roundRect(L, T, w, h, 9.5); c.fill(); c.stroke();
  c.fillStyle = col; c.textBaseline = 'middle'; c.fillText(text, L + 6, T + h / 2 + .5);
}
function drawMarker(c, m, col, label, selected) {
  if (m.off) {
    const a = Math.atan2(m.to.y - m.y, m.to.x - m.x);
    c.save(); c.translate(m.x, m.y); c.rotate(a); c.fillStyle = col;
    c.beginPath(); c.moveTo(11, 0); c.lineTo(-6, -8); c.lineTo(-2, 0); c.lineTo(-6, 8); c.closePath(); c.fill(); c.restore();
    const right = m.x > W / 2, below = m.y > H / 2;
    pill(c, m.x + (right ? -16 : 16), m.y + (Math.abs(Math.cos(a)) > .5 ? (below ? -18 : 18) : 0), m.lineOutside ? label + ' · off view' : label, col, right ? 'right' : 'left');
    return;
  }
  c.fillStyle = 'rgba(255,255,255,.35)'; c.strokeStyle = col; c.lineWidth = 2;   // see-through: never hides the drawing
  c.beginPath(); c.arc(m.x, m.y, 10, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = col; c.beginPath(); c.arc(m.x, m.y, 3.5, 0, Math.PI * 2); c.fill();
  if (selected) { c.lineWidth = 2.5; c.beginPath(); c.arc(m.x, m.y, 16, 0, Math.PI * 2); c.stroke(); }
  pill(c, m.x + 14, m.y - 20, label, col);
}
function renderGuides() {
  const c = cx.guides, g = proj.geometry;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.guides.width, cv.guides.height);
  if (!(proj.guide || ui.edit)) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const L = (a, b) => { const p = toScreen(a), q = toScreen(b); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); };
  const clipPaper = () => { pagePath(c, V); c.clip(); };
  if (g.mode <= 3) {
    c.save(); if (!ui.edit) clipPaper();
    const lines = guideLines(g, g.mode === 1 ? 16 : 12);
    for (const fam of ['vp1', 'vp2', 'vp3']) {
      const fl = lines.filter((l) => l.family === fam); if (!fl.length) continue;
      const vp = g.vps[+fam.slice(2) - 1];
      c.strokeStyle = FAMILY[fam]; c.globalAlpha = prefs.guideOpacity / 100; c.lineWidth = LINE_ROLES.construction; c.beginPath();
      for (const l of fl) { if (ui.edit) { L(vp, l.points[0]); L(vp, l.points[1]); } else L(l.points[0], l.points[1]); }
      c.stroke(); c.globalAlpha = 1;
    }
    c.restore();
    // Horizon: across the whole view (fainter off the paper), so every vanishing point visibly sits on it.
    const far = (x) => ({ x, y: g.horizon });
    c.strokeStyle = C.horizon; c.lineWidth = LINE_ROLES.horizon; c.setLineDash([7, 5]);
    c.globalAlpha = .45; c.beginPath(); L(far(-12 * PAGE.width), far(13 * PAGE.width)); c.stroke();
    c.save(); clipPaper(); c.globalAlpha = 1; c.beginPath(); L(far(-12 * PAGE.width), far(13 * PAGE.width)); c.stroke(); c.restore();
    c.setLineDash([]); c.globalAlpha = 1;
    if (g.mode === 3) { const m3 = markerPos(g, 2), cen = toScreen({ x: PAGE.width / 2, y: PAGE.height / 2 }); c.strokeStyle = FAMILY.vp3; c.globalAlpha = .35; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(cen.x, cen.y); c.lineTo(m3.x, m3.y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    // Horizon label in the middle of the page, above the line, clear of the VP labels at the sides.
    const hm = toScreen({ x: g.mode === 1 ? PAGE.width * .97 : PAGE.width / 2, y: g.horizon });
    if (hm.x >= 0 && hm.x <= W && hm.y >= 0 && hm.y <= H) pill(c, hm.x, g.mode===1 && W<540 ? (hm.y+32<H ? hm.y+19 : hm.y-46) : hm.y-16, 'Horizon · eye level', C.horizon, g.mode === 1 ? 'right' : 'center');
    g.vps.forEach((v, i) => drawMarker(c, markerPos(g, i), FAMILY['vp' + (i + 1)], FAMILY_NAME[i], ui.edit && i === ui.selectedVP));
    return;
  }
  // 4-point (cylindrical 360°) and 5-point (fisheye 180°): curved guides from the engine, clipped to the paper.
  const { lines, anchors } = curved(g), COL = { x: C.vp1, y: C.vp3, z: C.vp2 };
  c.save(); clipPaper(); c.lineWidth = LINE_ROLES.construction; c.globalAlpha = prefs.guideOpacity / 100;
  for (const fam of ['x', 'y', 'z']) {
    c.strokeStyle = COL[fam]; c.beginPath();
    for (const l of lines) { if (l.family !== fam) continue; l.points.forEach((p, k) => { const q = toScreen(p); k ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }); }
    c.stroke();
  }
  c.globalAlpha = 1; c.strokeStyle = C.horizon; c.lineWidth = LINE_ROLES.horizon; c.setLineDash([7, 5]); c.beginPath();
  if (g.mode === 4) L({ x: 0, y: g.horizon }, { x: PAGE.width, y: g.horizon });
  else { const ctr = toScreen(g.center), r = g.radius * zoomOf(V); c.arc(ctr.x, ctr.y, r, 0, Math.PI * 2); L({ x: g.center.x - g.radius, y: g.center.y }, { x: g.center.x + g.radius, y: g.center.y }); }
  c.stroke(); c.setLineDash([]); c.restore();
  const NAMES = { 'back-left': 'Back', left: 'Left', front: 'Front', right: 'Right', 'back-right': 'Back', top: 'Top', bottom: 'Bottom' };
  const ACOL = { 'back-left': C.vp3, left: C.vp1, front: C.horizon, right: C.vp2, 'back-right': C.vp3, top: C.vp3, bottom: C.vp3 };
  for (const a of anchors) {
    const p = toScreen(a); if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue;
    drawMarker(c, { x: p.x, y: p.y, off: false, to: p }, ACOL[a.id], NAMES[a.id], false);
  }
}
function rebuild() {
  proj = studio.snapshot().project;
  Vr = V; for (const n of names) cv[n].style.transform = '';
  updateFitButton();
  renderPaper(); renderStack('below'); renderSelCache(); drawSel(); renderStack('above'); renderGuides(); syncUI();
}
const queueLive = () => { if (!liveQueued) { liveQueued = true; requestAnimationFrame(() => { liveQueued = false; drawSel(); }); } };

// ---------- UI sync ----------
function syncUI() {
  const tool = selectedTool();
  if(areaLayer&&areaLayer!==studio.selectedId()){areaLayer=null;areaPoints=[];}
  syncArea();
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(!ui.edit && b.dataset.tool === tool));
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(+b.dataset.mode === proj.geometry.mode));
  for (const b of document.querySelectorAll('[data-toggle]')) b.setAttribute('aria-pressed', String(proj[b.dataset.toggle]));
  $('edit').setAttribute('aria-pressed', String(ui.edit)); $('edit').disabled = proj.geometry.mode > 3;
  $('guide-opacity').value = String(prefs.guideOpacity); $('guide-opacity-out').textContent = prefs.guideOpacity + '%';
  $('undo').disabled = !studio.canUndo(); $('redo').disabled = !studio.canRedo();
  $('i-line-use').setAttribute('href', '#i-' + (prefs.shape === 'line' ? 'line' : prefs.shape));
  $('color-chip').style.background = prefs.color;
  view.classList.toggle('edit', ui.edit);
  applyStyle();
  if (ui.sheet === 'layers' && !renaming) renderLayerPanel();
  if (ui.sheet === 'brush') renderBrushPanel();
}
function applyStyle() {
  const t = studio.tool();
  studio.setStyle({ width: prefs.size[t], color: t === 'eraser' ? '#000000' : prefs.color });
  const smooth = (t === 'pencil' || t === 'pen') ? prefs.stab / 100 : 0;
  studio.setSmoothing(smooth, smooth);
}
const hint = (t) => { $('hint').textContent = t; };

// ---------- persistence ----------
function rawProject(engine=studio){
  const snap=engine.snapshot();if(snap.active)throw Error('active-stroke');
  const p=snap.project,raw=JSON.stringify(p);
  // Validate without modifying the live engine or its saved data.
  const probe=createLayerStudio({width:p.width,height:p.height,largeProject:true}),r=probe.load({getItem:k=>k===STORAGE_KEY?raw:null});
  if(!r.ok)throw Error(r.reason);
  return raw;
}
function queueLibrarySave(raw){
  const id=activeRecord.id;
  pendingLibrarySave=pendingLibrarySave.catch(()=>{}).then(async()=>{
    if(activeRecord?.id!==id)throw Error('project-changed');
    activeRecord=await (await library()).save(id,activeRecord.rev,raw);
    return activeRecord;
  });
  return pendingLibrarySave;
}
function capacityHint(){const c=studio.capacity().limiting;return c.kind+' '+c.used.toLocaleString('en-US')+' / '+c.limit.toLocaleString('en-US');}
function scheduleSave() {
  if (ui.storageBlocked || libraryBusy) return;
  if(activeRecord)$('save').textContent='Unsaved changes…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if(activeRecord){
      if(studio.snapshot().active)return scheduleSave();
      let raw;try{raw=rawProject();}catch(e){$('save').textContent='Not saved · '+e.message;return;}
      $('save').textContent='Saving drawing…';
      queueLibrarySave(raw).then(()=>{if(activeRecord?.raw===JSON.stringify(studio.snapshot().project)){const p=studio.snapshot().project,all=p.layers.flatMap(l=>l.strokes),usage=Math.max(raw.length/6000000,all.length/4000,all.reduce((n,s)=>n+s.raw.length+s.points.length,0)/200000);$('save').textContent=usage>=.8?'Saved · '+capacityHint()+'. Export a backup.':'Saved in My drawings';}},e=>{$('save').textContent='Not saved · '+(e.message==='revision-conflict'?'another tab edited this drawing. Export a copy.':e.message);});
      return;
    }
    let r; try { r = studio.save(standaloneStorage); } catch { r = { ok: false, reason: 'storage-unavailable' }; }
    if (r.reason === 'active-stroke') return scheduleSave();
    if(!r.ok&&standaloneStorage.lastError()==='stale'){$('save').textContent='Another tab changed this drawing. Export a project backup before reloading.';return;}
    $('save').textContent = r.ok ? (r.usage >= .8 ? 'Saved · '+capacityHint()+'. Export a backup soon.' : 'Saved on this device') : r.reason === 'size-limit' ? 'Drawing too large to save here. Export a PNG to keep it.' : 'Not saved (' + r.reason + '). Save a project file.';
  }, 500);
}
function changed() { rebuild(); scheduleSave(); }

// ---------- input ----------
// Policy (explicit, user-configurable in Brush > "Draw with finger"):
// - Pen and mouse always draw. A finger draws only when "Draw with finger" is on; otherwise one finger pans.
// - When a stylus is first used, "Draw with finger" is switched off once and the user is told; they can switch it back.
// - While a pen stroke is in progress, every touch is ignored (palm), never cancelling the pen.
// - A second finger cancels an uncommitted *finger* stroke, then pinch/pan/rotate about the fingers' centre.
// - Two-finger tap = undo, three-finger tap = redo: only for a quick tap (all fingers down within 160 ms,
//   up within 300 ms, < 12 px movement) with no cancelled contact and no preceding finger stroke.
const capture = (e) => { try { view.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } };
const touches = new Map();
let gesture = null, tap = null, suppressTouches = false;
function cancelDrag() {
  if (!drag) return;
  if (drag.kind === 'draw') studio.cancel(drag.id);
  if (drag.kind === 'vp' && drag.orig) studio.setVP(drag.index, drag.orig);   // roll back a half-moved point
  if (drag.kind === 'shape') shapeDraft = null;
  drag = null; proj = studio.snapshot().project; renderGuides(); drawSel(); syncUI();
}
const rawPressure = (e, last) => (e.pointerType === 'pen' && Number.isFinite(e.pressure) && e.pressure > 0 ? Math.min(1, e.pressure) : e.pointerType === 'pen' ? last : .5);
function nearestVP(e) {
  const [ex, ey] = localXY(e); let best = -1, bd = HIT;
  proj.geometry.vps.forEach((v, i) => {
    const m = markerPos(proj.geometry, i), d = Math.hypot(ex - m.x, ey - m.y); if (d < bd) { bd = d; best = i; }
  });
  return best;
}
const sheetOverlays = () => !matchMedia('(min-width: 900px)').matches;

// Live view feedback: transform the rendered canvases on the GPU, re-render crisply when motion stops.
function showView() {
  const D = mul(V, inv(Vr)), t = `matrix(${D.a},${D.b},${D.c},${D.d},${D.e},${D.f})`;
  for (const n of names) cv[n].style.transform = t;
  updateFitButton();
}
function settleNow() { clearTimeout(idleTimer); if (V !== Vr) { setX(); rebuild(); } }
function settleSoon() { clearTimeout(idleTimer); idleTimer = setTimeout(settleNow, 140); }
const zoomLimits = () => [fitZoom() * .2, fitZoom() * 24];
// Clamp the scale factor about the focal point, so pan and rotation keep working at the limits.
function clampScale(z0, k) { const [lo, hi] = zoomLimits(); return Math.min(hi, Math.max(lo, z0 * k)) / z0; }
const SNAP_IN = 4 * Math.PI / 180, SNAP_OUT = 7 * Math.PI / 180;
function snapRotation(M, cx, cy, state) {
  const a = angleOf(M), q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2), off = a - q;
  if (state.snapped !== null && Math.abs(a - state.snapped) > Math.PI) state.snapped = null;
  const target = state.snapped !== null && Math.abs(angleOf(mul(about(0, 0, 1, -state.snapped), M))) <= SNAP_OUT ? state.snapped
    : Math.abs(off) <= SNAP_IN ? q : null;
  state.snapped = target;
  if (target === null) return M;
  return mul(about(cx, cy, 1, target - a), M);
}
function startPinch() {
  if (drag && drag.kind === 'draw') { studio.cancel(drag.id); drag = null; drawSel(); }  // never commit phantom ink (tap rules use time + movement)
  else if (drag) cancelDrag();
  const [p, q] = [...touches.values()];
  gesture = { kind: 'pinch', V0: { ...V }, p0: { ...p }, q0: { ...q }, d0: Math.hypot(q.x - p.x, q.y - p.y), snap: { snapped: null } };
  clearTimeout(idleTimer);
}
function updatePinch() {
  const [p, q] = [...touches.values()], { p0, q0, d0 } = gesture;
  const c0 = { x: (p0.x + q0.x) / 2, y: (p0.y + q0.y) / 2 }, c1 = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  const usable = d0 >= 10;                                   // fingers almost on top of each other: pan only
  const k = usable ? clampScale(zoomOf(gesture.V0), Math.hypot(q.x - p.x, q.y - p.y) / d0) : 1;
  const rot = usable ? Math.atan2(q.y - p.y, q.x - p.x) - Math.atan2(q0.y - p0.y, q0.x - p0.x) : 0;
  const M = mul({ a: 1, b: 0, c: 0, d: 1, e: c1.x - c0.x, f: c1.y - c0.y }, mul(about(c0.x, c0.y, k, rot), gesture.V0));
  V = snapRotation(M, c1.x, c1.y, gesture.snap); ui.userView = true; showView();
}
function startPan(pointer, x, y) { gesture = { kind: 'pan', pointer, last: { x, y } }; clearTimeout(idleTimer); }
function panBy(dx, dy) { V = { ...V, e: V.e + dx, f: V.f + dy }; ui.userView = true; showView(); }
function zoomAt(cx, cy, k) { k = clampScale(zoomOf(V), k); V = mul(about(cx, cy, k, 0), V); ui.userView = true; showView(); }
function endGesture() { gesture = null; settleNow(); }
function abortTouches() { if (gesture && gesture.kind === 'pinch') gesture = null; if (touches.size) suppressTouches = true; if (tap) tap.eligible = false; settleNow(); }
function resetView() { if (drag) cancelDrag(); if (ui.edit) setEdit(false); ui.userView = false; computeView(); rebuild(); hint('View fitted to the page.'); }
const penDrawing = () => drag && drag.pointerType === 'pen';

view.addEventListener('pointerdown', (e) => {
  if(libraryBusy)return;
  if (e.pointerType === 'pen' && !prefs.penPolicySet) {
    prefs.penPolicySet = true; prefs.fingerDraw = false; writePrefs();
    hint('Stylus detected: the pen draws, one finger moves the page. Change it in Brush.');
  }
  if (e.pointerType === 'touch') {
    const [x, y] = localXY(e); touches.set(e.pointerId, { x, y, x0: x, y0: y });
    capture(e)
    if (suppressTouches || penDrawing()) return;            // palm on screen while the pen draws
    const now = performance.now();
    if (touches.size === 1) tap = { start: now, max: 1, moved: 0, eligible: true };
    else if (tap) { tap.max = Math.max(tap.max, touches.size); if (now - tap.start > 160 || tap.moved > 12) tap.eligible = false; }
    if (touches.size >= 2) { if (ui.sheet && sheetOverlays()) openSheet(null); startPinch(); return; }
    if (!prefs.fingerDraw && !ui.edit) { if (ui.sheet && sheetOverlays()) { openSheet(null); return; } startPan(e.pointerId, x, y); return; }
  }
  if (gesture) return;
  if (e.pointerType === 'mouse' && (e.button === 1 || (e.button === 0 && ui.spaceDown))) {
    e.preventDefault(); const [x, y] = localXY(e); capture(e); startPan(e.pointerId, x, y); return;
  }
  if (drag || (e.button !== undefined && e.button > 0)) return;
  if (ui.sheet && sheetOverlays()) { openSheet(null); return; }      // first tap closes the panel, like Procreate
  settleNow();                                                         // never draw over a stale, transformed buffer
  if (ui.edit) {
    const i = nearestVP(e); if (i < 0) return;
    ui.selectedVP = i; drag = { id: e.pointerId, kind: 'vp', index: i, orig: { ...proj.geometry.vps[i] }, start: toDoc(e), pointerType: e.pointerType };
    capture(e); renderGuides(); return;
  }
  const p = toDoc(e); if (!onPage(p)) return;
  const l = selected();
  if (!l.visible || l.locked) { hint(l.locked ? 'This layer is locked. Unlock it in Layers to draw.' : 'This layer is hidden. Show it in Layers to draw.'); return; }
  const tool = selectedTool();
  if(tool==='area'){
    drag={id:e.pointerId,kind:'area',start:p,pointerType:e.pointerType};capture(e);return;
  }
  if(tool === 'sketch'){
    drag = { id:e.pointerId, kind:'shape', sketch:true, start:p, artPressure:rawPressure(e,.5), pointerType:e.pointerType, layerId:studio.selectedId(), geometryRevision:studio.geometryRevision(), family:null, style:{width:prefs.size.sketch,color:prefs.color} };
    capture(e); updateShape(p); return;
  }
  if (tool === 'line' && (prefs.shape !== 'line' || (prefs.snapAngle && !proj.assist))) {
    drag = { id: e.pointerId, kind: 'shape', start: p, pointerType: e.pointerType }; capture(e);
    updateShape(p); return;
  }
  applyStyle();
  studio.setPressureCurve(e.pointerType === 'pen' && tool === 'pencil' ? prefs.curve : IDENTITY);   // no fake pressure for mouse/finger
  const pr = rawPressure(e, .5);
  if (!studio.begin(e.pointerId, { ...p, pressure: pr }, { cssPerDoc: zoomOf(V), timeMs: e.timeStamp })) { hint('Stroke not added. Capacity: '+capacityHint()+'. Check the selected layer or export a backup.'); return; }
  drag = { id: e.pointerId, kind: 'draw', pointerType: e.pointerType, lastPressure: pr, last: p, acceptedPressure: pr }; capture(e); queueLive(); syncUI();
});
view.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) {
    const [x, y] = localXY(e), t = touches.get(e.pointerId);
    touches.set(e.pointerId, { ...t, x, y });
    if (tap) tap.moved = Math.max(tap.moved, Math.hypot(x - t.x0, y - t.y0));
    if (suppressTouches || (penDrawing() && !(drag && drag.id === e.pointerId))) return;
    if (gesture && gesture.kind === 'pinch') { if (touches.size >= 2) updatePinch(); return; }
  }
  if (gesture && gesture.kind === 'pan' && gesture.pointer === e.pointerId) {
    const [x, y] = localXY(e); panBy(x - gesture.last.x, y - gesture.last.y); gesture.last = { x, y }; return;
  }
  if (gesture || !drag || e.pointerId !== drag.id) return;
  if(drag.kind==='area')return;
  if (drag.kind === 'vp') { const p = toDoc(e); const target = { x: drag.orig.x + p.x - drag.start.x, y: drag.orig.y + p.y - drag.start.y }; if (studio.setVP(drag.index, target)) { proj = studio.snapshot().project; renderGuides(); } return; }
  if (drag.kind === 'shape') {
    if(drag.sketch&&e.pointerType==='pen')drag.artPressure += .25*(rawPressure(e,drag.artPressure)-drag.artPressure);
    updateShape(toDoc(e)); return;
  }
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  const minD = 1.25 / zoomOf(V);                       // document units for ~1.25 CSS px on screen
  for (const ev of (evs.length ? evs : [e])) {
    const pr = rawPressure(ev, drag.lastPressure); drag.lastPressure = pr;
    const q = clampPage(toDoc(ev));
    if (drag.last && Math.hypot(q.x - drag.last.x, q.y - drag.last.y) < minD && Math.abs(pr - drag.acceptedPressure) < .035) continue; // keep meaningful pressure changes
    drag.last = q; drag.acceptedPressure = pr;
    studio.sample(drag.id, { ...q, pressure: pr }, { timeMs: ev.timeStamp });
  }
  queueLive();
});
function touchUp(e, cancelled) {
  if (!touches.has(e.pointerId)) return false;
  touches.delete(e.pointerId);
  if (cancelled && tap) tap.eligible = false;                // a cancelled contact latches for the whole gesture
  if (suppressTouches) { if (!touches.size) suppressTouches = false; return !(drag && drag.id === e.pointerId); }
  if (penDrawing() && !(drag && drag.id === e.pointerId)) return true;
  if (gesture && gesture.kind === 'pinch') {
    if (touches.size >= 2) { startPinch(); return true; }    // re-baseline with the remaining pair
    if (touches.size === 0) {
      const t = tap; tap = null; endGesture();
      const quick = t && t.eligible && !cancelled && performance.now() - t.start < 300 && t.moved < 12;
      if (quick && t.max === 2 && studio.undo()) { changed(); hint('Undo (two-finger tap).'); }
      else if (quick && t.max === 3 && studio.redo()) { changed(); hint('Redo (three-finger tap).'); }
    }
    return true;                                              // the remaining finger never starts drawing
  }
  if (!touches.size) tap = null;
  if (gesture && gesture.kind === 'pan' && gesture.pointer === e.pointerId) { endGesture(); return true; }
  return false;
}
function finish(e) {
  if (touchUp(e, false)) return;
  if (gesture && gesture.kind === 'pan' && gesture.pointer === e.pointerId) { endGesture(); return; }
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  if(d.sketch)updateShape(toDoc(e));
  drag = null;
  if(d.kind==='area'){
    const p=toDoc(e);
    if(onPage(p)&&Math.hypot(p.x-d.start.x,p.y-d.start.y)*zoomOf(V)<12)addAreaPoint(p);
    return;
  }
  if (d.kind === 'vp') { proj = studio.snapshot().project; computeView(); changed(); return; }
  if (d.kind === 'shape') { commitShapeDraft(); return; }
  const ok = studio.end(d.id, { ...clampPage(toDoc(e)), pressure: rawPressure(e, d.lastPressure) }, { timeMs: e.timeStamp });
  if (!ok) { drawSel(); syncUI(); if(studio.lastCommitError()==='size-limit') hint('Stroke not added. Capacity: '+capacityHint()+'. Export a project backup.'); return; }
  // Incremental: only the new stroke is painted into the selected layer cache.
  proj = studio.snapshot().project;
  paintStroke(selCache.getContext('2d'), selected().strokes.at(-1), X);
  drawSel(); syncUI(); scheduleSave();
}
function cancelled(e) {
  if (touchUp(e, true)) return;
  if (gesture && gesture.pointer === e.pointerId) { endGesture(); return; }
  if (drag && e.pointerId === drag.id) cancelDrag();
}
view.addEventListener('pointerup', finish);
view.addEventListener('pointercancel', cancelled);
view.addEventListener('lostpointercapture', (e) => { if ((touches.has(e.pointerId) && !(drag && drag.id !== e.pointerId && penDrawing())) || (drag && e.pointerId === drag.id) || (gesture && gesture.pointer === e.pointerId)) cancelled(e); });
window.addEventListener('blur', () => { if (drag) cancelDrag(); if (gesture) endGesture(); abortTouches(); });

// Trackpad and mouse: pinch (ctrl+wheel) zooms at the cursor, scroll pans. Space + drag or middle button pans.
view.addEventListener('wheel', (e) => {
  e.preventDefault(); if (drag) return;
  const [x, y] = localXY(e), unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
  if (e.ctrlKey || e.metaKey) zoomAt(x, y, Math.exp(-e.deltaY * unit * .0022));
  else panBy(-(e.shiftKey ? e.deltaY : e.deltaX) * unit, -(e.shiftKey ? 0 : e.deltaY) * unit);
  settleSoon();
}, { passive: false });
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === view) { ui.spaceDown = true; e.preventDefault(); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') ui.spaceDown = false; });
view.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || drag) return;    // never change the view under an active stroke
  if(ui.area&&!ui.edit&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)){
    e.preventDefault();e.stopPropagation();
    areaCursor??={x:PAGE.width/2,y:PAGE.height/2};
    const step=e.shiftKey?55:12;
    if(e.key===' ')addAreaPoint(areaCursor);
    else{const d={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];areaCursor=clampPage({x:areaCursor.x+d[0],y:areaCursor.y+d[1]});queueLive();}
    return;
  }
  if(ui.area&&!ui.edit&&e.key==='Enter'){e.preventDefault();commitArea();return;}
  if(ui.area&&!ui.edit&&e.key==='Escape'&&areaPoints.length){e.preventDefault();clearArea();return;}
  const zk = { '+': 1.25, '=': 1.25, '-': .8, '_': .8 }[e.key];
  if (zk) { e.preventDefault(); zoomAt(W / 2, H / 2, zk); settleSoon(); return; }
  if (e.key === '0') { e.preventDefault(); resetView(); return; }
  if (e.key === 'Escape' && ui.edit) { e.preventDefault(); setEdit(false); return; }
  if (e.key === '[' || e.key === ']') { e.preventDefault(); V = mul(about(W / 2, H / 2, 1, (e.key === ']' ? 15 : -15) * Math.PI / 180), V); ui.userView = true; showView(); settleSoon(); return; }
  if (!ui.edit) return;
  const g = proj.geometry;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ui.selectedVP = (ui.selectedVP + 1) % g.vps.length; renderGuides(); hint('Point ' + (ui.selectedVP + 1) + ' selected. Arrow keys move it.'); return; }
  const st = e.shiftKey ? 100 : 10, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (!d) return; e.preventDefault();
  const v = g.vps[ui.selectedVP];
  if (studio.setVP(ui.selectedVP, { x: v.x + d[0], y: v.y + d[1] })) { proj = studio.snapshot().project; computeView(); changed(); }
});
function updateFitButton() {
  const b = $('fit'); if (!b) return;
  const z = Math.round(zoomOf(V) / fitZoom() * 100), deg = Math.round(angleOf(V) * 180 / Math.PI);
  b.hidden = !ui.userView && !ui.edit;
  $('edit-done').hidden = !ui.edit;
  const action = ui.edit ? (ui.editOverview ? 'Fit page' : 'All points') : 'Fit page to screen';
  b.setAttribute('aria-label', action);
  $('fit-label').textContent = ui.edit ? action : z + '%' + (deg ? ' · ' + deg + '°' : '');
}

// ---------- precision shapes (ChatGPT studio-precision.mjs + atomic commitShape) ----------
// Shapes commit as one undo step through the engine. Corners are separate edges so the pen never rounds them.
function paintAreaDraft(c){
 if(!areaPoints.length&&!areaCursor)return;
 const pts=areaPoints.map(p=>apply(X,p.x,p.y)),okay=validArea(areaPoints,PAGE.width,PAGE.height);
 c.save();c.setLineDash([5*dpr,4*dpr]);c.strokeStyle=okay?'#2F6F8F':'#956233';c.lineWidth=1.5*dpr;
 c.beginPath();pts.forEach(({x,y},i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(pts.length>=3)c.closePath();
 if(okay&&!repeatMode){c.fillStyle=prefs.color;c.globalAlpha=.22;c.fill();c.globalAlpha=1;}
 c.stroke();c.setLineDash([]);
 const windows=repeatPolygons();if(windows){c.fillStyle=prefs.color;c.globalAlpha=.65;for(const polygon of windows){c.beginPath();polygon.forEach((p,i)=>{const q=apply(X,p.x,p.y);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y);});c.closePath();c.fill();}c.globalAlpha=1;}
 c.fillStyle='#2F6F8F';
 if(areaCursor){const q=apply(X,areaCursor.x,areaCursor.y);c.beginPath();c.moveTo(q.x-8*dpr,q.y);c.lineTo(q.x+8*dpr,q.y);c.moveTo(q.x,q.y-8*dpr);c.lineTo(q.x,q.y+8*dpr);c.stroke();}
 for(const {x,y} of pts){c.beginPath();c.arc(x,y,3*dpr,0,Math.PI*2);c.fill();}
 c.restore();
}
function syncArea(){
 $('area-controls').hidden=!ui.area||bucketMode||ui.edit||!!ui.sheet;
 $('area-apply').textContent=repeatMode?'Repeat':'Fill';
 $('area-apply').disabled=ui.storageBlocked||!(repeatMode?repeatPolygons():validArea(areaPoints,PAGE.width,PAGE.height))||selected().locked||!selected().visible;
 $('area-back').disabled=!areaPoints.length;
 $('area-cancel').disabled=!areaPoints.length;
}
function clearArea(){areaPoints=[];areaLayer=null;areaCursor=null;syncArea();queueLive();}
function addAreaPoint(p){
 if(bucketMode){applyBucket(p);return;}
 // Explicit Apply prevents accidental closure of tiny polygons.
 if(repeatMode&&areaPoints.length>=4){hint('Four corners selected. Repeat or remove the last point.');return;}
 if(areaPoints.length>=AREA_LIMIT){hint('64 corners maximum. Fill or remove the last corner.');return;}
 if(areaPoints.some(q=>Math.hypot(p.x-q.x,p.y-q.y)*zoomOf(V)<.5))return;
 areaLayer=studio.selectedId();areaPoints.push({x:p.x,y:p.y});syncArea();queueLive();
 if(repeatMode){hint(areaPoints.length<4?'Select the next facade corner ('+areaPoints.length+'/4).':$('area-apply').disabled?'Use a larger convex face or fewer objects.':'Preview ready. Tap Repeat.');}
 else if(areaPoints.length>2&&$('area-apply').disabled)hint('Use at least three corners without crossing the boundary.');
 else hint(HINTS.area);
}
function commitArea(){
 if(drag||libraryBusy||ui.storageBlocked||$('area-apply').disabled)return;
 const windows=repeatMode?repeatPolygons():null;
 const res=studio.commitShape({kind:repeatMode?'facade-array':'area',tool:'fill',geometryRevision:studio.geometryRevision(),layerId:areaLayer,edges:repeatMode?windows:[areaPoints],style:{width:1,color:prefs.color}});
 if(!res.ok){hint((repeatMode?'Repeat':'Fill')+' not added · '+res.reason);return;}
 clearArea();changed();hint(repeatMode?windows.length+' objects added. One undo removes the array.':'Area filled. One undo removes the color.');
}
$('area-apply').onclick=commitArea;
function applyBucket(p){
 if(drag||libraryBusy||ui.storageBlocked||selected().locked||!selected().visible)return;
 const doc=renderDocument(studio.snapshot().project,1,PAGE),ctx=doc.getContext('2d');
 let r;try{r=bucketPolygon(ctx.getImageData(0,0,doc.width,doc.height).data,doc.width,doc.height,Math.floor(p.x),Math.floor(p.y),Number($('bucket-tolerance').value));}finally{doc.width=doc.height=1;}
 if(!r.ok){hint('Bucket: '+({'open-region':'Close the outline first.','region-has-holes':'This region has holes. Use Fill Area.','complex-region':'Outline too complex for this preview. Use Fill Area.','tiny-region':'Region too small.'}[r.reason]||r.reason));return;}
 const res=studio.commitShape({kind:'area',tool:'fill',geometryRevision:studio.geometryRevision(),layerId:studio.selectedId(),edges:[r.points],style:{width:1,color:prefs.color}});
 if(!res.ok){hint('Bucket not added · '+res.reason);return;}changed();hint('Region filled. One undo removes it.');
}
$('bucket-start').onclick=()=>{if(drag||gesture||touches.size||libraryBusy||ui.storageBlocked)return;if(ui.edit)setEdit(false);clearArea();repeatMode=false;bucketMode=true;ui.area=true;ui.sketch=false;studio.setTool('pencil');openSheet(null);syncUI();view.focus();hint('Tap inside a closed, simple color region.');};
$('repeat-preset').addEventListener('change',()=>{const presets={window:[6,8,18],door:[3,1,8],column:[5,1,8],tile:[8,8,5],baluster:[8,1,5]};const p=presets[$('repeat-preset').value];if(!p)return;['repeat-columns','repeat-rows','repeat-gap'].forEach((id,i)=>$(id).value=p[i]);syncArea();queueLive();});
$('repeat-start').onclick=()=>{if(drag||gesture||touches.size||libraryBusy||ui.storageBlocked)return;if(ui.edit)setEdit(false);if($('repeat-preset').value==='custom'){const last=selected().strokes.filter(s=>s.tool==='fill').at(-1);customMotif=normalizeMotif(last?.points);if(!customMotif){hint('Draw a filled shape on this layer first.');return;}}else customMotif=null;clearArea();bucketMode=false;repeatMode=true;ui.area=true;ui.sketch=false;studio.setTool('pencil');openSheet(null);syncUI();view.focus();hint('Tap four facade corners in order, starting at top left.');};
for(const id of ['repeat-columns','repeat-rows','repeat-gap','repeat-preset'])$(id).addEventListener('input',()=>{syncArea();queueLive();});
$('area-cancel').onclick=clearArea;
$('area-back').onclick=()=>{areaPoints.pop();if(!areaPoints.length)areaLayer=null;syncArea();queueLive();};
let shapeDraft = null;
const SHAPE_HINTS = {
  line: 'Ruler: drag. Angle snap 15° is on (Brush).', rect: 'Rectangle: drag corner to corner.', ellipse: 'Ellipse: drag across its bounds.',
  circle: 'Circle: drag from the centre outwards.', box: 'Box: drag from the front bottom corner — up for height, sideways for width.',
};
function boxEdges(a, b) {
  const g = proj.geometry; if (g.mode > 3) return null;
  const depthF = prefs.boxDepth / 100, w = (f) => { f = Math.min(.66, Math.max(.01, f)); return f / (1 - f); };
  const anchor = { x: a.x, y: Math.max(a.y, b.y) }, h = Math.abs(b.y - a.y);
  let x, y, z;
  if (g.mode === 1) {
    anchor.x = Math.min(a.x, b.x);
    x = Math.max(.002, Math.abs(b.x - a.x) / g.width); y = Math.max(.002, h / g.height); z = w(depthF);
  } else {
    y = g.mode === 2 ? Math.max(.002, h / g.height) : w(h / Math.max(1, Math.abs(g.vps[2].y - anchor.y)));
    const [v1, v2] = g.vps, dx = b.x - a.x;
    const toward = (vp) => w(Math.abs(dx) / Math.max(1, Math.abs(vp.x - anchor.x)));
    if ((dx >= 0) === (v2.x >= anchor.x)) { z = toward(v2); x = w(depthF); } else { x = toward(v1); z = w(depthF); }
  }
  if (![x, y, z].every((v) => v > 0 && v <= 2)) return null;
  const box = perspectiveBox(g, anchor, { x, y, z });
  return box ? box.edges.map((e) => e.points) : null;
}
function shapeEdges(a, b) {
  switch (prefs.shape) {
    case 'line': { const r = rulerLine(a, b, { angleStepDeg: 15 }); return r ? [r.points] : null; }
    case 'rect': { const pts = rectangle({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, Math.abs(b.x - a.x), Math.abs(b.y - a.y)); return pts.length ? [0, 1, 2, 3].map((i) => [pts[i], pts[i + 1]]) : null; }
    case 'ellipse': { const pts = ellipse({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 144); return pts.length ? [pts] : null; }
    case 'circle': { const pts = circle(a, Math.hypot(b.x - a.x, b.y - a.y), 144); return pts.length ? [pts] : null; }
    case 'box': return boxEdges(a, b);
  }
  return null;
}
function updateShape(p) {
  const a = drag.start;
  if(drag.sketch){
    const result = constrainLine(proj.geometry,a,clampPage(p),{assist:proj.assist,lockedFamily:drag.family});
    if(Math.hypot(p.x-a.x,p.y-a.y)*zoomOf(V)>=10)drag.family=result.family;
    const end = clampPage(result.end);
    const pts = Math.hypot(end.x-a.x,end.y-a.y)*zoomOf(V)>=2 ? graphiteSegment(a,end,drag.artPressure) : [];
    shapeDraft={edges:pts.length?[pts]:[],ok:true,tool:'pencil',style:drag.style,layerId:drag.layerId,geometryRevision:drag.geometryRevision};
    queueLive(); return;
  }
  const edges = shapeEdges(a, p) || [];
  const ok = edges.length > 0 && edges.every((e) => e.every(onPage));
  shapeDraft = { edges, ok, style: { width: prefs.size.line, color: prefs.color } };
  const m = measureLine(a, p);
  hint(!edges.length ? 'Drag further to make the shape.' : !ok ? 'Part of the shape is off the page. It will not be drawn.' :
    prefs.shape === 'line' ? `Length ${Math.round(edges[0][0] && measureLine(edges[0][0], edges[0][1]).documentLength)} · ${Math.round(measureLine(edges[0][0], edges[0][1]).angleDeg)}°` : SHAPE_HINTS[prefs.shape] + (m ? ` (${Math.round(m.documentLength)})` : ''));
  queueLive();
}
function commitShapeDraft() {
  const d = shapeDraft; shapeDraft = null;
  if (!d || !d.edges.length) { drawSel(); return; }
  if (!d.ok) { drawSel(); hint('Nothing drawn: the shape went off the page.'); return; }
  if(d.tool === 'pencil'){
    const r=studio.commitShape({kind:'ruler',tool:'pencil',layerId:d.layerId,edges:d.edges,style:d.style,geometryRevision:d.geometryRevision});
    if(r.ok){changed();hint(HINTS.sketch);}else{drawSel();hint('Sketch line not added ('+r.reason+').');}
    return;
  }
  const kind = { line: 'ruler', rect: 'rectangle', ellipse: 'ellipse', circle: 'circle', box: 'cuboid' }[prefs.shape];
  const r = studio.commitShape({ kind, layerId: studio.selectedId(), edges: d.edges, style: d.style, geometryRevision: studio.geometryRevision(), tool: 'pen' });
  if (!r.ok) { drawSel(); hint(r.reason === 'size-limit' ? 'This drawing is full for the preview. Export a PNG to keep it, then continue on a new drawing.' : 'Shape not drawn (' + r.reason + ').'); return; }
  changed(); hint(prefs.shape === 'box' ? 'Box drawn as 12 edges. One undo removes it.' : 'Shape drawn. One undo removes it.');
}

// ---------- sheets ----------
function openSheet(name) {
  if(ui.sheet==='file')closeGallery();
  if (ui.sheet === name) name = null;
  ui.sheet = name; renaming = null;
  for (const s of document.querySelectorAll('.sheet')) s.hidden = s.id !== 'sheet-' + name;
  for (const b of document.querySelectorAll('[data-sheet]')) b.setAttribute('aria-expanded', String(b.dataset.sheet === name));
  if (name === 'layers') renderLayerPanel();
  if (name === 'color') renderColorPanel();
  if (name === 'brush') renderBrushPanel();
  syncArea();
}
for (const b of document.querySelectorAll('[data-sheet]')) b.addEventListener('click', () => openSheet(b.dataset.sheet));
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => openSheet(null));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.sheet && !renaming) { openSheet(null); view.focus(); } });

// ---------- layers panel ----------
const icon = (id) => `<svg class="i"><use href="#i-${id}"/></svg>`;
let renaming = null;
function renderLayerPanel() {
  const list = $('layer-list'), sel = selected();
  $('layer-count').textContent = proj.layers.length + ' / 12';
  list.innerHTML = '';
  for (const l of [...proj.layers].reverse()) {           // top of the stack first, as in every professional app
    const li = document.createElement('li'); li.dataset.id = l.id; if (l.id === sel.id) li.className = 'on';
    const vis = document.createElement('button'); vis.className = 'vis'; vis.innerHTML = icon('eye');
    vis.setAttribute('aria-pressed', String(l.visible)); vis.setAttribute('aria-label', (l.visible ? 'Hide ' : 'Show ') + l.name);
    vis.onclick = () => { if (studio.updateLayer(l.id, { visible: !l.visible })) changed(); };
    let name;
    if (renaming === l.id) {
      name = document.createElement('input'); name.className = 'hex'; name.style.cssText = 'flex:1;text-transform:none;font:inherit;min-width:0';
      name.value = l.name; name.maxLength = 64; name.setAttribute('aria-label', 'Layer name');
      const commit = (ok) => { if (renaming !== l.id) return; renaming = null; if (ok && name.value.trim()) studio.updateLayer(l.id, { name: name.value }); changed(); };
      name.onkeydown = (e) => { if (e.key === 'Enter') commit(true); if (e.key === 'Escape') { e.stopPropagation(); commit(false); } };
      name.onblur = () => commit(true);
      setTimeout(() => { name.focus(); name.select(); });
    } else {
      name = document.createElement('button'); name.className = 'name';
      name.setAttribute('aria-pressed', String(l.id === sel.id)); name.textContent = l.name;
      const meta = []; if (l.opacity < 1) meta.push(Math.round(l.opacity * 100) + '%'); if (!l.strokes.length) meta.push('empty');
      if (meta.length) { const sm = document.createElement('small'); sm.textContent = meta.join(' · '); name.append(sm); }
      name.onclick = () => { if (studio.selectLayer(l.id)) changed(); };
    }
    const lock = document.createElement('button'); lock.className = 'lock'; lock.innerHTML = icon('lock');
    lock.setAttribute('aria-pressed', String(l.locked)); lock.setAttribute('aria-label', (l.locked ? 'Unlock ' : 'Lock ') + l.name);
    lock.onclick = () => { if (studio.updateLayer(l.id, { locked: !l.locked })) changed(); };
    li.append(vis, name, lock); list.append(li);
  }
  const i = selIndex();
  $('layer-opacity').value = Math.round(sel.opacity * 100); $('layer-opacity-out').textContent = Math.round(sel.opacity * 100) + '%';
  $('layer-up').disabled = i >= proj.layers.length - 1; $('layer-down').disabled = i <= 0;
  $('layer-delete').disabled = proj.layers.length === 1 || sel.locked;
  $('layer-add').disabled = proj.layers.length >= 12;
}
$('layer-add').onclick = () => {
  const id = studio.addLayer('Layer ' + studio.snapshot().project.nextLayerId);
  if (id) { changed(); hint('New layer added above the selected one.'); } else hint('Layer limit reached (12).');
};
$('layer-opacity').oninput = (e) => { cv.sel.style.opacity = String(e.target.value / 100); $('layer-opacity-out').textContent = e.target.value + '%'; };
$('layer-opacity').onchange = (e) => { if (studio.updateLayer(proj.selectedLayerId, { opacity: +e.target.value / 100 })) changed(); };
$('layer-up').onclick = () => { if (studio.moveLayer(proj.selectedLayerId, selIndex() + 1)) changed(); };
$('layer-down').onclick = () => { if (studio.moveLayer(proj.selectedLayerId, selIndex() - 1)) changed(); };
$('layer-rename').onclick = () => { renaming = proj.selectedLayerId; renderLayerPanel(); };
$('layer-delete').onclick = () => {
  const l = selected();
  if (studio.deleteLayer(l.id)) { changed(); hint('Deleted "' + l.name + '". Undo brings it back.'); }
};

// ---------- colour ----------
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
function rgb2hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
function hsv2rgb(h, s, v) { const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)]; }
let hsv = rgb2hsv(...hex2rgb(prefs.color));
function setColor(hex, keepHue) {
  prefs.color = hex.toUpperCase();
  const h = rgb2hsv(...hex2rgb(prefs.color)); if (keepHue !== undefined && h[1] === 0) h[0] = keepHue; hsv = h;
  prefs.recent = [prefs.color, ...prefs.recent.filter((c) => c !== prefs.color)].slice(0, 8);
  writePrefs();
  if (studio.tool() === 'eraser') studio.setTool('pencil');
  syncUI(); if(ui.area)queueLive();if (ui.sheet === 'color') renderColorPanel();
}
function previewColor() { prefs.color = rgb2hex(...hsv2rgb(...hsv)); $('hex').value = prefs.color; $('color-now').style.background = prefs.color; $('color-chip').style.background = prefs.color; drawSV(); }
function swatch(hex, label) {
  const b = document.createElement('button'); b.className = 'sw'; b.style.background = hex; b.title = label + ' ' + hex;
  b.setAttribute('aria-label', label + ', ' + hex); b.setAttribute('aria-pressed', String(hex.toUpperCase() === prefs.color));
  b.onclick = () => setColor(hex); return b;
}
function drawSV() {
  const c = $('sv'), r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); if (!r.width) return;
  c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
  const g = c.getContext('2d'), w = c.width, h = c.height;
  g.fillStyle = rgb2hex(...hsv2rgb(hsv[0], 1, 1)); g.fillRect(0, 0, w, h);
  let gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const x = hsv[1] * w, y = (1 - hsv[2]) * h;
  g.lineWidth = 2 * d; g.strokeStyle = hsv[2] > .55 && hsv[1] < .6 ? '#000' : '#fff'; g.beginPath(); g.arc(x, y, 8 * d, 0, Math.PI * 2); g.stroke();
}
function renderColorPanel() {
  drawSV();
  $('hue').value = Math.round(hsv[0]); $('hue-out').textContent = Math.round(hsv[0]) + '°';
  $('hex').value = prefs.color; $('color-now').style.background = prefs.color;
  const pal = $('palettes'); pal.innerHTML = '';
  for (const [title, cols] of PALETTES) {
    const t = document.createElement('div'); t.className = 'palname'; t.textContent = title;
    const g = document.createElement('div'); g.className = 'palette'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', title);
    for (const [hex, label] of cols) g.append(swatch(hex, label));
    pal.append(t, g);
  }
  const rc = $('recent'); rc.innerHTML = '';
  for (const c of prefs.recent) rc.append(swatch(c, 'Recent'));
  if (!prefs.recent.length) rc.innerHTML = '<span class="muted">Colours you use appear here.</span>';
}
{
  const sv = $('sv'); let on = false;
  const pick = (e) => { const r = sv.getBoundingClientRect(); hsv[1] = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); hsv[2] = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); previewColor(); };
  sv.addEventListener('pointerdown', (e) => { on = true; sv.setPointerCapture(e.pointerId); pick(e); });
  sv.addEventListener('pointermove', (e) => { if (on) pick(e); });
  sv.addEventListener('pointerup', () => { if (!on) return; on = false; setColor(prefs.color, hsv[0]); });
  sv.addEventListener('pointercancel', () => { on = false; });
  $('hue').oninput = (e) => { hsv[0] = +e.target.value; $('hue-out').textContent = e.target.value + '°'; previewColor(); };
  $('hue').onchange = (e) => setColor(prefs.color, +e.target.value);
  $('hex').onchange = (e) => { let v = e.target.value.trim(); if (!v.startsWith('#')) v = '#' + v; if (/^#[0-9a-fA-F]{6}$/.test(v)) setColor(v); else { e.target.value = prefs.color; hint('Use six hex digits, for example #2E3238.'); } };
}

// ---------- brush ----------
function renderBrushPanel() {
  const t = selectedTool();
  $('brush-title').textContent = t === 'line' ? 'Ruler and shapes' : TOOL_NAMES[t];
  $('size').max=t==='soft'?200:60; $('size').disabled=t==='area'||t.startsWith('gradient-');$('size').value = prefs.size[t]??1; $('size-out').textContent = $('size').disabled?'—':prefs.size[t];
  for(const b of document.querySelectorAll('[data-art-tool]'))b.setAttribute('aria-pressed',String(b.dataset.artTool===t));
  $('stab').value = prefs.stab; $('stab-out').textContent = prefs.stab + '%';
  $('f-stab').style.display = t === 'pencil' || t === 'pen' ? '' : 'none';
  $('f-curve').hidden = t !== 'pencil';
  $('f-shapes').hidden = t !== 'line';
  for (const b of document.querySelectorAll('[data-shape]')) {
    b.setAttribute('aria-pressed', String(b.dataset.shape === prefs.shape));
    b.disabled = b.dataset.shape === 'box' && proj.geometry.mode > 3;
  }
  $('snap-angle').setAttribute('aria-pressed', String(prefs.snapAngle));
  $('f-depth').hidden = prefs.shape !== 'box' || t !== 'line';
  $('depth').value = prefs.boxDepth; $('depth-out').textContent = prefs.boxDepth + '%';
  $('finger-draw').setAttribute('aria-pressed', String(prefs.fingerDraw));
  for (const b of document.querySelectorAll('[data-curve]')) b.setAttribute('aria-pressed', String(JSON.stringify(CURVES[b.dataset.curve]) === JSON.stringify(prefs.curve)));
  $('brush-note').textContent = {
    pencil: 'Graphite with paper grain. With a stylus, the curve sets how pressure becomes width and darkness. Mouse and finger draw at even pressure.',
    soft:'Feathered round brush. Use layer opacity for intensity. This first version uses a fixed falloff, not pressure-driven width.',
    'gradient-linear':'Color to transparent across the page, along your drag direction.',
    'gradient-radial':'Color to transparent from the center outwards.',
    area: 'Fill a polygon in the selected colour. Use layer opacity for a lighter wash.',
    sketch: 'Straight centreline, graphite grain and soft ends. The Width slider sets the overall line weight.',
    pen: 'Technical pen: one even line weight, like a fineliner. Pressure is ignored on purpose.',
    line: prefs.shape === 'line' ? 'Straight line. Assist follows the perspective; with Assist off, angle snap locks to 15° steps.' : 'Each shape is one undo step. Corners stay sharp.',
    eraser: 'Erases only the selected layer.',
  }[t];
  drawBrushPreview(); drawCurve();
}
function drawBrushPreview() {
  const c = $('brush-preview'), r = c.getBoundingClientRect(), d = dpr; if (!r.width) return;
  c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
  const g = c.getContext('2d'), t = selectedTool();
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
  // Preview at the true on-page scale, so the size you see is the size you draw. Pencil shows a stylus pressure ramp.
  const s = X.s, w = c.width / s, h = c.height / s, pts = [];
  for (let i = 0; i <= 48; i++) { const u = i / 48; pts.push({ x: w * (.06 + .88 * u), y: h * (.5 + .3 * Math.sin(u * Math.PI * 2)), pressure: t === 'pencil' ? mapPressure(Math.sin(u * Math.PI), prefs.curve) : .5 }); }
  if(t==='area'){g.fillStyle=prefs.color;g.fillRect(c.width*.12,c.height*.22,c.width*.76,c.height*.56);return;}
  if (t === 'eraser') { g.fillStyle = 'rgba(46,50,56,.16)'; g.fillRect(0, 0, c.width, c.height); }
  const st = { tool: t === 'eraser' ? 'pen' : t === 'sketch' ? 'pencil' : t, points: t === 'sketch' ? graphiteSegment(pts[0],pts.at(-1),.5) : t === 'line' ? [pts[0], pts.at(-1)] : pts, style: { width: prefs.size[t], color: t === 'eraser' ? PAPER : prefs.color } };
  paintStroke(g, st, affine(s, 0, 0, X.minW));
}
// Pressure curve: endpoints pinned, one draggable middle point; presets; keyboard arrows move the point.
function curveMid() { return prefs.curve.length === 3 ? prefs.curve[1] : [.5, .5]; }
function drawCurve() {
  const c = $('curve'); if ($('f-curve').hidden) return;
  const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); if (!r.width) return;
  c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
  const g = c.getContext('2d'), w = c.width, h = c.height, m = 10 * d, P = (x, y) => [m + x * (w - 2 * m), h - m - y * (h - 2 * m)];
  g.fillStyle = '#FBFAF6'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(29,42,58,.15)'; g.lineWidth = d; g.beginPath(); g.moveTo(...P(0, 0)); g.lineTo(...P(1, 1)); g.stroke();
  g.strokeStyle = '#1D2A3A'; g.lineWidth = 2 * d; g.beginPath();
  for (let i = 0; i <= 40; i++) { const x = i / 40, q = P(x, mapPressure(x, prefs.curve)); i ? g.lineTo(...q) : g.moveTo(...q); }
  g.stroke();
  const [mx, my] = curveMid(); g.fillStyle = '#fff'; g.strokeStyle = '#1D2A3A'; g.beginPath(); g.arc(...P(mx, my), 7 * d, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#58616D'; g.font = `${11 * d}px system-ui`; g.fillText('light', m, h - 2 * d); g.textAlign = 'right'; g.fillText('firm', w - m, h - 2 * d);
}
function setCurve(c) { if (!validatePressureCurve(c)) return; prefs.curve = c; writePrefs(); renderBrushPanel(); }
{
  const c = $('curve'); let on = false;
  const pick = (e) => { const r = c.getBoundingClientRect(), m = 10; const x = Math.min(.95, Math.max(.05, (e.clientX - r.left - m) / (r.width - 2 * m))), y = Math.min(1, Math.max(0, 1 - (e.clientY - r.top - m) / (r.height - 2 * m))); prefs.curve = [[0, 0], [x, y], [1, 1]]; drawCurve(); drawBrushPreview(); };
  c.addEventListener('pointerdown', (e) => { on = true; c.setPointerCapture(e.pointerId); pick(e); });
  c.addEventListener('pointermove', (e) => { if (on) pick(e); });
  c.addEventListener('pointerup', () => { if (on) { on = false; setCurve(prefs.curve); } });
  c.addEventListener('pointercancel', () => { on = false; });
  c.addEventListener('keydown', (e) => {
    const [x, y] = curveMid(), d = { ArrowUp: [0, .05], ArrowDown: [0, -.05], ArrowLeft: [-.05, 0], ArrowRight: [.05, 0] }[e.key]; if (!d) return;
    e.preventDefault(); setCurve([[0, 0], [Math.min(.95, Math.max(.05, x + d[0])), Math.min(1, Math.max(0, y + d[1]))], [1, 1]]);
  });
  for (const b of document.querySelectorAll('[data-curve]')) b.onclick = () => setCurve(CURVES[b.dataset.curve].map((q) => q.slice()));
}
for (const b of document.querySelectorAll('[data-shape]')) b.onclick = () => { prefs.shape = b.dataset.shape; writePrefs(); syncUI(); hint(SHAPE_HINTS[prefs.shape]); };
$('snap-angle').onclick = () => { prefs.snapAngle = !prefs.snapAngle; writePrefs(); renderBrushPanel(); };
$('finger-draw').onclick = () => { prefs.fingerDraw = !prefs.fingerDraw; prefs.penPolicySet = true; writePrefs(); renderBrushPanel(); hint(prefs.fingerDraw ? 'Finger draws. Two fingers move the page.' : 'Finger moves the page. Draw with the pen.'); };
$('depth').oninput = (e) => { prefs.boxDepth = +e.target.value; $('depth-out').textContent = e.target.value + '%'; };
$('depth').onchange = writePrefs;
$('size').oninput = (e) => { const t = selectedTool(); prefs.size[t] = +e.target.value; $('size-out').textContent = e.target.value; applyStyle(); drawBrushPreview(); };
$('size').onchange = writePrefs;
$('stab').oninput = (e) => { prefs.stab = +e.target.value; $('stab-out').textContent = e.target.value + '%'; applyStyle(); };
$('stab').onchange = writePrefs;
// Shadow tools are ordinary pencil/fill strokes on an independently translucent layer.
// Keep the existing file format, replay, undo and export path.
const shadowOpacity=$('shadow-opacity');
shadowOpacity.oninput=()=>{$('shadow-opacity-out').textContent=shadowOpacity.value+'%';};
function startShadowLayer(area){
 if(drag||gesture||touches.size||libraryBusy||ui.storageBlocked)return;
 const alpha=Number(shadowOpacity.value)/100,color=$('shadow-color').value;
 if(!Number.isFinite(alpha)||alpha<.1||alpha>.8||!/^#[0-9a-f]{6}$/i.test(color))return;
 const id=studio.addLayer(area?'Cast shadow':'Graphite shade',alpha);
 if(!id){hint('Shadow layer unavailable. Check the layer or drawing limit.');return;}
 if(ui.edit)setEdit(false);
 clearArea();repeatMode=false;bucketMode=false;customMotif=null;ui.area=area;ui.sketch=false;studio.setTool('pencil');
 openSheet(null);changed();setColor(color);
 if(!area){prefs.size.pencil=36;writePrefs();syncUI();}
 view.focus();
 hint(area?'Tap shadow corners, then Fill. Adjust intensity in Layers.':'Draw textured shading. Adjust brush size and layer opacity.');
}
$('shadow-area').onclick=()=>startShadowLayer(true);
$('shadow-pencil').onclick=()=>startShadowLayer(false);
for(const b of document.querySelectorAll('[data-art-tool]'))b.onclick=()=>{
 if(drag||gesture||touches.size||libraryBusy||ui.storageBlocked)return;
 if(ui.edit)setEdit(false); clearArea();repeatMode=false;bucketMode=false;customMotif=null;ui.area=false;ui.sketch=false;
 studio.setTool(b.dataset.artTool);syncUI();openSheet(null);view.focus();hint(HINTS[b.dataset.artTool]);
};


// ---------- controls ----------
function setEdit(on) {
  if (drag) cancelDrag();
  if (on && !ui.edit) { ui.savedView = { V: { ...V }, user: ui.userView, W, H }; ui.userView = false; ui.editOverview = false; if (ui.sheet) openSheet(null); }
  if (!on && ui.edit && ui.savedView) { const saved = ui.savedView; V = { ...saved.V, e: saved.V.e + (W - saved.W) / 2, f: saved.V.f + (H - saved.H) / 2 }; ui.userView = saved.user; ui.savedView = null; }
  ui.edit = on; ui.editOverview = false; computeView(); rebuild(); hint(on ? 'Drag a point or edge arrow. All points shows the wider view. Done returns to drawing.' : HINTS[selectedTool()]); }
for (const b of document.querySelectorAll('[data-tool]')) b.addEventListener('click', () => {
  if (drag) return; if (ui.edit) setEdit(false);
  if (ui.sheet && ui.sheet !== 'brush' && sheetOverlays()) openSheet(null);
  if(ui.area&&(b.dataset.tool!=='area'||repeatMode))clearArea();
  repeatMode=false;bucketMode=false;customMotif=null;
  ui.area=b.dataset.tool==='area';ui.sketch=b.dataset.tool==='sketch'; studio.setTool(ui.area||ui.sketch?'pencil':b.dataset.tool); syncUI(); hint(HINTS[b.dataset.tool]);
});
for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => {
  if (drag) return;
  const m = +b.dataset.mode;
  if (studio.setMode(m)) {
    if (m > 3 && ui.edit) setEdit(false);
    ui.selectedVP = 0; proj = studio.snapshot().project; computeView(); changed();
    hint(m === 4 ? '4-point: curved 360° panorama guides. Assist and boxes work in 1–3 point.' : m === 5 ? '5-point: fisheye guides inside the circle. Assist and boxes work in 1–3 point.' : m + '-point perspective. Use Move vanishing points to place them.');
  }
});
for (const b of document.querySelectorAll('[data-toggle]')) b.addEventListener('click', () => {
  if (drag) return; const k = b.dataset.toggle;
  if (studio.setToggle(k, !proj[k])) { changed(); hint(k[0].toUpperCase() + k.slice(1) + (proj[k] ? ' on.' : ' off.')); }
});
$('edit').addEventListener('click', () => { if (drag || gesture || touches.size) return; setEdit(!ui.edit); view.focus(); });
$('guide-opacity').addEventListener('input', e => { const n = Number(e.target.value); if (!Number.isInteger(n) || n < 10 || n > 80) return; prefs.guideOpacity = n; $('guide-opacity-out').textContent = n + '%'; renderGuides(); });
$('guide-opacity').addEventListener('change', writePrefs);
// Fullscreen on supporting browsers; compact focus mode otherwise, with drawing tools and save status retained.
const fullscreenButton = $('studio-fullscreen'), rootApp = document.querySelector('.app');
let focusFallback = false, fullscreenBusy = false;
function syncFullscreen() {
  const active = document.fullscreenElement === rootApp || focusFallback;
  rootApp.classList.toggle('focus-mode', active);
  fullscreenButton.setAttribute('aria-pressed', String(active));
  fullscreenButton.setAttribute('aria-label', active ? 'Exit full screen' : 'Full screen');
  fullscreenButton.title = active ? 'Exit full screen' : 'Full screen';
}
document.addEventListener('fullscreenchange', syncFullscreen);
fullscreenButton.addEventListener('click', async () => {
  if (fullscreenBusy || drag || gesture || touches.size || libraryBusy) return;
  fullscreenBusy = true;
  try {
    if (focusFallback) focusFallback = false;
    else if (document.fullscreenElement === rootApp) await document.exitFullscreen();
    else if (document.fullscreenEnabled && rootApp.requestFullscreen) {
      try { await rootApp.requestFullscreen(); } catch { focusFallback = true; }
    } else focusFallback = true;
  } finally { fullscreenBusy = false; syncFullscreen(); }
});
window.addEventListener('keydown', e => { if (e.key === 'Escape' && focusFallback && !ui.edit && !ui.sheet && !drag) { focusFallback = false; syncFullscreen(); } });
$('fit').addEventListener('click', () => { if (drag || gesture || touches.size) return; if (!ui.edit) { resetView(); return; } ui.editOverview = !ui.editOverview; ui.userView = false; computeView(); rebuild(); hint(ui.editOverview ? 'All points view. Fit page enlarges the drawing.' : 'Page fitted. Drag an edge arrow to move a distant point.'); });
$('edit-done').addEventListener('click', () => { if (drag || gesture || touches.size) return; setEdit(false); view.focus(); });
$('undo').addEventListener('click', () => { if (studio.undo()) changed(); });
$('redo').addEventListener('click', () => { if (studio.redo()) changed(); });
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); $('undo').click(); }
  else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); $('redo').click(); }
});

// ---------- export and project files ----------
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function exportPNG(scale) {
  hint('Preparing image…');
  try {
    const out = renderDocument(studio.snapshot().project, scale, PAGE);
    const blob = out.convertToBlob ? await out.convertToBlob({ type: 'image/png' }) : await new Promise((r) => out.toBlob(r, 'image/png'));
    if (!blob) throw new Error('empty');
    download(blob, `perspective-sketch-${out.width}x${out.height}.png`); hint(`Exported ${out.width} × ${out.height} PNG.`);
  } catch { hint('Export failed (the device may be low on memory). Your drawing is safe; try the smaller size.'); }
}
if(inCity){
 $('city-transfer-row').hidden=false;
 document.documentElement.classList.add('city-context');
 const shortcut=$('city-send-shortcut');shortcut.hidden=false;$('city-plot-label').textContent='Send to plot '+(cityPlot%6+1);
 let leavingCity=false;
 async function leaveCity(send){
  if(leavingCity)return;
  leavingCity=true;shortcut.disabled=$('city-send').disabled=$('city-return').disabled=true;
  try{
   const snap=studio.snapshot(),p=snap.project,raw=JSON.stringify(p);
   if(!send&&(!activeRecord||ui.storageBlocked)){location.href=cityReturnURL;return;}
   if(snap.active||ui.storageBlocked||libraryBusy||!activeRecord||!studioAvailable(localStorage))throw Error('finish-and-save');
   if(send&&!p.layers.some(l=>l.visible!==false&&l.strokes.length)){hint('Draw something before sending it to the city.');return;}
   clearTimeout(saveTimer);
   await pendingLibrarySave.catch(()=>{});
   if(activeRecord.raw!==raw)await queueLibrarySave(rawProject());
   if(JSON.stringify(studio.snapshot().project)!==raw)throw Error('drawing-changed');
   if(send){
    const out=renderDocument(p,Math.min(1,480/Math.max(PAGE.width,PAGE.height)),PAGE,true);
    let image;try{image=croppedPNG(out);}finally{out.width=out.height=1;}
    if(!cutoutOK(image)){hint('No visible ink to place. Check your layers and try again.');return;}
    sessionStorage.setItem(cityTransferKey,JSON.stringify({version:3,plot:cityPlot,image,project:activeRecord.id,update:cityUpdate}));
   }else sessionStorage.removeItem(cityTransferKey);
   location.href=cityReturnURL;
  }catch{hint('Could not save or transfer. Your drawing is still open; save a project backup before leaving.');}
  finally{leavingCity=false;shortcut.disabled=$('city-send').disabled=$('city-return').disabled=false;}
 }
 $('city-return').onclick=()=>leaveCity(false);$('city-send').onclick=shortcut.onclick=()=>leaveCity(true);
}
$('export-1').onclick = () => exportPNG(1);
$('export-2').onclick = () => exportPNG(2);
$('backup').onclick = () => {
  const p = studio.snapshot().project;
  download(new Blob([JSON.stringify({ app: 'perspective-sketch-studio', ...p })], { type: 'application/json' }), 'perspective-sketch-project.json');
  hint('Project file saved. Use Open to bring it back.');
};
function pickStudioFile(){
 if(inCity||libraryBusy)return;
 if(drag||gesture||touches.size){hint('Finish your current stroke first.');return;}
 $('restore-file').click();
}
$('open-project-shortcut').hidden=inCity;
$('open-project-shortcut').onclick=$('restore').onclick=pickStudioFile;
$('restore-file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f||inCity) return;
  if (f.size > 24001000) { hint('That file is too large to open.'); return; }
  let data; try { data = JSON.parse(await f.text()); delete data.app; } catch { hint('That is not a Studio project file.'); return; }
  const mem = { getItem: (k) => (k === STORAGE_KEY ? JSON.stringify(data) : null) };
  const size = [data?.width, data?.height].every((v) => Number.isFinite(v) && v > 0 && v <= 8192) ? { width: data.width, height: data.height } : PAGE;
  let probe = createLayerStudio(size);                // validate first; never disturb current work on failure
  let r = probe.load(mem),requiresLibrary=false;
  if(!r.ok&&r.reason==='size-limit'){probe=createLayerStudio({...size,largeProject:true});r=probe.load(mem);requiresLibrary=r.ok;}
  if (!r.ok) { hint('Could not open this project (' + r.reason + '). Nothing was changed.'); return; }
  // Library imports are separate projects. Preserve legacy import compatibility only
  // for an empty workspace or protected unreadable autosave; non-empty work is archived.
  if(requiresLibrary || activeRecord || studio.snapshot().project.layers.some(l=>l.strokes.length)){
    await switchLibrary(null,probe,'Imported drawing '+new Date().toLocaleString());return;
  }
  if(libraryBusy||drag||gesture||touches.size){hint('Finish your current stroke first.');return;}
  clearTimeout(saveTimer);clearTimeout(idleTimer);
  clearArea();studio=probe;PAGE=size;ui.edit=false;ui.savedView=null;ui.userView=false;ui.spaceDown=false;shapeDraft=null;
  labelExports();proj=studio.snapshot().project;computeView();changed();
  if(ui.storageBlocked)$('save').textContent='Autosave paused. Export a project file to keep your work.';
  hint(ui.storageBlocked?'Project opened. Earlier saved data protected.':'Project opened. Undo history starts fresh.');openSheet(null);
};

// Switching is explicit; original localStorage remains untouched.
const makeId=()=> 'p-'+crypto.randomUUID();
function activateRecord(row,engine,size){
  clearTimeout(saveTimer);clearTimeout(idleTimer);
  clearArea();repeatMode=false;bucketMode=false;customMotif=null;ui.area=false;ui.sketch=false;activeRecord=row;studio=engine;PAGE=size;ui.storageBlocked=false;ui.edit=false;ui.savedView=null;ui.userView=false;ui.spaceDown=false;shapeDraft=null;proj=studio.snapshot().project;
  try{sessionStorage.setItem(SESSION_PROJECT,row.id);}catch{}
  labelExports();computeView();rebuild();$('save').textContent='Saved in My drawings';closeGallery();openSheet(null);
}
function decodeRecord(row){
  const size=recordSize(row);if(!size)throw Error('invalid-page');
  const engine=createLayerStudio({...size,largeProject:true}),r=engine.load({getItem:k=>k===STORAGE_KEY?row.raw:null});
  if(!r.ok)throw Error(r.reason);return {engine,size};
}
async function switchLibrary(target,newEngine=null,title='Drawing'){
  if(inCity)return;
  if(libraryBusy||drag||gesture||touches.size||studio.snapshot().active){hint('Finish your stroke first.');return;}
  // Keep all input frozen during the durable transaction; never replace live art on failure.
  libraryBusy=true;clearTimeout(saveTimer);const root=document.querySelector('.app');if(root)root.inert=true;
  try{
    const lib=await library();
    await pendingLibrarySave.catch(()=>{});
    if(activeRecord&&activeRecord.raw!==rawProject())await queueLibrarySave(rawProject());
    // A full old drawing may not pass the current engine's budget. Preserve its raw snapshot
    // as a recovery export rather than forcing the artist to discard it to start a new page.
    const archive=activeRecord?[]:[record(makeId(),'Previous drawing',JSON.stringify(studio.snapshot().project))];
    let row,decoded;
    if(newEngine){
      const raw=rawProject(newEngine);
      row=record(makeId(),title,raw);decoded=decodeRecord(row);
      await lib.create([...archive,row]);
    }else{
      row=await lib.read(target);if(!row)throw Error('missing-project');
      decoded=decodeRecord(row);if(archive.length)await lib.create(archive);
    }
    activateRecord(row,decoded.engine,decoded.size);
    $('project-name').value='';
    hint('Drawing opened. Previous artwork preserved.');
  }catch(e){hint('Drawing not switched · '+e.message+'. Your current drawing is still open. Export a backup if needed.');}
  finally{libraryBusy=false;if(root)root.inert=false;}
}
$('new-project').onclick=()=>{
  if(libraryBusy)return;
  const chosen=$('project-format').value,size=FORMATS.find(f=>f.width+'x'+f.height===chosen)||screenPage();
  const title=$('project-name').value.trim()||'Drawing '+new Date().toLocaleString();
  switchLibrary(null,createLayerStudio({...size,largeProject:true}),title);
};
// Read-only handoff: capture a sketch snapshot and send only a thumbnail + SHA-256 reference.
const boxDialog=$('box-dialog'),boxFrame=$('box-frame');
let boxReference=null,boxLaunch=0;
function leaveBox(){
 if(boxDialog.open&&!confirm('Return to the drawing? Save the 3D file first if you want to keep the model.'))return;
 boxLaunch++;boxReference=null;boxFrame.removeAttribute('src');boxDialog.close();view.focus();
}
$('box-close').onclick=leaveBox;
boxDialog.addEventListener('cancel',e=>{e.preventDefault();leaveBox();});
window.addEventListener('message',e=>{
 if(boxDialog.open&&boxReference&&e.origin===location.origin&&e.source===boxFrame.contentWindow&&e.data?.type==='psst-box-ready')
  boxFrame.contentWindow.postMessage(boxReference,location.origin);
});
$('convert-3d').onclick=async()=>{
 if(libraryBusy||drag||studio.snapshot().active||boxDialog.open)return;
 const p=studio.snapshot().project;
 if(!p.layers.some(l=>l.visible&&l.opacity>0&&l.strokes.some(s=>s.tool!=='eraser'))){hint('Draw a box or sketch before creating its 3D reference.');return;}
 const launch=++boxLaunch;
 boxReference=null;boxDialog.showModal();
 try{
  if(!globalThis.crypto?.subtle)throw Error('A secure browser origin is required for the sketch reference.');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(p)))),b=>b.toString(16).padStart(2,'0')).join('');
  if(launch!==boxLaunch||!boxDialog.open)return;
  const size={width:p.width,height:p.height},c=renderDocument(p,Math.min(1,320/Math.max(p.width,p.height)),size);
  const canvas=document.createElement('canvas');canvas.width=c.width;canvas.height=c.height;
  canvas.getContext('2d').drawImage(c,0,0);c.width=c.height=1;
  const preview=canvas.toDataURL('image/png');canvas.width=canvas.height=1;
  boxReference={type:'psst-sketch-reference',source:{kind:'studio-sketch',digest,title:(activeRecord?.title||'Current drawing').slice(0,80),...size},preview};
  boxFrame.src='lab/index.html';
 }catch(e){if(launch===boxLaunch){boxReference=null;boxDialog.close();hint('3D reference unavailable: '+e.message);}}
};

// Bounded, read-only visual gallery. Only committed snapshots are previewed.
let galleryEpoch=0,galleryRows=[],galleryPage=0;
const PAGE_CARDS=8,thumbCache=new Map();
function galleryAlive(epoch){return epoch===galleryEpoch&&ui.sheet==='file'&&!$('project-list').hidden;}
function closeGallery(){galleryEpoch++;$('project-list').hidden=true;$('my-projects').setAttribute('aria-expanded','false');}
function thumbKey(r){return r.id+':'+r.rev;}
function cacheThumb(key,value){thumbCache.delete(key);thumbCache.set(key,value);while(thumbCache.size>24)thumbCache.delete(thumbCache.keys().next().value);}
function projectThumb(row){
  const {engine,size}=decodeRecord(row),p=engine.snapshot().project;
  const scale=192/Math.max(size.width,size.height);
  const rendered=renderDocument(p,scale,size),c=document.createElement('canvas');c.width=rendered.width;c.height=rendered.height;
  c.getContext('2d').drawImage(rendered,0,0);rendered.width=rendered.height=1;
  return {src:c.toDataURL('image/png'),size};
}
async function fillPreview(lib,row,slot,meta,epoch,manual=false){
  if(!galleryAlive(epoch))return;
  const key=thumbKey(row);
  const show=value=>{
    if(!galleryAlive(epoch))return;
    const img=document.createElement('img');img.alt='';img.src=value.src;img.width=192;img.height=192;slot.replaceChildren(img);
    meta.textContent=value.size.width+' × '+value.size.height;
  };
  if(thumbCache.has(key)){show(thumbCache.get(key));return;}
  try{
    const rec=await lib.read(row.id);if(!galleryAlive(epoch))return;
    if(!rec||rec.rev!==row.rev){slot.textContent='Updated elsewhere · reopen gallery';return;}
    // Never automatically replay a very large drawing while browsing.
    if(rec.raw.length>800000&&!manual){
      const size=recordSize(rec);if(size)meta.textContent=size.width+' × '+size.height;
      const b=document.createElement('button');b.type='button';b.className='bordered preview-request';b.textContent='Load preview';
      b.onclick=()=>{b.disabled=true;b.textContent='Rendering…';requestAnimationFrame(()=>setTimeout(()=>fillPreview(lib,row,slot,meta,epoch,true),0));};
      slot.replaceChildren(b);return;
    }
    const value=projectThumb(rec);cacheThumb(key,value);show(value);
  }catch{if(galleryAlive(epoch))slot.textContent='Preview unavailable · backup available';}
}
async function renderGallery(lib){
  const epoch=++galleryEpoch,box=$('project-list');box.replaceChildren();
  if(!galleryRows.length){box.textContent='No separate drawings yet. New drawing keeps your current work.';return;}
  const grid=document.createElement('div');grid.className='project-grid';box.append(grid);
  const tasks=[];
  for(const row of galleryRows.slice(galleryPage*PAGE_CARDS,(galleryPage+1)*PAGE_CARDS)){
    const card=document.createElement('article');card.className='project-card';card.dataset.projectId=row.id;
    const slot=document.createElement('div');slot.className='project-thumb';slot.textContent='Loading preview…';
    const b=document.createElement('button');b.type='button';b.className='project-open';b.textContent=row.title+(row.id===activeRecord?.id?' · current':'');
    b.disabled=row.id===activeRecord?.id;b.onclick=()=>switchLibrary(row.id);
    const meta=document.createElement('div');meta.className='project-meta';meta.textContent='Drawing';
    const date=document.createElement('time');date.className='project-meta';date.dateTime=new Date(row.updated).toISOString();date.textContent=new Date(row.updated).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
    const ex=document.createElement('button');ex.type='button';ex.className='bordered project-backup';ex.textContent='Backup';ex.setAttribute('aria-label','Backup '+row.title);
    ex.onclick=async()=>{try{const r=await lib.read(row.id);if(!r)throw Error('missing-project');download(new Blob([r.raw],{type:'application/json'}),'perspective-sketch-'+r.id+'.json');hint('Backup prepared. Check your downloads.');}catch(e){hint('Backup failed · '+e.message);}};
    card.append(slot,b,meta,date,ex);grid.append(card);tasks.push([row,slot,meta]);
  }
  const nav=document.createElement('div');nav.className='gallery-nav';
  const pages=Math.ceil(galleryRows.length/PAGE_CARDS);
  const prev=document.createElement('button'),next=document.createElement('button'),label=document.createElement('span');
  prev.textContent='Previous';next.textContent='Next';prev.className=next.className='bordered';prev.disabled=galleryPage===0;next.disabled=galleryPage+1>=pages;label.textContent=(galleryPage+1)+' / '+pages;
  prev.onclick=()=>{galleryPage--;renderGallery(lib);};next.onclick=()=>{galleryPage++;renderGallery(lib);};nav.append(prev,label,next);box.append(nav);
  // Sequential previews, yield a frame between projects. No persistent image writes.
  for(const [row,slot,meta] of tasks){await new Promise(r=>setTimeout(r,0));if(!galleryAlive(epoch))return;await fillPreview(lib,row,slot,meta,epoch);}
}
$('my-projects').onclick=async()=>{
  const box=$('project-list');if(!box.hidden){closeGallery();return;}
  box.hidden=false;$('my-projects').setAttribute('aria-expanded','true');box.textContent='Loading drawings…';
  const epoch=++galleryEpoch;
  try{const lib=await library(),rows=await lib.list();if(!galleryAlive(epoch))return;galleryRows=rows;galleryPage=0;await renderGallery(lib);}
  catch(e){if(galleryAlive(epoch))box.textContent='Drawing library unavailable · '+e.message;}
};
window.addEventListener('keydown',e=>{if(libraryBusy){e.preventDefault();e.stopImmediatePropagation();}},true);
window.addEventListener('beforeunload',e=>{if(activeRecord&&activeRecord.raw!==JSON.stringify(studio.snapshot().project)){e.preventDefault();e.returnValue='';}});
function labelExports() { $('export-1').textContent = `PNG ${PAGE.width} × ${PAGE.height}`; $('export-2').textContent = `PNG ${PAGE.width * 2} × ${PAGE.height * 2}`; }
labelExports();
if(inCity)for(const id of ['new-project','my-projects','restore'])$(id).hidden=true;

// ---------- start ----------
let loaded;try{
  if(bootRecord&&!bootFailed){const d=decodeRecord(bootRecord);studio=d.engine;PAGE=d.size;activeRecord=bootRecord;loaded={ok:true};}
  else if(bootFailed){loaded={ok:false,reason:'library-unavailable'};}
  else loaded=studio.load(standaloneStorage);
}catch{loaded={ok:false,reason:'storage-unavailable'};}
if(inCity&&!loaded.ok){
  $('city-send-shortcut').hidden=$('city-send').hidden=true;
  $('city-back-shortcut').hidden=false;
  $('city-back-shortcut').onclick=$('city-return').onclick;
  view.inert=true;
}
if (!loaded.ok && loaded.reason !== 'missing') {
  ui.storageBlocked = true;
  $('save').textContent = 'Saved drawing could not be opened. Autosave paused.';
  hint(inCity?'The original could not be opened on this device. The city preview is unchanged.':'Your earlier drawing was not changed. Save a project file to keep new work.');
} else if (loaded.ok) { $('save').textContent = activeRecord ? 'Saved in My drawings' : loaded.migrated ? 'Upgraded your drawing to layers' : 'Opened your saved drawing'; if (loaded.migrated) scheduleSave(); }
proj = studio.snapshot().project;
new ResizeObserver(resize).observe(view);
resize();
if (!$('hint').textContent) hint(prefs.toured ? HINTS[studio.tool()] : 'Studio preview. Two fingers: zoom, move, rotate. Two-finger tap: undo.');
if (!prefs.toured) { prefs.toured = true; writePrefs(); }
if (new URLSearchParams(location.search).has('test')) {
  window.__studio = { get studio(){return studio;}, X: () => ({ ...X }), V: () => ({ ...V }), dpr: () => dpr, render: (scale) => renderDocument(studio.snapshot().project, scale, PAGE),
    screenPixels: () => ['below', 'sel', 'above'].map((n) => { const c = cv[n], d = cx[n].getImageData(0, 0, c.width, c.height).data; let h1 = 0, h2 = 0, nz = 0; for (let i = 0; i < d.length; i++) { h1 = (h1 + d[i] * (i % 9973 + 1)) % 2147483647; if (d[i]) nz++; } return [h1, nz, d.length]; }),
    screenDiff: () => { const snap = ['below', 'sel', 'above'].map((n) => cx[n].getImageData(0, 0, cv[n].width, cv[n].height).data.slice()); rebuild(); let max = 0, count = 0; ['below', 'sel', 'above'].forEach((n, k) => { const d = cx[n].getImageData(0, 0, cv[n].width, cv[n].height).data, o = snap[k]; for (let i = 0; i < d.length; i++) { const df = Math.abs(d[i] - o[i]); if (df > max) max = df; if (df > 2) count++; } }); return { max, count }; },
    exportHash: (scale) => { const c = renderDocument(studio.snapshot().project, scale, PAGE), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + d[i]) | 0; return h; },
    marker: (i) => { const m = markerPos(proj.geometry, i); return { x: m.x, y: m.y, off: m.off, lineOutside: !!m.lineOutside }; },
    prefs, toClient: (x, y) => { const r = view.getBoundingClientRect(), p = toScreen({ x, y }); return [r.left + p.x, r.top + p.y]; }, setView: (M) => { V = M; ui.userView = true; setX(); rebuild(); } };
}
