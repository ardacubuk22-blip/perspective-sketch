import {initialReference,normalizeReference,decodeReference,paintReference,moveReference} from './studio-reference.mjs?v=architecture-pro-3-webkit1';
import {calibrate,validScale,measurement,formatLength,exactLine,dimensionQuad,symbolQuad,validSymbol,SYMBOLS} from './studio-pro-drafting.mjs?v=architecture-pro-3';
import {sheetPDF} from './studio-sheet-pdf.mjs?v=architecture-pro-3';
import {MATERIALS,ARCH_PRESETS,validLabel,labelBox,fontFor} from './studio-architecture-pro.mjs';
import {makeTimelapse} from './studio-timelapse.mjs';
import {screenPageSize,penPressure,pressureSensitivity,samplesFor,sampleThreshold} from './studio-input.mjs?v=1';
import {directedEdge,faceEdges} from './studio-drafting.mjs?v=1';
import {inspect,mountCoach} from './perspective-coach.mjs?v=1';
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
import { guideNet, constrainLine } from './studio-geometry.mjs?v=net-1';
import { graphiteSegment } from './studio-graphite-ruler.mjs';
import { curvedGuides, curvedAnchors, constrainCurve } from './studio-curved-guides.mjs?v=net-1';
import { createLayerStudio, STORAGE_KEY } from './studio-layers.mjs?v=architecture-pro-3-webkit1';
import { validatePressureCurve, mapPressure } from './studio-stabilize.mjs';
import { rulerLine, rectangle, ellipse, circle, perspectiveBox, measureLine } from './studio-precision.mjs';
import { ART_BRUSHES, STAMPS, CHAINS, PAPER_LIST, fillPaper } from './studio-brushes.mjs?v=1';
import { boxOf, lassoPick, tapPick, matrix, transformSelection, recolour, pushStrokes } from './studio-select.mjs?v=architecture-pro-3';
import { PAPER, DEFAULT_WIDTH, affine, makeCanvas, sizeCanvas, paintStroke, renderLayer, compositeLayers, renderDocument } from './studio-render.mjs?v=architecture-pro-3-webkit1';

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
function setVisibleHeight(){const app=document.querySelector('.app'),vv=window.visualViewport;if(!app)return;if(vv&&Math.abs(vv.scale-1)<.02&&vv.height>0)app.style.setProperty('--visible-height',Math.floor(vv.height)+'px');else app.style.removeProperty('--visible-height');}
setVisibleHeight();
function screenPage() {
  const r = document.getElementById('view')?.getBoundingClientRect();
  return screenPageSize(r?.width || innerWidth, r?.height || Math.max(1, innerHeight-112));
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
// Coming back to Studio opens a clean page; the last drawing is kept in My drawings. A reload, the browser restoring
// the tab, or "resume" continues the same drawing. (?test keeps the old start; ?test&fresh tries this one.)
const FRESH=!inCity&&!QS.has('resume')&&(!QS.has('test')||QS.has('fresh'))&&!document.wasDiscarded&&(performance.getEntriesByType('navigation')[0]?.type??'navigate')==='navigate';
if(FRESH)try{sessionStorage.removeItem(SESSION_PROJECT);}catch{}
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
const openStandalone=()=>areaStorage({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
let standaloneStorage=openStandalone();
let PAGE = (bootRecord&&recordSize(bootRecord)) || savedPageSize() || (QS.has('test') && QS.get('page') !== 'auto' ? { width: 1200, height: 1600 } : screenPage());
const PREFS_KEY = 'psst-ui-v1';
let studio = createLayerStudio({...PAGE,largeProject:!!bootRecord});
const $ = (id) => document.getElementById(id);
const view = $('view');
const names = ['paper', 'below', 'sel', 'above', 'guides', 'over'];
const cv = Object.fromEntries(names.map((n) => { const c = document.createElement('canvas'); c.dataset.layer = n; view.appendChild(c); return [n, c]; }));
const cx = Object.fromEntries(names.map((n) => [n, cv[n].getContext('2d')]));
const selCache = makeCanvas(1, 1), scratch = makeCanvas(1, 1);

const C = { stage: '#d8dfe1', grid: 'rgba(120,110,90,.26)', vp1: '#2F6F8F', vp2: '#9A4F2B', vp3: '#5B5E8F', horizon: '#2F6F8F' };
// Guides stay behind the drawing: greyed colours, main lines a little stronger than the ones between them.
const SOFT = { vp1: '#6F96A6', vp2: '#B58A73', vp3: '#9090B0' };
const DENSITY = [null, ['Few', 10], ['Light', 16], ['Medium', 28], ['Many', 44], ['Dense', 64]];
const FAMILY = { vp1: C.vp1, vp2: C.vp2, vp3: C.vp3 };
const HIT = 28, GRID_STEP = 100;

// Artistic palettes. Every swatch has a name, so colour is never the only cue.
const PALETTES = [
  ['Graphite', [['#1E2023', 'Graphite 8B'], ['#2E3238', 'Graphite 4B'], ['#454A52', 'Graphite 2B'], ['#5E646C', 'Graphite HB'], ['#7C828A', 'Graphite 2H'], ['#A2A7AD', 'Graphite 4H']]],
  ['Drawing inks', [['#111418', 'Lamp black'], ['#1D2A3A', 'Blue-black'], ['#2B3A55', 'Indigo'], ['#4A5560', "Payne's grey"], ['#5C3A21', 'Sepia'], ['#8A3B2E', 'Sanguine']]],
  ['Architect markers', [['#3F4448', 'Cool grey 90'], ['#6B7176', 'Cool grey 70'], ['#9CA1A5', 'Cool grey 40'], ['#C9CCCE', 'Cool grey 20'], ['#8D8479', 'Warm grey 60'], ['#BDB4A8', 'Warm grey 30']]],
  ['Earth and sky', [['#C99A3B', 'Yellow ochre'], ['#A0522D', 'Burnt sienna'], ['#6B4A2E', 'Burnt umber'], ['#4E6B3A', 'Sap green'], ['#2F6F8F', 'Cerulean'], ['#2C3E87', 'Ultramarine'], ['#9E2B3A', 'Alizarin'], ['#D9C8A9', 'Stone']]],
];
const TOOL_NAMES = { marker:'Marker', wash:'Watercolour', glow:'Glow', ribbon:'Ribbon', halftone:'Halftone', rainbow:'Rainbow', foliage:'Foliage', chain:'Chains', stamp:'Stamps', select:'Select', liquify:'Liquify', pick:'Eyedropper', soft:'Soft brush', 'gradient-linear':'Linear gradient', 'gradient-radial':'Radial gradient', area:'Fill Area', sketch: 'Sketch Ruler', pencil: 'Pencil', pen: 'Technical pen', line: 'Straight line', eraser: 'Eraser' };
const HINTS = {
  marker:'Marker: strokes darken where they cross.', wash:'Watercolour: one stroke is one pool. Paint over it to go deeper.',
  glow:'Glow: neon lines. Try it on Night paper.', ribbon:'Ribbon: a flat nib. Loop back and forth to twist it.',
  halftone:'Halftone: comic dots that shrink toward the edge.', rainbow:'Rainbow: the colour changes as you draw.',
  foliage:'Foliage: draw a crown or a hedge, the leaves fall in light and shade.', chain:'Chains: pick a pattern in Brushes.', stamp:'Stamps: pick a pattern in Brushes.',
  select:'Draw a loop around lines, or tap one.', liquify:'Drag to push lines. Set the reach with Size.', pick:'Drag over the drawing and let go on a colour.',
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
const LIBRARY = ['pencil', 'pen', 'marker', 'wash', 'soft', 'foliage', 'ribbon', 'halftone', 'glow', 'rainbow', 'chain', 'stamp', 'gradient-linear', 'gradient-radial'];
const SIZES = { ...DEFAULT_WIDTH, sketch: 7, soft: 48, 'gradient-linear': 1, 'gradient-radial': 1, liquify: 120 };
const maxSize = (t) => t === 'soft' || t === 'liquify' || ['marker', 'wash', 'ribbon', 'halftone', 'foliage', 'stamp'].includes(t) ? 200 : 60;
const prefs = Object.assign({ size: { ...SIZES }, op: {}, kind: { chain: 'balls', stamp: 'lace' }, color: '#2E3238', recent: [], stab: 30, sense: 65, last: 'pencil', curve: CURVES.linear, fingerDraw: true, penPolicySet: false, shape: 'line', snapAngle: false, boxDepth: 25, toured: false, guideOpacity: 30, guideDensity: 2, guideStyle: 2 }, readPrefs());
function readPrefs() { try { const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); return p && typeof p === 'object' ? sanitizePrefs(p) : {}; } catch { return {}; } }
function sanitizePrefs(p) {
  const out = {}, hex = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  if (p.size && typeof p.size === 'object') { out.size = { ...SIZES }; for (const k in out.size) if (Number.isFinite(p.size[k]) && p.size[k] >= 1 && p.size[k] <= maxSize(k)) out.size[k] = p.size[k]; }
  if (p.op && typeof p.op === 'object') { out.op = {}; for (const k in p.op) if (Number.isInteger(p.op[k]) && p.op[k] >= 5 && p.op[k] < 100) out.op[k] = p.op[k]; }
  if (p.kind && typeof p.kind === 'object') out.kind = { chain: CHAINS.some((x) => x.id === p.kind.chain) ? p.kind.chain : 'balls', stamp: STAMPS.some((x) => x.id === p.kind.stamp) ? p.kind.stamp : 'lace' };
  if (hex(p.color)) out.color = p.color.toUpperCase();
  if (Array.isArray(p.recent)) out.recent = p.recent.filter(hex).slice(0, 8);
  if (Number.isFinite(p.stab) && p.stab >= 0 && p.stab <= 100) out.stab = p.stab;
  if (Number.isFinite(p.sense) && p.sense >= 0 && p.sense <= 100) out.sense = p.sense;
  if (LIBRARY.includes(p.last)) out.last = p.last;
  if (validatePressureCurve(p.curve)) out.curve = p.curve;
  for (const k of ['fingerDraw', 'penPolicySet', 'snapAngle']) if (typeof p[k] === 'boolean') out[k] = p[k];
  if (['line', 'rect', 'ellipse', 'circle', 'box'].includes(p.shape)) out.shape = p.shape;
  if (Number.isFinite(p.boxDepth) && p.boxDepth >= 5 && p.boxDepth <= 60) out.boxDepth = p.boxDepth;
  if (Number.isInteger(p.guideDensity) && p.guideDensity >= 1 && p.guideDensity <= 5) out.guideDensity = p.guideDensity;
  if (p.guideStyle === 2 && Number.isInteger(p.guideOpacity) && p.guideOpacity >= 10 && p.guideOpacity <= 80) out.guideOpacity = p.guideOpacity;
  if (p.toured === true) out.toured = true;
  return out;
}
function writePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* preferences are optional */ } }

// ---------- view ----------
// One invertible document -> CSS-pixel affine V (uniform zoom, rotation, translation). Device pixels only at render.
// View changes never touch the document, saved strokes, vanishing points or export.
let viewFixed=true, axis='0', face=null;
const faceNames={oval:'Ellipse',mesh:'Grid',cross:'Diagonals'};
function surfaceLines(){
  if(!face||areaPoints.length!==4)return null;
  const edges=faceEdges(areaPoints,face,+$('divisions').value);
  return edges?.map(edge=>edge.map(clampPage))||null;
}
const ui = { special: null, mirror: false, sketch: false, area:false, edit: false, editOverview: false, selectedVP: 0, storageBlocked: false, sheet: null, userView: false, savedView: null, spaceDown: false };
const selectedTool = () => ui.special?ui.special:ui.area?'area':ui.sketch?'sketch':studio.tool();
let proMode=null,proDraft=null;
let refMoveMode=false,refDraft=null,referenceBusy=false,refCache=null;
let areaPoints=[],areaLayer=null,areaCursor=null,repeatMode=false,bucketMode=false,customMotif=null,areaMaterial=null,labelPending=null;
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
  const r = view.getBoundingClientRect(), nextDpr = Math.min(window.devicePixelRatio || 1, 2);
  if (Math.abs(r.width-W)<.25 && Math.abs(r.height-H)<.25 && dpr===nextDpr && cv.paper.width>1) return;
  if (drag) cancelDrag();
  gesture = null; if (touches.size) suppressTouches = true; if (tap) tap.eligible = false;
  const keep = ui.userView ? apply(inv(V), W / 2, H / 2) : null;   // keep the same spot centred
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  dpr = nextDpr;       // cap: the screen buffers stay ~20 MB on phones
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
  if (proj.paper) { pagePath(c, X); fillPaper(c, proj.paper, X); }
  const reference=refDraft||proj.reference;
  if(reference?.visible){if(refCache?.data===reference.data&&refCache.image)paintReference(c,reference,PAGE,X,refCache.image);else if(refCache?.data!==reference.data)void ensureReference(reference);}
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
  c.save(); clipPage(c);
  if (pick.T) { c.drawImage(pick.rest, 0, 0); const D = mul(mul(X, pick.T), inv(X)); c.save(); c.transform(D.a, D.b, D.c, D.d, D.e, D.f); c.drawImage(pick.ink, 0, 0); c.restore(); }
  else c.drawImage(selCache, 0, 0);
  const a = livePreview(), twin = (points) => points.map((p) => ({ ...p, x: PAGE.width - p.x }));
  if (a && ui.mirror && !a.tool.startsWith('gradient-')) paintStroke(c, { ...a, points: twin(a.points) }, X);
  if (a) paintStroke(c, a, X);       // eraser preview erases only this layer's copy
  if (shapeDraft) for (const e of shapeDraft.edges) for (const points of ui.mirror ? [e, twin(e)] : [e]) paintStroke(c, { tool: shapeDraft.tool ?? 'pen', points, style: shapeDraft.style }, X);
  if(ui.area&&!ui.edit)paintAreaDraft(c);
  c.restore();
  if (shapeDraft && !shapeDraft.ok) { c.save(); c.setLineDash([6 * dpr, 5 * dpr]); c.strokeStyle = '#B3261E'; c.lineWidth = 1.5 * dpr; for (const e of shapeDraft.edges) { c.beginPath(); e.forEach((p, i) => { const q = apply(X, p.x, p.y); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }); c.stroke(); } c.restore(); }
  if (a && a.tool === 'line' && a.assisted) {
    const q = toScreen(a.points[1]); c.fillStyle = FAMILY[a.family] || C.horizon;
    c.beginPath(); c.arc(q.x * dpr, q.y * dpr, 4.5 * dpr, 0, Math.PI * 2); c.fill();
  }
  drawOver();
}
// Vanishing points are drawn where they are. When one is outside the view, its marker sits where the
// horizon (or, for VP3, the line from the page centre) meets the view edge, so it never leaves its line.
const FAMILY_NAME = ['VP 1', 'VP 2', 'VP 3'];
let curvedCache = { key: '', lines: [], anchors: [] };
// Zooming in opens finer lines between the ones on screen, so close work never loses its guides.
const closer = () => 2 ** Math.max(0, Math.min(2, Math.floor(Math.log2(zoomOf(V) / fitZoom()) + .3)));
function strokeNet(c, lines, col, draw) {
  c.strokeStyle = col;
  for (const major of [false, true]) { c.globalAlpha = prefs.guideOpacity / 100 * (major ? 1 : .55); c.lineWidth = major ? 1 : .7; c.beginPath(); for (const l of lines) if (!!l.major === major) draw(l); c.stroke(); }
  c.globalAlpha = 1;
}
function curved(g) {
  const n = Math.min(48, Math.round(DENSITY[prefs.guideDensity][1] * .5 * closer() / 2) * 2), key = g.mode + ':' + g.width + 'x' + g.height + ':' + n;
  if (curvedCache.key !== key) curvedCache = { key, lines: curvedGuides(g, { density: n, samples: g.mode === 4 ? 200 : 72 }), anchors: curvedAnchors(g) };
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
const openCoach=mountCoach($('pc'));
let checking=false;
$('pc-open').onclick=()=>{
  if(drag||gesture)return;
  openSheet(null);
  openCoach(proj.geometry.mode);
};
$('pc-check').onclick=()=>{
  if(drag||gesture)return;
  if(!checking && proj.geometry.mode>3){hint('Choose 1, 2 or 3 point for straight edges.');return;}
  checking=!checking;
  $('pc-check').setAttribute('aria-pressed',String(checking));
  if(checking){
    if(ui.edit)setEdit(false);
    chooseTool('pencil');
    openSheet(null);
  }
  renderGuides();
  hint(checking?'Pencil check on. Draw a straight edge toward a VP.':'Pencil check off.');
};
function checkPencil(path){
  const choices=proj.geometry.vps.map((v,i)=>{
    const vp=toScreen(v);
    // Measure from the farther endpoint even when the artist starts at the VP.
    const distance=p=>Math.hypot(p.x-vp.x,p.y-vp.y);
    const samples=distance(path[0])<distance(path.at(-1))?[...path].reverse():path;
    return {i,vp,samples,result:inspect(samples,vp)};
  }).filter(x=>x.result).sort((a,b)=>a.result.angle-b.result.angle);
  renderGuides();
  if(!choices.length){hint('Try a longer pencil stroke.');return;}
  const {i,vp,samples,result}=choices[0], a=samples[0], b=samples.at(-1);
  const c=cx.guides;
  c.save();c.setTransform(dpr,0,0,dpr,0,0);
  c.setLineDash([5,5]);c.strokeStyle=FAMILY['vp'+(i+1)];c.lineWidth=1.6;
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(vp.x,vp.y);c.stroke();
  c.strokeStyle='#bd562d';c.setLineDash([2,5]);
  c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x+100*(b.x-a.x),b.y+100*(b.y-a.y));c.stroke();c.restore();
  hint('VP '+(i+1)+' · '+result.angle.toFixed(1)+'° off · '+(result.bend>.1?'Check the bend':result.angle<=5?'On target':'Follow the dashed guide'));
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
    const lines = guideNet(g, DENSITY[prefs.guideDensity][1] * closer());
    for (const fam of ['vp1', 'vp2', 'vp3']) {
      const fl = lines.filter((l) => l.family === fam); if (!fl.length) continue;
      const vp = g.vps[+fam.slice(2) - 1];
      const gap = 34 / zoomOf(V);                                 // short lines stop before the point, so it never turns into a dark star
      strokeNet(c, fl, SOFT[fam], (l) => {
        if (ui.edit) { L(vp, l.points[0]); L(vp, l.points[1]); return; }
        const [a, b] = l.points, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, t = ((vp.x - a.x) * dx + (vp.y - a.y) * dy) / len;
        if (l.major || t < 0 || t > len) { L(a, b); return; }
        if (t > gap) L(a, { x: a.x + dx * (t - gap) / len, y: a.y + dy * (t - gap) / len });
        if (len - t > gap) L({ x: a.x + dx * (t + gap) / len, y: a.y + dy * (t + gap) / len }, b);
      });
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
  const { lines, anchors } = curved(g), COL = { x: SOFT.vp1, y: SOFT.vp3, z: SOFT.vp2 };
  c.save(); clipPaper();
  for (const fam of ['x', 'y', 'z']) {
    strokeNet(c, lines.filter((l) => l.family === fam), COL[fam], (l) => l.points.forEach((p, k) => { const q = toScreen(p); k ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }));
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
const queueLive = () => { if (!liveQueued) { liveQueued = true; requestAnimationFrame(() => { liveQueued = false; if (drag && drag.kind === 'liquify' && drag.dirty) { drag.dirty = false; renderLayer(selCache.getContext('2d'), { strokes: drag.work }, X); } drawSel(); }); } };

// ---------- select, liquify, mirror, eyedropper (from the 3D page) ----------
// pick: the selected strokes of the selected layer. While they move, `rest` and `ink` are two ready pictures, so
// dragging stays smooth on a phone however many lines are selected; the strokes themselves change once, on release.
const pick = { list: [], loop: null, T: null, layer: null, rest: makeCanvas(1, 1), ink: makeCanvas(1, 1) };
const selBox = () => boxOf(pick.list.map((i) => selected().strokes[i]));
const boxPoints = (b, T) => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map(([x, y]) => toScreen(T ? apply(T, x, y) : { x, y }));
const HANDLE = 26;                                              // the round grip sits just outside the corner
function gripAt(T) { const q = boxPoints(selBox(), T), a = q[0], b = q[2], d = Math.hypot(b.x - a.x, b.y - a.y) || 1; const x = b.x + (b.x - a.x) / d * 18, y = b.y + (b.y - a.y) / d * 18; return T ? { x, y } : { x: Math.min(W - 18, Math.max(18, x)), y: Math.min(H - 18, Math.max(18, y)) }; }
function setPick(list) { pick.list = list; pick.layer = list.length ? studio.selectedId() : null; pick.loop = pick.T = null; syncArea(); queueLive(); }
function loadPick() {
  const l = selected(), set = new Set(pick.list);
  for (const [k, keep] of [['rest', (i) => !set.has(i)], ['ink', (i) => set.has(i)]]) {
    sizeCanvas(pick[k], selCache.width, selCache.height); renderLayer(pick[k].getContext('2d'), { strokes: [] }, X);
    const c = pick[k].getContext('2d'), stop = l.strokes.findLastIndex((s) => s.tool === 'eraser');
    if (k === 'rest' || stop < 0) l.strokes.forEach((s, i) => { if (keep(i)) paintStroke(c, s, X); });
    else for (const s of transformSelection(l.strokes, pick.list, matrix(0, 0), PAGE).strokes.slice(-pick.list.length)) paintStroke(c, s, X);
  }
}
function commitPick(next, list, done) {
  const r = studio.editStrokes(studio.selectedId(), next);
  if (!r.ok) { pick.T = null; drawSel(); hint(r.reason === 'size-limit' ? 'This drawing is full. Export a project backup.' : 'That does not fit near the page. Nothing was changed.'); return false; }
  pick.list = list; pick.T = null; changed(); if (done) hint(done); return true;
}
function applyPick(T, opts, done) { const r = transformSelection(selected().strokes, pick.list, T, PAGE, opts); return commitPick(r.strokes, r.picked, done); }
function startSelect(e) {
  const [x, y] = localXY(e), p = toDoc(e); let mode = 'loop';
  if (pick.list.length) {
    const b = selBox(), g = gripAt(), m = 12 / zoomOf(V);
    if (Math.hypot(x - g.x, y - g.y) < HANDLE) mode = 'turn';
    else if (p.x > b.x0 - m && p.x < b.x1 + m && p.y > b.y0 - m && p.y < b.y1 + m) mode = 'move';
  }
  drag = { id: e.pointerId, kind: 'select', mode, start: p, sx: x, sy: y, pointerType: e.pointerType, moved: false };
  if (mode === 'loop') { setPick([]); pick.loop = [p]; } else { const b = selBox(); drag.c = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }; }
  capture(e);
}
function moveSelect(e) {
  const [x, y] = localXY(e), p = toDoc(e), d = drag;
  if (!d.moved) { if (Math.hypot(x - d.sx, y - d.sy) < 5) return; d.moved = true; if (d.mode !== 'loop') loadPick(); }
  if (d.mode === 'loop') { pick.loop.push(p); queueLive(); return; }
  if (d.mode === 'move') pick.T = matrix(0, 0, 1, 0, p.x - d.start.x, p.y - d.start.y);
  else {
    const a = Math.hypot(d.start.x - d.c.x, d.start.y - d.c.y) || 1, b = Math.hypot(p.x - d.c.x, p.y - d.c.y);
    let turn = Math.atan2(p.y - d.c.y, p.x - d.c.x) - Math.atan2(d.start.y - d.c.y, d.start.x - d.c.x); const q = Math.round(turn / (Math.PI / 4)) * Math.PI / 4; if (Math.abs(turn - q) < .07) turn = q;
    pick.T = matrix(d.c.x, d.c.y, Math.max(.05, Math.min(20, b / a)), turn);
  }
  queueLive();
}
function endSelect(d) {
  if (d.mode === 'loop') {
    const loop = pick.loop || [], list = selected().strokes; let got;
    if (!d.moved) { const i = tapPick(list, d.start, 18 / zoomOf(V)); got = i < 0 ? [] : [i]; } else got = lassoPick(list, loop);
    setPick(got); hint(got.length ? 'Drag to move. Turn and resize with the round grip.' : list.length ? 'Nothing selected on this layer. Loop around lines, or tap one.' : 'This layer is empty. Choose another in Layers.'); return;
  }
  if (!pick.T) { setPick(pick.list); return; }
  applyPick(pick.T);
}
for (const b of document.querySelectorAll('[data-sel]')) b.onclick = () => {
  if (drag || libraryBusy || !pick.list.length) return; const k = b.dataset.sel, box = selBox(), cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  if (k === 'done') setPick([]);
  if (k === 'copy') { const s = 24 / zoomOf(V); applyPick(matrix(0, 0, 1, 0, s, s), { copy: true }, 'Copied. Drag the copy into place.'); }
  if (k === 'flip') applyPick(matrix(cx, cy, 1, 0, 0, 0, -1));
  if (k === 'color') commitPick(recolour(selected().strokes, pick.list, prefs.color), pick.list, 'Recoloured.');
  if (k === 'delete') { const set = new Set(pick.list); commitPick(selected().strokes.filter((_, i) => !set.has(i)), [], 'Deleted. Undo brings it back.'); }
};
function colourAt(p) {                                           // the colour the eye sees: paper and every visible layer
  const q = apply(X, p.x, p.y), t = makeCanvas(1, 1), c = t.getContext('2d'), x = Math.round(q.x), y = Math.round(q.y);
  for (const n of ['paper', 'below', 'sel', 'above']) { c.globalAlpha = n === 'sel' ? (selected().visible ? selected().opacity : 0) : 1; c.drawImage(cv[n], -x, -y); }
  const d = c.getImageData(0, 0, 1, 1).data; return rgb2hex(d[0] / 255, d[1] / 255, d[2] / 255);
}
function setSpecial(k) {
  clearRefMove();clearPro();labelPending=null;areaMaterial=null;
  if (drag || libraryBusy) return; if (ui.edit) setEdit(false); if (k === 'pick') ui.beforePick = selectedTool();
  clearArea(); repeatMode = bucketMode = false; ui.area = ui.sketch = false; setPick([]); ui.special = k; studio.setTool('pencil');
  if (ui.sheet && (sheetOverlays() || k === 'pick')) openSheet(null); syncUI(); hint(HINTS[k]);
}
function chooseTool(t) { clearRefMove();clearPro();labelPending=null;areaMaterial=null; if (['select', 'liquify', 'pick'].includes(t)) { setSpecial(t); return; } ui.special = null; setPick([]); clearArea(); repeatMode = bucketMode = false; ui.area = t === 'area'; ui.sketch = t === 'sketch'; studio.setTool(ui.area || ui.sketch ? 'pencil' : t); syncUI(); hint(HINTS[t]); }
function drawOver() {
  const c = cx.over; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.over.width, cv.over.height); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const line = (pts, close) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); if (close) c.closePath(); for (const [col, w, dash] of [['rgba(255,255,255,.9)', 3, []], ['#2F6F8F', 1.5, [6, 4]]]) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash); c.stroke(); } c.setLineDash([]); };
  if (ui.mirror && !ui.edit) { const a = toScreen({ x: PAGE.width / 2, y: 0 }), b = toScreen({ x: PAGE.width / 2, y: PAGE.height }); c.strokeStyle = '#D9722B'; c.lineWidth = 1.5; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); }
  if(proDraft){const {points,tool,style,ok}=proDraft;if(points?.length>1){
    if(ok&&tool){c.save();c.setTransform(1,0,0,1,0,0);paintStroke(c,{tool,points,style},X);c.restore();}
    line(points.map(toScreen),tool==='fill');
    for(const q of [points[0],points[1]].map(toScreen)){c.fillStyle=ok?'#2F6F8F':'#B3261E';c.beginPath();c.arc(q.x,q.y,4,0,Math.PI*2);c.fill();}
  }}
  if (pick.loop && pick.loop.length > 1) line(pick.loop.map(toScreen), true);
  if (pick.list.length && pick.layer === proj.selectedLayerId && !ui.edit) {
    line(boxPoints(selBox(), pick.T), true); const g = gripAt(pick.T);
    c.fillStyle = '#fff'; c.strokeStyle = '#2F6F8F'; c.lineWidth = 2; c.beginPath(); c.arc(g.x, g.y, 11, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.arc(g.x, g.y, 5, -2.4, 1.6); c.stroke();
  }
  if (drag && drag.kind === 'liquify') { const p = toScreen(drag.last); c.strokeStyle = '#2F6F8F'; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, prefs.size.liquify * zoomOf(V), 0, Math.PI * 2); c.stroke(); }
  if (drag && drag.kind === 'pick' && drag.color) {               // loupe above the finger: new colour outside, current inside
    const p = toScreen(drag.last), y = p.y > 90 ? p.y - 62 : p.y + 62;
    for (const [r, col] of [[31, '#fff'], [28, drag.color], [15, '#fff'], [13, prefs.color]]) { c.fillStyle = col; c.beginPath(); c.arc(p.x, y, r, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = '#2B2723'; c.lineWidth = 1; c.beginPath(); c.arc(p.x, y, 31, 0, Math.PI * 2); c.moveTo(p.x - 5, p.y); c.lineTo(p.x + 5, p.y); c.moveTo(p.x, p.y - 5); c.lineTo(p.x, p.y + 5); c.stroke();
  }
}
function setMirror(on) { if (drag) return; ui.mirror = on; syncUI(); queueLive(); hint(on ? 'Mirror on: draw one side, the other side draws itself.' : 'Mirror off.'); }
$('mirror').onclick = () => setMirror(!ui.mirror);

// ---------- UI sync ----------
function syncUI() {
  const mode=proj.geometry.mode;
  if(mode>3||Number(axis)>mode)axis='0';
  for(const b of document.querySelectorAll('[data-axis]')){
    b.disabled=mode>3||Number(b.dataset.axis)>mode;
    b.setAttribute('aria-pressed',String(axis===b.dataset.axis));
  }
  $('axis-readout').hidden=prefs.shape!=='line'||mode>3;
  $('axis-readout').textContent=axis==='0'?'Auto':Number(axis)?'VP '+axis:axis.toUpperCase();
  $('area-controls').classList.toggle('drafting',!!face);
  const tool = selectedTool();
  if(areaLayer&&areaLayer!==studio.selectedId()){areaLayer=null;areaPoints=[];}
  if (pick.list.length && (pick.layer !== studio.selectedId() || pick.list.some((i) => !selected().strokes[i]))) setPick([]);
  document.querySelector('.bottom [data-sheet=tools]').classList.toggle('on',!!face);
  syncArea(); syncRail();
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(!face && !ui.edit && b.dataset.tool === tool));
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(+b.dataset.mode === proj.geometry.mode));
  for (const b of document.querySelectorAll('[data-toggle]')) b.setAttribute('aria-pressed', String(proj[b.dataset.toggle]));
  $('edit').setAttribute('aria-pressed', String(ui.edit)); $('edit').disabled = proj.geometry.mode > 3;
  $('guide-opacity').value = String(prefs.guideOpacity); $('guide-opacity-out').textContent = prefs.guideOpacity + '%';
  $('guide-density').value = prefs.guideDensity; $('guide-density-out').textContent = DENSITY[prefs.guideDensity][0];
  $('line-name').textContent = { line: 'Ruler', rect: 'Rectangle', ellipse: 'Ellipse', circle: 'Circle', box: 'Box' }[prefs.shape];
  $('undo').disabled = !studio.canUndo(); $('redo').disabled = !studio.canRedo();
  $('i-line-use').setAttribute('href', '#i-' + (prefs.shape === 'line' ? 'line' : prefs.shape));
  $('color-chip').style.background = $('sel-chip').style.background = prefs.color;
  if (LIBRARY.includes(tool) && prefs.last !== tool) { prefs.last = tool; writePrefs(); }
  const one = oneBrush();
  document.querySelector('.bottom [data-sheet=brush]').classList.toggle('on', !ui.edit && LIBRARY.includes(tool) && (one || (tool !== 'pencil' && tool !== 'pen')));
  $('brush-icon').setAttribute('href', one && prefs.last === 'pencil' ? '#i-pencil' : one && prefs.last === 'pen' ? '#i-pen' : '#i-lib');
  $('brush-name').textContent = one ? { wash: 'Water', halftone: 'Dots', chain: 'Chain', stamp: 'Stamp' }[prefs.last] || SHORT[prefs.last] || TOOL_NAMES[prefs.last] : 'Brushes';
  document.querySelector('.top [data-sheet=persp]').classList.toggle('lit', proj.assist); $('clean-erase').setAttribute('aria-pressed', String(tool === 'eraser'));
  $('mirror').setAttribute('aria-pressed', String(ui.mirror));
  for (const b of document.querySelectorAll('.tile[data-go]')) { const k = b.dataset.go; b.setAttribute('aria-pressed', String(k === 'mirror' ? ui.mirror : k === 'assist' ? proj.assist : k === tool)); }
  for (const b of document.querySelectorAll('[data-shape]')) { b.setAttribute('aria-pressed', String(b.dataset.shape === prefs.shape)); b.disabled = b.dataset.shape === 'box' && proj.geometry.mode > 3; }
  view.classList.toggle('edit', ui.edit);
  applyStyle();
  if (ui.sheet === 'layers' && !renaming) renderLayerPanel();
  if (ui.sheet === 'brush') renderBrushPanel();
}
const steady = (t) => t === 'pencil' || t === 'pen' || t === 'soft' || ART_BRUSHES.includes(t);
const styleFor = (t, width = prefs.size[t] ?? 1) => ({ width, color: prefs.color, ...(prefs.op[t] ? { opacity: prefs.op[t] / 100 } : {}), ...(prefs.kind[t] ? { kind: prefs.kind[t] } : {}) });
function applyStyle() {
  const t = studio.tool();
  studio.setMirror(ui.mirror);
  studio.setStyle(t === 'eraser' ? { width: prefs.size[t], color: '#000000' } : styleFor(t));
  const smooth = steady(t) ? prefs.stab / 100 : 0;
  studio.setSmoothing(smooth, smooth * .30); // preserve quick pressure changes without reducing positional stabilization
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
  recorder.changed();
  if (ui.storageBlocked || libraryBusy) return;
  if(activeRecord)$('save').textContent='Unsaved changes…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 500);
}
function saveNow() {
  if (!loadedOnce) return;
    if(activeRecord){
      if(studio.snapshot().active)return scheduleSave();
      let raw;try{raw=rawProject();}catch(e){$('save').textContent='Not saved · '+e.message;return;}
      $('save').textContent='Saving drawing…';
      queueLibrarySave(raw).then(()=>{if(activeRecord?.raw===JSON.stringify(studio.snapshot().project)){const p=studio.snapshot().project,all=p.layers.flatMap(l=>l.strokes),usage=Math.max(raw.length/6000000,all.length/4000,all.reduce((n,s)=>n+s.raw.length+s.points.length,0)/200000);$('save').textContent=usage>=.8?'Saved · '+capacityHint()+'. Export a backup.':'Saved in My drawings';}},e=>{$('save').textContent='Not saved · '+(e.message==='revision-conflict'?'another tab edited this drawing. Export a copy.':e.message);});
      return;
    }
    let r; try { r = studio.save(standaloneStorage); } catch { r = { ok: false, reason: 'storage-unavailable' }; }
    if (r.reason === 'active-stroke') return scheduleSave();
    if(!r.ok&&standaloneStorage.lastError()==='stale'){promoteDrawing();return;}
    $('save').textContent = r.ok ? (r.usage >= .8 ? 'Saved · '+capacityHint()+'. Export a backup soon.' : 'Saved on this device') : r.reason === 'size-limit' ? 'Drawing too large to save here. Export a PNG to keep it.' : 'Not saved (' + r.reason + '). Save a project file.';
}
function changed() { rebuild(); scheduleSave(); }
// Another tab took over the shared autosave: this drawing gets its own place in My drawings and keeps saving there.
async function promoteDrawing(){
  if(libraryBusy||activeRecord)return;
  try{const row=record(makeId(),pageTitle(),rawProject()),[made]=await (await library()).create([row]);activeRecord=made;try{sessionStorage.setItem(SESSION_PROJECT,made.id);}catch{}$('save').textContent='Saved in My drawings';scheduleSave();}
  catch{$('save').textContent='Another tab changed this drawing. Export a project backup before reloading.';}
}
let loadedOnce=false;
const hasInk=p=>!!p.reference||p.layers.some(l=>l.strokes.length);
const pageTitle=()=>'Drawing '+new Date().toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
// The autosave stays where it is when a drawing is copied to My drawings; this mark stops a second copy later.
const KEPT_KEY='psst-kept-v1',markOf=raw=>{let a=0;for(let i=0;i<raw.length;i++)a=Math.imul(a,31)+raw.charCodeAt(i)|0;return raw.length+':'+a;};
const markKept=raw=>{try{localStorage.setItem(KEPT_KEY,markOf(raw));}catch{}};
const isKept=raw=>{try{return localStorage.getItem(KEPT_KEY)===markOf(raw);}catch{return false;}};
// Put the page on screen into My drawings, read it back, and only then report success.
async function keepDrawing(){
  const p=studio.snapshot().project;
  if(activeRecord){await pendingLibrarySave.catch(()=>{});if(activeRecord.raw!==rawProject())await queueLibrarySave(rawProject());return true;}
  if(!hasInk(p))return false;
  const raw=JSON.stringify(p);if(isKept(raw))return true;
  const row=record(makeId(),pageTitle(),raw),lib=await library();
  await lib.create([row]);if((await lib.read(row.id))?.raw!==raw)throw Error('not-verified');
  markKept(raw);
  return true;
}
function clearAutosave(engine){standaloneStorage=openStandalone();return engine.save(standaloneStorage).ok;}
async function newPage(){
  if(!checkRecording())return;
  if(inCity||libraryBusy||drag||gesture||touches.size||ui.storageBlocked)return;
  if(!activeRecord&&!hasInk(studio.snapshot().project)){hint('This is already a new page.');return;}
  libraryBusy=true;clearTimeout(saveTimer);
  try{
    await keepDrawing();
    const size=screenPage(),engine=createLayerStudio(size);clearAutosave(engine);
    activeRecord=null;try{sessionStorage.removeItem(SESSION_PROJECT);}catch{}
    clearRefMove();clearPro();clearArea();labelPending=null;areaMaterial=null;setPick([]);studio=engine;PAGE=size;repeatMode=bucketMode=false;if(ui.edit)setEdit(false);ui.userView=false;shapeDraft=null;
    if(ui.area||ui.sketch||ui.special)chooseTool(prefs.last);else studio.setTool(prefs.last);
    labelExports();computeView();rebuild();$('save').textContent='';openSheet(null);hint('New page. Your last drawing is in My drawings.');
  }catch(e){hint('New page not opened: this drawing could not be stored ('+e.message+'). It is still here.');}
  finally{libraryBusy=false;}
}
$('new-page').hidden=inCity;$('new-page').onclick=newPage;
// Leaving in any way (back, home, another app) saves at once instead of waiting for the short delay.
const flushSave=()=>{if(libraryBusy||ui.storageBlocked)return;clearTimeout(saveTimer);saveNow();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave();});
window.addEventListener('pagehide',flushSave);
document.querySelector('a.home').addEventListener('click',async e=>{
  if(!activeRecord||inCity||e.ctrlKey||e.metaKey)return;
  e.preventDefault();const to=e.currentTarget.href;flushSave();
  try{await pendingLibrarySave;}catch{hint('This drawing is not saved yet. Save a project file before leaving.');return;}
  location.href=to;
});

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
  if (drag.kind === 'pro') proDraft=null;
  if (drag.kind === 'reference') {refDraft=null;renderPaper();}
  if (drag.kind === 'select') { pick.loop = pick.T = null; }
  if (drag.kind === 'liquify' && drag.work) { renderSelCache(); }
  drag = null; rootMark(); proj = studio.snapshot().project; renderGuides(); drawSel(); syncUI();
}
const rootMark = () => document.querySelector('.app').classList.toggle('drawing', !!drag && drag.kind !== 'vp');
const rawPressure = (e,last,kind=e.pointerType) => penPressure(e,last,kind);
function showPenPressure(p){const v=$('pressure-readout');if(v){const t=Math.round(p*100)+'%';if(v.textContent!==t)v.textContent=t}}
// Sensitivity: how much pressure (stylus) or speed (finger, mouse) changes the line. 0 is even, 50 is natural.
// A finger has no pressure, so a quick stroke comes out lighter and a slow one fuller, and strokes start fine.
const FEEL = !QS.has('test') || QS.has('sense');
const feels = (t) => t === 'pencil' || ['ribbon', 'halftone', 'rainbow', 'foliage', 'stamp', 'wash'].includes(t);
function feel(e, pr, d, kind=e.pointerType) {
  const k = prefs.sense / 50, t = selectedTool();
  if (kind === 'pen') return pressureSensitivity(pr,prefs.sense);
  if (!FEEL || !k || !feels(t)) return pr;
  if (!d) return .5 - .16 * k;
  const dt = Math.max(1, e.timeStamp - d.t), v = Math.hypot(e.clientX - d.x, e.clientY - d.y) / dt; d.t = e.timeStamp; d.x = e.clientX; d.y = e.clientY;
  d.p += (.5 + k * (.16 - .46 * Math.min(1, v / 1.5)) - d.p) * Math.min(1, dt / 70);
  return Math.max(.06, Math.min(1, d.p));
}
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
  if (drag && drag.kind === 'draw') { studio.cancel(drag.id); drag = null; rootMark(); drawSel(); }  // never commit phantom ink (tap rules use time + movement)
  else if (drag) cancelDrag();
  const [p, q] = [...touches.values()];
  gesture = { kind: 'pinch', V0: { ...V }, p0: { ...p }, q0: { ...q }, d0: Math.hypot(q.x - p.x, q.y - p.y), snap: { snapped: null } };
  clearTimeout(idleTimer);
}
function updatePinch() {
  if(viewFixed)return;
  const [p, q] = [...touches.values()], { p0, q0, d0 } = gesture;
  const c0 = { x: (p0.x + q0.x) / 2, y: (p0.y + q0.y) / 2 }, c1 = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  const usable = d0 >= 10;                                   // fingers almost on top of each other: pan only
  const k = usable ? clampScale(zoomOf(gesture.V0), Math.hypot(q.x - p.x, q.y - p.y) / d0) : 1;
  const rot = usable ? Math.atan2(q.y - p.y, q.x - p.x) - Math.atan2(q0.y - p0.y, q0.x - p0.x) : 0;
  const M = mul({ a: 1, b: 0, c: 0, d: 1, e: c1.x - c0.x, f: c1.y - c0.y }, mul(about(c0.x, c0.y, k, rot), gesture.V0));
  V = snapRotation(M, c1.x, c1.y, gesture.snap); holdPage(); ui.userView = true; showView();
}
function startPan(pointer, x, y) { gesture = { kind: 'pan', pointer, last: { x, y } }; clearTimeout(idleTimer); }
// The page can be moved freely but never lost: a good part of it always stays in view.
function holdPage() {
  const q = corners().map(([x, y]) => apply(V, x, y)), x0 = Math.min(...q.map((p) => p.x)), x1 = Math.max(...q.map((p) => p.x)), y0 = Math.min(...q.map((p) => p.y)), y1 = Math.max(...q.map((p) => p.y)), mx = Math.min(W * .3, (x1 - x0) * .5), my = Math.min(H * .3, (y1 - y0) * .5);
  const dx = x1 < mx ? mx - x1 : x0 > W - mx ? W - mx - x0 : 0, dy = y1 < my ? my - y1 : y0 > H - my ? H - my - y0 : 0;
  if (dx || dy) V = { ...V, e: V.e + dx, f: V.f + dy };
}
function panBy(dx, dy) { if(viewFixed)return; V = { ...V, e: V.e + dx, f: V.f + dy }; holdPage(); ui.userView = true; showView(); }
function zoomAt(cx, cy, k) { k = clampScale(zoomOf(V), k); V = mul(about(cx, cy, k, 0), V); holdPage(); ui.userView = true; showView(); }
function endGesture() { gesture = null; settleNow(); }
function abortTouches() { if (gesture && gesture.kind === 'pinch') gesture = null; if (touches.size) suppressTouches = true; if (tap) tap.eligible = false; settleNow(); }
function resetView() { if (drag) cancelDrag(); if (ui.edit) setEdit(false); ui.userView = false; computeView(); rebuild(); hint('View fitted to the page.'); }
const penDrawing = () => drag && drag.pointerType === 'pen';

