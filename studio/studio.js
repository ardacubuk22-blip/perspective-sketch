// Studio adapter v0.3 (beta). UI, view, rendering and art direction: Claude.
// Engine: ChatGPT studio-geometry.mjs, studio-state.mjs (v0.1) and studio-layers.mjs / studio-stabilize.mjs (v0.3).
import { LINE_ROLES } from './line-roles.mjs';
import { guideLines } from './studio-geometry.mjs';
import { createLayerStudio, STORAGE_KEY } from './studio-layers.mjs';
import { PAPER, DEFAULT_WIDTH, makeCanvas, sizeCanvas, paintStroke, renderLayer, compositeLayers, renderDocument } from './studio-render.mjs';

const PAGE = { width: 1200, height: 1600 };
const PREFS_KEY = 'psst-ui-v1';
const studio = createLayerStudio(PAGE);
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
const TOOL_NAMES = { pencil: 'Pencil', pen: 'Technical pen', line: 'Straight line', eraser: 'Eraser' };
const HINTS = {
  pencil: 'Pencil: graphite on paper. Press lighter for a finer line.',
  pen: 'Technical pen: even line weight for clean linework.',
  line: 'Line: drag from start to end. Assist bends it toward the vanishing point.',
  eraser: 'Eraser: removes only from the selected layer.',
};

// ---------- preferences (tool settings, not artwork) ----------
const prefs = Object.assign({ size: { ...DEFAULT_WIDTH }, color: '#2E3238', recent: [], stab: 30, press: 70 }, readPrefs());
function readPrefs() { try { const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); return p && typeof p === 'object' ? sanitizePrefs(p) : {}; } catch { return {}; } }
function sanitizePrefs(p) {
  const out = {}, hex = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  if (p.size && typeof p.size === 'object') { out.size = { ...DEFAULT_WIDTH }; for (const k in DEFAULT_WIDTH) if (Number.isFinite(p.size[k]) && p.size[k] >= 1 && p.size[k] <= 60) out.size[k] = p.size[k]; }
  if (hex(p.color)) out.color = p.color.toUpperCase();
  if (Array.isArray(p.recent)) out.recent = p.recent.filter(hex).slice(0, 8);
  for (const k of ['stab', 'press']) if (Number.isFinite(p[k]) && p[k] >= 0 && p[k] <= 100) out[k] = p[k];
  return out;
}
function writePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* preferences are optional */ } }

// ---------- view ----------
const ui = { edit: false, selectedVP: 0, storageBlocked: false, sheet: null };
let W = 1, H = 1, dpr = 1, T = { s: 1, ox: 0, oy: 0 }, X = { s: 1, ox: 0, oy: 0, minW: 1 };
let proj = studio.snapshot().project;
let drag = null, liveQueued = false, saveTimer = 0;

function computeView() {
  const g = proj.geometry;
  let x0 = 0, y0 = 0, x1 = PAGE.width, y1 = PAGE.height;
  if (ui.edit) {
    for (const v of g.vps) {
      x0 = Math.min(x0, Math.max(v.x, -1.6 * PAGE.width)); x1 = Math.max(x1, Math.min(v.x, 2.6 * PAGE.width));
      y0 = Math.min(y0, Math.max(v.y, -1.2 * PAGE.height)); y1 = Math.max(y1, Math.min(v.y, 2.2 * PAGE.height));
    }
    const px = (x1 - x0) * .06, py = (y1 - y0) * .06; x0 -= px; x1 += px; y0 -= py; y1 += py;
  }
  const m = ui.edit ? 8 : 12;
  const s = Math.min((W - 2 * m) / (x1 - x0), (H - 2 * m) / (y1 - y0));
  T = { s, ox: (W - (x1 - x0) * s) / 2 - x0 * s, oy: (H - (y1 - y0) * s) / 2 - y0 * s };
  X = { s: T.s * dpr, ox: T.ox * dpr, oy: T.oy * dpr, minW: Math.max(1, dpr * .6) };
}
const toScreen = (p) => ({ x: p.x * T.s + T.ox, y: p.y * T.s + T.oy });
function toDoc(e) { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.left - T.ox) / T.s, y: (e.clientY - r.top - T.oy) / T.s }; }
const onPage = (p) => p.x >= 0 && p.y >= 0 && p.x <= PAGE.width && p.y <= PAGE.height;
const clampPage = (p) => ({ x: Math.min(PAGE.width, Math.max(0, p.x)), y: Math.min(PAGE.height, Math.max(0, p.y)) });

