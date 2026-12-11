// Studio adapter v0.2 (beta). UI, view and rendering: Claude.
// Engine (geometry, strokes, undo/redo, storage): ChatGPT studio-geometry.mjs / studio-state.mjs v0.1.
import { LINE_ROLES } from './line-roles.mjs';
import { guideLines } from './studio-geometry.mjs';
import { createStudio } from './studio-state.mjs';

const PAGE = { width: 1200, height: 1600 };
const studio = createStudio(PAGE);
const view = document.getElementById('view');
const [bgCv, inkCv, liveCv] = ['bg', 'ink', 'live'].map(() => view.appendChild(document.createElement('canvas')));
const bg = bgCv.getContext('2d'), ink = inkCv.getContext('2d'), live = liveCv.getContext('2d');
const $ = (id) => document.getElementById(id);

const C = { stage: '#E6E2D7', paper: '#F7F4EC', grid: 'rgba(120,110,90,.28)', vp1: '#2F6F8F', vp2: '#9A4F2B', vp3: '#5B5E8F', horizon: '#2F6F8F' };
const FAMILY_COLOR = { vp1: C.vp1, vp2: C.vp2, vp3: C.vp3 };
const DEFAULT_SIZE = { pencil: 4, pen: 6, line: 4, eraser: 30 };
const HIT = 28;                       // CSS px radius for grabbing a vanishing point
const GRID_STEP = 100;                // document units

const ui = { edit: false, selected: 0, size: { ...DEFAULT_SIZE }, color: '#2E3238', storageBlocked: false };
let W = 1, H = 1, dpr = 1, T = { s: 1, ox: 0, oy: 0 };
let drag = null;                      // {id, kind:'draw'|'vp', index}
let liveQueued = false, saveTimer = 0;

// ---------- view transform ----------
function computeView() {
  const g = studio.snapshot().project.geometry;
  let x0 = 0, y0 = 0, x1 = PAGE.width, y1 = PAGE.height;
  if (ui.edit) {                       // zoom out so off-page points can be reached
    for (const v of g.vps) {
      x0 = Math.min(x0, Math.max(v.x, -1.6 * PAGE.width)); x1 = Math.max(x1, Math.min(v.x, 2.6 * PAGE.width));
      y0 = Math.min(y0, Math.max(v.y, -1.2 * PAGE.height)); y1 = Math.max(y1, Math.min(v.y, 2.2 * PAGE.height));
    }
    const px = (x1 - x0) * .06, py = (y1 - y0) * .06; x0 -= px; x1 += px; y0 -= py; y1 += py;
  }
  const m = ui.edit ? 8 : 14;
  const s = Math.min((W - 2 * m) / (x1 - x0), (H - 2 * m) / (y1 - y0));
  T = { s, ox: (W - (x1 - x0) * s) / 2 - x0 * s, oy: (H - (y1 - y0) * s) / 2 - y0 * s };
}
const toScreen = (p) => ({ x: p.x * T.s + T.ox, y: p.y * T.s + T.oy });
function toDoc(e) {
  const r = view.getBoundingClientRect();
  return { x: (e.clientX - r.left - T.ox) / T.s, y: (e.clientY - r.top - T.oy) / T.s };
}
const onPage = (p) => p.x >= 0 && p.y >= 0 && p.x <= PAGE.width && p.y <= PAGE.height;
const clampPage = (p) => ({ x: Math.min(PAGE.width, Math.max(0, p.x)), y: Math.min(PAGE.height, Math.max(0, p.y)) });

function resize() {
  if (drag) cancelDrag();
  const r = view.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(window.devicePixelRatio || 1, 3);
  for (const cv of [bgCv, inkCv, liveCv]) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  computeView(); renderAll();
}

// ---------- rendering ----------
function line(c, a, b) { const p = toScreen(a), q = toScreen(b); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); }

