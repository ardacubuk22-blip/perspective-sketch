// Watercolor lab adapter. In-memory strokes only: no storage, no Studio project, no format change.
import { paintStroke, affine, makeCanvas, PAPER } from '../studio-render.mjs';
import { paintWatercolor, createLiveWatercolor, WC_DEFAULT, scratchBytes, textureBytes } from './watercolor.mjs';
import * as samples from './watercolor-samples.mjs';
const $ = id => document.getElementById(id);
export const DOC = { width: 1200, height: 800 };
// Same ten natural colours as Studio's Artist World palette (studio.js WORLD_PALETTE), plus graphite for the pencil.
const COLORS = [['#77956F', 'Garden sage'], ['#AABF90', 'Spring leaf'], ['#8FAEB5', 'River blue'], ['#C5D6D6', 'Morning sky'], ['#D0B58A', 'Warm stone'], ['#B9816E', 'Terracotta'], ['#BDA6A0', 'Dusty rose'], ['#6B7B86', 'Slate shadow'], ['#E6D9BA', 'Paper ochre'], ['#485E52', 'Deep forest'], ['#2E3238', 'Graphite']];
const state = { tool: 'watercolor', color: '#8FAEB5', strokes: [], active: null, penSeen: false };
export const paint = (ctx, st, X) => st.tool === 'watercolor' ? paintWatercolor(ctx, st, X) : paintStroke(ctx, st, X);

const paper = $('paper'), live = $('live'), stage = $('stage');
let X = affine(1), dpr = 1, liveWC = null;
function fit() {
  const r = stage.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  for (const cv of [paper, live]) { cv.width = w; cv.height = h; }
  liveWC = createLiveWatercolor(w, h);
  const s = Math.min(w / DOC.width, h / DOC.height); X = affine(s, (w - DOC.width * s) / 2, (h - DOC.height * s) / 2);
  redraw();
}
// Committed strokes replay in order; a new stroke is painted once onto the committed canvas (same order = same pixels as a replay).
export function redraw() {
  const c = paper.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = PAPER; c.fillRect(0, 0, paper.width, paper.height);
  for (const st of state.strokes) paint(c, st, X);
  live.getContext('2d').clearRect(0, 0, live.width, live.height);
}
let queued = false;
function drawLive() {
  queued = false; const c = live.getContext('2d'), a = state.active; if (!a) return;
  // Watercolor: incremental dirty-rectangle preview (cost does not grow with stroke length). Pencil: full repaint as in Studio.
  if (a.tool === 'watercolor') liveWC.draw(c, a, X); else { c.clearRect(0, 0, live.width, live.height); paint(c, a, X); }
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(drawLive); } };
function docPoint(e) {
  const r = paper.getBoundingClientRect(), px = (e.clientX - r.left) * dpr, py = (e.clientY - r.top) * dpr;
  return { x: (px - X.e) / X.s, y: (py - X.f) / X.s };
}
// Stylus pressure when present; otherwise a constant 0.5, as in Studio (no invented pressure for finger or mouse).
const pressureOf = e => e.pointerType === 'pen' && e.pressure > 0 ? Math.min(1, e.pressure) : .5;
function style() { return state.tool === 'watercolor' ? { width: +$('size').value, color: state.color, flow: +$('flow').value / 100 } : { width: Math.max(2, Math.round(+$('size').value / 7)), color: state.color === '#2E3238' ? state.color : '#2E3238' }; }
stage.addEventListener('pointerdown', e => {
  if (e.pointerType === 'pen') state.penSeen = true;
  if (state.active || (e.pointerType === 'touch' && state.penSeen)) return;   // one stroke at a time; palm rejected once a pen is seen
  if (e.button > 0) return;
  try { stage.setPointerCapture(e.pointerId); } catch {}
  const p = { ...docPoint(e), pressure: pressureOf(e) };
  state.active = { id: e.pointerId, tool: state.tool, points: [p], style: style() };
});
stage.addEventListener('pointermove', e => {
  const a = state.active; if (!a || a.id !== e.pointerId) return;
  const co = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of (co.length ? co : [e])) {
    const p = docPoint(ev), last = a.points[a.points.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 1.5) continue;
    a.points.push({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), pressure: +pressureOf(ev).toFixed(3) });
  }
  queue();
});
function finish(e, keep) {
  const a = state.active; if (!a || a.id !== e.pointerId) return; state.active = null;
  live.getContext('2d').clearRect(0, 0, live.width, live.height); liveWC.reset();
  if (keep && a.points.length > 1) { const { id, ...st } = a; state.strokes.push(st); paint(paper.getContext('2d'), st, X); say(); }
}
stage.addEventListener('pointerup', e => finish(e, true));
stage.addEventListener('pointercancel', e => finish(e, false));
stage.addEventListener('lostpointercapture', e => finish(e, true));

// Export and replay check use the full document replay at a fixed scale, never the screen pixels.
export function renderDoc(strokes, scale = 1) {
  const w = Math.round(DOC.width * scale), h = Math.round(DOC.height * scale), cv = makeCanvas(w, h), c = cv.getContext('2d');
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h); const Y = affine(scale); for (const st of strokes) paint(c, st, Y); return cv;
}
export function checksum(cv) {
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let h = 2166136261 >>> 0;
  for (let i = 0; i < d.length; i += 1) { h ^= d[i]; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0');
}
function say(t) { $('status').textContent = t || `${state.strokes.length} stroke${state.strokes.length === 1 ? '' : 's'} · scratch ${(scratchBytes() / 1048576).toFixed(1)} MB · texture ${(textureBytes() / 1024).toFixed(0)} KB`; }
$('t-wc').onclick = () => setTool('watercolor'); $('t-pencil').onclick = () => setTool('pencil');
function setTool(t) { state.tool = t; $('t-wc').setAttribute('aria-pressed', String(t === 'watercolor')); $('t-pencil').setAttribute('aria-pressed', String(t === 'pencil')); }
$('sample').onclick = () => { state.strokes = samples.streetCorner(); redraw(); say('Sample: pencil construction with one continuous wash per area. Draw on top or Clear.'); };
$('undo').onclick = () => { if (state.strokes.pop()) { redraw(); say(); } };
$('clear').onclick = () => { if (state.strokes.length) { state.strokes = []; redraw(); say('Cleared.'); } };
$('check').onclick = () => { const a = checksum(renderDoc(state.strokes)), b = checksum(renderDoc(state.strokes)); say(a === b ? `Replay identical (${a}). Export uses this same replay.` : 'Replay differs.'); };
$('export').onclick = async () => {
  const cv = renderDoc(state.strokes, 1), blob = cv.convertToBlob ? await cv.convertToBlob({ type: 'image/png' }) : await new Promise(r => cv.toBlob(r, 'image/png'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'watercolor-lab.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
$('swatches').innerHTML = COLORS.map(([c, n]) => `<button role="radio" aria-checked="${c === state.color}" aria-label="${n}" title="${n}" data-c="${c}"></button>`).join('');
for (const b of $('swatches').children) { b.style.background = b.dataset.c; b.onclick = () => { state.color = b.dataset.c; for (const o of $('swatches').children) o.setAttribute('aria-checked', String(o === b)); }; }
new ResizeObserver(fit).observe(stage);
// Test hook (read-only lab; nothing persisted).
window.__wc = { samples, state, redraw, renderDoc, checksum, paint, DOC, X: () => X, scratchBytes, textureBytes, WC_DEFAULT, createLiveWatercolor, liveBytes: () => liveWC ? liveWC.bytes() : 0 };