view.addEventListener('pointerdown', (e) => {
  if(libraryBusy)return;
  if (e.pointerType === 'pen' && !prefs.penPolicySet) {
    prefs.penPolicySet = true; prefs.fingerDraw = false; writePrefs();
    hint('Stylus active. Enable finger drawing in Brushes.');
  }
  // Palm contacts can reach the screen before the pen. The stylus takes ownership
  // of the drawing immediately; latched touch contacts cannot start gestures until released.
  if(e.pointerType==='pen'){
    if(drag && drag.pointerType==='touch')cancelDrag();
    if(gesture && touches.size){gesture=null;settleNow();}
    if(touches.size){suppressTouches=true;if(tap)tap.eligible=false;}
    showPenPressure(rawPressure(e,.5));
  }
  if (e.pointerType === 'touch') {
    const [x, y] = localXY(e); touches.set(e.pointerId, { x, y, x0: x, y0: y });
    capture(e)
    if (suppressTouches || penDrawing()) return;            // palm on screen while the pen draws
    const now = performance.now();
    if (touches.size === 1) tap = { start: now, max: 1, moved: 0, eligible: true };
    else if (tap) { tap.max = Math.max(tap.max, touches.size); if (now - tap.start > 160 || tap.moved > 12) tap.eligible = false; }
    // A second contact during a long stroke should not cancel the ink on a fixed view.
    if(viewFixed && drag && touches.size>=2 && tap && !tap.eligible){
      suppressTouches=true;return;
    }
    if (touches.size >= 2) { if (ui.sheet && sheetOverlays()) openSheet(null); startPinch(); return; }
    if (!prefs.fingerDraw && !ui.edit&&!refMoveMode) { if (ui.sheet && sheetOverlays()) { openSheet(null); return; } startPan(e.pointerId, x, y); return; }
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
  const p = toDoc(e), special = ui.special;
  if(refMoveMode&&proj.reference?.visible){if(!onPage(p))return;drag={id:e.pointerId,kind:'reference',start:p,orig:proj.reference,pointerType:e.pointerType};capture(e);return;}
  if (special === 'pick') { if (!onPage(p)) return; drag = { id: e.pointerId, kind: 'pick', last: p, color: colourAt(p), pointerType: e.pointerType }; capture(e); queueLive(); return; }
  if (special !== 'select' && !onPage(p)) return;
  const l = selected();
  if ((!proMode||!['measure','calibrate'].includes(proMode.mode))&&(!l.visible || l.locked)) { hint(l.locked ? 'This layer is locked. Unlock it in Layers to draw.' : 'This layer is hidden. Show it in Layers to draw.'); return; }
  if(proMode){
    drag={id:e.pointerId,kind:'pro',start:p,pointerType:e.pointerType,layerId:studio.selectedId(),geometryRevision:studio.geometryRevision()};
    capture(e);updateProDraft(p);return;
  }
  if(labelPending){placeArchitectureLabel(p);return;}
  if (special === 'select') { startSelect(e); return; }
  if (special === 'liquify') { drag = { id: e.pointerId, kind: 'liquify', last: p, work: null, pointerType: e.pointerType }; capture(e); queueLive(); return; }
  const tool = selectedTool();
  if(tool==='area'){
    drag={id:e.pointerId,kind:'area',start:p,pointerType:e.pointerType};capture(e);return;
  }
  if(tool === 'sketch'){
    drag = { id:e.pointerId, kind:'shape', sketch:true, start:p, artPressure:rawPressure(e,.5), pointerType:e.pointerType, layerId:studio.selectedId(), geometryRevision:studio.geometryRevision(), family:null, style:styleFor('sketch') };
    capture(e); updateShape(p); return;
  }
  if (tool === 'line' && (axis!=='0' || prefs.shape !== 'line' || (prefs.snapAngle && !proj.assist) || (proj.assist && proj.geometry.mode > 3))) {
    drag = { id: e.pointerId, kind: 'shape', start: p, pointerType: e.pointerType }; capture(e);
    updateShape(p); return;
  }
  applyStyle();
  studio.setPressureCurve(e.pointerType === 'pen' && tool === 'pencil' ? prefs.curve : IDENTITY);   // no fake pressure for mouse/finger
  const raw0 = rawPressure(e, .5), pr = feel(e, raw0);
  if (!studio.begin(e.pointerId, { ...p, pressure: pr }, { cssPerDoc: zoomOf(V), timeMs: e.timeStamp })) { hint('Stroke not added. Capacity: '+capacityHint()+'. Check the selected layer or export a backup.'); return; }
  drag = { id: e.pointerId, kind: 'draw', check: checking && tool==='pencil' && proj.geometry.mode<=3 ? [toScreen(p)] : null, pointerType: e.pointerType, lastPressure: raw0, last: p, acceptedPressure: pr, feel: { p: pr, t: e.timeStamp, x: e.clientX, y: e.clientY } }; capture(e); queueLive(); syncUI();
});
view.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) {
    const [x, y] = localXY(e), t = touches.get(e.pointerId);
    touches.set(e.pointerId, { ...t, x, y });
    if (tap) tap.moved = Math.max(tap.moved, Math.hypot(x - t.x0, y - t.y0));
    if ((suppressTouches && drag?.id!==e.pointerId) || (penDrawing() && !(drag && drag.id === e.pointerId))) return;
    if (gesture && gesture.kind === 'pinch') { if (touches.size >= 2) updatePinch(); return; }
  }
  if (gesture && gesture.kind === 'pan' && gesture.pointer === e.pointerId) {
    const [x, y] = localXY(e); panBy(x - gesture.last.x, y - gesture.last.y); gesture.last = { x, y }; return;
  }
  if (gesture || !drag || e.pointerId !== drag.id) return;
  rootMark();
  if(drag.kind==='area')return;
  if(drag.kind==='pro'){updateProDraft(toDoc(e));return;}
  if(drag.kind==='reference'){const p=toDoc(e);refDraft=moveReference(drag.orig,PAGE,p.x-drag.start.x,p.y-drag.start.y);renderPaper();return;}
  if (drag.kind === 'select') { moveSelect(e); return; }
  if (drag.kind === 'pick') { const p = clampPage(toDoc(e)); drag.last = p; drag.color = colourAt(p); queueLive(); return; }
  if (drag.kind === 'liquify') {
    const p = toDoc(e), d = drag, r = prefs.size.liquify, L = Math.hypot(p.x - d.last.x, p.y - d.last.y); if (L * zoomOf(V) < 2) return;
    const n = Math.min(12, Math.ceil(L / (r * .3))), sx = (p.x - d.last.x) / n, sy = (p.y - d.last.y) / n;
    for (let i = 0; i < n; i++) { const w = pushStrokes(d.work || selected().strokes, d.last.x + sx * i, d.last.y + sy * i, sx, sy, r, PAGE); if (w) { d.work = w; d.dirty = true; } }
    d.last = p; queueLive(); return;
  }
  if (drag.kind === 'vp') { const p = toDoc(e); const target = { x: drag.orig.x + p.x - drag.start.x, y: drag.orig.y + p.y - drag.start.y }; if (studio.setVP(drag.index, target)) { proj = studio.snapshot().project; renderGuides(); } return; }
  if (drag.kind === 'shape') {
    if(drag.sketch&&e.pointerType==='pen')drag.artPressure += .25*(rawPressure(e,drag.artPressure)-drag.artPressure);
    updateShape(toDoc(e)); return;
  }
  const evs=samplesFor(e),kind=drag.pointerType;
  const minD=sampleThreshold(kind,zoomOf(V));
  for (const ev of evs) {
    const raw = rawPressure(ev, drag.lastPressure,kind), pr = feel(ev, raw, drag.feel,kind); drag.lastPressure = raw;
    const q = clampPage(toDoc(ev));
    if (drag.check && drag.check.length<8192) drag.check.push(toScreen(q));
    if (drag.last && Math.hypot(q.x - drag.last.x, q.y - drag.last.y) < minD && Math.abs(pr - drag.acceptedPressure) < (kind==='pen'?.012:.035)) continue; // keep meaningful pressure changes
    drag.last = q; drag.acceptedPressure = pr;
    studio.sample(drag.id, { ...q, pressure: pr }, { timeMs: ev.timeStamp });
  }
  if(kind==='pen')showPenPressure(drag.lastPressure);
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
      if (quick && t.max === 2 && studio.undo()) { setPick([]); changed(); hint('Undo (two-finger tap).'); }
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
  if(d.kind==='reference'){const p=toDoc(e),r=moveReference(d.orig,PAGE,p.x-d.start.x,p.y-d.start.y);drag=null;rootMark();refDraft=null;if(r.cx!==d.orig.cx||r.cy!==d.orig.cy){if(studio.setReference(r))changed();else renderPaper();}else renderPaper();syncRefUI();hint('Reference positioned. Drag again or tap Done.');return;}
  if(d.kind==='pro'){updateProDraft(toDoc(e));drag=null;rootMark();finishPro(d);return;}
  if(d.sketch||(d.kind==='shape'&&axis!=='0'))updateShape(toDoc(e));
  drag = null; rootMark();
  if (d.kind === 'select') { endSelect(d); return; }
  if (d.kind === 'pick') { setColor(d.color); chooseTool(ui.beforePick && ui.beforePick !== 'pick' && ui.beforePick !== 'eraser' ? ui.beforePick : 'pencil'); hint('Colour picked: ' + d.color + '.'); return; }
  if (d.kind === 'liquify') {
    if (!d.work) { drawSel(); hint('Drag across lines on this layer to push them.'); return; }
    const r = studio.editStrokes(studio.selectedId(), d.work); if (r.ok) changed(); else { rebuild(); hint(r.reason === 'size-limit' ? 'This drawing is full. Export a project backup.' : 'Push not applied (' + r.reason + ').'); } return;
  }
  if(d.kind==='area'){
    const p=toDoc(e);
    if(onPage(p)&&Math.hypot(p.x-d.start.x,p.y-d.start.y)*zoomOf(V)<12)addAreaPoint(p);
    return;
  }
  if (d.kind === 'vp') { proj = studio.snapshot().project; computeView(); changed(); return; }
  if (d.kind === 'shape') { commitShapeDraft(); return; }
  const ok = studio.end(d.id, { ...clampPage(toDoc(e)), pressure: d.pointerType === 'pen' ? feel(e,d.lastPressure,undefined,'pen') : d.acceptedPressure }, { timeMs: e.timeStamp });
  if (!ok) { drawSel(); syncUI(); if(studio.lastCommitError()==='size-limit') hint('Stroke not added. Capacity: '+capacityHint()+'. Export a project backup.'); return; }
  // Incremental: only the new stroke is painted into the selected layer cache.
  proj = studio.snapshot().project;
  for (const s of selected().strokes.slice(ui.mirror && !studio.tool().startsWith('gradient-') ? -2 : -1)) paintStroke(selCache.getContext('2d'), s, X);
  drawSel(); syncUI(); scheduleSave();
  if(d.check)checkPencil([...d.check,toScreen(clampPage(toDoc(e)))]);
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
  e.preventDefault(); if (drag || viewFixed) return;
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
  if (pick.list.length && !ui.edit) {
    const s = e.shiftKey ? 40 : 4, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (d) { e.preventDefault(); applyPick(matrix(0, 0, 1, 0, ...d)); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); document.querySelector('[data-sel=delete]').click(); return; }
    if (e.key === 'Escape') { e.preventDefault(); setPick([]); return; }
  }
  if(ui.area&&!ui.edit&&e.key==='Enter'){e.preventDefault();commitArea();return;}
  if(ui.area&&!ui.edit&&e.key==='Escape'&&(face||areaPoints.length)){e.preventDefault();$('area-cancel').click();return;}
  const zk = { '+': 1.25, '=': 1.25, '-': .8, '_': .8 }[e.key];
  if (zk) { e.preventDefault(); zoomAt(W / 2, H / 2, zk); settleSoon(); return; }
  if (e.key === '0') { e.preventDefault(); resetView(); return; }
  if (e.key === 'Escape' && ui.edit) { e.preventDefault(); setEdit(false); return; }
  if (!viewFixed && (e.key === '[' || e.key === ']')) { e.preventDefault(); V = mul(about(W / 2, H / 2, 1, (e.key === ']' ? 15 : -15) * Math.PI / 180), V); ui.userView = true; showView(); settleSoon(); return; }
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
  const z = Math.round(zoomOf(V) / fitZoom() * 100); $('zoom-chip').textContent = z + '%'; if (!$('zoom-strip').hidden) $('zoom-range').value = Math.log2(z / 100);
  const deg = Math.round(angleOf(V) * 180 / Math.PI);
  b.hidden = (!ui.userView || !$('zoom-strip').hidden || innerWidth < 760) && !ui.edit;   // phones read and reset the zoom in the top bar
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
 if(okay&&!repeatMode&&!face){if(areaMaterial){paintStroke(c,{tool:'fill',points:areaPoints,style:{...styleFor('area',1),kind:areaMaterial,opacity:.65}},X);c.beginPath();pts.forEach(({x,y},i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}else{c.fillStyle=prefs.color;c.globalAlpha=.22;c.fill();c.globalAlpha=1;}}
 c.stroke();c.setLineDash([]);
 if(face){
   c.strokeStyle=prefs.color;c.lineWidth=Math.max(dpr,prefs.size.line*zoomOf(V)*dpr);
   for(const path of surfaceLines()||[]){
     c.beginPath();
     for(const p of path){const q=apply(X,p.x,p.y);c.lineTo(q.x,q.y);}
     c.stroke();
   }
 }
 const windows=repeatPolygons();if(windows){c.fillStyle=prefs.color;c.globalAlpha=.65;for(const polygon of windows){c.beginPath();polygon.forEach((p,i)=>{const q=apply(X,p.x,p.y);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y);});c.closePath();c.fill();}c.globalAlpha=1;}
 c.fillStyle='#2F6F8F';
 if(areaCursor){const q=apply(X,areaCursor.x,areaCursor.y);c.beginPath();c.moveTo(q.x-8*dpr,q.y);c.lineTo(q.x+8*dpr,q.y);c.moveTo(q.x,q.y-8*dpr);c.lineTo(q.x,q.y+8*dpr);c.stroke();}
 for(const {x,y} of pts){c.beginPath();c.arc(x,y,3*dpr,0,Math.PI*2);c.fill();}
 c.restore();
}
function syncArea(){
 $('area-controls').hidden=!ui.area||bucketMode||ui.edit||!!ui.sheet;
 $('area-apply').textContent=face?faceNames[face]+' '+areaPoints.length+'/4':repeatMode?'Repeat':areaMaterial?'Paint':'Fill';
 $('area-apply').disabled=ui.storageBlocked||!(face?surfaceLines():repeatMode?repeatPolygons():validArea(areaPoints,PAGE.width,PAGE.height))||selected().locked||!selected().visible;
 $('area-back').disabled=!areaPoints.length;
 $('area-cancel').disabled=!face&&!areaPoints.length;
 const quiet=ui.edit||!!ui.sheet||ui.clean;
 $('sel-controls').hidden=quiet||!pick.list.length;
 $('rail').style.visibility=ui.edit&&innerWidth>900?'hidden':'';
 $('shape-strip').hidden=quiet||!!proMode||refMoveMode||selectedTool()!=='line';
 syncPro();syncRefUI();
}
function clearArea(){face=null;areaPoints=[];areaLayer=null;areaCursor=null;syncArea();queueLive();}
function addAreaPoint(p){
 if(bucketMode){applyBucket(p);return;}
 // Explicit Apply prevents accidental closure of tiny polygons.
 if(face&&areaPoints.length>=4){hint('Apply the preview or remove a corner.');return;}
 if(repeatMode&&areaPoints.length>=4){hint('Four corners selected. Repeat or remove the last point.');return;}
 if(areaPoints.length>=AREA_LIMIT){hint('64 corners maximum. Fill or remove the last corner.');return;}
 if(areaPoints.some(q=>Math.hypot(p.x-q.x,p.y-q.y)*zoomOf(V)<.5))return;
 areaLayer=studio.selectedId();areaPoints.push({x:p.x,y:p.y});syncArea();queueLive();
 if(face){hint(areaPoints.length<4?'Tap the next corner around the face.':surfaceLines()?'Tap '+faceNames[face]+' to add the lines.':'Choose four corners in order without crossing.');return;}
 if(repeatMode){hint(areaPoints.length<4?'Select the next facade corner ('+areaPoints.length+'/4).':$('area-apply').disabled?'Use a larger convex face or fewer objects.':'Preview ready. Tap Repeat.');}
 else if(areaPoints.length>2&&$('area-apply').disabled)hint('Use at least three corners without crossing the boundary.');
 else hint(HINTS.area);
}
function commitArea(){
 if(drag||libraryBusy||ui.storageBlocked||$('area-apply').disabled)return;
 if(face){
   const edges=surfaceLines();
   if(!edges)return;
   const result=studio.commitShape({kind:'subdivision',tool:'pen',geometryRevision:studio.geometryRevision(),layerId:areaLayer,edges,style:styleFor('line')});
   if(!result.ok){hint('Could not draw the face · '+result.reason);return;}
   chooseTool('pencil');changed();hint('Plane added. One undo removes it.');return;
 }
 const windows=repeatMode?repeatPolygons():null;
 const res=studio.commitShape({kind:repeatMode?'facade-array':'area',tool:'fill',geometryRevision:studio.geometryRevision(),layerId:areaLayer,edges:repeatMode?windows:[areaPoints],style:{...styleFor('area',1),...(!repeatMode&&areaMaterial?{kind:areaMaterial}:{})}});
 if(!res.ok){hint((repeatMode?'Repeat':'Fill')+' not added · '+res.reason);return;}
 clearArea();changed();hint(repeatMode?windows.length+' objects added. One undo removes the array.':areaMaterial?MATERIALS[areaMaterial].name+' surface painted.':'Area filled. One undo removes the color.');
}
$('area-apply').onclick=commitArea;
function applyBucket(p){
 if(drag||libraryBusy||ui.storageBlocked||selected().locked||!selected().visible)return;
 const doc=renderDocument({...studio.snapshot().project,paper:undefined},1,PAGE),ctx=doc.getContext('2d');
 let r;try{r=bucketPolygon(ctx.getImageData(0,0,doc.width,doc.height).data,doc.width,doc.height,Math.floor(p.x),Math.floor(p.y),Number($('bucket-tolerance').value));}finally{doc.width=doc.height=1;}
 if(!r.ok){hint('Bucket: '+({'open-region':'Close the outline first.','region-has-holes':'This region has holes. Use Fill Area.','complex-region':'Outline too complex for this preview. Use Fill Area.','tiny-region':'Region too small.'}[r.reason]||r.reason));return;}
 const res=studio.commitShape({kind:'area',tool:'fill',geometryRevision:studio.geometryRevision(),layerId:studio.selectedId(),edges:[r.points],style:styleFor('area',1)});
 if(!res.ok){hint('Bucket not added · '+res.reason);return;}changed();hint('Region filled. One undo removes it.');
}
$('bucket-start').onclick=()=>{if(drag||gesture||touches.size||libraryBusy||ui.storageBlocked)return;if(ui.edit)setEdit(false);clearPro();clearArea();labelPending=null;areaMaterial=null;repeatMode=false;bucketMode=true;ui.special=null;ui.area=true;ui.sketch=false;studio.setTool('pencil');openSheet(null);syncUI();view.focus();hint('Tap inside a closed, simple color region.');};
$('repeat-preset').addEventListener('change',()=>{const presets={window:[6,8,18],door:[3,1,8],column:[5,1,8],tile:[8,8,5],baluster:[8,1,5]};const p=presets[$('repeat-preset').value];if(!p)return;['repeat-columns','repeat-rows','repeat-gap'].forEach((id,i)=>$(id).value=p[i]);syncArea();queueLive();});
$('repeat-start').onclick=()=>{if(drag||gesture||touches.size||libraryBusy||ui.storageBlocked)return;if(ui.edit)setEdit(false);if($('repeat-preset').value==='custom'){const last=selected().strokes.filter(s=>s.tool==='fill').at(-1);customMotif=normalizeMotif(last?.points);if(!customMotif){hint('Draw a filled shape on this layer first.');return;}}else customMotif=null;clearPro();clearArea();labelPending=null;areaMaterial=null;bucketMode=false;repeatMode=true;ui.special=null;ui.area=true;ui.sketch=false;studio.setTool('pencil');openSheet(null);syncUI();view.focus();hint('Tap four facade corners in order, starting at top left.');};
for(const id of ['repeat-columns','repeat-rows','repeat-gap','repeat-preset'])$(id).addEventListener('input',()=>{syncArea();queueLive();});
$('area-cancel').onclick=()=>face?chooseTool('pencil'):clearArea();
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
  if(!drag.sketch && prefs.shape==='line' && axis!=='0' && proj.geometry.mode<=3){
    const target=axis==='h'?{x:a.x+1,y:a.y}:axis==='v'?{x:a.x,y:a.y+1}:proj.geometry.vps[+axis-1];
    const edges=directedEdge(a,p,target,PAGE.width,PAGE.height);
    shapeDraft={edges,ok:true,style:styleFor('line')};
    queueLive();return;
  }
  // 4 and 5 point: Assist bends the line along the true curve through its start, like a curved ruler.
  if (proj.assist && proj.geometry.mode > 3 && (drag.sketch || prefs.shape === 'line')) {
    const r = constrainCurve(proj.geometry, a, clampPage(p), { assist: true, maxAngleDeg: 60, lockedFamily: drag.family }), far = Math.hypot(p.x - a.x, p.y - a.y) * zoomOf(V);
    if (far >= 14 && r.family) drag.family = r.family;
    const n = r.points.length - 1, pts = r.points.map((q, i) => ({ ...clampPage(q), pressure: drag.sketch ? drag.artPressure * Math.min(1, .35 + 5 * Math.min(i, n - i) / n) : .5 }));
    shapeDraft = { edges: far >= 2 ? [pts] : [], ok: true, tool: drag.sketch ? 'pencil' : 'pen', style: drag.sketch ? drag.style : styleFor('line'), layerId: studio.selectedId(), geometryRevision: studio.geometryRevision() };
    queueLive(); return;
  }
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
  shapeDraft = { edges, ok, style: styleFor('line') };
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