function renderBackground() {
  const { project: pr } = studio.snapshot(), g = pr.geometry, c = bg;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = C.stage; c.fillRect(0, 0, W, H);
  const tl = toScreen({ x: 0, y: 0 }), pw = PAGE.width * T.s, ph = PAGE.height * T.s;
  c.save(); c.shadowColor = 'rgba(0,0,0,.16)'; c.shadowBlur = 14; c.shadowOffsetY = 2;
  c.fillStyle = C.paper; c.fillRect(tl.x, tl.y, pw, ph); c.restore();

  c.save(); c.beginPath(); c.rect(tl.x, tl.y, pw, ph);
  if (!ui.edit) c.clip();
  if (pr.grid) {
    c.strokeStyle = C.grid; c.lineWidth = LINE_ROLES.grid; c.beginPath();
    for (let x = GRID_STEP; x < PAGE.width; x += GRID_STEP) line(c, { x, y: 0 }, { x, y: PAGE.height });
    for (let y = GRID_STEP; y < PAGE.height; y += GRID_STEP) line(c, { x: 0, y }, { x: PAGE.width, y });
    c.stroke();
  }
  const showGuide = pr.guide || ui.edit;
  if (showGuide) {
    const lines = guideLines(g, g.mode === 1 ? 20 : 14);
    for (const fam of ['vp1', 'vp2', 'vp3']) {
      const L = lines.filter((l) => l.family === fam); if (!L.length) continue;
      const vp = g.vps[+fam.slice(2) - 1];
      c.strokeStyle = FAMILY_COLOR[fam]; c.globalAlpha = .5; c.lineWidth = LINE_ROLES.construction; c.beginPath();
      for (const l of L) {
        if (ui.edit) { line(c, vp, l.points[0]); line(c, vp, l.points[1]); } else line(c, l.points[0], l.points[1]);
      }
      c.stroke(); c.globalAlpha = 1;
    }
    // Horizon: dashed so it never depends on colour alone.
    if (g.mode <= 3) {
      c.strokeStyle = C.horizon; c.lineWidth = LINE_ROLES.horizon; c.setLineDash([7, 5]); c.beginPath();
      const a = ui.edit ? { x: -10 * PAGE.width, y: g.horizon } : { x: 0, y: g.horizon };
      const b = ui.edit ? { x: 11 * PAGE.width, y: g.horizon } : { x: PAGE.width, y: g.horizon };
      line(c, a, b); c.stroke(); c.setLineDash([]);
    }
  }
  c.restore();
  if (ui.edit) {                       // page outline helps orientation while zoomed out
    c.strokeStyle = 'rgba(29,42,58,.35)'; c.lineWidth = 1; c.strokeRect(tl.x + .5, tl.y + .5, pw - 1, ph - 1);
  }
  if (showGuide) drawHandles(c, g);
}