function resize() {
  if (drag) cancelDrag();
  const r = view.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2);       // cap: the screen buffers stay ~20 MB on phones
  const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
  for (const n of names) sizeCanvas(cv[n], pw, ph);
  sizeCanvas(selCache, pw, ph); sizeCanvas(scratch, pw, ph);
  computeView(); rebuild();
}

// ---------- rendering ----------
const pageRectDev = () => [Math.round(X.ox), Math.round(X.oy), Math.round(PAGE.width * X.s), Math.round(PAGE.height * X.s)];
function clipPage(c) { c.beginPath(); c.rect(...pageRectDev()); c.clip(); }
function selected() { return proj.layers.find((l) => l.id === proj.selectedLayerId); }
function selIndex() { return proj.layers.findIndex((l) => l.id === proj.selectedLayerId); }

function renderPaper() {
  const c = cx.paper; c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = C.stage; c.fillRect(0, 0, cv.paper.width, cv.paper.height);
  const [x, y, w, h] = pageRectDev();
  c.save(); c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 12 * dpr; c.shadowOffsetY = 2 * dpr;
  c.fillStyle = PAPER; c.fillRect(x, y, w, h); c.restore();
  if (proj.grid) {
    c.save(); clipPage(c); c.strokeStyle = C.grid; c.lineWidth = LINE_ROLES.grid * dpr; c.beginPath();
    for (let gx = GRID_STEP; gx < PAGE.width; gx += GRID_STEP) { const sx = Math.round(gx * X.s + X.ox) + .5; c.moveTo(sx, y); c.lineTo(sx, y + h); }
    for (let gy = GRID_STEP; gy < PAGE.height; gy += GRID_STEP) { const sy = Math.round(gy * X.s + X.oy) + .5; c.moveTo(x, sy); c.lineTo(x + w, sy); }
    c.stroke(); c.restore();
  }
  if (ui.edit) { c.strokeStyle = 'rgba(29,42,58,.35)'; c.lineWidth = dpr; c.strokeRect(x + .5, y + .5, w - 1, h - 1); }
}
function renderStack(which) {
  const c = cx[which], i = selIndex();
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv[which].width, cv[which].height);
  const list = which === 'below' ? proj.layers.slice(0, i) : proj.layers.slice(i + 1);
  c.save(); clipPage(c); compositeLayers(c, list, X, scratch); c.restore();
}
function renderSelCache() { renderLayer(selCache.getContext('2d'), selected(), X); }
function drawSel() {
  const l = selected(), c = cx.sel;
  cv.sel.style.opacity = String(l.opacity);
  cv.sel.style.display = l.visible ? '' : 'none';
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.sel.width, cv.sel.height);
  c.save(); clipPage(c); c.drawImage(selCache, 0, 0);
  const a = studio.active();
  if (a) paintStroke(c, a, X);       // eraser preview erases only this layer's copy
  c.restore();
  if (a && a.tool === 'line' && a.assisted) {
    const q = toScreen(a.points[1]); c.fillStyle = FAMILY[a.family] || C.horizon;
    c.beginPath(); c.arc(q.x * dpr, q.y * dpr, 4.5 * dpr, 0, Math.PI * 2); c.fill();
  }
}
function renderGuides() {
  const c = cx.guides, g = proj.geometry;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.guides.width, cv.guides.height);
  if (!(proj.guide || ui.edit)) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const L = (a, b) => { const p = toScreen(a), q = toScreen(b); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); };
  c.save();
  if (!ui.edit) { c.beginPath(); c.rect(T.ox, T.oy, PAGE.width * T.s, PAGE.height * T.s); c.clip(); }
  const lines = guideLines(g, g.mode === 1 ? 16 : 12);
  for (const fam of ['vp1', 'vp2', 'vp3']) {
    const fl = lines.filter((l) => l.family === fam); if (!fl.length) continue;
    const vp = g.vps[+fam.slice(2) - 1];
    c.strokeStyle = FAMILY[fam]; c.globalAlpha = .3; c.lineWidth = LINE_ROLES.construction; c.beginPath();
    for (const l of fl) { if (ui.edit) { L(vp, l.points[0]); L(vp, l.points[1]); } else L(l.points[0], l.points[1]); }
    c.stroke(); c.globalAlpha = 1;
  }
  c.strokeStyle = C.horizon; c.lineWidth = LINE_ROLES.horizon; c.setLineDash([7, 5]); c.beginPath();
  L({ x: ui.edit ? -10 * PAGE.width : 0, y: g.horizon }, { x: ui.edit ? 11 * PAGE.width : PAGE.width, y: g.horizon });
  c.stroke(); c.setLineDash([]); c.restore();
  g.vps.forEach((v, i) => {
    const col = FAMILY['vp' + (i + 1)], p = toScreen(v);
    const px = Math.min(W - 16, Math.max(16, p.x)), py = Math.min(H - 16, Math.max(16, p.y)), off = px !== p.x || py !== p.y;
    c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 1.5;
    if (off) { const a = Math.atan2(p.y - py, p.x - px); c.save(); c.translate(px, py); c.rotate(a); c.beginPath(); c.moveTo(9, 0); c.lineTo(-5, -6); c.lineTo(-5, 6); c.closePath(); c.fill(); c.restore(); }
    else {
      c.beginPath(); c.arc(px, py, 4.5, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(px, py, 11, 0, Math.PI * 2); c.stroke();
      if (ui.edit && i === ui.selectedVP) { c.lineWidth = 2.5; c.beginPath(); c.arc(px, py, 17, 0, Math.PI * 2); c.stroke(); }
    }
    c.font = '600 11px system-ui, sans-serif'; c.fillText(String(i + 1), px + 13, py - 10);
  });
}
function rebuild() {
  proj = studio.snapshot().project;
  renderPaper(); renderStack('below'); renderSelCache(); drawSel(); renderStack('above'); renderGuides(); syncUI();
}
const queueLive = () => { if (!liveQueued) { liveQueued = true; requestAnimationFrame(() => { liveQueued = false; drawSel(); }); } };