$('view-pin').onclick=()=>{
  if(drag||gesture||touches.size)return;
  settleNow();viewFixed=!viewFixed;
  const button=$('view-pin');
  button.setAttribute('aria-pressed',String(viewFixed));
  button.querySelector('.lbl').textContent=viewFixed?'Fixed':'Move';
  button.querySelector('path').setAttribute('d',viewFixed?'M8 10V7a4 4 0 0 1 8 0v3M12 14v3':'M8 10V7a4 4 0 0 1 8 0M12 14v3');
  hint(viewFixed?'View fixed. Zoom controls still work.':'Use two fingers to zoom, pan or rotate.');
};
$('desk-gallery').onclick=()=>$('open-project-shortcut').click();
$('desk-new').onclick=()=>{openSheet(null);$('new-page').click();};
$('axis-readout').onclick=()=>openSheet('persp');
for(const b of document.querySelectorAll('[data-axis]'))b.onclick=()=>{
  if(drag||gesture||touches.size)return;
  if(ui.edit)setEdit(false);
  axis=b.dataset.axis;prefs.shape='line';
  chooseTool('line');openSheet(null);
  hint(axis==='0'?'Standard ruler. Assist follows the nearest direction when enabled.':'Ruler locked to '+$('axis-readout').textContent+'.');
};
$('divisions').oninput=()=>{
  const n=$('divisions').value;
  $('div-count').textContent=n+' × '+n;syncArea();queueLive();
};
for(const b of document.querySelectorAll('[data-face]'))b.onclick=()=>{
  if(drag||gesture||touches.size||ui.storageBlocked)return;
  if(ui.edit)setEdit(false);
  chooseTool('area');face=b.dataset.face;openSheet(null);syncUI();
  hint('Tap four corners in order around the surface.');
};
// ---------- sheets ----------
function openSheet(name) {
  if(name&&!drag){if(proMode)clearPro();if(refMoveMode)clearRefMove();}
  if(name){$('zoom-strip').hidden=true;$('zoom-chip').setAttribute('aria-expanded','false');}
  if(ui.sheet==='file')closeGallery();
  if (ui.sheet === name) name = null;
  ui.sheet = name; renaming = null;
  for (const s of document.querySelectorAll('.sheet')) s.hidden = s.id !== 'sheet-' + name;
  for (const b of document.querySelectorAll('[data-sheet]')) b.setAttribute('aria-expanded', String(b.dataset.sheet === name));
  if (name === 'layers') renderLayerPanel();
  if (name === 'color') renderColorPanel();
  if (name === 'brush') renderBrushPanel();
  if (name === 'tools') renderPapers();
  syncArea();
}
// Phones have one brush button: first tap returns to your brush, next tap opens the library.
const oneBrush = () => false; // Pencil and brush library are now separate one-tap controls.
for (const b of document.querySelectorAll('[data-sheet]')) b.addEventListener('click', () => {
  if (b.dataset.sheet === 'brush' && ui.sheet !== 'brush' && oneBrush() && !LIBRARY.includes(selectedTool()) && !drag) { if (ui.edit) setEdit(false); if (ui.sheet) openSheet(null); chooseTool(prefs.last); return; }
  openSheet(b.dataset.sheet);
});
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
  $('size').max=maxSize(t); $('size').disabled=['area','select','pick'].includes(t)||t.startsWith('gradient-');renderLibrary(t);$('size').value = prefs.size[t]??1; $('size-out').textContent = $('size').disabled?'—':prefs.size[t];
  for(const b of document.querySelectorAll('[data-art-tool]'))b.setAttribute('aria-pressed',String(b.dataset.artTool===t));
  $('f-sense').style.display = feels(t) ? '' : 'none'; $('sense').value = prefs.sense; $('sense-out').textContent = prefs.sense ? prefs.sense + '%' : 'Even';
  $('stab').value = prefs.stab; $('stab-out').textContent = prefs.stab + '%';
  $('f-stab').style.display = steady(t) ? '' : 'none';
  $('f-op').style.display = fades(t) ? '' : 'none'; $('ink-opacity').value = prefs.op[t] ?? 100; $('ink-opacity-out').textContent = (prefs.op[t] ?? 100) + '%';
  $('brush-preview').style.display = LIBRARY.includes(t) || ui.special ? 'none' : '';
  $('f-curve').hidden = t !== 'pencil';
  $('f-shapes').hidden = t !== 'line';
  $('snap-angle').setAttribute('aria-pressed', String(prefs.snapAngle));
  $('f-depth').hidden = prefs.shape !== 'box' || t !== 'line';
  $('depth').value = prefs.boxDepth; $('depth-out').textContent = prefs.boxDepth + '%';
  $('finger-draw').setAttribute('aria-pressed', String(prefs.fingerDraw));
  for (const b of document.querySelectorAll('[data-curve]')) b.setAttribute('aria-pressed', String(JSON.stringify(CURVES[b.dataset.curve]) === JSON.stringify(prefs.curve)));
  $('brush-note').textContent = {
    pencil: 'Graphite with paper grain. With a stylus, the curve sets how pressure becomes width and darkness. Lighter pen force is preserved. Use Soft for a more sensitive response; fingers use speed rather than true pressure.',
    soft:'Feathered round brush. Use layer opacity for intensity. This first version uses a fixed falloff, not pressure-driven width.',
    'gradient-linear':'Color to transparent across the page, along your drag direction.',
    'gradient-radial':'Color to transparent from the center outwards.',
    area: 'Fill a polygon in the selected colour. Use layer opacity for a lighter wash.',
    sketch: 'Straight centreline, graphite grain and soft ends. The Width slider sets the overall line weight.',
    pen: 'Technical pen: one even line weight, like a fineliner. Pressure is ignored on purpose.',
    line: prefs.shape === 'line' ? 'Straight line. Assist follows the perspective; with Assist off, angle snap locks to 15° steps.' : 'Each shape is one undo step. Corners stay sharp.',
    eraser: 'Erases only the selected layer.',
  }[t] ?? HINTS[t] ?? '';
  drawBrushPreview(); drawCurve();
}
const fades = (t) => t !== 'eraser' && !ui.special;
const SHORT = { pen: 'Pen', soft: 'Soft', 'gradient-linear':'Linear light', 'gradient-radial':'Radial light' };
const SAMPLE = { pencil: 7, pen: 5, marker: 20, wash: 34, soft: 34, foliage: 26, ribbon: 24, halftone: 40, glow: 6, rainbow: 9, chain: 13, stamp: 30 };
// Cards show the brush itself, drawn by the same engine in the current colour.
function sampleCard(c, tool, kind) {
  const d = Math.min(devicePixelRatio || 1, 2), w = 116, h = kind ? 40 : 52; c.width = w * d; c.height = h * d; const g = c.getContext('2d'), pts = [];
  if (tool === 'glow') { g.fillStyle = '#1F232B'; g.fillRect(0, 0, c.width, c.height); }
  for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push({ x: 14 + 88 * u, y: h * (.5 + .2 * Math.sin(u * 6.283)), pressure: tool === 'pencil' ? .25 + .6 * Math.sin(u * Math.PI) : .5 }); }
  paintStroke(g, { tool, points: pts, style: { width: kind ? 20 : (SAMPLE[tool]||1), color: prefs.color, kind: kind || prefs.kind[tool] } }, affine(d));
}
function cards(box, list, on, choose) {
  const key = list.map((x) => x.id).join() + prefs.color + JSON.stringify(prefs.kind);
  if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...list.map((x) => { const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'); b.type = 'button'; b.dataset.card = x.id; n.textContent = x.name; b.append(c, n); b.onclick = () => choose(x.id); sampleCard(c, x.tool || x.id, x.kind); return b; })); }
  for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.card === on));
}
function renderLibrary(t) {
  cards($('brush-lib'), LIBRARY.map((id) => ({ id, name: SHORT[id] || TOOL_NAMES[id] })), t, (id) => { if (drag) return; if (ui.edit) setEdit(false); const same = selectedTool() === id; chooseTool(id); if ((same || !prefs.kind[id]) && sheetOverlays()) openSheet(null); });
  const kinds = t === 'chain' ? CHAINS : t === 'stamp' ? STAMPS : null; $('kind-lib').hidden = !kinds;
  if (kinds) cards($('kind-lib'), kinds.map((k) => ({ id: k.id, name: k.name, tool: t, kind: k.id })), prefs.kind[t], (id) => { prefs.kind[t] = id; writePrefs(); syncUI(); });
}
function renderPapers() {
  const box = $('papers'), now = proj.paper || 'plain';
  if (!box.children.length) box.append(...PAPER_LIST.map((p) => { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.dataset.paper = p.id; c.width = 96; c.height = 80; const g = c.getContext('2d'); g.beginPath(); g.rect(0, 0, 96, 80); fillPaper(g, p.id, affine(.5)); b.append(c, p.name); b.onclick = () => { if (!drag && studio.setPaper(p.id)) { changed(); renderPapers(); hint(p.name + ' paper. It is saved and exported with the drawing.'); } }; return b; }));
  for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.paper === now));
}
function syncRail() {
  const t = face?'line':selectedTool(), sized = !(['area', 'select', 'pick'].includes(t) || t.startsWith('gradient-'));
  $('rail-size').disabled = !sized; $('rail-op').disabled = !fades(t);
  $('rail-size').firstChild.textContent = sized ? Math.round(prefs.size[t]) : '–'; $('rail-op').firstChild.textContent = fades(t) ? prefs.op[t] ?? 100 : '–';
  $('q-size').disabled = !sized; $('q-op').disabled = !fades(t);
  if (sized) $('q-size').value = 100 * Math.sqrt((prefs.size[t] - 1) / (maxSize(t) - 1)); $('q-op').value = prefs.op[t] ?? 100;      // fine steps at small sizes
}
// Quick knobs: drag up for more, down for less, with the true size shown beside the finger. Arrow keys work too.
function setSize(t, v) { prefs.size[t] = Math.max(1, Math.min(maxSize(t), Math.round(v))); }
function setOpacity(t, v) { v = Math.max(5, Math.min(100, Math.round(v))); if (v === 100) delete prefs.op[t]; else prefs.op[t] = v; }
for (const id of ['rail-size', 'rail-op']) {
  const b = $(id), isSize = id === 'rail-size', tip = $('knob-tip'); let g = null;
  const value = (t) => isSize ? prefs.size[t] : prefs.op[t] ?? 100, put = (t, v) => { (isSize ? setSize : setOpacity)(t, v); applyStyle(); syncRail(); if(face)queueLive(); };
  const show = (t) => { const r = isSize ? Math.min(150, Math.max(2, prefs.size[t] * (t === 'liquify' ? 2 : 1) * zoomOf(V))) : 56, i = tip.firstChild; tip.hidden = false; tip.classList.toggle('low', innerWidth <= 900); i.style.cssText = `width:${r}px;height:${r}px;background:${prefs.color};opacity:${isSize ? 1 : value(t) / 100}`; tip.lastChild.textContent = value(t) + (isSize ? '' : '%'); };
  b.addEventListener('pointerdown', (e) => { if (drag || b.disabled) return; const t = face?'line':selectedTool(); g = { y: e.clientY, v: value(t), t }; b.setPointerCapture(e.pointerId); show(t); });
  b.addEventListener('pointermove', (e) => { if (!g) return; const d = g.y - e.clientY; put(g.t, isSize ? g.v * Math.exp(d / 70) + d / 25 : g.v + d * .6); show(g.t); });
  const q = $(isSize ? 'q-size' : 'q-op'); q.oninput = () => { const t = face?'line':selectedTool(), u = +q.value; put(t, isSize ? 1 + (maxSize(t) - 1) * (u / 100) ** 2 : u); show(t); }; q.onchange = () => { tip.hidden = true; writePrefs(); };
  const stop = () => { if (g) { g = null; tip.hidden = true; writePrefs(); } }; b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop);
  b.addEventListener('keydown', (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const t = face?'line':selectedTool(); put(t, value(t) + d * (e.shiftKey ? 10 : isSize ? 1 : 5)); writePrefs(); });
}
$('ink-opacity').oninput = (e) => { setOpacity(selectedTool(), +e.target.value); $('ink-opacity-out').textContent = e.target.value + '%'; applyStyle(); syncRail(); if(face)queueLive(); };
$('ink-opacity').onchange = writePrefs;
const GO = { clean: () => setClean(true), full: () => { openSheet(null); $('studio-fullscreen').click(); }, mirror: () => setMirror(!ui.mirror), assist: () => document.querySelector('.bottom [data-toggle=assist]').click(), bucket: () => $('bucket-start').click(), repeat: () => { $('tool-settings').open = true; $('set-repeat').scrollIntoView({ block: 'nearest' }); }, shadow: () => $('shadow-area').click(), shade: () => $('shadow-pencil').click() };
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => { const k = b.dataset.go; if (GO[k]) GO[k](); else { if (ui.edit) setEdit(false); chooseTool(k); openSheet(null); } };
// Messages show for a moment; a save problem stays on screen.
{
  const timers = {}, show = (el) => { el.classList.add('show'); clearTimeout(timers[el.id]); timers[el.id] = setTimeout(() => el.classList.remove('show'), 3200); };
  const read = (el) => { const t = el.textContent; if (!t) return; if (el.id === 'hint') { show(el); return; } const bad = /not saved|could not|paused|too large|another tab|backup/i.test(t); el.classList.toggle('warn', bad); if (/^Opened|^Upgraded/.test(t)) show(el); };
  for (const id of ['hint', 'save']) { new MutationObserver(() => read($(id))).observe($(id), { childList: true, characterData: true, subtree: true }); read($(id)); }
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
$('size').oninput = (e) => { const t = selectedTool(); prefs.size[t] = +e.target.value; $('size-out').textContent = e.target.value; applyStyle(); syncRail(); drawBrushPreview(); };
$('size').onchange = writePrefs;
$('stab').oninput = (e) => { prefs.stab = +e.target.value; $('stab-out').textContent = e.target.value + '%'; applyStyle(); };
$('stab').onchange = writePrefs;
$('sense').oninput = (e) => { prefs.sense = +e.target.value; $('sense-out').textContent = prefs.sense ? prefs.sense + '%' : 'Even'; };
$('sense').onchange = writePrefs;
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
 clearPro();clearArea();areaMaterial=null;labelPending=null;repeatMode=false;bucketMode=false;customMotif=null;ui.special=null;ui.area=area;ui.sketch=false;studio.setTool('pencil');
 openSheet(null);changed();setColor(color);
 if(!area){prefs.size.pencil=36;writePrefs();syncUI();}
 view.focus();
 hint(area?'Tap shadow corners, then Fill. Adjust intensity in Layers.':'Draw textured shading. Adjust brush size and layer opacity.');
}
$('shadow-area').onclick=()=>startShadowLayer(true);
$('shadow-pencil').onclick=()=>startShadowLayer(false);
for(const b of document.querySelectorAll('[data-art-tool]'))b.onclick=()=>{
 if(drag||gesture||touches.size||libraryBusy||ui.storageBlocked)return;
 if(ui.edit)setEdit(false); clearPro();clearArea();repeatMode=false;bucketMode=false;customMotif=null;ui.special=null;setPick([]);ui.area=false;ui.sketch=false;areaMaterial=null;labelPending=null;
 studio.setTool(b.dataset.artTool);syncUI();openSheet(null);view.focus();hint(HINTS[b.dataset.artTool]);
};