function drawHandles(c, g) {
  g.vps.forEach((v, i) => {
    const fam = 'vp' + (i + 1), col = FAMILY_COLOR[fam];
    let p = toScreen(v), off = false;
    const cx = Math.min(W - 16, Math.max(16, p.x)), cy = Math.min(H - 16, Math.max(16, p.y));
    if (cx !== p.x || cy !== p.y) { off = true; p = { x: cx, y: cy }; }
    c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 1.5;
    if (off) {                         // arrow at the edge pointing toward a far point
      const t = toScreen(v), a = Math.atan2(t.y - p.y, t.x - p.x);
      c.save(); c.translate(p.x, p.y); c.rotate(a);
      c.beginPath(); c.moveTo(9, 0); c.lineTo(-5, -6); c.lineTo(-5, 6); c.closePath(); c.fill(); c.restore();
    } else {
      c.beginPath(); c.arc(p.x, p.y, 4.5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(p.x, p.y, 11, 0, Math.PI * 2); c.stroke();
      if (ui.edit && i === ui.selected) { c.lineWidth = 2.5; c.beginPath(); c.arc(p.x, p.y, 17, 0, Math.PI * 2); c.stroke(); }
    }
    c.font = '600 11px system-ui, sans-serif'; c.fillStyle = col;
    c.fillText(String(i + 1), p.x + 13, p.y - 10);
  });
}

function strokeWidth(st) {
  if (st.style) return st.style.width;
  return DEFAULT_SIZE[st.tool] || 4;
}
function paintStroke(c, st, s, ox, oy) {
  const pts = st.points; if (pts.length < 2) return;
  const w = strokeWidth(st) * s;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (st.tool === 'eraser') { c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000'; c.globalAlpha = 1; }
  else {
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = st.style ? st.style.color : '#2E3238';
    c.globalAlpha = st.tool === 'pencil' ? .82 : 1;   // graphite reads lighter than ink
  }
  const uniform = pts.every((p) => p.pressure === pts[0].pressure);
  if (uniform || st.tool === 'line' || st.tool === 'eraser') {
    c.lineWidth = w * (st.tool === 'eraser' || st.tool === 'line' ? 1 : .6 + .8 * pts[0].pressure);
    c.beginPath(); c.moveTo(pts[0].x * s + ox, pts[0].y * s + oy);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x * s + ox, pts[i].y * s + oy);
    c.stroke();
  } else {                              // stylus pressure: per-segment width
    for (let i = 1; i < pts.length; i++) {
      c.lineWidth = w * (.6 + .8 * (pts[i - 1].pressure + pts[i].pressure) / 2);
      c.beginPath(); c.moveTo(pts[i - 1].x * s + ox, pts[i - 1].y * s + oy); c.lineTo(pts[i].x * s + ox, pts[i].y * s + oy); c.stroke();
    }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
function clipToPage(c) {
  const tl = toScreen({ x: 0, y: 0 });
  c.beginPath(); c.rect(tl.x, tl.y, PAGE.width * T.s, PAGE.height * T.s); c.clip();
}
function renderInk() {
  const c = ink; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  c.save(); clipToPage(c);
  for (const st of studio.snapshot().project.strokes) paintStroke(c, st, T.s, T.ox, T.oy);
  c.restore();
}
function renderLive() {
  liveQueued = false;
  const c = live; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const a = studio.snapshot().active; if (!a) return;
  c.save(); clipToPage(c);
  if (a.tool === 'eraser') {           // show the eraser path as a soft outline; real erase on commit
    c.strokeStyle = 'rgba(29,42,58,.25)'; c.lineWidth = strokeWidth(a) * T.s; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); a.points.forEach((p, i) => { const q = toScreen(p); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }); c.stroke();
  } else paintStroke(c, a, T.s, T.ox, T.oy);
  if (a.tool === 'line' && a.assisted) {  // feedback: which family the line follows
    const q = toScreen(a.points[1]);
    c.fillStyle = FAMILY_COLOR[a.family] || C.horizon; c.beginPath(); c.arc(q.x, q.y, 5, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}
const queueLive = () => { if (!liveQueued) { liveQueued = true; requestAnimationFrame(renderLive); } };
function renderAll() { renderBackground(); renderInk(); renderLive(); syncUI(); }

// ---------- UI state ----------
function syncUI() {
  const sn = studio.snapshot(), pr = sn.project;
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(!ui.edit && b.dataset.tool === sn.tool));
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(+b.dataset.mode === pr.geometry.mode));
  for (const b of document.querySelectorAll('[data-toggle]')) b.setAttribute('aria-pressed', String(pr[b.dataset.toggle]));
  for (const b of document.querySelectorAll('[data-color]')) b.setAttribute('aria-pressed', String(b.dataset.color === ui.color));
  $('edit').setAttribute('aria-pressed', String(ui.edit));
  $('undo').disabled = !sn.canUndo; $('redo').disabled = !sn.canRedo;
  $('size').value = ui.size[sn.tool];
  view.classList.toggle('edit', ui.edit);
  applyStyle();
}
function applyStyle() {
  const t = studio.snapshot().tool;
  studio.setStyle({ width: ui.size[t], color: ui.color });
}
function hint(t) { $('hint').textContent = t; }
const HINTS = {
  pencil: 'Pencil: sketch freely. Size and colour are in the top bar.',
  pen: 'Pen: firm ink. A stylus draws with pressure.',
  line: 'Line: drag start to end. With Assist, it follows the nearest perspective direction.',
  eraser: 'Eraser: drag over lines to remove them. Undo brings them back.',
};

// ---------- persistence ----------
function scheduleSave() {
  if (ui.storageBlocked) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    let r; try { r = studio.save(localStorage); } catch { r = { ok: false, reason: 'storage-unavailable' }; }
    $('save').textContent = r.ok ? 'Saved on this device' : r.reason === 'active-stroke' ? '' : 'Not saved (' + r.reason + '). Export PNG to keep your work.';
    if (r.reason === 'active-stroke') scheduleSave();
  }, 500);
}
function changed() { renderInk(); renderBackground(); syncUI(); scheduleSave(); }

// ---------- input ----------
function cancelDrag() {
  if (!drag) return;
  if (drag.kind === 'draw') studio.cancel(drag.id);
  drag = null; renderLive(); syncUI();
}
function pressureOf(e) { return e.pointerType === 'pen' && Number.isFinite(e.pressure) ? Math.min(1, Math.max(0, e.pressure)) : .5; }
function nearestVP(e) {
  const g = studio.snapshot().project.geometry, r = view.getBoundingClientRect();
  let best = -1, bd = HIT;
  g.vps.forEach((v, i) => {
    let p = toScreen(v); p = { x: Math.min(W - 16, Math.max(16, p.x)), y: Math.min(H - 16, Math.max(16, p.y)) };
    const d = Math.hypot(e.clientX - r.left - p.x, e.clientY - r.top - p.y);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

view.addEventListener('pointerdown', (e) => {
  if (drag) return;                                    // one pointer at a time
  if (e.button !== undefined && e.button > 0) return;
  if (ui.edit) {
    const i = nearestVP(e); if (i < 0) return;
    ui.selected = i; drag = { id: e.pointerId, kind: 'vp', index: i };
    view.setPointerCapture(e.pointerId); renderBackground(); return;
  }
  const p = toDoc(e); if (!onPage(p)) return;          // strokes must start on the paper
  applyStyle();
  if (!studio.begin(e.pointerId, { ...p, pressure: pressureOf(e) })) return;
  drag = { id: e.pointerId, kind: 'draw' };
  view.setPointerCapture(e.pointerId); queueLive(); syncUI();
});
view.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.kind === 'vp') {
    // Keep the screen position of a dragged point stable while the view is zoomed out.
    if (studio.setVP(drag.index, toDoc(e))) renderBackground();
    return;
  }
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of (evs.length ? evs : [e])) studio.sample(drag.id, { ...clampPage(toDoc(ev)), pressure: pressureOf(ev) });
  queueLive();
});
function finish(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (d.kind === 'vp') { computeView(); changed(); return; }
  const ok = studio.end(d.id, { ...clampPage(toDoc(e)), pressure: pressureOf(e) });
  renderLive(); if (ok) changed(); else syncUI();
}
view.addEventListener('pointerup', finish);
view.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) cancelDrag(); });
view.addEventListener('lostpointercapture', (e) => { if (drag && e.pointerId === drag.id) cancelDrag(); });

