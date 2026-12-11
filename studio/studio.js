// Studio slice 1 (beta). Art direction and UI: Claude. Geometry, input and persistence modules: ChatGPT (to replace the marked placeholders).
import { LINE_ROLES } from './line-roles.mjs';

const stage = document.getElementById('stage');
const guideCv = document.createElement('canvas');
const inkCv = document.createElement('canvas');
stage.append(guideCv, inkCv);
const gctx = guideCv.getContext('2d');
const ictx = inkCv.getContext('2d');

const COLORS = { paper: '#F7F4EC', grid: '#CFC8B6', ray: 'rgba(47,111,143,.55)', horizon: '#2F6F8F', pencil: 'rgba(58,63,71,.88)', pen: '#1D2A3A', handle: '#2F6F8F' };
const RAY_COUNT = 16;
const SNAP_DEG = 4;            // Assist: snap window for guide rays
const HANDLE_R = 14;           // CSS px hit radius for the vanishing point

// --- State -----------------------------------------------------------------
const state = {
  tool: 'pencil',
  grid: false, guide: true, assist: false,
  vp: { x: 0.5, y: 0.42 },     // normalized 0..1; PLACEHOLDER geometry: 1-point only. ChatGPT owns 1–5 point engines.
  strokes: [],                  // normalized points, so the drawing scales with the stage
  redo: [],
};
let active = null;              // { id, mode:'draw'|'vp', stroke }
let W = 1, H = 1, dpr = 1;

// --- Geometry (placeholder, ChatGPT replaces) --------------------------------
// Rays from the VP to evenly spaced points on the stage border.
function rayEnds() {
  const out = [];
  for (let i = 0; i < RAY_COUNT; i++) {
    const t = (i + 0.5) / RAY_COUNT * 4;      // walk the perimeter
    let x, y;
    if (t < 1) { x = t; y = 0; }
    else if (t < 2) { x = 1; y = t - 1; }
    else if (t < 3) { x = 3 - t; y = 1; }
    else { x = 0; y = 4 - t; }
    out.push({ x, y });
  }
  return out;
}
function snapToRay(p) {
  // Snap a point to the nearest guide ray through the VP, keeping its distance from the VP.
  const dx = p.x - state.vp.x, dy = p.y - state.vp.y;
  const d = Math.hypot(dx * W, dy * H);
  if (d < 1) return p;
  const ang = Math.atan2(dy * H, dx * W);
  let best = null, bestDiff = Infinity;
  for (const e of rayEnds()) {
    const a = Math.atan2((e.y - state.vp.y) * H, (e.x - state.vp.x) * W);
    let diff = Math.abs(a - ang) % (2 * Math.PI);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff < bestDiff) { bestDiff = diff; best = a; }
  }
  if (bestDiff * 180 / Math.PI > SNAP_DEG) return p;
  return { x: (state.vp.x * W + Math.cos(best) * d) / W, y: (state.vp.y * H + Math.sin(best) * d) / H };
}

// --- Rendering ---------------------------------------------------------------
function resize() {
  const r = stage.getBoundingClientRect();
  W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 3);
  for (const cv of [guideCv, inkCv]) {
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  renderAll();
}

function renderGuides() {
  const c = gctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  if (state.grid) {
    c.strokeStyle = COLORS.grid; c.lineWidth = LINE_ROLES.grid;
    c.beginPath();
    for (let x = 40; x < W; x += 40) { c.moveTo(Math.round(x) + .5, 0); c.lineTo(Math.round(x) + .5, H); }
    for (let y = 40; y < H; y += 40) { c.moveTo(0, Math.round(y) + .5); c.lineTo(W, Math.round(y) + .5); }
    c.stroke();
  }
  const vx = state.vp.x * W, vy = state.vp.y * H;
  if (state.guide) {
    c.strokeStyle = COLORS.ray; c.lineWidth = LINE_ROLES.construction;
    c.beginPath();
    for (const e of rayEnds()) { c.moveTo(vx, vy); c.lineTo(e.x * W, e.y * H); }
    c.stroke();
  }
  // Horizon is always visible so the learner can see where the VP is.
  c.strokeStyle = COLORS.horizon; c.lineWidth = LINE_ROLES.horizon;
  c.setLineDash([6, 5]);
  c.beginPath(); c.moveTo(0, vy); c.lineTo(W, vy); c.stroke();
  c.setLineDash([]);
  // VP handle, drawn with a ring so it does not depend on colour alone.
  c.fillStyle = COLORS.handle;
  c.beginPath(); c.arc(vx, vy, 5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = COLORS.handle; c.lineWidth = LINE_ROLES.horizon;
  c.beginPath(); c.arc(vx, vy, HANDLE_R - 4, 0, Math.PI * 2); c.stroke();
}

function strokeStyleFor(s) {
  if (s.tool === 'pencil') return { color: COLORS.pencil, role: 'learnerPencil' };
  if (s.tool === 'pen' || s.tool === 'line') return { color: COLORS.pen, role: 'contour' };
  return { color: null, role: null };
}

function renderInk() {
  const c = ictx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of state.strokes) {
    if (s.pts.length < 1) continue;
    c.beginPath();
    c.moveTo(s.pts[0].x * W, s.pts[0].y * H);
    for (let i = 1; i < s.pts.length; i++) c.lineTo(s.pts[i].x * W, s.pts[i].y * H);
    if (s.tool === 'eraser') {
      c.globalCompositeOperation = 'destination-out';
      c.lineWidth = 16; c.strokeStyle = '#000';
    } else {
      const st = strokeStyleFor(s);
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = st.color;
      c.lineWidth = LINE_ROLES[st.role];
    }
    c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
}

function renderAll() { renderGuides(); renderInk(); updateButtons(); }

function updateButtons() {
  document.getElementById('undo').disabled = state.strokes.length === 0;
  document.getElementById('redo').disabled = state.redo.length === 0;
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(b.dataset.tool === state.tool));
  for (const [id, key] of [['g-grid', 'grid'], ['g-guide', 'guide'], ['g-assist', 'assist']]) {
    document.getElementById(id).setAttribute('aria-pressed', String(state[key]));
  }
}