// ---------- controls ----------
function setEdit(on) {
  if (drag) cancelDrag();
  if(on){clearRefMove();clearPro();}
  if (on && !ui.edit) { ui.savedView = { V: { ...V }, user: ui.userView, W, H }; ui.userView = false; ui.editOverview = false; if (ui.sheet) openSheet(null); }
  if (!on && ui.edit && ui.savedView) { const saved = ui.savedView; V = { ...saved.V, e: saved.V.e + (W - saved.W) / 2, f: saved.V.f + (H - saved.H) / 2 }; ui.userView = saved.user; ui.savedView = null; }
  ui.edit = on; ui.editOverview = false; computeView(); rebuild(); hint(on ? 'Drag a point or edge arrow. All points shows the wider view. Done returns to drawing.' : HINTS[selectedTool()]); }
for (const b of document.querySelectorAll('[data-tool]')) b.addEventListener('click', () => {
  if (drag) return;
  clearRefMove();clearPro();labelPending=null;areaMaterial=null;
  if (b.dataset.tool === 'line' && selectedTool() === 'line' && !ui.edit && oneBrush()) { openSheet('brush'); return; }   // second tap: angle snap, box depth
  if (ui.edit) setEdit(false);
  if (ui.sheet && ui.sheet !== 'brush' && sheetOverlays()) openSheet(null);
  if(ui.area&&(b.dataset.tool!=='area'||repeatMode||face))clearArea();
  repeatMode=false;bucketMode=false;customMotif=null;
  if(['select','liquify'].includes(b.dataset.tool)){setSpecial(b.dataset.tool);return;}
  ui.special=null;setPick([]);
  ui.area=b.dataset.tool==='area';ui.sketch=b.dataset.tool==='sketch'; studio.setTool(ui.area||ui.sketch?'pencil':b.dataset.tool); syncUI(); hint(HINTS[b.dataset.tool]);
});
for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => {
  if (drag) return;
  const m = +b.dataset.mode;
  clearPro();if (studio.setMode(m)) {
    if(m>3 && checking){checking=false;$('pc-check').setAttribute('aria-pressed','false');}
    if (m > 3 && ui.edit) setEdit(false);
    ui.selectedVP = 0; proj = studio.snapshot().project; computeView(); changed();
    hint(m === 4 ? '4-point: 360° panorama.' : m === 5 ? '5-point: fisheye.' : m + '-point perspective.');
  }
});
for (const b of document.querySelectorAll('[data-toggle]')) b.addEventListener('click', () => {
  if (drag) return; const k = b.dataset.toggle;
  if(k==='assist')axis='0';
  if (studio.setToggle(k, !proj[k])) { changed(); hint(k[0].toUpperCase() + k.slice(1) + (proj[k] ? ' on.' : ' off.')); }
});
$('edit').addEventListener('click', () => { if (drag || gesture || touches.size) return; setEdit(!ui.edit); view.focus(); });
$('guide-opacity').addEventListener('input', e => { const n = Number(e.target.value); if (!Number.isInteger(n) || n < 10 || n > 80) return; prefs.guideOpacity = n; $('guide-opacity-out').textContent = n + '%'; renderGuides(); });
$('guide-opacity').addEventListener('change', writePrefs);
$('guide-density').addEventListener('input', (e) => { prefs.guideDensity = +e.target.value; $('guide-density-out').textContent = DENSITY[prefs.guideDensity][0]; if (!proj.guide) studio.setToggle('guide', true); proj = studio.snapshot().project; renderGuides(); syncUI(); });
$('guide-density').addEventListener('change', () => { writePrefs(); scheduleSave(); });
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
{ // zoom without two fingers
  const strip = $('zoom-strip'), chip = $('zoom-chip'), step = (k) => { if (drag || gesture) return; zoomAt(W / 2, H / 2, k); settleSoon(); };
  chip.onclick = () => { if(ui.sheet)openSheet(null); strip.hidden = !strip.hidden; chip.setAttribute('aria-expanded', String(!strip.hidden)); updateFitButton(); };
  $('zoom-in').onclick = () => step(1.4); $('zoom-out').onclick = () => step(1 / 1.4); $('zoom-fit').onclick = resetView;
  $('zoom-range').oninput = (e) => step(2 ** +e.target.value * fitZoom() / zoomOf(V));
}
function setClean(on) { if(on){clearRefMove();clearPro();}ui.clean = on; rootApp.classList.toggle('clean', on); openSheet(null); $('zoom-strip').hidden = true; $('clean-pill').hidden = !on; if (on) hint(viewFixed?'Canvas fixed. Show tools to unlock.':'Two fingers move and zoom the page.'); }
$('focus-canvas').onclick=()=>{if(!drag&&!gesture)setClean(true)};
$('stylus-settings').onclick=()=>{if(drag||gesture)return;if(selectedTool()!=='pencil')chooseTool('pencil');if(ui.sheet!=='brush')openSheet('brush');$('f-curve').scrollIntoView({block:'nearest'});};
$('clean-show').onclick = () => setClean(false); $('clean-undo').onclick = () => $('undo').click();
$('clean-erase').onclick = () => { if (!drag) chooseTool(selectedTool() === 'eraser' ? prefs.last : 'eraser'); };
$('edit-done').addEventListener('click', () => { if (drag || gesture || touches.size) return; setEdit(false); view.focus(); });
$('undo').addEventListener('click', () => { setPick([]); if (studio.undo()) changed(); });
$('redo').addEventListener('click', () => { setPick([]); if (studio.redo()) changed(); });
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || ['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); $('undo').click(); }
  else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); $('redo').click(); }
});

