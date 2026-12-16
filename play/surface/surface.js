// Surface Studio v2 — Feather-style 3D sketching.
// Four parts only: pages (planes) you draw on, artist-drawn folds, a gesture camera, standing cards.
import * as THREE from '../vendor/three.module.min.js';

import { installPerspective } from './perspective.mjs';
const $ = (id) => document.getElementById(id);
const STORE = 'ps-surface-v2';
const PALETTE = ['#2f2b2e', '#6b625b', '#a8a097', '#ffffff', '#c0392b', '#e8862f', '#f2c14e', '#9cc95a', '#4f9a5b', '#2f6f8f', '#7fb8d8', '#6c4fa3', '#d97aa6', '#8b5a3c', '#e9d5b5'];
const UP = new THREE.Vector3(0, 1, 0);
const isTest = location.search.includes('test');

// ---------- document ----------
let doc = null;
function newDoc() {
  const a = innerWidth / innerHeight;
  const hh = 5, hw = Math.min(hh * a * 0.92, 7);
  return { next: 2, active: 1, guides: true, color: PALETTE[0], size: 3, opacity: 100,
    planes: [{ id: 1, kind: 'root', name: 'Layer 1', O: [0, 0, 0], U: [1, 0, 0], V: [0, 1, 0], ext: [-hw, hw, -hh, hh], strokes: [] }] };
}
function load() {
  try { const s = localStorage.getItem(STORE); if (s) { const d = JSON.parse(s); if (d && d.planes && d.planes.length) return d; } } catch (e) {}
  return newDoc();
}
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(doc)); } catch (e) {} }, 300); }
const planeById = (id) => doc.planes.find((p) => p.id === id);
const activePlane = () => planeById(doc.active) || doc.planes[0];

// undo / redo by snapshot
const undoStack = [], redoStack = [];
function snapshot() { undoStack.push(JSON.stringify(doc)); if (undoStack.length > 80) undoStack.shift(); redoStack.length = 0; updateUndo(); }
function restore(json) { doc = JSON.parse(json); rebuildAll(); updateUI(); save(); }
function undo() { if (!undoStack.length) return; redoStack.push(JSON.stringify(doc)); restore(undoStack.pop()); updateUndo(); }
function redo() { if (!redoStack.length) return; undoStack.push(JSON.stringify(doc)); restore(redoStack.pop()); updateUndo(); }
function updateUndo() { $('undo').disabled = !undoStack.length; $('redo').disabled = !redoStack.length; }

// ---------- plane geometry ----------
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function basisOf(pl, seen = 0) {
  if (pl.kind !== 'fold') return { O: v3(pl.O), U: v3(pl.U).normalize(), V: v3(pl.V).normalize() };
  const par = planeById(pl.parent);
  if (!par || seen > 40) return { O: new THREE.Vector3(), U: new THREE.Vector3(1, 0, 0), V: new THREE.Vector3(0, 1, 0) };
  const B = basisOf(par, seen + 1);
  const Np = new THREE.Vector3().crossVectors(B.U, B.V).normalize();
  const du = pl.h1[0] - pl.h0[0], dv = pl.h1[1] - pl.h0[1];
  const O = B.O.clone().addScaledVector(B.U, pl.h0[0]).addScaledVector(B.V, pl.h0[1]);
  const U = B.U.clone().multiplyScalar(du).addScaledVector(B.V, dv).normalize();
  const W = B.U.clone().multiplyScalar(-dv).addScaledVector(B.V, du).normalize().multiplyScalar(pl.side);
  const a = THREE.MathUtils.degToRad(pl.angle);
  const V = W.multiplyScalar(Math.cos(a)).addScaledVector(Np, Math.sin(a) * pl.toward).normalize();
  return { O, U, V };
}
function fullBasis(pl) { const b = basisOf(pl); b.N = new THREE.Vector3().crossVectors(b.U, b.V).normalize(); return b; }
const toWorld = (b, u, v) => b.O.clone().addScaledVector(b.U, u).addScaledVector(b.V, v);
function planeLabel(pl) {
  const i = doc.planes.indexOf(pl) + 1;
  if (pl.kind === 'fold') return `Layer ${i} · ${Math.round(pl.angle)}°`;
  if (pl.kind === 'card') return `Card ${i}`;
  if (pl.kind === 'axis') return `${AX[pl.axis].name} ${i}`;
  return `Layer ${i}`;
}
function descendants(id) { const out = []; for (const p of doc.planes) if (p.kind === 'fold' && p.parent === id) out.push(p, ...descendants(p.id)); return out; }

// ---------- three.js scene ----------
const canvas = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
renderer.setClearColor(0xefe9df, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 500);
const cam = { target: new THREE.Vector3(), r: 18, theta: 0, phi: Math.PI / 2 };
let dirty = true;
function applyCamera() {
  const s = Math.sin(cam.phi);
  camera.position.set(cam.target.x + cam.r * s * Math.sin(cam.theta), cam.target.y + cam.r * Math.cos(cam.phi), cam.target.z + cam.r * s * Math.cos(cam.theta));
  camera.up.copy(UP); camera.lookAt(cam.target); camera.updateMatrixWorld(); dirty = true;
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); dirty = true;
}

const objs = new Map(); // plane id -> {group, paper, border, strokes:Group, hinge}
const paperMat = () => new THREE.MeshBasicMaterial({ color: 0xfffdf8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });

function ribbonGeometry(p, z) {
  const n = p.length, pos = new Float32Array(Math.max(n, 2) * 6), idx = [];
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(i - 1, 0)], b = p[Math.min(i + 1, n - 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    const w = p[i][2] * 0.5;
    pos.set([p[i][0] - ty * w, p[i][1] + tx * w, z, p[i][0] + ty * w, p[i][1] - tx * w, z], i * 6);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  if (n === 1) { // dot
    const [x, y, w] = p[0]; pos.set([x - w / 2, y, z, x + w / 2, y, z, x, y + w / 2, z, x, y - w / 2, z]); idx.push(0, 2, 1, 0, 1, 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
function strokeMesh(s, order) {
  const col = new THREE.Color(s.c), op = (s.o ?? 100) / 100;
  if (s.t === 'fill') {
    if (s.p.length < 3) return null;
    const shape = new THREE.Shape(s.p.map((q) => new THREE.Vector2(q[0], q[1])));
    const g = new THREE.ShapeGeometry(shape); g.translate(0, 0, 0.002);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88 * op, side: THREE.DoubleSide, depthWrite: false }));
    m.renderOrder = 1; return m;
  }
  const m = new THREE.Mesh(ribbonGeometry(s.p, 0.004 + order * 1e-6), new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.renderOrder = 2; return m;
}
function buildPlane(pl) {
  const group = new THREE.Group(); group.matrixAutoUpdate = false;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperMat()); paper.renderOrder = 0;
  const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.5, -.5, 0), new THREE.Vector3(.5, -.5, 0), new THREE.Vector3(.5, .5, 0), new THREE.Vector3(-.5, .5, 0)]),
    new THREE.LineBasicMaterial({ color: 0xd9773f, transparent: true, opacity: 0.5 }));
  const strokes = new THREE.Group();
  group.add(paper, border, strokes); scene.add(group);
  const o = { group, paper, border, strokes, hinge: null };
  objs.set(pl.id, o);
  pl.strokes.forEach((s, i) => { const m = strokeMesh(s, i); if (m) strokes.add(m); });
  if (pl.ref && refTex) addPhoto(pl, o);
  sizePaper(pl);
  return o;
}
function addPhoto(pl, o) {
  const r = pl.ref, g = new THREE.PlaneGeometry(r.w, r.h); g.translate(r.u + r.w / 2, r.v + r.h / 2, 0.001);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: refTex, transparent: true, opacity: r.o / 100, side: THREE.DoubleSide, depthWrite: false }));
  m.renderOrder = 0.5; m.userData.photo = true; o.group.add(m); o.photo = m;
}
function sizePaper(pl) {
  const o = objs.get(pl.id); if (!o) return; const [u0, u1, v0, v1] = pl.ext;
  for (const m of [o.paper, o.border]) { m.scale.set(u1 - u0, v1 - v0, 1); m.position.set((u0 + u1) / 2, (v0 + v1) / 2, 0); }
  if (pl.id === doc.active && typeof updateGrid === 'function' && objs.size === doc.planes.length) updateGrid();
  dirty = true;
}
function placeAll() {
  for (const pl of doc.planes) {
    const o = objs.get(pl.id); if (!o) continue; const b = fullBasis(pl);
    o.group.matrix.makeBasis(b.U, b.V, b.N).setPosition(b.O); o.group.matrixWorldNeedsUpdate = true;
  }
  dirty = true;
}
function buildHinge(pl) {
  const par = objs.get(pl.parent), o = objs.get(pl.id); if (!par || !o) return;
  if (o.hinge) { o.hinge.parent?.remove(o.hinge); o.hinge.geometry.dispose(); }
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(pl.h0[0], pl.h0[1], 0.006), new THREE.Vector3(pl.h1[0], pl.h1[1], 0.006)]);
  const line = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xc98a5e, dashSize: 0.12, gapSize: 0.09, transparent: true, opacity: 0.85 }));
  line.computeLineDistances(); line.renderOrder = 3; par.group.add(line); o.hinge = line;
}
function rebuildAll() {
  for (const o of objs.values()) { scene.remove(o.group); o.group.traverse((c) => { c.geometry?.dispose(); c.material?.dispose(); }); }
  objs.clear();
  for (const pl of doc.planes) buildPlane(pl);
  for (const pl of doc.planes) if (pl.kind === 'fold') buildHinge(pl);
  placeAll(); styleActive();
}
function styleActive() {
  for (const pl of doc.planes) {
    const o = objs.get(pl.id); if (!o) continue; const on = pl.id === doc.active;
    o.paper.material.opacity = on ? 0.62 : 0.0; o.paper.visible = on;
    o.border.material.opacity = on ? 0.55 : (doc.guides ? 0.16 : 0); o.border.visible = on || doc.guides;
    o.border.material.color.set(on ? 0xd9773f : 0x8a8178);
    if (o.hinge) o.hinge.visible = doc.guides;
  }
  updateGrid(); drawGizmo();
  dirty = true;
}
let gridObj = null;
function updateGrid() {
  if (gridObj) { gridObj.parent?.remove(gridObj); gridObj.traverse((c) => { c.geometry?.dispose(); c.material?.dispose(); }); gridObj = null; }
  const pl = planeById(doc.active), o = pl && objs.get(pl.id); if (!o || doc.grid === false) return;
  const [u0, u1, v0, v1] = pl.ext, step = 0.5, minor = [], major = [];
  for (let u = Math.ceil(u0 / step) * step; u <= u1; u += step) (Math.abs(u / 2 - Math.round(u / 2)) < 1e-6 ? major : minor).push(u, v0, 0.0008, u, v1, 0.0008);
  for (let v = Math.ceil(v0 / step) * step; v <= v1; v += step) (Math.abs(v / 2 - Math.round(v / 2)) < 1e-6 ? major : minor).push(u0, v, 0.0008, u1, v, 0.0008);
  gridObj = new THREE.Group();
  for (const [arr, op] of [[minor, 0.1], [major, 0.22]]) {
    if (!arr.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9a8c7c, transparent: true, opacity: op, depthWrite: false })); l.renderOrder = 0.6; gridObj.add(l);
  }
  o.group.add(gridObj);
}
function rebuildStrokes(pl) {
  const o = objs.get(pl.id); if (!o) return;
  for (const c of [...o.strokes.children]) { o.strokes.remove(c); c.geometry.dispose(); c.material.dispose(); }
  pl.strokes.forEach((s, i) => { const m = strokeMesh(s, i); if (m) o.strokes.add(m); }); dirty = true;
}

// ---------- picking ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitPlane(pl, cx, cy, allowGrazing = false) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const b = fullBasis(pl), d = ray.ray.direction, denom = d.dot(b.N);
  if (!allowGrazing && Math.abs(denom) < 0.11) return { grazing: true };
  if (Math.abs(denom) < 1e-5) return null;
  const t = b.O.clone().sub(ray.ray.origin).dot(b.N) / denom; if (t <= 0) return null;
  const P = ray.ray.origin.clone().addScaledVector(d, t), rel = P.clone().sub(b.O);
  return { u: rel.dot(b.U), v: rel.dot(b.V), P };
}
function toClient(pl, u, v) {
  const p = toWorld(basisOf(pl), u, v).project(camera);
  return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight];
}
const unitPerPx = () => (2 * cam.r * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / innerHeight;

// ---------- tools ----------
let tool = 'pen';
const HINTS = {
  pen: 'Hold still at the end of a line to make it straight',
  anchor: 'Tap a line — the drawing plane moves to that point',
  fill: 'Draw a closed shape to fill it with colour',
  erase: 'Rub over lines to erase them',
  fold: 'Draw a line — the page folds along it',
  card: 'Tap where a new standing page should go',
};
function setTool(t, brush) {
  tool = t; if (brush) doc.brush = brush;
  document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === t && (!b.dataset.brush || b.dataset.brush === (doc.brush || 'pen'))));
  $('hint').textContent = HINTS[t] || ''; if (t !== 'pen' && HINTS[t] && doc) toast(HINTS[t]);
  updateStatus();
}

let live = null; // current gesture of the drawing tool
function extend(pl, u, v, m = 0.35) {
  const e = pl.ext; let ch = false;
  if (u - m < e[0]) { e[0] = u - m; ch = true; } if (u + m > e[1]) { e[1] = u + m; ch = true; }
  if (v - m < e[2]) { e[2] = v - m; ch = true; } if (v + m > e[3]) { e[3] = v + m; ch = true; }
  if (ch) sizePaper(pl);
}
const BRUSH = { pen: 'Pen', pencil: 'Pencil', marker: 'Marker' };
function brushW(ev) {
  const b = doc.brush || 'pen';
  if (b === 'pencil') return doc.size * 0.0055 * (ev.pointerType === 'pen' ? 0.6 + 0.6 * (ev.pressure || 0.5) : 1);
  if (b === 'marker') return doc.size * 0.045;
  return doc.size * 0.011 * pressureFactor(ev);
}
function brushO() { const b = doc.brush || 'pen'; return b === 'pencil' ? Math.min(doc.opacity, 50) : b === 'marker' ? Math.min(doc.opacity, 55) : doc.opacity; }
function pressureFactor(ev) { return ev.pointerType === 'pen' ? 0.25 + 1.15 * (ev.pressure || 0.5) : 1; }