// --- Input -------------------------------------------------------------------
function toNorm(e) {
  const r = stage.getBoundingClientRect();
  return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
}
function nearVP(e) {
  const r = stage.getBoundingClientRect();
  const dx = e.clientX - r.left - state.vp.x * W, dy = e.clientY - r.top - state.vp.y * H;
  return Math.hypot(dx, dy) <= HANDLE_R;
}

stage.addEventListener('pointerdown', (e) => {
  if (active) return;                      // ignore a second finger
  stage.setPointerCapture(e.pointerId);
  if (nearVP(e)) { active = { id: e.pointerId, mode: 'vp' }; return; }
  const p = toNorm(e);
  const stroke = { tool: state.tool, pts: [p] };
  if (state.tool === 'line') stroke.pts.push(p);
  active = { id: e.pointerId, mode: 'draw', stroke };
  state.redo = [];
  state.strokes.push(stroke);
  renderInk(); updateButtons();
});

stage.addEventListener('pointermove', (e) => {
  if (!active || e.pointerId !== active.id) return;
  if (active.mode === 'vp') {
    const p = toNorm(e);
    state.vp = { x: Math.min(.95, Math.max(.05, p.x)), y: Math.min(.95, Math.max(.05, p.y)) };
    renderGuides();
    return;
  }
  let p = toNorm(e);
  if (active.stroke.tool === 'line') {
    if (state.assist) p = snapToRay(p);
    active.stroke.pts[1] = p;
  } else {
    active.stroke.pts.push(p);
  }
  renderInk();
});

function endPointer(e) {
  if (!active || e.pointerId !== active.id) return;
  if (active.mode === 'draw') {
    const s = active.stroke;
    if (s.tool === 'line' && state.assist && s.pts.length > 1) s.pts[1] = snapToRay(s.pts[1]);
    if (s.pts.length < 2) state.strokes.pop();   // a bare tap leaves nothing behind
  }
  active = null;
  renderInk(); updateButtons();
}
stage.addEventListener('pointerup', endPointer);
stage.addEventListener('pointercancel', (e) => {
  if (active && active.mode === 'draw' && e.pointerId === active.id) state.strokes.pop();
  active = null; renderInk(); updateButtons();
});

// --- Controls ----------------------------------------------------------------
function setTool(t) {
  state.tool = t;
  const hints = {
    pencil: 'Pencil: drag to draw. Drag the horizon dot to move the vanishing point.',
    pen: 'Pen: firmer ink line.',
    line: 'Line: drag from start to end. With Assist on, the end snaps to a guide ray.',
    eraser: 'Eraser: drag over lines to remove them.',
  };
  document.getElementById('hint').textContent = hints[t];
  updateButtons();
}
for (const b of document.querySelectorAll('[data-tool]')) b.addEventListener('click', () => setTool(b.dataset.tool));
document.getElementById('g-grid').addEventListener('click', () => { state.grid = !state.grid; renderGuides(); updateButtons(); });
document.getElementById('g-guide').addEventListener('click', () => { state.guide = !state.guide; renderGuides(); updateButtons(); });
document.getElementById('g-assist').addEventListener('click', () => { state.assist = !state.assist; updateButtons(); });
document.getElementById('undo').addEventListener('click', () => {
  if (!state.strokes.length) return;
  state.redo.push(state.strokes.pop()); renderInk(); updateButtons();
});
document.getElementById('redo').addEventListener('click', () => {
  if (!state.redo.length) return;
  state.strokes.push(state.redo.pop()); renderInk(); updateButtons();
});
document.getElementById('export').addEventListener('click', () => {
  const out = document.createElement('canvas');
  out.width = 1200; out.height = 1600;
  const c = out.getContext('2d');
  c.fillStyle = COLORS.paper; c.fillRect(0, 0, out.width, out.height);
  c.drawImage(inkCv, 0, 0, out.width, out.height);
  out.toBlob((blob) => {
    if (!blob) { document.getElementById('hint').textContent = 'Export failed. Your drawing is still here.'; return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'perspective-sketch-studio.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
});
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); document.getElementById('undo').click(); }
  if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') { e.preventDefault(); document.getElementById('redo').click(); }
});

new ResizeObserver(resize).observe(stage);
resize();
setTool('pencil');