// ---------- export and project files ----------
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const recordingStatus=$('arch-rec-status');
const recorder=makeTimelapse({key:()=>{const {reference,...art}=studio.snapshot().project;return JSON.stringify(art);},render:max=>renderDocument(studio.snapshot().project,Math.min(1,max/Math.max(PAGE.width,PAGE.height)),PAGE),status:t=>{recordingStatus.textContent=t;}});
function syncRecording(){
 const active=recorder.active(),busy=recorder.busy(),supported=recorder.supported();
 $('arch-rec-start').disabled=active||busy||!supported;
 $('arch-rec-export').disabled=!active||busy;
 $('arch-rec-reset').disabled=(!active&&!recorder.count())||busy;
 if(!supported)recordingStatus.textContent='Video recording is unavailable in this browser.';
}
$('arch-rec-start').onclick=()=>{if(drag||gesture||libraryBusy)return;if(recorder.start()){syncRecording();openSheet(null);hint('Recording drawing stages. Export video when finished.');}};
$('arch-rec-reset').onclick=()=>{if(!recorder.busy()&&confirm('Discard the unsaved recording?')){recorder.reset();syncRecording();}};
$('arch-rec-export').onclick=async()=>{if(drag||gesture||libraryBusy||recorder.busy())return;$('arch-rec-export').disabled=$('arch-rec-reset').disabled=true;const video=await recorder.finish();if(video){download(video.blob,'perspective-sketch-process.'+video.extension);hint('Drawing process exported.');}syncRecording();};
function checkRecording(){if(!recorder.active()&&!recorder.busy())return true;hint('Export or discard the active recording before switching drawings.');return false;}
syncRecording();
async function exportPNG(scale) {
  hint('Preparing image…');
  try {
    const project=studio.snapshot().project,page={width:project.width,height:project.height},referenceImage=await exportReference(project);
    const out = renderDocument(project, scale, page,false,referenceImage);
    const blob = out.convertToBlob ? await out.convertToBlob({ type: 'image/png' }) : await new Promise((r) => out.toBlob(r, 'image/png'));
    if (!blob) throw new Error('empty');
    download(blob, `perspective-sketch-${out.width}x${out.height}.png`); hint(`Exported ${out.width} × ${out.height} PNG.`);
  } catch(e) { hint(e.message?.startsWith('Reference image')?e.message:'Export failed (the device may be low on memory). Your drawing is safe; try the smaller size.'); }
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
async function exportSheetPDF(format){
 if(drag||gesture||libraryBusy)return;
 let out;const b=$('pro-pdf-a3'),a=$('pro-pdf-a4');a.disabled=b.disabled=true;hint('Preparing '+format+' presentation sheet…');
 try{
   const scale=Math.min(2.5,3000/Math.max(PAGE.width,PAGE.height));
   const project=studio.snapshot().project,page={width:project.width,height:project.height},referenceImage=await exportReference(project);
   out=renderDocument(project,scale,page,false,referenceImage);
   const jpeg=out.convertToBlob?await out.convertToBlob({type:'image/jpeg',quality:.94}):await new Promise(r=>out.toBlob(r,'image/jpeg',.94));
   if(!jpeg)throw Error('Image encoding unavailable');
   const pdf=sheetPDF(new Uint8Array(await jpeg.arrayBuffer()),out.width,out.height,format);
   download(pdf,'perspective-sketch-'+format.toLowerCase()+'-sheet.pdf');hint(format+' presentation PDF exported · fit to page.');
 }catch(e){hint(e.message?.startsWith('Reference image')?e.message:'PDF export unavailable. Your drawing is safe; PNG and project backup still work.');}
 finally{if(out)out.width=out.height=1;a.disabled=b.disabled=false;}
}
$('pro-pdf-a4').onclick=()=>exportSheetPDF('A4');$('pro-pdf-a3').onclick=()=>exportSheetPDF('A3');
$('backup').onclick = () => {
  const p = studio.snapshot().project;
  download(new Blob([JSON.stringify({ app: 'perspective-sketch-studio', ...p })], { type: 'application/json' }), 'perspective-sketch-project.json');
  hint('Project file saved. Use Open to bring it back.');
};
function pickStudioFile(){
  if(!checkRecording())return;
 if(inCity||libraryBusy)return;
 if(drag||gesture||touches.size){hint('Finish your current stroke first.');return;}
 $('restore-file').click();
}
$('open-project-shortcut').hidden=inCity;
$('restore').onclick=pickStudioFile;
$('open-project-shortcut').onclick=()=>{if(ui.sheet==='file'&&!$('project-list').hidden){openSheet(null);return;}if(ui.sheet!=='file')openSheet('file');if($('project-list').hidden)$('my-projects').click();};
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
  if(requiresLibrary || activeRecord || hasInk(studio.snapshot().project)){
    await switchLibrary(null,probe,'Imported drawing '+new Date().toLocaleString());return;
  }
  if(libraryBusy||drag||gesture||touches.size){hint('Finish your current stroke first.');return;}
  clearTimeout(saveTimer);clearTimeout(idleTimer);
  clearRefMove();clearPro();clearArea();labelPending=null;areaMaterial=null;studio=probe;PAGE=size;ui.edit=false;ui.savedView=null;ui.userView=false;ui.spaceDown=false;shapeDraft=null;
  labelExports();proj=studio.snapshot().project;computeView();changed();
  if(ui.storageBlocked)$('save').textContent='Autosave paused. Export a project file to keep your work.';
  hint(ui.storageBlocked?'Project opened. Earlier saved data protected.':'Project opened. Undo history starts fresh.');openSheet(null);
};