// ---------- UI sync ----------
function syncUI() {
  const sn = studio.snapshot(), tool = sn.tool;
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(!ui.edit && b.dataset.tool === tool));
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(+b.dataset.mode === proj.geometry.mode));
  for (const b of document.querySelectorAll('[data-toggle]')) b.setAttribute('aria-pressed', String(proj[b.dataset.toggle]));
  $('edit').setAttribute('aria-pressed', String(ui.edit));
  $('undo').disabled = !sn.canUndo; $('redo').disabled = !sn.canRedo;
  $('color-chip').style.background = prefs.color;
  view.classList.toggle('edit', ui.edit);
  applyStyle();
  if (ui.sheet === 'layers' && !renaming) renderLayerPanel();
  if (ui.sheet === 'brush') renderBrushPanel();
}
function applyStyle() {
  const t = studio.snapshot().tool;
  studio.setStyle({ width: prefs.size[t], color: t === 'eraser' ? '#000000' : prefs.color });
  const smooth = (t === 'pencil' || t === 'pen') ? prefs.stab / 100 : 0;
  studio.setSmoothing(smooth, smooth);
}
const hint = (t) => { $('hint').textContent = t; };

// ---------- persistence ----------
function scheduleSave() {
  if (ui.storageBlocked) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    let r; try { r = studio.save(localStorage); } catch { r = { ok: false, reason: 'storage-unavailable' }; }
    if (r.reason === 'active-stroke') return scheduleSave();
    $('save').textContent = r.ok ? 'Saved on this device' : 'Not saved (' + r.reason + '). Save a project file.';
  }, 500);
}
function changed() { rebuild(); scheduleSave(); }