function startTool(ev) {
  const pl = activePlane(), h = hitPlane(pl, ev.clientX, ev.clientY);
  if (tool === 'anchor') { anchorAt(ev.clientX, ev.clientY); return; }
  if (h && h.grazing) { toast('This page is edge-on — tap the square button to face it'); return; }
  if (!h) return;
  if (tool === 'pen' || tool === 'fill') {
    const w = tool === 'fill' ? 0.03 : brushW(ev);
    const st = tool === 'pen' ? snapEndpoint(pl, [h.u, h.v]) : [h.u, h.v];
    const s = { t: tool === 'fill' ? 'fill' : 'line', c: doc.color, o: tool === 'fill' ? doc.opacity : brushO(), p: [[st[0], st[1], w]] };
    if (tool === 'pen' && doc.brush !== 'pen') s.b = doc.brush;
    live = { kind: 'draw', pl, s, sm: st.slice(), mesh: null, pen: ev.pointerType === 'pen', straight: tool === 'pen' && doc.ruler, a: st, w, cur: st };
    redrawLive();
  } else if (tool === 'erase') {
    live = { kind: 'erase', pl, saved: JSON.stringify(doc), changed: false }; eraseAt(pl, h);
  } else if (tool === 'fold') {
    const a = snapEndpoint(pl, [h.u, h.v]);
    live = { kind: 'fold', pl, a, b: a.slice(), line: null }; drawFoldPreview();
  } else if (tool === 'card') {
    makeCard(pl, h);
  }
}
function moveTool(ev) {
  if (!live) return;
  const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
  for (const e of (evs.length ? evs : [ev])) {
    const h = hitPlane(live.pl, e.clientX, e.clientY); if (!h || h.grazing) continue;
    if (live.kind === 'draw') { live.cur = [h.u, h.v]; if (!live.straight) { addPoint(h, e); live.raw = [h.u, h.v, e]; armHold(e); } }
    else if (live.kind === 'erase') eraseAt(live.pl, h);
    else if (live.kind === 'fold') live.b = snapFold(live.pl, live.a, [h.u, h.v]);
  }
  if (live.kind === 'draw') redrawLive(); else if (live.kind === 'fold') drawFoldPreview();
}
// keep the pen still for a moment at the end of a line and it snaps straight (like QuickLine)
function armHold(e) {
  const L = live; if (L.s.t !== 'line') return;
  if (L.holdAt && Math.hypot(e.clientX - L.holdAt[0], e.clientY - L.holdAt[1]) < 7) return;
  L.holdAt = [e.clientX, e.clientY]; clearTimeout(L.holdT);
  L.holdT = setTimeout(() => {
    if (live !== L || L.straight || L.s.p.length < 4) return;
    const p = L.s.p, a = p[0], b = p[p.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let dev = 0; for (const q of p) dev = Math.max(dev, Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / (len || 1));
    if (len > unitPerPx() * 25 && dev < len * 0.22) { L.straight = true; L.a = [a[0], a[1]]; redrawLive(); navigator.vibrate?.(8); }
  }, 420);
}
function straightEnd(L) { return snapFold(L.pl, L.a, L.cur); }
function addPoint(h, e) {
  const L = live, k = L.pen ? 0.7 : 0.6; // light stabiliser
  L.sm[0] += (h.u - L.sm[0]) * k; L.sm[1] += (h.v - L.sm[1]) * k;
  const last = L.s.p[L.s.p.length - 1], minD = unitPerPx() * 1.6;
  if (Math.hypot(L.sm[0] - last[0], L.sm[1] - last[1]) < minD || L.s.p.length > 5000) return;
  const w = L.s.t === 'fill' ? 0.03 : brushW(e);
  L.s.p.push([L.sm[0], L.sm[1], w]);
}
function taper(p, pen, b) {
  if (pen || b === 'marker') return p; const n = p.length;
  return p.map((q, i) => [q[0], q[1], q[2] * Math.min(1, 0.35 + 0.65 * Math.min(i, n - 1 - i) / 4)]);
}
function redrawLive() {
  const L = live, o = objs.get(L.pl.id);
  if (L.mesh) { o.strokes.remove(L.mesh); L.mesh.geometry.dispose(); L.mesh.material.dispose(); L.mesh = null; }
  let s = L.s;
  if (L.straight) { const b = straightEnd(L); s = { ...s, p: [[L.a[0], L.a[1], L.w], [b[0], b[1], L.w]] }; }
  if (s.t === 'fill' && s.p.length < 3) s = { ...s, t: 'line' };
  if (s.t === 'line' && !L.straight) s = { ...s, p: taper(s.p, L.pen, s.b) };
  L.mesh = strokeMesh(s, L.pl.strokes.length); if (L.mesh) o.strokes.add(L.mesh); dirty = true;
}
function endTool() {
  const L = live; live = null; if (!L) return;
  if (L.kind === 'draw') {
    clearTimeout(L.holdT);
    if (L.straight) { const b = straightEnd(L); if (Math.hypot(b[0] - L.a[0], b[1] - L.a[1]) < unitPerPx() * 3) { if (L.mesh) { objs.get(L.pl.id).strokes.remove(L.mesh); } dirty = true; return; } L.s.p = [[L.a[0], L.a[1], L.w], [b[0], b[1], L.w]]; }
    else if (L.raw) { const last = L.s.p[L.s.p.length - 1], [u, v] = L.raw; const end = L.s.t === 'line' ? snapEndpoint(L.pl, [u, v]) : [u, v]; if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 1e-4) L.s.p.push([end[0], end[1], last[2]]); }
    const o = objs.get(L.pl.id); if (L.mesh) { o.strokes.remove(L.mesh); L.mesh.geometry.dispose(); L.mesh.material.dispose(); }
    if (L.s.t === 'fill' && L.s.p.length < 3) { dirty = true; return; }
    if (L.s.t === 'line' && !L.straight) L.s.p = taper(L.s.p, L.pen, L.s.b);
    L.s.p = L.s.p.map((q) => q.map((x) => Math.round(x * 1e4) / 1e4));
    snapshot(); L.pl.strokes.push(L.s);
    for (const q of L.s.p) extend(L.pl, q[0], q[1]);
    rebuildStrokes(L.pl); save();
  } else if (L.kind === 'erase') {
    if (L.changed) { undoStack.push(L.saved); redoStack.length = 0; updateUndo(); save(); }
  } else if (L.kind === 'fold') {
    if (L.line) { L.line.parent.remove(L.line); L.line.geometry.dispose(); }
    dirty = true;
    const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]);
    if (len < unitPerPx() * 30) { toast('Draw a longer fold line'); return; }
    makeFold(L.pl, L.a, L.b);
  }
}
function cancelTool() {
  const L = live; live = null; if (!L) return;
  if (L.kind === 'draw' && L.mesh) { objs.get(L.pl.id).strokes.remove(L.mesh); L.mesh.geometry.dispose(); }
  if (L.kind === 'fold' && L.line) L.line.parent.remove(L.line);
  if (L.kind === 'erase' && L.changed) { doc = JSON.parse(L.saved); rebuildAll(); }
  dirty = true;
}