view.addEventListener('keydown', (e) => {
  if (!ui.edit) return;
  const g = studio.snapshot().project.geometry;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ui.selected = (ui.selected + 1) % g.vps.length; renderBackground(); hint('Point ' + (ui.selected + 1) + ' selected. Arrow keys move it.'); return; }
  const step = e.shiftKey ? 100 : 10, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (!d) return;
  e.preventDefault();
  const v = g.vps[ui.selected];
  if (studio.setVP(ui.selected, { x: v.x + d[0], y: v.y + d[1] })) { computeView(); changed(); }
});

// ---------- controls ----------
function setEdit(on) {
  if (drag) cancelDrag();
  ui.edit = on; computeView(); renderAll();
  hint(on ? 'Drag a numbered point (arrows at the edge are far away). Tap Points again to draw.' : HINTS[studio.snapshot().tool]);
}
for (const b of document.querySelectorAll('[data-tool]')) b.addEventListener('click', () => {
  if (drag) return;
  if (ui.edit) setEdit(false);
  studio.setTool(b.dataset.tool); syncUI(); hint(HINTS[b.dataset.tool]);
});
for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => {
  if (drag) return;
  if (studio.setMode(+b.dataset.mode)) { ui.selected = 0; computeView(); changed(); hint(+b.dataset.mode + '-point perspective. Use Points to place the vanishing points.'); }
});
for (const b of document.querySelectorAll('[data-toggle]')) b.addEventListener('click', () => {
  if (drag) return;
  const k = b.dataset.toggle;
  if (studio.setToggle(k, !studio.snapshot().project[k])) changed();
});
for (const b of document.querySelectorAll('[data-color]')) b.addEventListener('click', () => { ui.color = b.dataset.color; syncUI(); });
$('size').addEventListener('input', (e) => { ui.size[studio.snapshot().tool] = +e.target.value; applyStyle(); });
$('edit').addEventListener('click', () => setEdit(!ui.edit));
$('undo').addEventListener('click', () => { if (studio.undo()) changed(); });
$('redo').addEventListener('click', () => { if (studio.redo()) changed(); });
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); $('undo').click(); }
  else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); $('redo').click(); }
});

// Export replays the stored document strokes at full page size; it never upscales the screen.
$('export').addEventListener('click', () => {
  const inkOut = document.createElement('canvas'); inkOut.width = PAGE.width; inkOut.height = PAGE.height;
  const ic = inkOut.getContext('2d');
  for (const st of studio.snapshot().project.strokes) paintStroke(ic, st, 1, 0, 0);
  const out = document.createElement('canvas'); out.width = PAGE.width; out.height = PAGE.height;
  const oc = out.getContext('2d'); oc.fillStyle = C.paper; oc.fillRect(0, 0, PAGE.width, PAGE.height); oc.drawImage(inkOut, 0, 0);
  out.toBlob((blob) => {
    if (!blob) { hint('Export failed. Your drawing is still here.'); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'perspective-sketch-studio.png';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    hint('Exported a 1200 × 1600 PNG.');
  }, 'image/png');
});

// ---------- start ----------
let loaded; try { loaded = studio.load(localStorage); } catch { loaded = { ok: false, reason: 'storage-unavailable' }; }
if (!loaded.ok && loaded.reason !== 'missing') {
  ui.storageBlocked = true;            // never overwrite stored data we could not read
  $('save').textContent = 'Saved project could not be opened (' + loaded.reason + '). Autosave paused; export to keep new work.';
} else if (loaded.ok) $('save').textContent = 'Opened your saved drawing';
new ResizeObserver(resize).observe(view);
resize();
hint(HINTS[studio.snapshot().tool]);