// ---------- input ----------
function cancelDrag() { if (!drag) return; if (drag.kind === 'draw') studio.cancel(drag.id); drag = null; drawSel(); syncUI(); }
function pressureOf(e) {
  if (e.pointerType !== 'pen' || !Number.isFinite(e.pressure) || e.pressure <= 0) return .5;   // pen-up zero is not a taper
  const k = prefs.press / 100;                       // 0 = no pressure response, 1 = full
  return Math.min(1, Math.max(0, .5 + (e.pressure - .5) * k));
}
function nearestVP(e) {
  const r = view.getBoundingClientRect(); let best = -1, bd = HIT;
  proj.geometry.vps.forEach((v, i) => {
    const p = toScreen(v), px = Math.min(W - 16, Math.max(16, p.x)), py = Math.min(H - 16, Math.max(16, p.y));
    const d = Math.hypot(e.clientX - r.left - px, e.clientY - r.top - py); if (d < bd) { bd = d; best = i; }
  });
  return best;
}
const sheetOverlays = () => !matchMedia('(min-width: 900px)').matches;
view.addEventListener('pointerdown', (e) => {
  if (drag || (e.button !== undefined && e.button > 0)) return;
  if (ui.sheet && sheetOverlays()) { openSheet(null); return; }      // first tap closes the panel, like Procreate

  if (ui.edit) {
    const i = nearestVP(e); if (i < 0) return;
    ui.selectedVP = i; drag = { id: e.pointerId, kind: 'vp', index: i }; view.setPointerCapture(e.pointerId); renderGuides(); return;
  }
  const p = toDoc(e); if (!onPage(p)) return;
  const l = selected();
  if (!l.visible || l.locked) { hint(l.locked ? 'This layer is locked. Unlock it in Layers to draw.' : 'This layer is hidden. Show it in Layers to draw.'); return; }
  applyStyle();
  if (!studio.begin(e.pointerId, { ...p, pressure: pressureOf(e) })) { hint('This drawing has reached its size limit. Save a project file.'); return; }
  drag = { id: e.pointerId, kind: 'draw' }; view.setPointerCapture(e.pointerId); queueLive(); syncUI();
});
view.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.kind === 'vp') { if (studio.setVP(drag.index, toDoc(e))) { proj = studio.snapshot().project; renderGuides(); } return; }
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of (evs.length ? evs : [e])) studio.sample(drag.id, { ...clampPage(toDoc(ev)), pressure: pressureOf(ev) });
  queueLive();
});
function finish(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (d.kind === 'vp') { proj = studio.snapshot().project; computeView(); changed(); return; }
  const ok = studio.end(d.id, { ...clampPage(toDoc(e)), pressure: pressureOf(e) });
  if (!ok) { drawSel(); syncUI(); return; }
  // Incremental: only the new stroke is painted into the selected layer cache.
  proj = studio.snapshot().project;
  paintStroke(selCache.getContext('2d'), selected().strokes.at(-1), X);
  drawSel(); syncUI(); scheduleSave();
}
view.addEventListener('pointerup', finish);
view.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) cancelDrag(); });
view.addEventListener('lostpointercapture', (e) => { if (drag && e.pointerId === drag.id) cancelDrag(); });
view.addEventListener('keydown', (e) => {
  if (!ui.edit) return;
  const g = proj.geometry;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ui.selectedVP = (ui.selectedVP + 1) % g.vps.length; renderGuides(); hint('Point ' + (ui.selectedVP + 1) + ' selected. Arrow keys move it.'); return; }
  const st = e.shiftKey ? 100 : 10, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (!d) return; e.preventDefault();
  const v = g.vps[ui.selectedVP];
  if (studio.setVP(ui.selectedVP, { x: v.x + d[0], y: v.y + d[1] })) { proj = studio.snapshot().project; computeView(); changed(); }
});

// ---------- sheets ----------
function openSheet(name) {
  if (ui.sheet === name) name = null;
  ui.sheet = name; renaming = null;
  for (const s of document.querySelectorAll('.sheet')) s.hidden = s.id !== 'sheet-' + name;
  for (const b of document.querySelectorAll('[data-sheet]')) b.setAttribute('aria-expanded', String(b.dataset.sheet === name));
  if (name === 'layers') renderLayerPanel();
  if (name === 'color') renderColorPanel();
  if (name === 'brush') renderBrushPanel();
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
  if (studio.snapshot().tool === 'eraser') studio.setTool('pencil');
  syncUI(); if (ui.sheet === 'color') renderColorPanel();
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
  const t = studio.snapshot().tool;
  $('brush-title').textContent = TOOL_NAMES[t];
  $('size').value = prefs.size[t]; $('size-out').textContent = prefs.size[t];
  $('stab').value = prefs.stab; $('stab-out').textContent = prefs.stab + '%';
  $('press').value = prefs.press; $('press-out').textContent = prefs.press + '%';
  $('f-stab').style.display = t === 'pencil' || t === 'pen' ? '' : 'none';
  $('f-press').style.display = t === 'pencil' ? '' : 'none';
  $('brush-note').textContent = {
    pencil: 'Graphite with paper grain. With a stylus, pressure changes width and density. Stabiliser steadies shaky hands.',
    pen: 'Technical pen: one even line weight, like a fineliner. Pressure is ignored on purpose.',
    line: 'Ruler line with square ends. Turn on Assist to follow the perspective.',
    eraser: 'Erases only the selected layer.',
  }[t];
  drawBrushPreview();
}
function drawBrushPreview() {
  const c = $('brush-preview'), r = c.getBoundingClientRect(), d = dpr; if (!r.width) return;
  c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
  const g = c.getContext('2d'), t = studio.snapshot().tool;
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
  // Preview at the true on-page scale, so the size you see is the size you draw.
  const s = X.s, w = c.width / s, h = c.height / s, pts = [];
  for (let i = 0; i <= 48; i++) { const u = i / 48; pts.push({ x: w * (.06 + .88 * u), y: h * (.5 + .3 * Math.sin(u * Math.PI * 2)), pressure: t === 'pencil' ? .5 + (Math.sin(u * Math.PI) - .5) * prefs.press / 100 : .5 }); }
  if (t === 'eraser') { g.fillStyle = 'rgba(46,50,56,.16)'; g.fillRect(0, 0, c.width, c.height); }
  const st = { tool: t === 'eraser' ? 'pen' : t, points: t === 'line' ? [pts[0], pts.at(-1)] : pts, style: { width: prefs.size[t], color: t === 'eraser' ? PAPER : prefs.color } };
  paintStroke(g, st, { s, ox: 0, oy: 0, minW: X.minW });
}
$('size').oninput = (e) => { const t = studio.snapshot().tool; prefs.size[t] = +e.target.value; $('size-out').textContent = e.target.value; applyStyle(); drawBrushPreview(); };
$('size').onchange = writePrefs;
$('stab').oninput = (e) => { prefs.stab = +e.target.value; $('stab-out').textContent = e.target.value + '%'; applyStyle(); };
$('stab').onchange = writePrefs;
$('press').oninput = (e) => { prefs.press = +e.target.value; $('press-out').textContent = e.target.value + '%'; drawBrushPreview(); };
$('press').onchange = writePrefs;