function eraseAt(pl, h) {
  const r = unitPerPx() * 14, before = pl.strokes.length;
  pl.strokes = pl.strokes.filter((s) => {
    if (s.t === 'fill') return !pointInPoly(h.u, h.v, s.p);
    return !s.p.some((q) => Math.hypot(q[0] - h.u, q[1] - h.v) < r + q[2]);
  });
  if (pl.strokes.length !== before) { live.changed = true; rebuildStrokes(pl); }
}
function pointInPoly(x, y, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}

// fold line helpers: snap ends to stroke ends/corners, snap direction to page axes
function snapEndpoint(pl, pt) {
  // compare on screen, so snapping feels the same on a flat or a foreshortened page
  const R = 6, b = basisOf(pl), proj = (u, v) => { const p = toWorld(b, u, v).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
  const c = proj(pt[0], pt[1]); let best = null, bd = R;
  for (const s of pl.strokes) if (s.t === 'line') for (const q of [s.p[0], s.p[s.p.length - 1]]) {
    const sc = proj(q[0], q[1]), d = Math.hypot(sc[0] - c[0], sc[1] - c[1]); if (d < bd) { bd = d; best = [q[0], q[1]]; }
  }
  return best || pt;
}
function snapFold(pl, a, b) {
  b = snapEndpoint(pl, b); const dx = b[0] - a[0], dy = b[1] - a[1], ang = Math.atan2(dy, dx), len = Math.hypot(dx, dy);
  const step = Math.PI / 2, near = Math.round(ang / step) * step;
  if (Math.abs(ang - near) < THREE.MathUtils.degToRad(6)) return [a[0] + Math.cos(near) * len, a[1] + Math.sin(near) * len];
  return b;
}
function drawFoldPreview() {
  const L = live, o = objs.get(L.pl.id);
  if (L.line) { o.group.remove(L.line); L.line.geometry.dispose(); }
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(L.a[0], L.a[1], 0.008), new THREE.Vector3(L.b[0], L.b[1], 0.008)]);
  L.line = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xd9773f, dashSize: 0.12, gapSize: 0.09 }));
  L.line.computeLineDistances(); L.line.renderOrder = 4; o.group.add(L.line); dirty = true;
}

function makeFold(par, a, b) {
  snapshot();
  // the new page grows on the side away from what is already drawn
  const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv), pu = -dv / L, pv = du / L;
  let cu = (par.ext[0] + par.ext[1]) / 2, cv = (par.ext[2] + par.ext[3]) / 2, n = 0, su = 0, sv = 0;
  for (const s of par.strokes) for (const q of s.p) { su += q[0]; sv += q[1]; n++; }
  if (n) { cu = su / n; cv = sv / n; }
  const side = ((cu - a[0]) * pu + (cv - a[1]) * pv) > 0 ? -1 : 1;
  const B = fullBasis(par), A = toWorld(B, a[0], a[1]);
  const toward = B.N.dot(camera.position.clone().sub(A)) >= 0 ? 1 : -1;
  const pl = { id: doc.next++, kind: 'fold', parent: par.id, h0: a, h1: b, side, toward, angle: 90, ext: [-0.4, L + 0.4, 0, Math.max(2.5, L * 0.7)], strokes: [] };
  doc.planes.push(pl); doc.active = pl.id;
  buildPlane(pl); buildHinge(pl); placeAll(); styleActive(); updateUI(); save();
  showFoldbar(true);
  // turn the view so the fold is visible
  showBoth(par, pl);
}
// turn the camera so both the parent page and the new fold are readable
function showBoth(par, pl) {
  const Na = fullBasis(par).N, Nb = fullBasis(pl).N, c = [];
  for (const dt of [-0.65, 0.65]) c.push({ theta: cam.theta + dt, phi: cam.phi - 0.15 });
  for (const dp of [-0.6, 0.6]) c.push({ theta: cam.theta, phi: cam.phi + dp });
  let best = c[0], bs = -1;
  for (const v of c) {
    const ph = THREE.MathUtils.clamp(v.phi, 0.06, Math.PI - 0.06), s = Math.sin(ph);
    const d = new THREE.Vector3(s * Math.sin(v.theta), Math.cos(ph), s * Math.cos(v.theta));
    const sc = Math.abs(d.dot(Na)) * Math.abs(d.dot(Nb)); if (sc > bs) { bs = sc; best = v; }
  }
  const box = boxOf([par, pl]), ctr = box.getCenter(new THREE.Vector3()), rr = sphereRadius(box); railShift(ctr, rr, best.theta);
  animateTo({ ...best, target: ctr, r: rr });
  $('face').classList.remove('on');
}
function makeCard(par, h) {
  snapshot();
  const P = h.P, f = camera.position.clone().sub(P); f.y = 0;
  if (f.lengthSq() < 1e-6) f.set(0, 0, 1); f.normalize();
  let U = new THREE.Vector3().crossVectors(UP, f).normalize();
  const N = fullBasis(par).N, cardN = new THREE.Vector3().crossVectors(U, UP);
  if (Math.abs(cardN.dot(N)) > 0.85) U = cardN.clone().normalize(); // would lie flat on the page: stand it across instead
  const pl = { id: doc.next++, kind: 'card', O: P.toArray().map((x) => +x.toFixed(4)), U: U.toArray(), V: [0, 1, 0], ext: [-1.4, 1.4, 0, 3.2], strokes: [] };
  doc.planes.push(pl); doc.active = pl.id;
  buildPlane(pl); placeAll(); styleActive(); updateUI(); save();
  setTool('pen'); faceActive();
  toast('New standing page — draw on it');
}

// ---------- camera gestures ----------
const pointers = new Map();
let gesture = null, penSeen = false;
canvas.addEventListener('pointerdown', (ev) => {
  closePops(); canvas.setPointerCapture(ev.pointerId);
  pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, type: ev.pointerType });
  if (ev.pointerType === 'pen' && !penSeen) { penSeen = true; setTool(tool); }
  stopAnim();
  if (ev.pointerType === 'mouse' && (ev.button === 2 || ev.button === 1 || ev.shiftKey || ev.altKey)) { gesture = { mode: ev.button === 1 || ev.shiftKey ? 'pan' : 'orbit' }; return; }
  const touches = [...pointers.values()].filter((p) => p.type === 'touch');
  if (ev.pointerType === 'touch' && (touches.length >= 2 || penSeen || doc.orbit1F)) {
    if (live) cancelTool();
    gesture = { mode: 'touch' }; resetPinch(); return;
  }
  if (!gesture) startTool(ev);
});
canvas.addEventListener('pointermove', (ev) => {
  const p = pointers.get(ev.pointerId); if (!p) return;
  const dx = ev.clientX - p.x, dy = ev.clientY - p.y; p.x = ev.clientX; p.y = ev.clientY;
  if (gesture) {
    if (gesture.mode === 'orbit') orbit(dx, dy);
    else if (gesture.mode === 'pan') pan(dx, dy);
    else touchGesture();
    return;
  }
  moveTool(ev);
});
function endPointer(ev) {
  if (!pointers.has(ev.pointerId)) return; pointers.delete(ev.pointerId);
  if (gesture) { if (!pointers.size) gesture = null; else resetPinch(); return; }
  endTool();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', (ev) => { pointers.delete(ev.pointerId); if (!gesture) cancelTool(); if (!pointers.size) gesture = null; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); stopAnim(); if (e.ctrlKey) zoom(Math.exp(e.deltaY * 0.01)); else zoom(Math.exp(e.deltaY * 0.0015)); }, { passive: false });

let pinch = null;
function touchPts() { return [...pointers.values()].filter((p) => p.type === 'touch'); }
function resetPinch() { const t = touchPts(); pinch = mid(t); }
function mid(t) {
  if (!t.length) return null; let x = 0, y = 0; t.forEach((p) => { x += p.x; y += p.y; }); x /= t.length; y /= t.length;
  const d = t.length > 1 ? Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y) : 0; return { x, y, d, n: t.length };
}
function touchGesture() {
  const t = touchPts(), m = mid(t); if (!m || !pinch || m.n !== pinch.n) { pinch = m; return; }
  const dx = m.x - pinch.x, dy = m.y - pinch.y;
  if (m.n >= 3) pan(dx, dy); else orbit(dx, dy);
  if (m.n >= 2 && pinch.d > 10 && m.d > 10) zoom(pinch.d / m.d);
  pinch = m;
}
function orbit(dx, dy) { cam.theta -= dx * 0.0075; cam.phi = THREE.MathUtils.clamp(cam.phi - dy * 0.0075, 0.06, Math.PI - 0.06); applyCamera(); }
function pan(dx, dy) {
  const k = unitPerPx(), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  cam.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k); applyCamera();
}
function zoom(f) { cam.r = THREE.MathUtils.clamp(cam.r * f, 1.5, 120); applyCamera(); }