// Switching is explicit; original localStorage remains untouched.
const makeId=()=> 'p-'+crypto.randomUUID();
function activateRecord(row,engine,size){
  clearTimeout(saveTimer);clearTimeout(idleTimer);
  clearPro();clearArea();labelPending=null;areaMaterial=null;repeatMode=false;bucketMode=false;customMotif=null;ui.special=null;pick.list=[];pick.T=pick.loop=null;ui.area=false;ui.sketch=false;activeRecord=row;studio=engine;PAGE=size;ui.storageBlocked=false;ui.edit=false;ui.savedView=null;ui.userView=false;ui.spaceDown=false;shapeDraft=null;proj=studio.snapshot().project;
  try{sessionStorage.setItem(SESSION_PROJECT,row.id);}catch{}
  labelExports();computeView();rebuild();$('save').textContent='Saved in My drawings';closeGallery();openSheet(null);
}
function decodeRecord(row){
  const size=recordSize(row);if(!size)throw Error('invalid-page');
  const engine=createLayerStudio({...size,largeProject:true}),r=engine.load({getItem:k=>k===STORAGE_KEY?row.raw:null});
  if(!r.ok)throw Error(r.reason);return {engine,size};
}
async function switchLibrary(target,newEngine=null,title='Drawing'){
  if(!checkRecording())return;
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
    const archive=activeRecord||!hasInk(studio.snapshot().project)?[]:[record(makeId(),'Previous drawing',JSON.stringify(studio.snapshot().project))];
    let row,decoded;
    if(newEngine){
      const raw=rawProject(newEngine);
      row=record(makeId(),title,raw);decoded=decodeRecord(row);
      await lib.create([...archive,row]);
    }else{
      row=await lib.read(target);if(!row)throw Error('missing-project');
      decoded=decodeRecord(row);if(archive.length)await lib.create(archive);
    }
    if(archive.length)markKept(archive[0].raw);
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

// Architecture tools use the same validated stroke, layer, undo and file pipeline.
function archReady(){return !drag&&!gesture&&!touches.size&&!libraryBusy&&!ui.storageBlocked;}
function useArchPreset(id){
 if(!archReady())return;const a=ARCH_PRESETS[id];if(!a)return;
 if(ui.edit)setEdit(false);chooseTool(a.tool);setSize(a.tool,a.width);setOpacity(a.tool,a.opacity);setColor(a.color);writePrefs();syncUI();openSheet(null);view.focus();hint(a.name+' · ready');
}
$('arch-use-preset').onclick=()=>useArchPreset($('arch-preset').value);
for(const b of document.querySelectorAll('[data-pro-preset]'))b.onclick=()=>useArchPreset(b.dataset.proPreset);
$('arch-paint-material').onclick=()=>{
 if(!archReady())return;const k=$('arch-material').value,m=MATERIALS[k];if(!m)return;
 if(ui.edit)setEdit(false);chooseTool('area');areaMaterial=k;
 if($('arch-default-color').checked)setColor(m.color);
 openSheet(null);syncUI();view.focus();hint('Tap surface corners in order, starting top-left, then Paint · '+m.name);
};
$('arch-place-label').onclick=()=>{
 if(!archReady())return;
 const text=$('arch-label-text').value.trim(),font=$('arch-label-font').value,size=Number($('arch-label-size').value);
 if(!validLabel(text,font)||!Number.isFinite(size)||size<8||size>160){hint('Enter a label (1–80 characters) and size 8–160.');return}
 if(ui.edit)setEdit(false);chooseTool('pen');labelPending={text,font,size};
 if(ui.mirror)setMirror(false);openSheet(null);view.focus();hint('Tap the top-left position for your label.');
};
function placeArchitectureLabel(p){
 if(!labelPending||drag||gesture||touches.size>1||libraryBusy||ui.storageBlocked)return;
 const {text,font,size}=labelPending,ctx=scratch.getContext('2d');ctx.save();ctx.font=fontFor(font,size);const w=ctx.measureText(text).width;ctx.restore();
 const box=labelBox(p,size,text,PAGE,w);
 if(!box){hint('Label does not fit here. Tap farther inside the page.');return}
 const result=studio.commitShape({kind:'area',tool:'fill',geometryRevision:studio.geometryRevision(),layerId:studio.selectedId(),edges:[box],style:{width:1,color:prefs.color,kind:'sheet-text',text,font}});
 if(!result.ok){hint('Label not placed · '+result.reason);return}
 labelPending=null;changed();hint('Label placed. Select it to move, resize or recolour.');
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&labelPending){labelPending=null;hint('Label placement cancelled.')}});
// Professional drafting tools: pointer drag, live preview, one atomic undo.
function clearPro(){proMode=null;proDraft=null;}
function syncPro(){
 const scale=proj.drawingScale,ok=validScale(scale);
 if(proMode&&['measure','dimension','exact'].includes(proMode.mode)&&(!ok||scale.unit!==proMode.scale.unit||scale.unitsPerDocumentUnit!==proMode.scale.unitsPerDocumentUnit))clearPro();
 $('pro-scale-readout').textContent=ok?formatLength(scale.unitsPerDocumentUnit*100,scale.unit)+' / 100 du':'Not calibrated';
 $('pro-clear-scale').disabled=!ok;
 for(const b of document.querySelectorAll('[data-pro-mode]'))b.disabled=b.dataset.proMode!=='calibrate'&&!ok;
 $('pro-controls').hidden=!proMode||ui.edit||!!ui.sheet||ui.clean;
}
function proMessage(text){$('pro-readout').textContent=text;hint(text);}
function clearRefMove(){refMoveMode=false;refDraft=null;}
function syncRefUI(){
 const r=proj.reference,ready=!!r&&refCache?.data===r.data&&!!refCache.image;
 $('ref-settings').hidden=!r;$('ref-status').textContent=referenceBusy?'Importing…':!r?'No image':!r.visible?'Hidden':refCache?.data===r.data&&refCache.failed?'Cannot decode':!ready?'Loading…':'Visible';
 $('ref-import').disabled=referenceBusy||ui.storageBlocked;$('ref-remove').disabled=!r||referenceBusy||ui.storageBlocked;
 $('ref-move-controls').hidden=!refMoveMode||!r||ui.edit||!!ui.sheet||ui.clean;
 if(!r||!r.visible){clearRefMove();$('ref-move-controls').hidden=true;}
 if(!r)return;
 // Do not fight a slider while the user is moving it.
 if(document.activeElement!==$('ref-opacity')){$('ref-opacity').value=Math.round(r.opacity*100);$('ref-opacity-out').textContent=Math.round(r.opacity*100)+'%';}
 if(document.activeElement!==$('ref-scale')){$('ref-scale').value=Math.round(r.scale*100);$('ref-scale-out').textContent=Math.round(r.scale*100)+'%';}
 $('ref-export').checked=r.includeInExport;$('ref-toggle').setAttribute('aria-pressed',String(r.visible));$('ref-toggle').textContent=r.visible?'Hide reference':'Show reference';
 $('ref-move').disabled=!r.visible||!ready||referenceBusy||ui.storageBlocked;
}
function ensureReference(ref){
 if(!ref)return Promise.resolve(null);
 if(refCache?.data===ref.data)return refCache.promise;
 const cache={data:ref.data,image:null,failed:false,promise:null};refCache=cache;
 cache.promise=decodeReference(ref).then(img=>{cache.image=img;if(refCache===cache&&proj.reference?.data===ref.data){renderPaper();syncRefUI();}return img;}).catch(()=>{cache.failed=true;if(refCache===cache&&proj.reference?.data===ref.data)syncRefUI();return null;});
 return cache.promise;
}
function updateReference(patch,message){
 if(!archReady()||referenceBusy||!proj.reference)return false;
 const r={...proj.reference,...patch};if(!studio.setReference(r)){syncRefUI();hint('Reference change could not be saved.');return false;}
 refDraft=null;changed();if(message)hint(message);return true;
}
$('ref-import').onclick=()=>{if(archReady()&&!referenceBusy)$('ref-file').click();};
$('ref-file').onchange=async e=>{
 const f=e.target.files?.[0];e.target.value='';if(!f||!archReady()||referenceBusy)return;
 const owner=studio;referenceBusy=true;syncRefUI();
 try{const asset=await normalizeReference(f);if(owner!==studio||!archReady())throw Error('Finish drawing and try importing again.');
  const r=initialReference(asset,PAGE);if(!r||!studio.setReference(r))throw Error('There is not enough project storage. Save a backup or use a smaller drawing.');
  clearRefMove();changed();void ensureReference(r);hint('Reference imported. Set opacity, then draw on any layer.');
 }catch(e){hint(e.message||'Could not import this reference.');}
 finally{referenceBusy=false;syncRefUI();}
};
$('ref-remove').onclick=()=>{if(archReady()&&!referenceBusy&&proj.reference&&studio.setReference(null)){clearRefMove();changed();hint('Reference removed. Undo brings it back.');}};
$('ref-toggle').onclick=()=>{if(proj.reference){clearRefMove();updateReference({visible:!proj.reference.visible});}};
$('ref-fit').onclick=()=>updateReference({cx:PAGE.width/2,cy:PAGE.height/2,scale:1},'Reference fitted to sheet.');
$('ref-rotate').onclick=()=>{if(proj.reference)updateReference({rotation:(proj.reference.rotation+90)%360},'Reference rotated.');};
$('ref-export').onchange=e=>updateReference({includeInExport:e.target.checked},e.target.checked?'Reference will be included in PNG/PDF.':'Reference excluded from PNG/PDF.');
for(const [id,prop,out] of [['ref-opacity','opacity','ref-opacity-out'],['ref-scale','scale','ref-scale-out']]){
 const control=$(id);
 control.oninput=()=>{if(!proj.reference||!archReady())return;refDraft={...proj.reference,[prop]:Number(control.value)/100};$(out).textContent=control.value+'%';renderPaper();};
 control.onchange=()=>{refDraft=null;if(!updateReference({[prop]:Number(control.value)/100})){renderPaper();syncRefUI();}};
 control.onblur=()=>{if(refDraft&&!refMoveMode){refDraft=null;renderPaper();}syncRefUI();};
}
$('ref-move').onclick=()=>{if(!archReady()||!proj.reference?.visible)return;if(ui.edit)setEdit(false);chooseTool('pen');openSheet(null);refMoveMode=true;syncUI();view.focus();hint('Drag the reference to position it. Your ink is locked in place.');};
$('ref-move-done').onclick=()=>{if(!drag){clearRefMove();syncUI();renderPaper();hint('Reference position saved.');}};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&refMoveMode&&!drag){clearRefMove();syncUI();renderPaper();hint('Reference move closed.');}});
async function exportReference(project){if(!project.reference?.includeInExport||!project.reference.visible)return null;const img=await ensureReference(project.reference);if(!img)throw Error('Reference image could not be decoded. Hide it or uncheck Include image in PNG/PDF.');return img;}
const modeText={calibrate:'Drag across a known-length segment',measure:'Drag to measure a flat length',dimension:'Drag between dimension endpoints',exact:'Drag in the desired direction',symbol:'Drag a box to place the symbol'};
function startPro(mode,symbol){
 if(!archReady())return;
 const scale=proj.drawingScale,length=Number($(mode==='calibrate'?'pro-known':'pro-length').value);
 if(mode!=='calibrate'&&mode!=='symbol'&&!validScale(scale)){hint('Calibrate the sheet first.');return;}
 if(['calibrate','exact'].includes(mode)&&(!(length>0)||length>1e6||!Number.isFinite(length))){hint('Enter a positive length up to 1,000,000.');return;}
 if(mode==='symbol'&&!validSymbol(symbol))return;
 if(ui.edit)setEdit(false);chooseTool('pen');if(ui.mirror)setMirror(false);
 openSheet(null);
 proMode={mode,symbol,length,unit:$('pro-unit').value,scale,angle:Number($('pro-angle').value),side:$('pro-dim-side').checked?-1:1};
 syncUI();view.focus();proMessage(modeText[mode]);
}
function updateProDraft(b){
 if(!drag||drag.kind!=='pro'||!proMode)return;
 const a=drag.start,p=proMode,screenDistance=Math.hypot(b.x-a.x,b.y-a.y)*zoomOf(V);
 const style={color:prefs.color,width:Math.max(1,Math.min(6,prefs.size.pen||2))};
 let points=[a,b],tool=null,ok=screenDistance>=4,msg=modeText[p.mode];
 if(p.mode==='calibrate'){const scale=calibrate(a,b,p.length,p.unit);ok=ok&&!!scale;if(ok)msg='Calibrate '+formatLength(p.length,p.unit);}
 if(p.mode==='measure'){const m=measurement(a,b,p.scale);ok=ok&&!!m;if(m)msg=formatLength(m.length,m.unit);}
 if(p.mode==='dimension'){
   points=dimensionQuad(a,b,p.side)||[a,b];if(points.length===4){tool='fill';Object.assign(style,{kind:'dimension',scale:p.scale});msg=formatLength(measurement(a,b,p.scale).length,p.scale.unit);}else ok=false;
 }
 if(p.mode==='exact'){const r=exactLine(a,b,p.scale,p.length,p.angle);if(r){points=r.points;tool='pen';msg=formatLength(p.length,p.scale.unit)+' · '+Math.round(r.angleDeg)+'°';}else ok=false;}
 if(p.mode==='symbol'){points=symbolQuad(a,b)||[a,b];if(points.length===4){tool='fill';Object.assign(style,{kind:'arch-symbol',symbol:p.symbol});msg=SYMBOLS[p.symbol].name;}else ok=false;}
 ok=ok&&points.every(onPage)&&(!tool||tool!=='fill'||validArea(points,PAGE.width,PAGE.height));
 proDraft={points,tool,style,ok,end:b};proMessage(ok?msg:screenDistance<4?modeText[p.mode]:'Keep the entire mark on the sheet');drawOver();
}
function finishPro(d){
 const preview=proDraft,p=proMode;proDraft=null;
 if(!preview?.ok||!p){drawOver();syncUI();return;}
 if(p.mode==='calibrate'){
   const s=calibrate(d.start,preview.end,p.length,p.unit);
   clearPro();if(studio.setDrawingScale(s)){changed();hint('Scale calibrated · '+formatLength(s.unitsPerDocumentUnit*100,s.unit)+' per 100 document units');}else{syncUI();hint('Calibration could not be saved.');}return;
 }
 if(p.mode==='measure'){drawOver();return;}
 const r=studio.commitShape({kind:preview.tool==='fill'?'area':'ruler',tool:preview.tool,layerId:d.layerId,geometryRevision:d.geometryRevision,edges:[preview.points],style:preview.style});
 if(r.ok){changed();proMessage(p.mode==='symbol'?'Symbol placed · drag to place another':p.mode==='dimension'?'Dimension placed · drag to place another':'Exact line drawn · drag to draw another');}
 else{drawOver();hint('Mark not added · '+r.reason);}
}
for(const b of document.querySelectorAll('[data-pro-mode]'))b.onclick=()=>startPro(b.dataset.proMode);
for(const b of document.querySelectorAll('[data-pro-symbol]')){
 b.onclick=()=>startPro('symbol',b.dataset.proSymbol);
 const svg=b.querySelector('svg');for(const path of SYMBOLS[b.dataset.proSymbol].paths){const p=document.createElementNS('http://www.w3.org/2000/svg','polyline');p.setAttribute('points',path.map(x=>x.join(',')).join(' '));svg.append(p);}
}
$('pro-clear-scale').onclick=()=>{if(archReady()&&studio.setDrawingScale(null)){clearPro();changed();hint('Calibration reset. Existing dimensions keep their original calibration.');}};
$('pro-cancel').onclick=()=>{if(drag)return;clearPro();syncUI();drawOver();hint('Precision tool closed.');};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&proMode&&!drag){clearPro();syncUI();drawOver();hint('Precision tool closed.');}});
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
if(FRESH&&loaded.ok&&!activeRecord){
  try{
    const kept=await keepDrawing(),size=screenPage(),engine=createLayerStudio(size);
    if(kept){clearAutosave(engine);hint('New page. Your last drawing is in My drawings.');}
    studio=engine;PAGE=size;labelExports();$('save').textContent='';
  }catch{/* My drawings is unavailable here: keep the last drawing open rather than hide it */}
}
if(QS.has('resume')){QS.delete('resume');history.replaceState(null,'',location.pathname+(QS.size?'?'+QS:''));}
loadedOnce=true;
proj = studio.snapshot().project;
setVisibleHeight();window.visualViewport?.addEventListener('resize',setVisibleHeight,{passive:true});window.addEventListener('resize',setVisibleHeight,{passive:true});
new ResizeObserver(resize).observe(view);
resize();
if (!$('hint').textContent) hint(prefs.toured ? HINTS[studio.tool()] : 'Canvas fixed. Tap the lock to move. Two fingers tap to undo.');
if (!prefs.toured) { prefs.toured = true; writePrefs(); }
if (new URLSearchParams(location.search).has('test')) {
  window.__studio = { get studio(){return studio;}, X: () => ({ ...X }), V: () => ({ ...V }), dpr: () => dpr, render: (scale) => renderDocument(studio.snapshot().project, scale, PAGE),
    screenPixels: () => ['below', 'sel', 'above'].map((n) => { const c = cv[n], d = cx[n].getImageData(0, 0, c.width, c.height).data; let h1 = 0, h2 = 0, nz = 0; for (let i = 0; i < d.length; i++) { h1 = (h1 + d[i] * (i % 9973 + 1)) % 2147483647; if (d[i]) nz++; } return [h1, nz, d.length]; }),
    screenDiff: () => { const snap = ['below', 'sel', 'above'].map((n) => cx[n].getImageData(0, 0, cv[n].width, cv[n].height).data.slice()); rebuild(); let max = 0, count = 0; ['below', 'sel', 'above'].forEach((n, k) => { const d = cx[n].getImageData(0, 0, cv[n].width, cv[n].height).data, o = snap[k]; for (let i = 0; i < d.length; i++) { const df = Math.abs(d[i] - o[i]); if (df > max) max = df; if (df > 2) count++; } }); return { max, count }; },
    exportHash: (scale) => { const c = renderDocument(studio.snapshot().project, scale, PAGE), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + d[i]) | 0; return h; },
    marker: (i) => { const m = markerPos(proj.geometry, i); return { x: m.x, y: m.y, off: m.off, lineOutside: !!m.lineOutside }; },
    prefs, toClient: (x, y) => { const r = view.getBoundingClientRect(), p = toScreen({ x, y }); return [r.left + p.x, r.top + p.y]; }, setView: (M) => { V = M; ui.userView = true; setX(); rebuild(); } };
}