// ---------- controls ----------
function setEdit(on) { if (drag) cancelDrag(); ui.edit = on; computeView(); rebuild(); hint(on ? 'Drag a numbered point. Arrows at the edge point to far-away points.' : HINTS[studio.snapshot().tool]); }
for (const b of document.querySelectorAll('[data-tool]')) b.addEventListener('click', () => {
  if (drag) return; if (ui.edit) setEdit(false);
  if (ui.sheet && ui.sheet !== 'brush' && sheetOverlays()) openSheet(null);
  studio.setTool(b.dataset.tool); syncUI(); hint(HINTS[b.dataset.tool]);
});
for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => {
  if (drag) return;
  if (studio.setMode(+b.dataset.mode)) { ui.selectedVP = 0; proj = studio.snapshot().project; computeView(); changed(); hint(b.dataset.mode + '-point perspective. Use Move vanishing points to place them.'); }
});
for (const b of document.querySelectorAll('[data-toggle]')) b.addEventListener('click', () => {
  if (drag) return; const k = b.dataset.toggle;
  if (studio.setToggle(k, !proj[k])) { changed(); hint(k[0].toUpperCase() + k.slice(1) + (proj[k] ? ' on.' : ' off.')); }
});
$('edit').addEventListener('click', () => setEdit(!ui.edit));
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
$('export-1').onclick = () => exportPNG(1);
$('export-2').onclick = () => exportPNG(2);
$('backup').onclick = () => {
  const p = studio.snapshot().project;
  download(new Blob([JSON.stringify({ app: 'perspective-sketch-studio', ...p })], { type: 'application/json' }), 'perspective-sketch-project.json');
  hint('Project file saved. Open it later from Export.');
};
$('restore').onclick = () => $('restore-file').click();
$('restore-file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 3000000) { hint('That file is too large to open.'); return; }
  let data; try { data = JSON.parse(await f.text()); delete data.app; } catch { hint('That is not a Studio project file.'); return; }
  const mem = { getItem: (k) => (k === STORAGE_KEY ? JSON.stringify(data) : null) };
  const probe = createLayerStudio(PAGE);                // validate first; never disturb current work on failure
  const r = probe.load(mem);
  if (!r.ok) { hint('Could not open this project (' + r.reason + '). Nothing was changed.'); return; }
  studio.load(mem); ui.storageBlocked = false; proj = studio.snapshot().project; computeView(); changed();
  hint('Project opened. Undo history starts fresh.'); openSheet(null);
};

// ---------- start ----------
let loaded; try { loaded = studio.load(localStorage); } catch { loaded = { ok: false, reason: 'storage-unavailable' }; }
if (!loaded.ok && loaded.reason !== 'missing') {
  ui.storageBlocked = true;
  $('save').textContent = 'Saved drawing could not be opened. Autosave paused.';
  hint('Your earlier drawing was not changed. Save a project file to keep new work.');
} else if (loaded.ok) { $('save').textContent = loaded.migrated ? 'Upgraded your drawing to layers' : 'Opened your saved drawing'; if (loaded.migrated) scheduleSave(); }
proj = studio.snapshot().project;
new ResizeObserver(resize).observe(view);
resize();
if (!$('hint').textContent) hint(HINTS[studio.snapshot().tool]);
if (new URLSearchParams(location.search).has('test')) {
  window.__studio = { studio, X: () => ({ ...X }), T: () => ({ ...T }), dpr: () => dpr, render: (scale) => renderDocument(studio.snapshot().project, scale, PAGE) };
}