// animated camera moves
let anim = null;
function stopAnim() { anim = null; }
function animateTo(to, ms = 520) {
  const from = { target: cam.target.clone(), r: cam.r, theta: cam.theta, phi: cam.phi };
  const tt = { target: to.target || from.target, r: to.r ?? from.r, theta: to.theta ?? from.theta, phi: THREE.MathUtils.clamp(to.phi ?? from.phi, 0.06, Math.PI - 0.06) };
  let dth = tt.theta - from.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); tt.theta = from.theta + dth;
  if (isTest) ms = 1;
  anim = { from, to: tt, t0: performance.now(), ms };
}
function stepAnim(now) {
  if (!anim) return; const k = Math.min(1, (now - anim.t0) / anim.ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  cam.target.lerpVectors(anim.from.target, anim.to.target, e); cam.r = THREE.MathUtils.lerp(anim.from.r, anim.to.r, e);
  cam.theta = THREE.MathUtils.lerp(anim.from.theta, anim.to.theta, e); cam.phi = THREE.MathUtils.lerp(anim.from.phi, anim.to.phi, e);
  applyCamera(); if (k >= 1) anim = null;
}
const RAIL = 78; // px on the left taken by the tool rail
function fitRadius(w, h) {
  const vf = THREE.MathUtils.degToRad(camera.fov / 2), hf = Math.atan(Math.tan(vf) * camera.aspect * (innerWidth - RAIL * 2) / innerWidth);
  return Math.max((h / 2) / Math.tan(vf), (w / 2) / Math.tan(hf)) * 1.12 + 0.3;
}
// move the target so the page sits in the free area right of the rail
function railShift(target, r, theta) {
  const k = (2 * r * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / innerHeight;
  target.addScaledVector(new THREE.Vector3(Math.cos(theta), 0, -Math.sin(theta)), -RAIL / 2 * k);
}
function faceActive() {
  const pl = activePlane(), b = fullBasis(pl), [u0, u1, v0, v1] = pl.ext;
  let N = b.N.clone(); if (N.dot(camera.position.clone().sub(b.O)) < 0) N.negate();
  const target = toWorld(b, (u0 + u1) / 2, (v0 + v1) / 2);
  const r = fitRadius(u1 - u0, v1 - v0) * 0.9;
  const phi = Math.acos(THREE.MathUtils.clamp(N.y, -1, 1)), theta = Math.abs(N.y) > 0.98 ? cam.theta : Math.atan2(N.x, N.z);
  railShift(target, r, theta);
  animateTo({ target, r, theta, phi });
  $('face').classList.add('on'); $('orbit-view').classList.remove('on');
}
function boxOf(planes) {
  const box = new THREE.Box3();
  for (const pl of planes) {
    const b = basisOf(pl); let [u0, u1, v0, v1] = pl.ext;
    // frame the drawing, not the whole sheet, when there is drawing
    let su = [], sv = []; for (const s of pl.strokes) for (const q of s.p) { su.push(q[0]); sv.push(q[1]); }
    if (su.length > 4) { u0 = Math.min(...su); u1 = Math.max(...su); v0 = Math.min(...sv); v1 = Math.max(...sv); }
    for (const [u, v] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1]]) box.expandByPoint(toWorld(b, u, v));
  }
  return box;
}
function sphereRadius(box) {
  const s = box.getBoundingSphere(new THREE.Sphere()).radius;
  const vf = THREE.MathUtils.degToRad(camera.fov / 2), hf = Math.atan(Math.tan(vf) * camera.aspect * (innerWidth - RAIL * 2) / innerWidth);
  return Math.max(s / Math.sin(Math.min(vf, hf)) * 0.78, 3);
}
function view3D() {
  const box = boxOf(doc.planes), c = box.getCenter(new THREE.Vector3()), r = sphereRadius(box);
  // pick the angle that shows every drawn page best (none edge-on)
  const Ns = doc.planes.filter((p) => p.strokes.length || p.id === doc.active).map((p) => fullBasis(p).N);
  let best = { theta: cam.theta + 0.55, phi: 1.12 }, bs = -1;
  for (let i = 0; i < 16; i++) for (const phi of [1.0, 1.2, 1.38]) {
    const theta = cam.theta + (i / 16) * Math.PI * 2, s = Math.sin(phi), d = new THREE.Vector3(s * Math.sin(theta), Math.cos(phi), s * Math.cos(theta));
    let sc = 1; for (const N of Ns) sc = Math.min(sc, Math.abs(d.dot(N)) + 0.05);
    sc -= Math.abs(Math.atan2(Math.sin(theta - cam.theta), Math.cos(theta - cam.theta))) * 0.02; // prefer small turns
    if (sc > bs) { bs = sc; best = { theta, phi }; }
  }
  railShift(c, r, best.theta);
  animateTo({ target: c, r, ...best });
  $('orbit-view').classList.add('on'); $('face').classList.remove('on');
}

// ---------- UI ----------
function updateUI() {
  const pl = activePlane(); $('layer-name').textContent = planeLabel(pl);
  if (typeof updateStatus === 'function') { updateStatus(); markQuick(); drawGizmo(); }
  $('swatch').style.background = doc.color;
  if (pl.kind !== 'fold') showFoldbar(false);
  if (typeof syncRefBar === 'function' && $('ref') && !$('ref').hidden) syncRefBar();
}
function showFoldbar(on) {
  const pl = activePlane(); $('foldbar').hidden = !(on && pl.kind === 'fold');
  if (on && pl.kind === 'fold') { $('angle').value = pl.angle; $('angle-out').textContent = Math.round(pl.angle) + '°'; }
}
let angleSnapTaken = false;
$('angle').addEventListener('pointerdown', () => { if (!angleSnapTaken) { snapshot(); angleSnapTaken = true; } });
$('angle').addEventListener('input', (e) => {
  const pl = activePlane(); if (pl.kind !== 'fold') return;
  if (!angleSnapTaken) { snapshot(); angleSnapTaken = true; }
  let a = +e.target.value; for (const s of [0, 45, 90, 135, 180]) if (Math.abs(a - s) < 3) a = s;
  pl.angle = a; $('angle-out').textContent = a + '°'; placeAll(); updateUI(); save();
});
$('angle').addEventListener('change', () => { angleSnapTaken = false; });
$('flip').onclick = () => { const pl = activePlane(); if (pl.kind !== 'fold') return; snapshot(); pl.toward *= -1; placeAll(); save(); };
$('fold-done').onclick = () => { showFoldbar(false); setTool('pen'); toast('Draw on the new page — the square button faces it flat'); };

document.querySelectorAll('.tool').forEach((b) => (b.onclick = () => { closePops(); setTool(b.dataset.tool, b.dataset.brush); save(); }));
$('undo').onclick = undo; $('redo').onclick = redo;
$('ruler').onclick = () => { doc.ruler = !doc.ruler; $('ruler').classList.toggle('on', !!doc.ruler); if (tool !== 'pen') setTool('pen'); updateStatus(); toast(doc.ruler ? 'Ruler on — every line is straight' : 'Ruler off — hold still at the end of a line to straighten it'); save(); };
$('face').onclick = faceActive; $('orbit-view').onclick = view3D;

// colour pop
PALETTE.forEach((c) => { const b = document.createElement('button'); b.style.background = c; b.title = c; b.onclick = () => { doc.color = c; markSwatch(); updateUI(); save(); }; $('swatches').appendChild(b); });
function markSwatch() { [...$('swatches').children].forEach((b) => b.classList.toggle('cur', b.title === doc.color)); }
$('color-btn').onclick = (e) => { e.stopPropagation(); const p = $('color-pop'); const was = p.hidden; closePops(); p.hidden = !was; markSwatch(); $('size').value = doc.size; $('opacity').value = doc.opacity; };
$('size').oninput = (e) => { doc.size = +e.target.value; save(); };
$('opacity').oninput = (e) => { doc.opacity = +e.target.value; save(); };

// layer menu
$('layer-chip').onclick = (e) => { e.stopPropagation(); const m = $('layer-menu'); const was = m.hidden; closePops(); if (was) { fillLayerMenu(); m.hidden = false; } };
function fillLayerMenu() {
  const list = $('layer-list'); list.innerHTML = '';
  for (const pl of doc.planes) {
    const b = document.createElement('button'); b.className = pl.id === doc.active ? 'cur' : '';
    b.innerHTML = `<span>${planeLabel(pl)}${pl.strokes.length ? '' : ' <small style="color:#a59b90">· empty</small>'}</span>`;
    if (pl.kind !== 'root') { const x = document.createElement('span'); x.className = 'del'; x.textContent = '×'; x.title = 'Delete'; x.onclick = (ev) => { ev.stopPropagation(); deletePlane(pl.id); fillLayerMenu(); }; b.appendChild(x); }
    b.onclick = () => { selectPlane(pl.id); closePops(); };
    list.appendChild(b);
  }
  if (activePlane().kind === 'fold') { const b = document.createElement('button'); b.textContent = 'Change fold angle'; b.onclick = () => { closePops(); showFoldbar(true); view3D(); }; list.appendChild(b); }
  document.querySelector('[data-act=guides]').textContent = doc.guides ? 'Hide fold lines' : 'Show fold lines';
}
function selectPlane(id) { setActive(id); styleActive(); updateUI(); save(); faceActive(); }
function deletePlane(id) {
  snapshot(); const gone = new Set([id, ...descendants(id).map((p) => p.id)]);
  doc.planes = doc.planes.filter((p) => !gone.has(p.id)); if (gone.has(doc.active)) doc.active = doc.planes[0].id;
  rebuildAll(); updateUI(); save();
}
$('layer-menu').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act; if (!act) return;
  if (act === 'guides') { doc.guides = !doc.guides; styleActive(); save(); fillLayerMenu(); }
  if (act === 'png') { closePops(); savePng(); }
  if (act === 'clear') { closePops(); if (confirm('Clear the whole drawing?')) { snapshot(); doc = newDoc(); rebuildAll(); updateUI(); save(); faceActive(); } }
});
function savePng() {
  const keep = doc.active; doc.active = -1; styleActive();
  for (const o of objs.values()) if (o.photo) o.photo.visible = false;
  renderer.render(scene, camera);
  for (const o of objs.values()) if (o.photo) o.photo.visible = true;
  const a = document.createElement('a'); a.download = 'surface-sketch.png'; a.href = canvas.toDataURL('image/png'); a.click();
  doc.active = keep; styleActive();
}
function closePops() { $('layer-menu').hidden = true; $('color-pop').hidden = true; }
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu,.pop,#layer-chip,#color-btn')) closePops(); });
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2200); }
addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  const k = { p: 'pen', b: 'pen', f: 'fill', e: 'erase', l: 'fold', c: 'card' }[e.key]; if (k && !e.metaKey && !e.ctrlKey) setTool(k);
});


// ---------- drawing plane gizmo (X / Y / Z) ----------
const AX = {
  x: { n: [1, 0, 0], U: [0, 0, -1], V: [0, 1, 0], name: 'Side', col: '#d64b3c' },
  y: { n: [0, 1, 0], U: [1, 0, 0], V: [0, 0, -1], name: 'Ground', col: '#4f9a5b' },
  z: { n: [0, 0, 1], U: [1, 0, 0], V: [0, 1, 0], name: 'Front', col: '#3d6fd1' },
};
const axisOf = (p) => (p.kind === 'root' ? 'z' : p.kind === 'axis' ? p.axis : null);
const offOf = (p) => (p.kind === 'root' ? 0 : p.off);
function setActive(id) {
  const prev = planeById(doc.active);
  if (prev && prev.id !== id && prev.kind === 'axis' && !prev.strokes.length && !prev.ref && !doc.planes.some((q) => q.parent === prev.id)) {
    doc.planes = doc.planes.filter((q) => q !== prev); const o = objs.get(prev.id);
    if (o) { scene.remove(o.group); o.group.traverse((c) => { c.geometry?.dispose(); c.material?.dispose(); }); objs.delete(prev.id); }
  }
  doc.active = id;
}
function setGuide(axis, off, keepUndo) {
  doc.gaxis = axis;
  off = Math.round(off * 1000) / 1000;
  const same = doc.planes.find((p) => axisOf(p) === axis && Math.abs(offOf(p) - off) < 1e-3);
  if (same) { if (same.id !== doc.active) { setActive(same.id); styleActive(); updateUI(); save(); } return same; }
  const A = AX[axis], n = v3(A.n), U = v3(A.U), V = v3(A.V), C = cam.target;
  const cur = activePlane();
  if (cur.kind === 'axis' && !cur.strokes.length && !cur.ref && !doc.planes.some((q) => q.parent === cur.id)) {
    const recentre = cur.axis !== axis;
    cur.axis = axis; cur.off = off; cur.O = n.clone().multiplyScalar(off).toArray(); cur.U = A.U; cur.V = A.V;
    if (recentre) { const cu = C.dot(U), cv = C.dot(V); cur.ext = [cu - 3.5, cu + 3.5, cv - 3.5, cv + 3.5]; }
    placeAll(); sizePaper(cur); styleActive(); updateUI(); save(); return cur;
  }
  if (!keepUndo) snapshot();
  const cu = C.dot(U), cv = C.dot(V);
  const pl = { id: doc.next++, kind: 'axis', axis, off, O: n.clone().multiplyScalar(off).toArray(), U: A.U, V: A.V, ext: [cu - 3.5, cu + 3.5, cv - 3.5, cv + 3.5], strokes: [] };
  doc.planes.push(pl); setActive(pl.id); buildPlane(pl); placeAll(); styleActive(); updateUI(); save();
  return pl;
}
// where the 3 axes point on screen, for the gizmo and for dragging along an axis
function axisScreen(axis) {
  const n = v3(AX[axis].n).applyMatrix3(new THREE.Matrix3().setFromMatrix4(camera.matrixWorldInverse));
  return { x: n.x, y: -n.y, z: n.z };
}
function drawGizmo() {
  const g = $('gizmo'); if (!g) return;
  const act = axisOf(activePlane()), parts = [];
  const list = Object.keys(AX).map((k) => ({ k, s: axisScreen(k) })).sort((a, b) => a.s.z - b.s.z);
  for (const { k, s } of list) {
    const x = s.x * 40, y = s.y * 40, c = AX[k].col;
    parts.push(`<line x1="0" y1="0" x2="${(-x).toFixed(1)}" y2="${(-y).toFixed(1)}" stroke="${c}" class="neg"/><circle cx="${(-x).toFixed(1)}" cy="${(-y).toFixed(1)}" r="5" fill="${c}" class="neg" data-ax="${k}"/>`);
  }
  for (const { k, s } of list) {
    const x = s.x * 40, y = s.y * 40, c = AX[k].col;
    parts.push(`<line x1="0" y1="0" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c}"/>`);
    if (k === act) parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" class="sel"/>`);
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="${c}" class="k" data-ax="${k}"/><text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${k.toUpperCase()}</text>`);
  }
  parts.push('<circle r="3" fill="#2f2b2e"/>');
  g.innerHTML = parts.join('');
}
{ // tap an axis: the plane turns to face along it. drag it: the plane slides along that axis
  let gd = null;
  $('gizmo').addEventListener('pointerdown', (e) => {
    const k = e.target.closest('[data-ax]')?.dataset.ax; if (!k) return;
    e.preventDefault(); $('gizmo').setPointerCapture(e.pointerId); closePops();
    const pl = activePlane(), start = axisOf(pl) === k ? offOf(pl) : Math.round(cam.target.dot(v3(AX[k].n)) * 100) / 100;
    gd = { k, x: e.clientX, y: e.clientY, moved: false, start };
  });
  $('gizmo').addEventListener('pointermove', (e) => {
    if (!gd) return; const dx = e.clientX - gd.x, dy = e.clientY - gd.y;
    if (!gd.moved && Math.hypot(dx, dy) < 6) return;
    if (!gd.moved) { gd.moved = true; snapshot(); }
    // pixels per world unit along this axis, at the view target
    const a = v3(AX[gd.k].n), p0 = cam.target.clone().project(camera), p1 = cam.target.clone().add(a).project(camera);
    const sx = (p1.x - p0.x) * innerWidth / 2, sy = -(p1.y - p0.y) * innerHeight / 2, L = Math.hypot(sx, sy);
    if (L < 4) { toast('Turn the view — this axis points at you'); return; }
    const d = (dx * sx + dy * sy) / (L * L);
    let off = gd.start + d; const snap = Math.round(off * 4) / 4; if (Math.abs(snap - off) < 0.06) off = snap;
    setGuide(gd.k, off, true); showPlaneTag();
  });
  const end = () => { if (gd && !gd.moved) { const pl = activePlane(); setGuide(gd.k, axisOf(pl) === gd.k ? offOf(pl) : gd.start); showPlaneTag(); } gd = null; };
  $('gizmo').addEventListener('pointerup', end); $('gizmo').addEventListener('pointercancel', () => (gd = null));
}
function showPlaneTag() { const pl = activePlane(); if (pl.kind === 'axis' || pl.kind === 'root') toast(`${planeLabel(pl)} · ${AX[axisOf(pl)].name} plane at ${offOf(pl).toFixed(2)}`); }
// anchor tool: tap near any drawn line, the drawing plane moves through that point
function anchorAt(cx, cy) {
  let best = null, bd = 26; const cur = activePlane(), k0 = axisOf(cur);
  for (const pl of doc.planes) {
    const b = basisOf(pl), pen = pl.id === cur.id ? 14 : 0; // prefer points that actually move the plane
    for (const s of pl.strokes) for (let i = 0; i < s.p.length; i += Math.max(1, (s.p.length / 40) | 0)) {
      const P = toWorld(b, s.p[i][0], s.p[i][1]), q = P.clone().project(camera);
      const d = Math.hypot((q.x + 1) / 2 * innerWidth - cx, (1 - q.y) / 2 * innerHeight - cy);
      if (d + pen < bd) { bd = d + pen; best = P; }
    }
  }
  if (!best) { toast('Tap on a line to move the plane there'); return; }
  const k = k0 || doc.gaxis || 'z';
  let off = best.dot(v3(AX[k].n)); const q = Math.round(off * 4) / 4; if (Math.abs(q - off) < 0.06) off = q;
  setGuide(k, off); showPlaneTag(); setTool('pen');
}
// orbit dial: one finger turns the view
{
  let dd = null;
  $('dial').addEventListener('pointerdown', (e) => { e.preventDefault(); $('dial').setPointerCapture(e.pointerId); dd = { x: e.clientX, y: e.clientY }; stopAnim(); closePops(); });
  $('dial').addEventListener('pointermove', (e) => { if (!dd) return; orbit((e.clientX - dd.x) * 1.6, (e.clientY - dd.y) * 1.6); dd = { x: e.clientX, y: e.clientY }; $('face').classList.remove('on'); });
  const up = () => (dd = null); $('dial').addEventListener('pointerup', up); $('dial').addEventListener('pointercancel', up);
}
// quick colours / sizes / status bar
const QUICK = ['#2f2b2e', '#c0392b', '#2f6f8f', '#ffffff'], SIZES = [2, 4, 8];
QUICK.forEach((c) => { const b = document.createElement('button'); b.className = 'c'; b.dataset.c = c; b.title = c; b.innerHTML = `<i style="background:${c}"></i>`; b.onclick = () => { doc.color = c; markQuick(); updateUI(); save(); }; $('quick-colors').appendChild(b); });
SIZES.forEach((z, i) => { const b = document.createElement('button'); b.dataset.z = z; b.title = 'Size ' + z; b.innerHTML = `<i style="width:${4 + i * 4}px;height:${4 + i * 4}px"></i>`; b.onclick = () => { doc.size = z; markQuick(); save(); }; $('quick-sizes').appendChild(b); });
function markQuick() {
  for (const b of $('quick-colors').children) b.classList.toggle('cur', b.dataset.c === doc.color);
  for (const b of $('quick-sizes').children) b.classList.toggle('cur', +b.dataset.z === doc.size);
}
function updateStatus() {
  if (!doc) return;
  $('st-brush').textContent = (BRUSH[doc.brush || 'pen']) + (doc.ruler ? ' · Ruler' : '');
  $('st-orbit').classList.toggle('on', !!doc.orbit1F);
  $('st-plane').textContent = planeLabel(activePlane());
}
$('st-brush').onclick = () => { const order = ['pen', 'pencil', 'marker'], b = order[(order.indexOf(doc.brush || 'pen') + 1) % 3]; setTool('pen', b); save(); };
$('st-orbit').onclick = () => { doc.orbit1F = !doc.orbit1F; updateStatus(); save(); toast(doc.orbit1F ? 'One finger turns the view · draw with a pen or the mouse' : 'One finger draws · two fingers turn the view'); };
$('st-plane').onclick = (e) => { e.stopPropagation(); $('layer-chip').click(); };
$('grid-btn').onclick = () => { doc.grid = doc.grid === false; $('grid-btn').classList.toggle('on', doc.grid !== false); updateGrid(); dirty = true; save(); };

// ---------- reference photo ----------
const REF_KEY = STORE + '-ref';
let refTex = null, refData = null;
function setRefImage(url, persist) {
  refData = url; $('ref-img').src = url;
  const img = new Image();
  img.onload = () => {
    refTex?.dispose(); refTex = new THREE.Texture(img); refTex.colorSpace = THREE.SRGBColorSpace; refTex.needsUpdate = true;
    refTex.userData = { aspect: img.width / img.height };
    rebuildAll();
  };
  img.src = url;
  if (persist) { try { localStorage.setItem(REF_KEY, url); } catch (e) { toast('Photo is too big to keep after reload'); } }
}
function showRef(on) {
  $('ref').hidden = !on; $('ref-btn').classList.toggle('on', on);
  doc.refUI = { ...(doc.refUI || {}), open: on }; save(); syncRefBar();
}
function syncRefBar() {
  const pl = activePlane(), t = !!pl.ref;
  $('ref-trace').textContent = t ? 'Untrace' : 'Trace'; $('ref-trace').classList.toggle('on', t);
  $('ref-opacity').hidden = !t; $('ref').classList.toggle('traced', t); if (t) $('ref-opacity').value = pl.ref.o;
}
function placeRefUI() {
  const u = doc.refUI || {}, el = $('ref');
  if (u.w) el.style.width = u.w + 'px';
  if (u.x != null) { el.style.left = Math.min(Math.max(u.x, 0), innerWidth - 80) + 'px'; el.style.top = Math.min(Math.max(u.y, 0), innerHeight - 80) + 'px'; el.style.right = 'auto'; }
}
$('ref-btn').onclick = () => { closePops(); if (!refData) $('ref-file').click(); else showRef($('ref').hidden); };
$('ref-swap').onclick = () => $('ref-file').click();
$('ref-close').onclick = () => showRef(false);
$('ref-file').onchange = (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => {
    const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    setRefImage(c.toDataURL('image/jpeg', 0.85), true); showRef(true);
  };
  img.onerror = () => toast('That file could not be opened as a photo');
  img.src = url;
};
$('ref-trace').onclick = () => {
  const pl = activePlane(); if (!refTex) return; snapshot();
  if (pl.ref) delete pl.ref;
  else {
    const [u0, u1, v0, v1] = pl.ext, a = refTex.userData.aspect, W = (u1 - u0) * 0.9, H = (v1 - v0) * 0.9;
    let w = W, h = W / a; if (h > H) { h = H; w = H * a; }
    pl.ref = { u: (u0 + u1) / 2 - w / 2, v: (v0 + v1) / 2 - h / 2, w, h, o: 45 };
  }
  rebuildAll(); syncRefBar(); save();
};
$('ref-opacity').oninput = (e) => {
  const pl = activePlane(); if (!pl.ref) return; pl.ref.o = +e.target.value;
  const o = objs.get(pl.id); if (o?.photo) { o.photo.material.opacity = pl.ref.o / 100; dirty = true; } save();
};
// drag the window by the photo, resize by the dot
{
  let drag = null;
  const start = (mode) => (e) => { e.preventDefault(); e.stopPropagation(); const r = $('ref').getBoundingClientRect(); drag = { mode, x: e.clientX, y: e.clientY, r }; e.target.setPointerCapture(e.pointerId); };
  $('ref-img').addEventListener('pointerdown', start('move')); $('ref-size').addEventListener('pointerdown', start('size'));
  const move = (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, u = doc.refUI || (doc.refUI = {});
    if (drag.mode === 'move') { u.x = drag.r.left + dx; u.y = drag.r.top + dy; }
    else { u.w = Math.min(Math.max(drag.r.width - dx, 90), innerWidth * 0.85); u.x = drag.r.right - u.w; u.y = drag.r.top + (drag.r.width - u.w) * 0.6; }
    placeRefUI();
  };
  const end = () => { if (drag) { drag = null; save(); } };
  for (const id of ['ref-img', 'ref-size']) { $(id).addEventListener('pointermove', move); $(id).addEventListener('pointerup', end); $(id).addEventListener('pointercancel', end); }
}

// ---------- start ----------
doc = load();
resize(); addEventListener('resize', () => { resize(); });
rebuildAll(); updateUI(); updateUndo(); setTool('pen', doc.brush || 'pen'); $('ruler').classList.toggle('on', !!doc.ruler); $('grid-btn').classList.toggle('on', doc.grid !== false); markQuick(); drawGizmo();
try { const r = localStorage.getItem(REF_KEY); if (r) { setRefImage(r, false); placeRefUI(); if (doc.refUI?.open) showRef(true); } } catch (e) {}
{ // start looking straight at the active page, like a sheet of paper
  const pl = activePlane(); camera.aspect = innerWidth / innerHeight;
  const b = fullBasis(pl), [u0, u1, v0, v1] = pl.ext;
  cam.target.copy(toWorld(b, (u0 + u1) / 2, (v0 + v1) / 2)); cam.r = fitRadius(u1 - u0, v1 - v0) * 0.9;
  const N = b.N; cam.phi = THREE.MathUtils.clamp(Math.acos(N.y), 0.06, Math.PI - 0.06); cam.theta = Math.atan2(N.x, N.z);
  railShift(cam.target, cam.r, cam.theta);
  applyCamera(); $('face').classList.add('on');
}
const drawPerspective = installPerspective({
  camera, basisOf, documentModel: () => doc, notify: toast,
  setView(index) {
    animateTo({theta:index===0?0:Math.PI/4, phi:Math.PI/2-(index===2?.19:0)});
    $('orbit-view').classList.add('on'); $('face').classList.remove('on');
  }
});
function frame(now) { stepAnim(now); if (dirty) { renderer.render(scene, camera); drawGizmo(); drawPerspective(); dirty = false; } requestAnimationFrame(frame); }
requestAnimationFrame(frame);

window.__surface = { get doc() { return doc; }, cam, toClient: (u, v) => toClient(activePlane(), u, v), project: (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, orbit: (dx, dy) => orbit(dx, dy), setTool, faceActive, view3D, render: () => renderer.render(scene, camera) };
