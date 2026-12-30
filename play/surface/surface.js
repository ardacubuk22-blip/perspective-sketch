// Surface Studio v2 — Feather-style 3D sketching.
// Four parts only: pages (planes) you draw on, artist-drawn folds, a gesture camera, standing cards.
import * as THREE from '../vendor/three.module.min.js';

const $ = (id) => document.getElementById(id);
import { cafe } from './cafe.js';
import { jobOf } from './surface-garage-core.mjs?v=1';
import { PARTS, partStrokes, templateOf, changes, under, recolour } from './surface-templates.mjs?v=arch1';
import { kaede } from './kaede.js?v=31';
import { bucketRegion, buildGLB } from './surface-bucket.mjs?v=17';
import { CHAINS, chainGeometry, transferAlpha } from './surface-chains.mjs?v=18';
import { STAMPS, CELL, drawStamp, stampLayout, liquifyPush } from './surface-stamps.mjs?v=31';
import { SurfacePost, GLOW_LAYER } from './surface-post.mjs?v=27b';
import { BUILDERS } from './surface-builders.mjs?v=27';
import { INK_BRUSHES, ribbonInk, halftoneInk, rainbowInk, washDabs, WHEEL, wheelColor, hsl2rgb } from './surface-ink.mjs?v=31';
import { usdzFromGroups, fitForAR } from './surface-ar.mjs?v=28';
import { openCameraAR, isAppleTouch } from './surface-camar.mjs?v=35';
import { foliageGeometry, PAPERS, drawPaper } from './surface-foliage.mjs?v=23';
import { SHAPES, shapeDef, measure, primLocal, samplesU, samplesV, wrapNear, spinProfile, scalePrim } from './surface-prims.mjs?v=21';
import { sections, architecturePlan, applyArchitecture, towerGroup } from './surface-architecture.mjs?v=1';
const QS = new URLSearchParams(location.search);
const cafeMode = QS.has('cafe');
const kaedeMode = cafeMode && QS.get('cafe') === 'kaede';
const NIGHT = QS.get('light') === 'night';
const BARE = QS.get('bare') === '1';
const cityMode = QS.get('city') === '1'; // Artist City: a view-only scene made of artists' Surface drawings
const PLOT = /^[0-9]$/.test(QS.get('plot') || '') ? +QS.get('plot') : -1; // building for a city plot
const CAR = jobOf(QS.get('car')); // a car on the bench of the art garage
const STORE = kaedeMode ? 'ps-cafe-kaede-1' + (NIGHT ? 'n' : '') + (BARE ? 'b' : '') : cafeMode ? 'ps-cafe-moda-2' : 'ps-surface-v2';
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
  if (cityMode) { const d = newDoc(); d.guides = false; d.planes[0].ext = [-0.01, 0.01, -0.01, 0.01]; return d; }
  try { const s = localStorage.getItem(STORE); if (s) { const d = JSON.parse(s); if (d && d.planes && d.planes.length) return d; } } catch (e) {}
  return kaedeMode ? kaede({ night: NIGHT, bare: BARE }) : cafeMode ? cafe() : newDoc();
}
let saveT = 0;
function save() { if (cityMode) return; if (doc && doc.render && typeof updateShadows === 'function') { clearTimeout(shadowT); shadowT = setTimeout(updateShadows, 250); } clearTimeout(saveT); saveT = setTimeout(flushDrawing, 300); }
function flushDrawing() {
  if (!saveT || !doc || doc.active === -1) return;
  clearTimeout(saveT); saveT = 0;
  try { localStorage.setItem(STORE, JSON.stringify(doc)); }
  catch { toast('Drawing could not be saved on this device. Export a project file from the menu.'); }
}
addEventListener('pagehide', flushDrawing);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushDrawing(); });
const planeById = (id) => doc.planes.find((p) => p.id === id);
const activePlane = () => planeById(doc.active) || doc.planes[0];

// undo / redo by snapshot
const undoStack = [], redoStack = [];
function snapshot() { undoStack.push(JSON.stringify(doc)); if (undoStack.length > 80) undoStack.shift(); redoStack.length = 0; updateUndo(); }
function restore(json) { stopAnim(); if (sel) { sel = null; $('selbar').hidden = true; } const mode = doc.mode; doc = JSON.parse(json); doc.mode = mode; rebuildAll(); updateUI(); save(); }
function undo() { if (!undoStack.length) return; redoStack.push(JSON.stringify(doc)); restore(undoStack.pop()); updateUndo(); }
function redo() { if (!redoStack.length) return; undoStack.push(JSON.stringify(doc)); restore(redoStack.pop()); updateUndo(); }
function updateUndo() { $('undo').disabled = !undoStack.length; $('redo').disabled = !redoStack.length; }

// ---------- plane geometry ----------
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function basisOf(pl, seen = 0) {
  if (isCurved(pl)) return curvedFrame(pl);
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
  if (doc.solidInk && typeof pl.name === 'string' && pl.kind !== 'fold') return pl.name.slice(0,26);
  if (pl.kind === 'fold') return `Layer ${i} · ${Math.round(pl.angle)}°`;
  if (pl.kind === 'bend') return `Layer ${i} · bend ${Math.round(pl.angle)}°`;
  if (pl.kind === 'loft') return `Surface ${i}`;
  if (pl.kind === 'card') return `Card ${i}`;
  if (pl.kind === 'prim') return `${(SHAPES.find((x) => x.id === pl.shape) || { name: 'Spin shape' }).name} ${i}`;
  if (pl.kind === 'axis') return `${AX[pl.axis].name} ${i}`;
  return `Layer ${i}`;
}
function descendants(id) { const out = []; for (const p of doc.planes) if (HINGED.has(p.kind) && p.parent === id) out.push(p, ...descendants(p.id)); return out; }

// ---------- curved pages (Feather-style Bend and Loft) ----------
// A curved page keeps flat (u, v) coordinates for everything drawn on it; a mapping f(u, v)
// places them in 3D. Bend: the page rolls smoothly off its hinge instead of folding sharply.
// Loft: a surface stretched between two edges the artist drew.
const HINGED = new Set(['fold', 'bend']);
const isCurved = (pl) => pl.kind === 'bend' || pl.kind === 'loft' || pl.kind === 'prim';
const r4 = (x) => Math.round(x * 1e4) / 1e4;
function surfOf(pl) {
  if (pl.kind === 'prim') {
    // a 3D guide shape: its outline spun around its axis (see surface-prims.mjs)
    const O = v3(pl.O), U = v3(pl.U).normalize(), V = v3(pl.V).normalize(), N = new THREE.Vector3().crossVectors(U, V).normalize();
    const f = (u, v) => { const p = primLocal(pl, u, v); return O.clone().addScaledVector(U, p[0]).addScaledVector(V, p[1]).addScaledVector(N, p[2]); };
    return { f, key: 'p' + [...pl.O, ...pl.U, ...pl.V].map((x) => (+x).toFixed(4)).join(',') + '|' + (pl.n | 0) + ',' + measure(pl).L.toFixed(4) };
  }
  if (pl.kind === 'bend') {
    const par = planeById(pl.parent);
    const B = par && !isCurved(par) ? fullBasis(par) : { O: new THREE.Vector3(), U: new THREE.Vector3(1, 0, 0), V: new THREE.Vector3(0, 1, 0), N: new THREE.Vector3(0, 0, 1) };
    const du = pl.h1[0] - pl.h0[0], dv = pl.h1[1] - pl.h0[1];
    const O = B.O.clone().addScaledVector(B.U, pl.h0[0]).addScaledVector(B.V, pl.h0[1]);
    const U = B.U.clone().multiplyScalar(du).addScaledVector(B.V, dv).normalize();
    const W = B.U.clone().multiplyScalar(-dv).addScaledVector(B.V, du).normalize().multiplyScalar(pl.side);
    const n = B.N.clone().multiplyScalar(pl.toward);
    const a = THREE.MathUtils.degToRad(pl.angle), Lb = pl.len || 3, R = a > 1e-4 ? Lb / a : 0;
    const f = (u, v) => {
      const P = O.clone().addScaledVector(U, u);
      if (!R || v <= 0) return P.addScaledVector(W, v);
      // the curve runs over the bend length, then the page goes on straight (it never rolls up over itself)
      const t = Math.min(v, Lb) / R; P.addScaledVector(W, R * Math.sin(t)).addScaledVector(n, R * (1 - Math.cos(t)));
      if (v > Lb) P.addScaledVector(W, (v - Lb) * Math.cos(a)).addScaledVector(n, (v - Lb) * Math.sin(a));
      return P;
    };
    return { f, key: 'b' + [O, U, W, n].map((x) => x.toArray().map((y) => y.toFixed(4)).join(',')).join(';') + R.toFixed(4) };
  }
  // loft: A and B are the two edges, resampled to the same number of points
  const A = pl.A, Bv = pl.B, M = A.length;
  const at = (arr, s) => { const x = s * (M - 1), i = Math.min(Math.max(Math.floor(x), 0), M - 2), t = x - i, p = arr[i], q = arr[i + 1];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; };
  const f = (u, v) => { const s = u / pl.lu, t = v / pl.ld, a = at(A, s), b = at(Bv, s);
    return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); };
  return { f, key: 'l' + pl.id };
}
function normalAt(f, u, v) {
  const e = 0.01, du = f(u + e, v).sub(f(u - e, v)), dv = f(u, v + e).sub(f(u, v - e)), N = du.cross(dv);
  return N.lengthSq() > 1e-14 ? N.normalize() : null;
}
function curvedFrame(pl) {
  const S = surfOf(pl), [u0, u1, v0, v1] = pl.ext, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, e = 0.05;
  const O = S.f(cu, cv), U = S.f(cu + e, cv).sub(S.f(cu - e, cv)).normalize(), V = S.f(cu, cv + e).sub(S.f(cu, cv - e));
  V.addScaledVector(U, -V.dot(U)).normalize(); return { O, U, V };
}
// a function (u, v) -> world point for any page, flat or curved
function ptFn(pl) { if (isCurved(pl)) return surfOf(pl).f; const b = basisOf(pl); return (u, v) => toWorld(b, u, v); }
// refine geometry in flat coordinates so it follows the curve: long edges are split before mapping
const CURVE_STEP = 0.14;
function densifyLine(c, g) {
  const a = g.attributes.position.array, pts = []; for (let i = 0; i + 2 < a.length; i += 3) pts.push([a[i], a[i + 1], a[i + 2]]);
  if (pts.length < 2) return;
  const seg = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(d / CURVE_STEP)), r = [];
    for (let k = 0; k < n; k++) { const t = k / n; r.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); } return r; };
  const out = [];
  if (c.isLineSegments) { for (let i = 0; i + 1 < pts.length; i += 2) { const s = seg(pts[i], pts[i + 1]); s.push(pts[i + 1]); for (let k = 0; k + 1 < s.length; k++) out.push(s[k], s[k + 1]); } }
  else { for (let i = 0; i + 1 < pts.length; i++) out.push(...seg(pts[i], pts[i + 1])); if (c.isLineLoop) out.push(...seg(pts[pts.length - 1], pts[0])); else out.push(pts[pts.length - 1]); }
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.flat(), 3)); g.setIndex(null);
}
function tessellate(g) {
  const names = Object.keys(g.attributes), at = names.map((k) => g.attributes[k]), pi = names.indexOf('position');
  const idx = g.index ? g.index.array : null, n = idx ? idx.length : g.attributes.position.count;
  const vert = (i) => at.map((a) => { const r = []; for (let j = 0; j < a.itemSize; j++) r.push(a.array[i * a.itemSize + j]); return r; });
  const mid = (A, B) => A.map((x, k) => x.map((y, j) => (y + B[k][j]) / 2));
  const d2 = (A, B) => (A[pi][0] - B[pi][0]) ** 2 + (A[pi][1] - B[pi][1]) ** 2, lim = (CURVE_STEP * 1.2) ** 2;
  const out = names.map(() => []), stack = [];
  for (let k = 0; k + 2 < n; k += 3) stack.push([vert(idx ? idx[k] : k), vert(idx ? idx[k + 1] : k + 1), vert(idx ? idx[k + 2] : k + 2)]);
  let tris = 0;
  while (stack.length) {
    const [a, b, c] = stack.pop(), ab = d2(a, b), bc = d2(b, c), ca = d2(c, a), m = Math.max(ab, bc, ca);
    if (m <= lim || tris > 200000) { for (const v of [a, b, c]) v.forEach((x, k) => out[k].push(...x)); tris++; continue; }
    if (m === ab) { const x = mid(a, b); stack.push([a, x, c], [x, b, c]); }
    else if (m === bc) { const x = mid(b, c); stack.push([a, b, x], [a, x, c]); }
    else { const x = mid(c, a); stack.push([a, b, x], [x, b, c]); }
  }
  names.forEach((k, i) => g.setAttribute(k, new THREE.Float32BufferAttribute(out[i], at[i].itemSize)));
  g.setIndex(null); g.clearGroups();
}
const I4 = new THREE.Matrix4();
// v25 state: merged lines while the view moves, and the eased camera
const batchMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
let batched = false;
const batchMatSolid = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
let camGoal = null, glide = null, goalSamples = [], smoothOn = !(globalThis.location && location.search.includes('test'));
let lastMove = 0;
function curveGeo(c, g, S) {
  if (!g.userData.flat) {
    if (!c.matrix.equals(I4)) { g.applyMatrix4(c.matrix); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1); c.updateMatrix(); }
    if (c.isMesh) tessellate(g); else if (c.isLine) densifyLine(c, g);
    const a = g.attributes.position.array, fl = new Float32Array((a.length / 3) * 2);
    for (let i = 0, j = 0; i < a.length; i += 3, j += 2) { fl[j] = a[i]; fl[j + 1] = a[i + 1]; }
    g.userData.flat = Float32Array.from(a); g.setAttribute('flatp', new THREE.BufferAttribute(fl, 2));
  }
  const F = g.userData.flat, a = g.attributes.position.array; let N0 = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < F.length; i += 3) {
    const z = c.userData.zf ?? F[i + 2];
    const P = S.f(F[i], F[i + 1]); if (z) { N0 = normalAt(S.f, F[i], F[i + 1]) || N0; P.addScaledVector(N0, z); }
    a[i] = P.x; a[i + 1] = P.y; a[i + 2] = P.z;
  }
  g.attributes.position.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox();
  if (c.material && c.material.isLineDashedMaterial) c.computeLineDistances();
  for (const m of [].concat(c.material || [])) if (m.isShaderMaterial && !('CURVED' in m.defines)) { m.defines.CURVED = ''; m.needsUpdate = true; }
}
// before each render: anything new on a curved page (or the whole page, if its shape changed) is mapped
function mapCurved() {
  if (!doc) return;
  for (const pl of doc.planes) {
    if (!isCurved(pl)) continue; const o = objs.get(pl.id); if (!o) continue;
    const S = surfOf(pl);
    if (o.mapKey !== S.key) { o.mapKey = S.key; o.group.traverse((c) => { if (c.geometry) c.geometry.userData.mk = null; }); }
    // paint on a 3D shape is solid: it hides what is behind the shape, and sits a hair under the ink drawn on it
    if (pl.kind === 'prim') { let k = 0; o.strokes.children.forEach((c) => { if (c.userData.base) { const zf = -0.006 + 0.0004 * Math.min(14, k++); if (c.userData.zf !== zf) { c.userData.zf = zf; if (c.geometry) c.geometry.userData.mk = null; } } }); }
    o.group.traverse((c) => { const g = c.geometry; if (!g || !g.attributes.position || g.userData.mk === S.key) return; curveGeo(c, g, S); g.userData.mk = S.key; g.userData.lk = null; });
    // light: paint on curved pages is shaded point by point, so a sphere reads round and a box shows its faces
    const LK = lightKey();
    o.strokes.traverse((c) => { if (c.userData.base && c.geometry && c.geometry.userData.lk !== LK) { shadeCurved(c, S, pl); c.geometry.userData.lk = LK; } });
  }
}
// picking on a curved page: an invisible mesh with the flat coordinates stored as uv
function hitMesh(pl, o) {
  const S = surfOf(pl), [e0, e1, e2, e3] = pl.ext, pad = 4, key = S.key + '|' + pl.ext.map((x) => x.toFixed(3)).join(',');
  if (o.hit && o.hitKey === key) return o.hit;
  if (o.hit) o.hit.geometry.dispose();
  const u0 = e0 - pad, u1 = e1 + pad, v0 = e2 - pad, v1 = e3 + pad;
  let us, vs;
  // a closed shape is sampled once round, with samples on its corners so box edges stay sharp
  if (pl.kind === 'prim') { us = samplesU(pl, 0.15); vs = samplesV(pl, 0.15); }
  else { const nu0 = Math.min(90, Math.max(8, Math.ceil((u1 - u0) / 0.2))), nv0 = Math.min(90, Math.max(8, Math.ceil((v1 - v0) / 0.2)));
    us = Array.from({ length: nu0 + 1 }, (_, i) => u0 + (u1 - u0) * i / nu0); vs = Array.from({ length: nv0 + 1 }, (_, j) => v0 + (v1 - v0) * j / nv0); }
  const nu = us.length - 1, nv = vs.length - 1;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = us[i], v = vs[j], P = S.f(u, v); pos.push(P.x, P.y, P.z); uv.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeBoundingSphere();
  if (!o.hit) o.hit = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); else o.hit.geometry = g;
  o.hit.updateMatrixWorld(true); o.hitKey = key; return o.hit;
}

// ---------- three.js scene ----------
const canvas = $('stage');
// Lightweight projection of the same scene for browsers without a WebGL2 context.
// Ink, picking, orbit and export keep the same camera and document coordinates.
function sheetDepth(pl,camera) {
  const o=objs.get(pl.id), ctr=o.paper.position.clone().applyMatrix4(o.group.matrix);
  const z=ctr.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const normal=new THREE.Vector3().setFromMatrixColumn(o.group.matrix,2);
  const facing=normal.dot(camera.position.clone().sub(ctr))>0;
  if (pl.group===0) return 5;
  if (pl.group===2) return (facing?100:70)+z*.1;
  if (pl.group===3) return (facing?110:60)+z*.1;
  const pos=camera.position;
  const far=(pl.O[2]>0 && pos.z<0) || (pl.O[0]>=3 && pl.O[2]<=0 && pos.x<3);
  return (far?30:130)+(pl.group||0)+z*.08;
}
function canvasRenderer(canvas) {
  const ctx = canvas.getContext('2d'), bg = new THREE.Color(), pv = new THREE.Matrix4();
  if (!ctx) throw Error('No drawing context');
  let ratio = 1, alpha = 0;
  function paint(obj,camera) {
    if (obj.material.colorWrite === false) return;
    const g = obj.geometry, m = obj.material, a = g.attributes.position;
    const matrix = new THREE.Matrix4().multiplyMatrices(pv, obj.matrixWorld);
    const v = new THREE.Vector3(), pts = [];
    for (let i=0; i<a.count; i++) {
      v.fromBufferAttribute(a,i).applyMatrix4(matrix);
      pts.push(v.z >= -1 && v.z <= 1 ? [(1+v.x)*canvas.width/2,(1-v.y)*canvas.height/2] : null);
    }
    ctx.save();
    ctx.globalAlpha = m.uniforms?.op?.value ?? m.opacity;
    const color = m.uniforms?.col?.value || m.uniforms?.c1?.value || m.color;
    ctx.fillStyle = ctx.strokeStyle = color?.getStyle() || '#80766d';
    ctx.beginPath();
    if (obj.isLine) {
      ctx.lineWidth = ratio;
      if (m.isLineDashedMaterial) ctx.setLineDash([6*ratio,4*ratio]);
      for (let i=0; i<pts.length; i++) {
        if (!pts[i]) continue;
        if (!pts[i-1] || (obj.isLineSegments && i%2===0)) ctx.moveTo(...pts[i]);
        else ctx.lineTo(...pts[i]);
      }
      if(obj.isLineLoop) ctx.closePath();
      ctx.stroke();
    } else if (obj.userData.citySolid && pts.length===24) {
      // BoxGeometry in lightweight city mode: opaque shaded faces, visible facade windows.
      const f=obj.userData.citySolid, faces=[], v=new THREE.Vector3();
      for(let k=0;k<6;k++){
        const o=k*4, q=[pts[o],pts[o+1],pts[o+3],pts[o+2]];
        if(q.some(x=>!x))continue;
        const z=[0,1,2,3].reduce((n,j)=>n+v.fromBufferAttribute(a,o+j).applyMatrix4(obj.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z,0)/4;
        const area=q.reduce((n,p,i)=>{const r=q[(i+1)%4];return n+p[0]*r[1]-r[0]*p[1]},0);if(Math.abs(area)<3)continue;
        faces.push({k,q,z,area});
      }
      faces.sort((a,b)=>a.z-b.z);
      const path=q=>{ctx.beginPath();ctx.moveTo(...q[0]);q.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath()};
      const base=m.color.clone(), light=[.83,1,1.08,.55,.92,.68];
      for(const {k,q,area} of faces){
        const shade=base.clone().multiplyScalar(light[k]);if(k===2)shade.lerp(new THREE.Color(0xb87d61),.28);
        path(q);ctx.fillStyle=shade.getStyle();ctx.fill();ctx.strokeStyle='#75665455';ctx.lineWidth=Math.max(.45,ratio*.65);ctx.stroke();
        if(k===2||k===3||Math.abs(area)<650*ratio*ratio)continue;
        const cols=Math.max(2,Math.min(5,Math.round((k<2?f.depth:f.width)/2.9))), rows=Math.max(1,Math.min(6,Math.round(f.height/3.9)));
        const at=(u,v)=>[(1-v)*((1-u)*q[0][0]+u*q[1][0])+v*((1-u)*q[3][0]+u*q[2][0]),(1-v)*((1-u)*q[0][1]+u*q[1][1])+v*((1-u)*q[3][1]+u*q[2][1])];
        for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
          const u=(col+.24)/cols, v=(row+.22)/rows, w=.53/cols,h=.5/rows;
          const r=[at(u,v),at(u+w,v),at(u+w,v+h),at(u,v+h)];path(r);ctx.fillStyle='#6e8b8c';ctx.fill();ctx.strokeStyle='#5a635e66';ctx.stroke();
        }
      }
    } else if (obj.userData.photo && m.map?.image && pts.every(Boolean)) {
      const [a,b,c,d] = pts;
      function half(p,q,r,flip) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.lineTo(...r); ctx.closePath(); ctx.clip();
        ctx.transform(q[0]-p[0],q[1]-p[1],r[0]-p[0],r[1]-p[1],...p);
        if(flip) ctx.transform(-1,0,0,-1,1,1);
        ctx.drawImage(m.map.image,0,0,1,1); ctx.restore();
      }
      half(a,b,c,false); half(d,c,b,true);
    } else {
      const ix = g.index?.array;
      for (let i=0; i+2<(ix?.length ?? pts.length); i+=3) {
        const a=pts[ix ? ix[i] : i], b=pts[ix ? ix[i+1] : i+1], c=pts[ix ? ix[i+2] : i+2];
        if (!a || !b || !c) continue;
        ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.closePath();
      }
      ctx.fill();
    }
    ctx.restore();
  }
  canvas.dataset.renderer = 'canvas';
  return {
    setPixelRatio(r){ ratio=Math.min(r,2); },
    setSize(w,h){ canvas.width=w*ratio; canvas.height=h*ratio; },
    setClearColor(c,a){ bg.set(c); alpha=a; },
    getClearAlpha(){ return alpha; }, getClearColor(c){ return c.copy(bg); },
    render(scene,camera) {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if(alpha){ ctx.fillStyle=bg.getStyle(); ctx.fillRect(0,0,canvas.width,canvas.height); }
      scene.updateMatrixWorld(); camera.updateMatrixWorld();
      pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      const items=[], ranks=new Map();
      scene.traverseVisible(obj=>{
        if (!(obj.isMesh || obj.isLine) || !obj.material.visible) return;
        if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
        const z = obj.geometry.boundingSphere.center.clone().applyMatrix4(obj.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
        const sheet = obj.parent?.userData.sheet;
        if (sheet && doc.solidInk && !ranks.has(sheet)) ranks.set(sheet,sheetDepth(sheet,camera));
        const rank = ranks.get(sheet);
        items.push({obj,z,rank});
      });
      items.sort((a,b)=>(a.rank ?? a.obj.renderOrder*1000)-(b.rank ?? b.obj.renderOrder*1000) || a.obj.renderOrder-b.obj.renderOrder || a.z-b.z);
      for(const item of items) paint(item.obj,camera);
    }
  };
}
// the city smooths its own edges (surface-city-paint.mjs), and on a laptop with two graphics cards it asks for the strong one
const gl = canvas.getContext('webgl2',{antialias:!cityMode,preserveDrawingBuffer:true,alpha:true,...(cityMode?{powerPreference:'high-performance'}:{})});
const renderer = gl ? new THREE.WebGLRenderer({canvas,context:gl,antialias:true,preserveDrawingBuffer:true,alpha:true}) : canvasRenderer(canvas);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
renderer.setClearColor(0xf6f1e7, 0);
const scene = new THREE.Scene();
const post = gl ? new SurfacePost(THREE, renderer) : null;
// Render mode with Glow or Depth blur runs the finishing passes; everything else draws directly
function renderFrame() {
  const glow = doc && doc.render ? (doc.glow ?? 60) / 100 * 1.5 : 0, dof = doc && doc.render ? (doc.dof ?? 0) / 100 : 0;
  if (post && (glow > 0 || dof > 0)) {
    const bgs = new THREE.Color(doc.bg || 0xf6f1e7).getRGB({}, THREE.SRGBColorSpace);
    try { post.render(scene, camera, { bg: doc.bg || 0xf6f1e7, light: !doc.dark, glow, dof, keyBg: renderer.getClearAlpha() < 1, bgs, focus: camera.position.distanceTo(cam.target), range: Math.max(0.6, cam.r * (0.55 - 0.35 * dof)) }); return; }
    catch (e) { console.warn('post off', e); doc.glow = 0; doc.dof = 0; }
  }
  renderer.render(scene, camera);
}
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 500);
const cam = { target: new THREE.Vector3(), r: 18, theta: 0, phi: Math.PI / 2 };
let dirty = true;
function applyCamera() {
  lastMove = performance.now();
  if (cam.limit) cam.limit(); // the city keeps the view in bounds before it is drawn, never a frame later
  const s = Math.sin(cam.phi);
  camera.position.set(cam.target.x + cam.r * s * Math.sin(cam.theta), cam.target.y + cam.r * Math.cos(cam.phi), cam.target.z + cam.r * s * Math.cos(cam.theta));
  camera.up.copy(UP); camera.lookAt(cam.target); camera.updateMatrixWorld(); dirty = true;
  // v26: a long or orthographic lens stands far back; keep the depth range tight round the scene so paint and ink don't flicker
  if (camera.fov < 20) { const n = cam.r * (camera.fov < 5 ? 0.6 : 0.3), f = cam.r * 2.2 + 200; if (Math.abs(camera.near - n) > n * 0.01 || Math.abs(camera.far - f) > f * 0.01) { camera.near = n; camera.far = f; camera.updateProjectionMatrix(); } }
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); dirty = true;
}

const objs = new Map(); // plane id -> {group, paper, border, strokes:Group, hinge}
const paperMat = () => new THREE.MeshBasicMaterial({ color: doc && doc.dark ? 0x2b2830 : 0xfffdf8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });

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
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const uv = new Float32Array(Math.max(n, 2) * 4); for (let i = 0; i < Math.max(n, 2); i++) uv.set([i / Math.max(n - 1, 1), 0, i / Math.max(n - 1, 1), 1], i * 4);
  if (n > 1) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
// soft textures for glow
const TEX = {};
function texGlow() {
  if (TEX.r) return TEX.r; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (TEX.r = new THREE.CanvasTexture(c));
}
function texBand() {
  if (TEX.b) return TEX.b; const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.65, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64); return (TEX.b = new THREE.CanvasTexture(c));
}
const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
function glowMat(col, op) { return new THREE.MeshBasicMaterial({ color: col, map: null, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: doc && doc.dark ? THREE.AdditiveBlending : THREE.NormalBlending }); }
function quad(x, y, z, r) { const g = new THREE.PlaneGeometry(r * 2, r * 2); g.translate(x, y, z); return g; }
function mergeGeos(list) {
  let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : 0; }
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = list.some((g) => g.attributes.color) ? new Float32Array(n * 3) : null, idx = []; let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); if (col && g.attributes.color) col.set(g.attributes.color.array, o * 3);
    const ix = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()]; for (const i of ix) idx.push(i + o); o += g.attributes.position.count; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setIndex(idx); return out;
}
function along(p, step, fn) { // call fn at even spacing along a polyline
  let acc = step * 0.5; fn(p[0], p[1] ? Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) : 0, 0);
  for (let i = 1, k = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    let t = step - acc; while (t <= d) { fn([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d, a[2]], ang, k++); t += step; } acc = (acc + d) % step; }
}
function artMesh(s, col, op, z) {
  const grp = new THREE.Group(), p = s.p, w = p[0][2];
  if (s.b === 'glow') {
    const halo = p.length > 1 ? (() => { const g = ribbonGeometry(p.map((q) => [q[0], q[1], q[2] * 7]), z - 0.0005); return g; })() : quad(p[0][0], p[0][1], z - 0.0005, w * 4.5);
    const hm = glowMat(col, op * 0.9); hm.map = p.length > 1 ? texBand() : texGlow(); const H = new THREE.Mesh(halo, hm); H.renderOrder = 1.5;
    const core = new THREE.Mesh(p.length > 1 ? ribbonGeometry(p.map((q) => [q[0], q[1], q[2] * 0.7]), z) : quad(p[0][0], p[0][1], z, w * 0.7), new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color('#ffffff'), 0.55), transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, map: p.length > 1 ? null : texGlow() }));
    core.renderOrder = 2.5; grp.add(H, core); return grp;
  }
  if (s.b === 'leaves') {
    const parts = [], base = col.clone(), hsl = {}; base.getHSL(hsl);
    along(p.length > 1 ? p : [p[0], p[0]], w * 0.55, (q, ang, i) => {
      for (let k = 0; k < 2; k++) {
        const r = w * (0.9 + rnd(i, k) * 1.1), rx = r, ry = r * 0.48, a = ang + (rnd(i, k + 3) - 0.5) * 2.6, off = (rnd(i, k + 5) - 0.5) * w * 2.4;
        const cx = q[0] - Math.sin(ang) * off, cy = q[1] + Math.cos(ang) * off, n = 8, pos = [cx, cy, z], idx = [];
        for (let j = 0; j <= n; j++) { const t = j / n * Math.PI * 2, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry; pos.push(cx + ex * Math.cos(a) - ey * Math.sin(a), cy + ex * Math.sin(a) + ey * Math.cos(a), z); if (j) idx.push(0, j, j + 1); }
        const c = new THREE.Color().setHSL((hsl.h + (rnd(i, k + 7) - 0.5) * 0.05 + 1) % 1, Math.min(1, hsl.s * (0.8 + rnd(i, k + 9) * 0.4)), Math.min(0.92, Math.max(0.08, hsl.l + (rnd(i, k + 11) - 0.5) * 0.28)));
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Array(pos.length / 3).fill(0).flatMap(() => [c.r, c.g, c.b]), 3)); g.setIndex(idx); parts.push(g);
      }
    });
    const m = new THREE.Mesh(mergeGeos(parts), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: op < 1, opacity: op, side: THREE.DoubleSide })); m.renderOrder = 2; grp.add(m); return grp;
  }
  if (s.b === 'foliage') {
    // a painted clump of leaves: dark under-layer, mid, light leaves on top (see surface-foliage.mjs)
    const c = col.clone().convertLinearToSRGB(), unit = p.reduce((a, q) => a + q[2], 0) / p.length;
    const G = foliageGeometry(p, unit, [c.r, c.g, c.b], z, Math.round((p[0][0] * 997 + p[0][1] * 131) % 1000));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(G.col.map((x) => new THREE.Color().setRGB(x, x, x, THREE.SRGBColorSpace).r), 3)); g.setIndex(G.idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: op < 1, opacity: op, side: THREE.DoubleSide, depthWrite: op >= 1 })); m.renderOrder = 2; grp.add(m); return grp;
  }
  if (s.b === 'bulbs') {
    if (p.length > 1) { const wire = new THREE.Mesh(ribbonGeometry(p.map((q) => [q[0], q[1], q[2] * 0.22]), z), new THREE.MeshBasicMaterial({ color: doc && doc.dark ? 0x8d8579 : 0x6b625b, side: THREE.DoubleSide })); wire.renderOrder = 2; grp.add(wire); }
    const halos = [], cores = [];
    along(p.length > 1 ? p : [p[0], p[0]], w * 6, (q, ang, i) => { const y = q[1] - w * 0.9; halos.push(quad(q[0], y, z + 0.0004, w * 3.6)); cores.push(quad(q[0], y, z + 0.0008, w * 1.1)); });
    if (halos.length) {
      const hm = glowMat(col, op * 0.75); hm.map = texGlow(); const H = new THREE.Mesh(mergeGeos(halos), hm); H.renderOrder = 2.6;
      const cm = new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color('#ffffff'), 0.6), map: texGlow(), transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }); const C = new THREE.Mesh(mergeGeos(cores), cm); C.renderOrder = 2.7; grp.add(H, C);
    }
    return grp;
  }
  return null;
}
// chain and jewellery brushes: links laid along the drawn path
function chainMesh(s, col, op, z) {
  const c = col.clone().convertLinearToSRGB(), G = chainGeometry(s.p, s.k || 'balls', s.p[0][2], [c.r, c.g, c.b], z); if (!G) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
  const lin = G.col.map((x) => new THREE.Color().setRGB(x, x, x, THREE.SRGBColorSpace).r); // vertex colours are linear
  g.setAttribute('color', new THREE.Float32BufferAttribute(lin, 3)); g.setIndex(G.idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: op < 1, opacity: op, side: THREE.DoubleSide, depthWrite: op >= 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.renderOrder = 2.2; return m;
}
// stamp brushes: one atlas texture holds every stamp picture, each copy is a turned, tinted quad
let stampAtlas = null;
function stampTex() {
  if (stampAtlas) return stampAtlas;
  const c = document.createElement('canvas'); c.width = CELL * STAMPS.length; c.height = CELL; const g = c.getContext('2d');
  STAMPS.forEach((st, i) => drawStamp(g, st.id, i * CELL, 0));
  stampAtlas = new THREE.CanvasTexture(c); stampAtlas.colorSpace = THREE.SRGBColorSpace; stampAtlas.anisotropy = 4; return stampAtlas;
}
function stampMesh(s, col, op, z) {
  const L = stampLayout(s.p, s.k || 'lace', s.p[0][2]); if (!L.length) return null;
  const pos = new Float32Array(L.length * 12), uv = new Float32Array(L.length * 8), idx = [], n = STAMPS.length;
  L.forEach((q, i) => {
    const c = Math.cos(q.a) * q.s / 2, sn = Math.sin(q.a) * q.s / 2;
    pos.set([q.u - c + sn, q.v - sn - c, z, q.u + c + sn, q.v + sn - c, z, q.u + c - sn, q.v + sn + c, z, q.u - c - sn, q.v - sn + c, z], i * 12);
    const u0 = q.k / n + 0.5 / (CELL * n), u1 = (q.k + 1) / n - 0.5 / (CELL * n);
    uv.set([u0, 0, u1, 0, u1, 1, u0, 1], i * 8); const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: STAMPS.find((x) => x.id === (s.k || 'lace'))?.color ? 0xffffff : col, map: stampTex(), transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = 2.3; return m;
}
// v31 ink pack: ribbon nib, halftone dots, rainbow walk, watercolour wash
function inkGeo(G) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
  if (G.col) g.setAttribute('color', new THREE.Float32BufferAttribute(G.col.map((x) => new THREE.Color().setRGB(x, x, x, THREE.SRGBColorSpace).r), 3));
  g.setIndex(G.idx); return g;
}
function inkMesh(s, col, op, z) {
  const grp = new THREE.Group(), p = s.p, base = { side: THREE.DoubleSide, depthWrite: false, transparent: true };
  if (s.b === 'ribbon') { const m = new THREE.Mesh(inkGeo(ribbonInk(p, z, s.nib)), new THREE.MeshBasicMaterial({ ...base, color: col, opacity: op * 0.55 })); m.renderOrder = 2.4; grp.add(m); }
  else if (s.b === 'halftone') { const G = halftoneInk(p, z); if (!G.idx.length) return null; const m = new THREE.Mesh(inkGeo(G), new THREE.MeshBasicMaterial({ ...base, color: col, opacity: op })); m.renderOrder = 2.4; grp.add(m); }
  else if (s.b === 'rainbow') { const m = new THREE.Mesh(inkGeo(rainbowInk(p, z)), new THREE.MeshBasicMaterial({ ...base, color: 0xffffff, vertexColors: true, opacity: op })); m.renderOrder = 2.4; grp.add(m); }
  else if (s.b === 'wash') {
    const dabs = washDabs(p);
    for (let pass = 0; pass < 3; pass++) {
      const geos = dabs.filter((d) => d.pass === pass).map((d) => quad(d.x, d.y, z - 0.0002 * (3 - pass), d.r)); if (!geos.length) continue;
      const m = new THREE.Mesh(mergeGeos(geos), new THREE.MeshBasicMaterial({ ...base, color: col, opacity: op * [0.34, 0.22, 0.14][pass], map: texGlow() })); m.renderOrder = 2.2 + pass * 0.01; grp.add(m);
    }
  } else return null;
  return grp;
}
// stripes fill: two colours alternating across the page
function stripeMat(c1, c2, period, op) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c1: { value: c1 }, c2: { value: c2 }, per: { value: period }, op: { value: op } },
    vertexShader: 'varying float vU;\n#ifdef CURVED\nattribute vec2 flatp;\n#endif\nvoid main(){\n#ifdef CURVED\nvU = flatp.x;\n#else\nvU = position.x;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 c1; uniform vec3 c2; uniform float per; uniform float op; varying float vU; void main(){ float k = mod(floor(vU / per), 2.0); gl_FragColor = vec4(mix(c1, c2, k), op);\n#include <colorspace_fragment>\n}' });
}
function disposeObj(o) { o?.parent?.remove(o); o?.traverse?.((c) => { c.geometry?.dispose(); c.material?.dispose(); }); }
function strokeMesh(s, order, sh) {
  const m = flatStrokeMesh(s, order);
  // a ready building knows how much light each page gets: any colour put on it still shows the form
  if (m && sh && sh < 1) m.traverse((c) => { const k = [sh, Math.pow(sh, 0.97), Math.pow(sh, 0.86)].map((v) => Math.pow(v, 2.2)); for (const q of [c.material && c.material.color, c.userData.base]) if (q) q.setRGB(q.r * k[0], q.g * k[1], q.b * k[2]); });
  if (m && (s.b === 'glow' || s.b === 'bulbs' || (s.b === 'stamp' && s.k === 'sparkle') || (doc && doc.neon && s.t === 'line'))) m.traverse((c) => c.layers.enable(GLOW_LAYER));
  if (m && doc.solidInk && !s.pat && m.isMesh && !m.material.map && !s.tr) {
    // Native solid ink uses painter order on each surface and depth between surfaces.
    m.material.transparent = (s.o ?? 100) < 100;
    m.material.opacity = (s.o ?? 100)/100;
    // depth is written once for the whole page (pageDepth), so marks on the same page never flicker through each other
    m.material.depthWrite = false; m.userData.solid = !m.material.transparent;
    m.material.polygonOffset = true; m.material.polygonOffsetFactor = -1; m.material.polygonOffsetUnits = -4;
    m.renderOrder = 1 + order/10000;
    const pos = m.geometry.attributes.position;
    for(let i=0;i<pos.count;i++) pos.setZ(i,0);
    m.geometry.computeBoundingSphere();
  }
  return m;
}
function flatStrokeMesh(s, order) {
  const col = new THREE.Color(doc && doc.dark && s.c === '#2f2b2e' ? '#ece6dc' : s.c), op = (s.o ?? 100) / 100;
  if (s.t === 'fill') {
    if (s.p.length < 3) return null;
    const shape = new THREE.Shape(s.p.map((q) => new THREE.Vector2(q[0], q[1])));
    const g = new THREE.ShapeGeometry(shape); g.translate(0, 0, 0.002);
    if (s.pat) { const m = new THREE.Mesh(g, stripeMat(col, new THREE.Color(s.pat.c2), s.pat.k, 0.92 * op)); m.renderOrder = 1; return m; }
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88 * op, side: THREE.DoubleSide, depthWrite: false }));
    m.userData.base = col.clone(); m.userData.op = op; m.userData.order = order; m.renderOrder = 1 + order / 100000; return m;
  }
  if (s.b === 'glow' || s.b === 'leaves' || s.b === 'bulbs' || s.b === 'foliage') return artMesh(s, col, op, 0.004 + order * 1e-6);
  if (s.b === 'chain') return chainMesh(s, col, op, 0.004 + order * 1e-6);
  if (s.b === 'stamp') return stampMesh(s, col, op, 0.004 + order * 1e-6);
  if (INK_BRUSHES.includes(s.b)) return inkMesh(s, col, op, 0.004 + order * 1e-6);
  // A stroke with depth remains legible as its drawing plane turns edge-on.
  const z=0.004+order*1e-6;
  let strip=ribbonGeometry(s.p,z);
  if(s.depth && s.p.length>1 && !doc.solidInk) {
    const edge=strip.clone(), pos=edge.attributes.position;
    s.p.forEach(([x,y,w],i)=>{
      pos.setXYZ(i*2,x,y,z-w*.42);
      pos.setXYZ(i*2+1,x,y,z+w*.42);
    });
    strip=mergeGeos([strip,edge]);
  }
  let tr = false;
  if (s.tr && s.p.length > 1 && strip.attributes.position.count === s.p.length * 2) {
    const a = transferAlpha(s.p), c = new Float32Array(s.p.length * 8);
    a.forEach((x, i) => c.set([1, 1, 1, x, 1, 1, 1, x], i * 8)); strip.setAttribute('color', new THREE.BufferAttribute(c, 4)); tr = true;
  }
  const m = new THREE.Mesh(strip, new THREE.MeshBasicMaterial({ color: col, transparent: op < 1 || tr, vertexColors: tr, opacity: op, side: THREE.DoubleSide, depthWrite: !tr, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.renderOrder = 2; return m;
}
// solid ink: one invisible sheet per page, made of everything opaque on it, goes to the depth buffer before any colour.
// The marks then paint over each other in the order they were drawn, and pages still hide what stands behind them.
function pageDepth(o) {
  if (o.depth) { o.group.remove(o.depth); o.depth.geometry.dispose(); o.depth.material.dispose(); o.depth = null; }
  if (!doc.solidInk) return; const use = o.strokes.children.filter((c) => c.userData.solid); if (!use.length) return;
  let n = 0, m = 0; for (const c of use) { const g = c.geometry; n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(n * 3), idx = new Uint32Array(m); let vo = 0, io = 0;
  for (const c of use) { const g = c.geometry, k = g.attributes.position.count, ix = g.index ? g.index.array : null, a = g.attributes.position.array; for (let i = 0; i < k; i++) { pos[(vo + i) * 3] = a[i * 3]; pos[(vo + i) * 3 + 1] = a[i * 3 + 1]; } const l = ix ? ix.length : k; for (let i = 0; i < l; i++) idx[io + i] = (ix ? ix[i] : i) + vo; vo += k; io += l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  o.depth = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); o.depth.renderOrder = 0.95; o.group.add(o.depth);
}
function buildPlane(pl) {
  const group = new THREE.Group(); group.matrixAutoUpdate = false;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperMat()); paper.renderOrder = 0;
  const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.5, -.5, 0), new THREE.Vector3(.5, -.5, 0), new THREE.Vector3(.5, .5, 0), new THREE.Vector3(-.5, .5, 0)]),
    new THREE.LineBasicMaterial({ color: 0xd9773f, transparent: true, opacity: 0.5 }));
  const strokes = new THREE.Group();
  strokes.userData.sheet = pl;
  group.add(paper, border, strokes); scene.add(group);
  const o = { group, paper, border, strokes, hinge: null };
  objs.set(pl.id, o);
  pl.strokes.forEach((s, i) => { const m = strokeMesh(s, i, pl.sh); if (m) strokes.add(m); }); pageDepth(o);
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
  if (isCurved(pl)) {
    const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0, 1, 1); g.translate((u0 + u1) / 2, (v0 + v1) / 2, 0);
    o.paper.geometry.dispose(); o.paper.geometry = g; o.border.geometry.dispose();
    o.border.geometry = new THREE.BufferGeometry().setFromPoints([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => new THREE.Vector3(a, b, 0)));
    for (const m of [o.paper, o.border]) { m.scale.set(1, 1, 1); m.position.set(0, 0, 0); m.updateMatrix(); }
  } else
  for (const m of [o.paper, o.border]) { m.scale.set(u1 - u0, v1 - v0, 1); m.position.set((u0 + u1) / 2, (v0 + v1) / 2, 0); }
  if (pl.id === doc.active && typeof updateGrid === 'function' && objs.size === doc.planes.length) updateGrid();
  dirty = true;
}
// city plots: [x, y, z, scale, turn] moves a whole drawing onto its plot without changing the drawing
function cityMatrix(m) { return new THREE.Matrix4().compose(new THREE.Vector3(m[0], m[1], m[2]), new THREE.Quaternion().setFromAxisAngle(UP, m[4] || 0), new THREE.Vector3(m[3], m[3], m[3])); }
function placeAll() {
  for (const pl of doc.planes) {
    const o = objs.get(pl.id); if (!o) continue;
    if (isCurved(pl)) { o.group.matrix.identity(); if (pl.cityM) o.group.matrix.premultiply(cityMatrix(pl.cityM)); o.group.matrixWorldNeedsUpdate = true; continue; }
    const b = fullBasis(pl);
    o.group.matrix.makeBasis(b.U, b.V, b.N).setPosition(b.O); o.group.matrixWorldNeedsUpdate = true;
    if (pl.cityM) o.group.matrix.premultiply(cityMatrix(pl.cityM));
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
  setBatched(false);
  for (const o of objs.values()) { scene.remove(o.group); o.group.traverse((c) => { c.geometry?.dispose(); c.material?.dispose(); }); }
  objs.clear();
  for (const pl of doc.planes) buildPlane(pl);
  for (const pl of doc.planes) if (HINGED.has(pl.kind)) buildHinge(pl);
  placeAll(); styleActive();
}
function styleActive() {
  for (const pl of doc.planes) {
    const o = objs.get(pl.id); if (!o) continue; const on = pl.id === doc.active;
    const sheet = gridOn();
    const preview = on && doc.mode === 'pro' && !$('foldbar').hidden && $('foldbar').dataset.plane === String(pl.id);
    o.paper.material.opacity = sheet ? (doc.guideOp ?? 24) / 100 : Math.min(0.18, (doc.guideOp ?? 24) / 100);
    o.paper.visible = on && (sheet || preview) && pl.kind !== 'prim';
    o.border.material.opacity = on ? 0.55 : (doc.guides && !doc.render ? 0.16 : 0); o.border.visible = pl.kind !== 'prim' && (preview || (sheet && (on || (doc.guides && !doc.render))));
    o.border.material.color.set(on ? 0xd9773f : 0x8a8178);
    if (o.hinge) o.hinge.visible = doc.active !== -1 && ((doc.guides && !doc.render) || preview);
  }
  if (activePlane().kind !== 'prim') lastFlatId = doc.active;
  shadeFills(); updateGrid(); updatePrimGuides(); drawGizmo(); drawJoy(); if (typeof updateMirrorPlane === 'function' && doc) updateMirrorPlane();
  dirty = true;
}
// Render mode lights painted areas from one sun: walls facing it stay bright, walls turned away darken,
// so a box drawn as three flat fills reads as a solid (Feather's light, without leaving the sketch look)
// v22: the sun can be moved (direction and height), made stronger or softer, and coloured (day, golden hour, overcast, night)
const SUN = new THREE.Vector3(0.75, 0.55, 0.35).normalize();
const LIGHTS = { day: { name: 'Day', lit: '#fff7ea', shade: '#c7d0e2' }, golden: { name: 'Golden', lit: '#ffd08a', shade: '#8a93c4' }, overcast: { name: 'Overcast', lit: '#eef2f8', shade: '#bcbfc8' }, night: { name: 'Night', lit: '#a9bcff', shade: '#3c4569' } };
const lightOf = () => ({ az: 65, el: 33, str: 70, col: 'day', ...(doc.light || {}) });
function setSun() { const L = lightOf(), a = THREE.MathUtils.degToRad(L.az), e = THREE.MathUtils.degToRad(Math.max(8, L.el)); SUN.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).normalize(); }
const lightKey = () => (doc.render ? 'r' + JSON.stringify(lightOf()) : 'flat') + (doc.dark ? 'd' : '');
const _lit = new THREE.Color(), _shd = new THREE.Color(), _w = new THREE.Color(1, 1, 1);
// ndl: how squarely a surface faces the sun, 0..1. The shaded side takes the sky's colour, the lit side the sun's.
function litColor(out, base, ndl) {
  const L = lightOf(), P = LIGHTS[L.col] || LIGHTS.day, s = L.str / 100;
  if (L.toon) ndl = ndl > 0.42 ? 1 : ndl > 0.12 ? 0.45 : 0; // v26 toon: three flat bands with hard edges, like cel shading
  _lit.set(P.lit); _shd.set(P.shade).lerp(_w, 1 - 0.7 * s);
  const amb = 1 - 0.5 * s, dif = 0.62 * s * ndl;
  return out.setRGB(base.r * (amb * _shd.r + dif * _lit.r), base.g * (amb * _shd.g + dif * _lit.g), base.b * (amb * _shd.b + dif * _lit.b));
}
function shadeFills() {
  setSun();
  for (const pl of doc.planes) {
    const o = objs.get(pl.id); if (!o || isCurved(pl)) continue; // curved pages are lit point by point in mapCurved
    const N = doc.render ? fullBasis(pl).N : null;
    o.strokes.traverse((c) => { const b = c.userData && c.userData.base; if (!b || !c.material || !c.material.color) return;
      if (N) litColor(c.material.color, b, Math.abs(N.dot(SUN))); else c.material.color.copy(b); });
  }
  dirty = true;
}
function shadeCurved(c, S, pl) {
  const g = c.geometry, m = c.material, F = g.userData.flat; if (!F || !m) return;
  const solid = pl.kind === 'prim', op = c.userData.op ?? 1;
  if (solid) { m.opacity = op; m.transparent = op < 0.999; m.depthWrite = op >= 0.999; }
  if (!doc.render) { if (m.vertexColors) { m.vertexColors = false; m.needsUpdate = true; } m.color.copy(c.userData.base); return; }
  setSun(); const n = F.length / 3, col = new Float32Array(n * 3), out = new THREE.Color(), base = c.userData.base;
  // v27: on a shape, read the normal a little inside this paint patch, so a box face keeps its own light
  // right up to the corner (a sharp edge) instead of blending with the next face
  let cu = 0, cv = 0; for (let i = 0; i < n; i++) { cu += F[i * 3]; cv += F[i * 3 + 1]; } cu /= n || 1; cv /= n || 1;
  for (let i = 0; i < n; i++) {
    let u = F[i * 3], v = F[i * 3 + 1];
    if (solid) { const du = cu - u, dv = cv - v, d0 = Math.hypot(du, dv); if (d0 > 1e-6) { const k = Math.min(0.04, d0 * 0.5) / d0; u += du * k; v += dv * k; } }
    const N = normalAt(S.f, u, v); const d = N ? N.dot(SUN) : 1;
    // a closed shape has a real outside, so its back is in shadow; an open page is lit from either side
    litColor(out, base, solid ? Math.max(0, d) : Math.abs(d)); col[i * 3] = out.r; col[i * 3 + 1] = out.g; col[i * 3 + 2] = out.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!m.vertexColors) { m.vertexColors = true; m.needsUpdate = true; } m.color.setRGB(1, 1, 1); dirty = true;
}
let gridObj = null;
// Pro: the sheet and grid are a helper you switch on, not where drawing has to happen
const gridOn = () => (doc.tpl && doc.mode !== 'pro' ? false : doc.mode === 'pro' ? !!doc.proGrid : doc.grid !== false);
// the grid runs past the sheet and fades out, so the page reads as endless
const GRID_FADE = 6;
function gridMat(op, ext) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { col: { value: new THREE.Color(0x9a8c7c) }, op: { value: op }, ext: { value: new THREE.Vector4(...ext) }, fade: { value: GRID_FADE } },
    vertexShader: 'varying vec2 vP;\n#ifdef CURVED\nattribute vec2 flatp;\n#endif\nvoid main(){\n#ifdef CURVED\nvP = flatp;\n#else\nvP = position.xy;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 col; uniform float op; uniform vec4 ext; uniform float fade; varying vec2 vP; void main(){ vec2 d = max(vec2(ext.x - vP.x, ext.z - vP.y), vec2(vP.x - ext.y, vP.y - ext.w)); float o = length(max(d, 0.0)); float a = op * (1.0 - smoothstep(0.0, fade, o)); if (a < 0.004) discard; gl_FragColor = vec4(col, a);\n#include <colorspace_fragment>\n}' });
}
function updateGrid() {
  if (gridObj) { gridObj.parent?.remove(gridObj); gridObj.traverse((c) => { c.geometry?.dispose(); c.material?.dispose(); }); gridObj = null; }
  const pl = planeById(doc.active), o = pl && objs.get(pl.id); if (!o || !gridOn() || pl.kind === 'prim') return;
  const ext = pl.ext, [u0, u1, v0, v1] = [ext[0] - GRID_FADE, ext[1] + GRID_FADE, ext[2] - GRID_FADE, ext[3] + GRID_FADE], step = 0.5, minor = [], major = [];
  for (let u = Math.ceil(u0 / step) * step; u <= u1; u += step) (Math.abs(u / 2 - Math.round(u / 2)) < 1e-6 ? major : minor).push(u, v0, 0.0008, u, v1, 0.0008);
  for (let v = Math.ceil(v0 / step) * step; v <= v1; v += step) (Math.abs(v / 2 - Math.round(v / 2)) < 1e-6 ? major : minor).push(u0, v, 0.0008, u1, v, 0.0008);
  gridObj = new THREE.Group();
  for (const [arr, op] of [[minor, 0.1], [major, 0.22]]) {
    if (!arr.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const l = new THREE.LineSegments(g, gridMat(op, ext)); l.renderOrder = 0.6; gridObj.add(l);
  }
  o.group.add(gridObj);
}
function rebuildStrokes(pl) {
  setBatched(false);
  const o = objs.get(pl.id); if (!o) return; o.walls = null;
  for (const c of [...o.strokes.children]) disposeObj(c);
  pl.strokes.forEach((s, i) => { const m = strokeMesh(s, i, pl.sh); if (m) o.strokes.add(m); }); pageDepth(o); if (doc.render) shadeFills(); dirty = true;
}

// ---------- picking ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitPlane(pl, cx, cy, allowGrazing = false) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (isCurved(pl)) {
    const o = objs.get(pl.id); if (!o) return null;
    const x = ray.intersectObject(hitMesh(pl, o), false)[0]; if (!x || !x.uv) return null;
    if (!allowGrazing && pl.kind !== 'prim' && x.face && Math.abs(x.face.normal.dot(ray.ray.direction)) < 0.06) return { grazing: true };
    return { u: x.uv.x, v: x.uv.y, P: x.point.clone() };
  }
  const b = fullBasis(pl), d = ray.ray.direction, denom = d.dot(b.N);
  if (!allowGrazing && Math.abs(denom) < 0.11) return { grazing: true };
  if (Math.abs(denom) < 1e-5) return null;
  const t = b.O.clone().sub(ray.ray.origin).dot(b.N) / denom; if (t <= 0) return null;
  const P = ray.ray.origin.clone().addScaledVector(d, t), rel = P.clone().sub(b.O);
  return { u: rel.dot(b.U), v: rel.dot(b.V), P };
}
function toClient(pl, u, v) {
  const p = ptFn(pl)(u, v).project(camera);
  return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight];
}
const unitPerPx = () => (2 * cam.r * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / innerHeight;

// ---------- tools ----------
let tool = 'pen';
const HINTS = {
  pen: 'Hold still at the end of a line to make it straight',
  anchor: 'Tap a line — the drawing plane moves to that point',
  select: 'Draw around lines to select them · drag inside to move',
  curve: 'Drag from one end to the other, then drag again to bend it',
  stripes: 'Draw a shape to fill it with stripes',
  text: 'Tap where the text should start',
  fill: 'Tap inside a closed shape to fill it · or draw a shape to paint it',
  liquify: 'Drag through your lines to push and bend them — in Pro, on any surface in 3D · Size changes the circle',
  erase: 'Rub over lines to erase them',
  fold: 'Draw a line — the page folds along it',
  bend: 'Draw a line — the page bends smoothly along it',
  loft: 'Draw two edges — a surface is stretched between them',
  part: 'Tap a wall to put it there · drag to move it first',
  card: 'Tap where a new standing page should go',
  spin: 'Draw half an outline beside the dashed centre line — it spins into a 3D shape',
};
function setTool(t, brush) {
  if (t !== 'loft' && typeof loftA !== 'undefined') loftA = null;
  if (typeof showSpinAxis === 'function') showSpinAxis(t === 'spin');
  if (t !== 'curve' && typeof curveP !== 'undefined' && curveP) commitCurve();
  if (t !== 'select' && typeof clearSel === 'function' && sel) clearSel();
  tool = t; if (brush) doc.brush = brush;
  document.body.classList.toggle('brush-chain', t === 'pen' && !!doc && doc.brush === 'chain');
  document.body.classList.toggle('brush-stamp', t === 'pen' && !!doc && doc.brush === 'stamp');
  document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === t && (!b.dataset.brush || b.dataset.brush === (doc.brush || 'pen'))));
  const say = doc && doc.tpl ? { ...HINTS, fill: 'Tap a wall, a window or the roof', erase: 'Tap a window or a door to take it away · rub to erase your lines', select: 'Draw a loop round a window or a door, then drag it' } : HINTS;
  $('hint').textContent = say[t] || ''; if (t !== 'pen' && say[t] && doc) toast(say[t]);
  updateStatus();
}

let live = null; // current gesture of the drawing tool
function extend(pl, u, v, m = 0.35) {
  if (pl.kind === 'prim') return; // a shape keeps its size; drawing wraps round it
  const e = pl.ext; let ch = false;
  if (u - m < e[0]) { e[0] = u - m; ch = true; } if (u + m > e[1]) { e[1] = u + m; ch = true; }
  if (v - m < e[2]) { e[2] = v - m; ch = true; } if (v + m > e[3]) { e[3] = v + m; ch = true; }
  if (ch) sizePaper(pl);
}
const BRUSH = { pen: 'Pen', pencil: 'Pencil', marker: 'Marker', glow: 'Glow', leaves: 'Leaves', foliage: 'Foliage', bulbs: 'Bulbs', chain: 'Chain', stamp: 'Stamp', wire: 'Wires', pole: 'Pole', rail: 'Railing', ribbon: 'Ribbon', halftone: 'Halftone', rainbow: 'Rainbow', wash: 'Watercolour' };
function brushW(ev) {
  const b = doc.brush || 'pen';
  if (b === 'pencil') return doc.size * 0.0055 * (ev.pointerType === 'pen' ? 0.6 + 0.6 * (ev.pressure || 0.5) : 1);
  if (b === 'marker') return doc.size * 0.045;
  if (b === 'leaves') return doc.size * 0.032;
  if (b === 'foliage') return doc.size * 0.05 * (ev.pointerType === 'pen' ? 0.6 + 0.8 * (ev.pressure || 0.5) : 1);
  if (b === 'bulbs') return doc.size * 0.014;
  if (b === 'chain') return doc.size * 0.03;
  if (b === 'stamp') return doc.size * 0.1 * (ev.pointerType === 'pen' ? 0.55 + 0.7 * (ev.pressure || 0.5) : 1);
  if (b === 'glow') return doc.size * 0.012 * pressureFactor(ev);
  if (b === 'ribbon') return doc.size * 0.03 * pressureFactor(ev);
  if (b === 'halftone') return doc.size * 0.03;
  if (b === 'rainbow') return doc.size * 0.03 * pressureFactor(ev);
  if (b === 'wash') return doc.size * 0.05 * pressureFactor(ev);
  const w=doc.size*.011*pressureFactor(ev);
  return doc.mode==='pro' && ev.pointerType!=='pen' ? Math.max(w, unitPerPx()*Math.min(2,doc.size*.48)) : w;
}
function brushO() { const b = doc.brush || 'pen'; return b === 'pencil' ? Math.min(doc.opacity, 72) : b === 'marker' ? Math.min(doc.opacity, 55) : doc.opacity; }
function pressureFactor(ev) { return ev.pointerType === 'pen' ? 0.25 + 1.15 * (ev.pressure || 0.5) : 1; }

// Feather-style: a page has no edge. Draw wherever you zoom — if the finger lands on another
// page (a wall you already drew on) that page becomes the one you draw on; otherwise the
// active page simply continues past its sheet.
const DRAW_TOOLS = new Set(['pen', 'fill', 'stripes', 'erase', 'curve', 'text', 'loft', 'liquify']);
// a closed shape the artist drew (a loop, a filled area, or straight lines that meet) is a wall:
// touching inside it later draws on that wall's page
const WALL_TOL = 0.15;
function wallsOf(pl) {
  const o = objs.get(pl.id); if (!o) return [];
  if (o.walls && o.wallsN === pl.strokes.length && o.wallsV === pl.strokes) return o.walls;
  const walls = [], segs = [], edges = [], nodes = [];
  // Merge close intersections without scanning every previous corner.
  const bins = new Map();
  function node(q) {
    const x = Math.floor(q[0] / WALL_TOL), y = Math.floor(q[1] / WALL_TOL);
    for (let i = x-1; i <= x+1; i++) for (let j = y-1; j <= y+1; j++) {
      const ids = bins.get(i + ':' + j);
      if (ids) for (const id of ids) {
        const p = nodes[id];
        if ((p[0]-q[0])**2 + (p[1]-q[1])**2 < WALL_TOL**2) return id;
      }
    }
    const key = x + ':' + y, id = nodes.push(q) - 1;
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(id);
    return id;
  }
  for (const s of pl.strokes) {
    const p = s.p; if (!p || p.length < 2) continue;
    const a = p[0], b = p[p.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s.t === 'fill' && p.length >= 3) { walls.push(p.map((q) => [q[0], q[1]])); continue; }
    if (s.t !== 'line') continue;
    let per = 0; for (let i = 1; i < p.length; i++) per += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (p.length >= 8 && per > 0.4 && len < Math.max(WALL_TOL, per * 0.08)) { walls.push(p.map((q) => [q[0], q[1]])); continue; }
    let dev = 0; for (const q of p) dev = Math.max(dev, Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / (len || 1));
    if (len > WALL_TOL && dev < len * 0.2) segs.push([a, b, len]);
  }
  // straight lines meet where they cross (corners may overshoot or fall a little short)
  const cuts = segs.map(() => []);
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const [a, b, la] = segs[i], [c, d, lc] = segs[j];
    const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0];
    if (Math.abs(den) < 1e-9) continue;
    const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
    const ga = WALL_TOL / la, gc = WALL_TOL / lc;
    if (t < -ga || t > 1 + ga || u < -gc || u > 1 + gc) continue;
    const n = node([a[0] + r[0] * t, a[1] + r[1] * t]); cuts[i].push([t, n]); cuts[j].push([u, n]);
  }
  // Retracing an edge should not turn the shortest cycle into a two-edge loop.
  const neighbors = nodes.map(() => new Set());
  for (const cs of cuts) {
    cs.sort((a,b) => a[0]-b[0]);
    for (let k = 1; k < cs.length; k++) {
      const a = cs[k-1][1], b = cs[k][1];
      if (a !== b) { neighbors[a].add(b); neighbors[b].add(a); }
    }
  }
  // Trim open branches, then collapse straight subdivisions left by tick marks.
  const pending = nodes.map((_,i) => i);
  while (pending.length) {
    const i = pending.pop(), ns = neighbors[i];
    if (!ns.size || ns.size > 2) continue;
    const [a,b] = ns;
    if (b !== undefined) {
      const [x,y] = nodes[i], dx = nodes[a][0]-x, dy = nodes[a][1]-y;
      const ex = nodes[b][0]-x, ey = nodes[b][1]-y;
      if (dx*ex + dy*ey >= 0 || Math.abs(dx*ey-dy*ex) > 1e-6*Math.hypot(dx,dy)*Math.hypot(ex,ey)) continue;
      neighbors[a].add(b); neighbors[b].add(a);
    }
    for (const n of ns) { neighbors[n].delete(i); pending.push(n); }
    ns.clear();
  }
  neighbors.forEach((ns,i) => { for (const j of ns) if (i < j) edges.push([i,j]); });
  const adj = nodes.map(() => []);
  edges.forEach(([i,j],k) => { adj[i].push([j,k]); adj[j].push([i,k]); });
  const seen = new Set();
  edges.forEach(([s0, t0], k0) => {
    const prev = new Map([[s0, -1]]), q = [[s0, 0]];
    for (let head = 0; head < q.length && !prev.has(t0); head++) {
      const [n, d] = q[head]; if (n === t0 || d >= 5) continue;
      for (const [m, k] of adj[n]) if (k !== k0 && !prev.has(m)) { prev.set(m, n); q.push([m, d + 1]); }
    }
    if (!prev.has(t0)) return;
    const loop = []; for (let n = t0; n !== -1; n = prev.get(n)) loop.push(n);
    if (loop.length < 3) return; const key = [...loop].sort((x, y) => x - y).join(',');
    if (seen.has(key)) return; seen.add(key); walls.push(loop.map((n) => nodes[n]));
  });
  o.walls = walls; o.wallsN = pl.strokes.length; o.wallsV = pl.strokes; return walls;
}
function inPoly(poly, u, v) {
  let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
  return c;
}
function pageUnder(cx, cy) {
  const act = activePlane(), hits = [];
  for (const pl of doc.planes) { if (!objs.get(pl.id)) continue; const h = hitPlane(pl, cx, cy); if (h && !h.grazing) hits.push({ pl, h, d: h.P.distanceTo(camera.position) }); }
  hits.sort((a, b) => a.d - b.d);
  // Only real geometry can occlude another wall. A hidden sheet is not ink.
  for (const x of hits) {
    if (x.pl.kind === 'prim') return { pl: x.pl };
    for (const wall of wallsOf(x.pl)) if (inPoly(wall, x.h.u, x.h.v)) return { pl: x.pl, wall };
    const ref = x.pl.ref;
    if (ref && objs.get(x.pl.id).photo?.visible && ref.o > 0 &&
        x.h.u >= ref.u && x.h.u <= ref.u+ref.w && x.h.v >= ref.v && x.h.v <= ref.v+ref.h) return { pl: x.pl };
  }
  if (act.kind === 'prim') { const back = planeById(lastFlatId) || doc.planes.find((p) => p.kind !== 'prim'); if (back) return { pl: back }; }
  return { pl: act };
}
let lastFlatId = 1;
let flashObj = null;
function flashWall(pl, w) {
  const o = objs.get(pl.id); if (!o || !w) return; if (flashObj) disposeObj(flashObj);
  const g = new THREE.BufferGeometry().setFromPoints(w.map((q) => new THREE.Vector3(q[0], q[1], 0.01)));
  const m = new THREE.LineBasicMaterial({ color: 0xd9773f, transparent: true, opacity: 0.9, depthTest: false });
  flashObj = new THREE.LineLoop(g, m); flashObj.renderOrder = 5; o.group.add(flashObj); dirty = true;
  const t0 = performance.now(), me = flashObj;
  (function fade() { if (flashObj !== me) return; const k = (performance.now() - t0) / 700; if (k >= 1) { disposeObj(me); flashObj = null; dirty = true; return; } m.opacity = 0.9 * (1 - k); dirty = true; requestAnimationFrame(fade); })();
}
// small cross at the pen tip: shows which way the page runs when the grid is hidden
let tipObj = null;
function showTip(pl, u, v) {
  if (doc.mode !== 'pro' || gridOn()) return hideTip();
  const o = objs.get(pl.id); if (!o) return;
  if (!tipObj || tipObj.parent !== o.group || isCurved(pl)) {
    hideTip(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
    tipObj = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd9773f, transparent: true, opacity: 0.45, depthTest: false })); tipObj.renderOrder = 5; o.group.add(tipObj);
  }
  const k = unitPerPx() * 46, a = tipObj.geometry.attributes.position;
  a.array.set([u - k, v, 0.01, u + k, v, 0.01, u, v - k, 0.01, u, v + k, 0.01]); a.needsUpdate = true; tipObj.geometry.computeBoundingSphere(); dirty = true;
}
function hideTip() { if (tipObj) { disposeObj(tipObj); tipObj = null; dirty = true; } }
function autoPickEnabled() {
  return (doc.mode === 'pro' || !!doc.tpl) && !doc.surfaceLock && (DRAW_TOOLS.has(tool) || (doc.tpl && (tool === 'part' || tool === 'erase'))) && !(tool === 'curve' && curveP);
}
function startTool(ev) {
  if (!doc.tpl) setBatched(false);
  if (doc.mode === 'pro' && !$('foldbar').hidden) showFoldbar(false);
  if (autoPickEnabled()) {
    const { pl: under, wall } = pageUnder(ev.clientX, ev.clientY);
    if (under.id !== doc.active) { setActive(under.id); styleActive(); updateUI(); if (!doc.tpl) toast('Drawing on ' + planeLabel(under)); flashWall(under, wall); }
  }
  const pl = activePlane(), h = hitPlane(pl, ev.clientX, ev.clientY);
  if (tool === 'part') { if (h && !h.grazing) { live = { kind: 'part', pl, at: [h.u, h.v] }; partGhost(live); } return; }
  if (tool === 'anchor') { anchorAt(ev.clientX, ev.clientY); return; }
  if (tool === 'select') {
    const h0 = hitPlane(pl, ev.clientX, ev.clientY); if (!h0 || h0.grazing) return;
    if (sel && sel.pl === pl && inSelBox(h0)) { snapshot(); live = { kind: 'move', pl, last: [h0.u, h0.v] }; return; }
    clearSel(); live = { kind: 'lasso', pl, pts: [[h0.u, h0.v]], line: null }; return;
  }
  if (tool === 'liquify' && doc.mode === 'pro') { live = { kind: 'liquify3d', saved: JSON.stringify(doc), changed: false, last: [ev.clientX, ev.clientY], touched: new Set() }; showLiqRing3(ev.clientX, ev.clientY); return; }
  if (h && h.grazing) { faceActive(); toast('The page was edge-on — it now faces you, draw again'); return; }
  if (!h) return;
  if (tool === 'curve') { startCurve(pl, ev); return; }
  if (tool === 'text') { placeText(pl, ev); return; }
  if (tool === 'spin' && isCurved(pl)) { toast('Spin starts from a flat page — pick one in Layers'); return; }
  if (tool === 'pen' || tool === 'fill' || tool === 'stripes' || tool === 'loft' || tool === 'spin') {
    const isFill = tool === 'fill' || tool === 'stripes', lineTool = !isFill;
    const w = isFill ? 0.03 : brushW(ev);
    const st = lineTool ? snapEndpoint(pl, [h.u, h.v]) : [h.u, h.v];
    const s = { t: isFill ? 'fill' : 'line', c: doc.color, o: isFill ? doc.opacity : brushO(), p: [[st[0], st[1], w]] };
    const trOk = tool === 'pen' && doc.transfer && (!doc.brush || doc.brush === 'pen' || doc.brush === 'pencil');
    if (trOk) s.tr = 1;
    else if (doc.mode==='pro' && tool==='pen' && doc.brush==='pen') s.depth=true;
    if (tool === 'pen' && doc.brush === 'chain') s.k = doc.chain || 'balls';
    if (tool === 'pen' && doc.brush === 'stamp') s.k = doc.stamp || 'lace';
    if (tool === 'stripes') s.pat = { c2: ['#e9d5b5', '#ffffff'].find((c) => c !== doc.color), k: Math.max(0.04, doc.size * 0.07) };
    if (tool === 'pen' && doc.brush !== 'pen') s.b = doc.brush;
    showTip(pl, st[0], st[1]);
    live = { kind: 'draw', pl, s, sm: st.slice(), mesh: null, pen: ev.pointerType === 'pen', straight: lineTool && doc.ruler && !doc.circleMode, a: st, w, cur: st, loft: tool === 'loft', spin: tool === 'spin' };
    if (tool === 'pen' && doc.circleMode) { live.circle = { cx: st[0], cy: st[1], rx: 0, ry: 0 }; live.straight = false; }
    redrawLive();
  } else if (tool === 'erase') {
    live = { kind: 'erase', pl, saved: JSON.stringify(doc), changed: false }; eraseAt(pl, h);
  } else if (tool === 'liquify') {
    live = { kind: 'liquify', pl, saved: JSON.stringify(doc), changed: false, last: [h.u, h.v] }; showLiquifyRing(pl, h.u, h.v);
  } else if (tool === 'fold' || tool === 'bend') {
    if (isCurved(pl)) { toast('Fold and Bend start from a flat page — pick one in Layers'); return; }
    const a = snapEndpoint(pl, [h.u, h.v]);
    live = { kind: 'fold', pl, a, b: a.slice(), line: null, bend: tool === 'bend' }; drawFoldPreview();
  } else if (tool === 'card') {
    makeCard(pl, h);
  }
}
function moveTool(ev) {
  if (!live) return;
  if (live.kind === 'liquify3d') { liquify3dAt(live, ev.clientX, ev.clientY); return; }
  const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
  for (const e of (evs.length ? evs : [ev])) {
    const h = hitPlane(live.pl, e.clientX, e.clientY); if (!h || h.grazing) continue;
    if (live.pl.kind === 'prim') { const ref = live.cur || live.last; if (ref) h.u = wrapNear(live.pl, h.u, ref[0]); }
    if (live.kind === 'draw') { live.cur = [h.u, h.v]; showTip(live.pl, h.u, h.v); if (live.circle) live.circle.rx = live.circle.ry = Math.hypot(h.u - live.circle.cx, h.v - live.circle.cy); else if (!live.straight && !live.shape) { addPoint(h, e); live.raw = [h.u, h.v, e]; armHold(e); } }
    else if (live.kind === 'lasso') { const q = live.pts[live.pts.length - 1]; if (Math.hypot(h.u - q[0], h.v - q[1]) > unitPerPx() * 3) live.pts.push([h.u, h.v]); }
    else if (live.kind === 'move') moveSel(h);
    else if (live.kind === 'curveAB') { live.b = snapFold(live.pl, live.a, [h.u, h.v]); drawCurvePreview(live.a, live.b, null); }
    else if (live.kind === 'curveBend') { const c = curveP; c.through = [h.u, h.v]; drawCurvePreview(c.a, c.b, c.through); }
    else if (live.kind === 'part') { live.at = [h.u, h.v]; partGhost(live); }
    else if (live.kind === 'erase') eraseAt(live.pl, h);
    else if (live.kind === 'liquify') liquifyAt(live, h);
    else if (live.kind === 'fold') live.b = snapFold(live.pl, live.a, [h.u, h.v]);
  }
  if (live.kind === 'draw') redrawLive(); else if (live.kind === 'fold') drawFoldPreview(); else if (live.kind === 'lasso') drawLasso();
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
    if (len > unitPerPx() * 25 && dev < len * 0.22) { L.straight = true; L.a = [a[0], a[1]]; redrawLive(); navigator.vibrate?.(8); return; }
    const sh = fitShape(p); if (sh) { L.shape = sh; redrawLive(); navigator.vibrate?.(8); }
  }, 420);
}
function straightEnd(L) { return snapFold(L.pl, L.a, L.cur); }
// a roughly closed loop held still becomes a clean circle or ellipse
function fitShape(p) {
  if (p.length < 10) return null;
  let per = 0; for (let i = 1; i < p.length; i++) per += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const gap = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]);
  if (gap > per * 0.18 || per < unitPerPx() * 60) return null;
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const q of p) { u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); }
  const cx = (u0 + u1) / 2, cy = (v0 + v1) / 2; let rx = (u1 - u0) / 2, ry = (v1 - v0) / 2;
  let err = 0; for (const q of p) err += Math.abs(Math.hypot((q[0] - cx) / rx, (q[1] - cy) / ry) - 1); err /= p.length;
  if (err > 0.22) return null;
  if (Math.abs(rx - ry) / Math.max(rx, ry) < 0.14) rx = ry = (rx + ry) / 2;
  return { cx, cy, rx, ry };
}
function ellipsePts(c, w, n = 72) { const out = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; out.push([c.cx + Math.cos(a) * c.rx, c.cy + Math.sin(a) * c.ry, w]); } return out; }
function addPoint(h, e) {
  // Steady (0-100): how far the line lags behind the hand, like a pulled string
  const L = live, st = stabLevel(), k = Math.max(0.1, (L.pen ? 0.78 : 0.7) - 0.6 * st);
  L.sm[0] += (h.u - L.sm[0]) * k; L.sm[1] += (h.v - L.sm[1]) * k;
  const last = L.s.p[L.s.p.length - 1], minD = unitPerPx() * 1.6;
  if (Math.hypot(L.sm[0] - last[0], L.sm[1] - last[1]) < minD || L.s.p.length > 5000) return;
  let w = L.s.t === 'fill' ? 0.03 : brushW(e);
  if (L.s.t === 'line' && !L.pen && (!L.s.b || L.s.b === 'pencil')) {
    const t = e.timeStamp || performance.now(), px = Math.hypot(e.clientX - (L.lx ?? e.clientX), e.clientY - (L.ly ?? e.clientY)), dt = Math.max(1, t - (L.lt ?? t - 16));
    const f = THREE.MathUtils.clamp(1.25 - 0.3 * (px / dt), 0.6, 1.2); L.vf = L.vf == null ? f : L.vf + (f - L.vf) * 0.25;
    L.lx = e.clientX; L.ly = e.clientY; L.lt = t; w *= L.vf;
  }
  L.s.p.push([L.sm[0], L.sm[1], w]);
}
function stabLevel() { return THREE.MathUtils.clamp((doc.stab ?? 35) / 100, 0, 1); }
// after the stroke: a light moving-average pass, stronger with Steady; the two ends never move
function smoothPts(p, level) {
  const passes = Math.round(level * 4); if (passes < 1 || p.length < 5) return p;
  let a = p;
  for (let k = 0; k < passes; k++) a = a.map((q, i) => (i === 0 || i === a.length - 1) ? q : [(a[i-1][0] + 2*q[0] + a[i+1][0]) / 4, (a[i-1][1] + 2*q[1] + a[i+1][1]) / 4, q[2]]);
  return a;
}
function taper(p, pen, b) {
  if (pen || (b && b !== 'pencil')) return p; const n = p.length;
  return p.map((q, i) => [q[0], q[1], q[2] * Math.min(1, 0.35 + 0.65 * Math.min(i, n - 1 - i) / 4)]);
}
function redrawLive() {
  const L = live, o = objs.get(L.pl.id);
  if (L.mesh) { disposeObj(L.mesh); L.mesh = null; }
  let s = L.s;
  if (L.straight) { const b = straightEnd(L); s = { ...s, p: [[L.a[0], L.a[1], L.w], [b[0], b[1], L.w]] }; }
  if (L.shape) s = { ...s, p: ellipsePts(L.shape, L.w) };
  if (L.circle) s = { ...s, p: L.circle.rx > 0 ? ellipsePts(L.circle, L.w) : s.p };
  if (s.t === 'fill' && s.p.length < 3) s = { ...s, t: 'line' };
  if (s.t === 'line' && !L.straight && !L.shape) s = { ...s, p: taper(s.p, L.pen, s.b) };
  L.mesh = strokeMesh(s, L.pl.strokes.length, L.pl.sh); if (L.mesh) { if (L.mesh.userData.solid) L.mesh.material.depthWrite = true; o.strokes.add(L.mesh); } dirty = true;
}
function endTool() {
  const L = live; live = null; hideTip(); if (!L) return;
  if (L.kind === 'part') { partGhost(L, true); placePart(L); return; }
  if (L.kind === 'draw') {
    clearTimeout(L.holdT);
    if (L.circle) { if (L.circle.rx < unitPerPx() * 4) { if (L.mesh) objs.get(L.pl.id).strokes.remove(L.mesh); dirty = true; return; } L.s.p = ellipsePts(L.circle, L.w); L.shape = true; }
    else if (L.shape) L.s.p = ellipsePts(L.shape, L.w);
    else if (L.straight) { const b = straightEnd(L); if (Math.hypot(b[0] - L.a[0], b[1] - L.a[1]) < unitPerPx() * 3) { if (L.mesh) { objs.get(L.pl.id).strokes.remove(L.mesh); } dirty = true; return; } L.s.p = [[L.a[0], L.a[1], L.w], [b[0], b[1], L.w]]; }
    else if (L.raw) { const last = L.s.p[L.s.p.length - 1], [u, v] = L.raw; const end = L.s.t === 'line' ? snapEndpoint(L.pl, [u, v]) : [u, v]; if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 1e-4) L.s.p.push([end[0], end[1], last[2]]); }
    const o = objs.get(L.pl.id); if (L.mesh) disposeObj(L.mesh);
    if (L.s.t === 'fill' && isTap(L)) { if (L.mesh) disposeObj(L.mesh); bucketAt(L.pl, L.a, L.s); dirty = true; return; }
    if (L.s.t === 'fill' && L.s.p.length < 3) { dirty = true; return; }
    if (L.s.t === 'line' && !L.straight && !L.shape) L.s.p = taper(smoothPts(L.s.p, stabLevel()), L.pen, L.s.b);
    L.s.p = L.s.p.map((q) => q.map((x) => Math.round(x * 1e4) / 1e4));
    if (L.spin) { dirty = true; spinFrom(L.pl, L.s); return; }
    // v27 street brushes: the stroke becomes wires, a pole or a railing made of ordinary ink lines
    let made = [L.s];
    if (BUILDERS[L.s.b]) {
      const w = L.w || brushW({ pointerType: 'mouse' }), h = 0.9 * THREE.MathUtils.clamp(doc.size / 3, 0.6, 2);
      made = BUILDERS[L.s.b](L.s.p, w, h).map((p) => ({ ...L.s, b: 'pen', made: L.s.b, p: p.map((q) => q.map((x) => Math.round(x * 1e4) / 1e4)) }));
      if (!made.length) { if (L.mesh) disposeObj(L.mesh); dirty = true; return; }
    }
    snapshot(); L.pl.strokes.push(...made);
    for (const m of made) for (const q of m.p) extend(L.pl, q[0], q[1]);
    rebuildStrokes(L.pl); if (doc.mirror && L.pl.kind !== 'prim') for (const m of made) mirrorStroke(L.pl, m); save();
    if (L.loft) loftEdge(L.pl, L.s);
  } else if (L.kind === 'lasso') {
    clearLasso(); selectInLasso(L.pl, L.pts);
  } else if (L.kind === 'move') {
    save();
  } else if (L.kind === 'curveAB') {
    if (Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]) < unitPerPx() * 12) { clearCurve(); return; }
    curveP = { pl: L.pl, a: L.a, b: L.b, through: null, w: L.w }; $('curvebar').hidden = false;
  } else if (L.kind === 'curveBend') {
    commitCurve();
  } else if (L.kind === 'erase') {
    if (L.changed) { undoStack.push(L.saved); redoStack.length = 0; updateUndo(); save(); }
  } else if (L.kind === 'liquify3d') {
    hideLiqRing3(); if (L.changed) { undoStack.push(L.saved); redoStack.length = 0; updateUndo(); for (const id of L.touched) { const pl = planeById(id); if (pl) for (const s of pl.strokes) for (const q of s.p || []) extend(pl, q[0], q[1]); } save(); }
  } else if (L.kind === 'liquify') {
    hideLiquifyRing(); if (L.changed) { undoStack.push(L.saved); redoStack.length = 0; updateUndo(); for (const s of L.pl.strokes) for (const q of s.p || []) extend(L.pl, q[0], q[1]); save(); }
  } else if (L.kind === 'fold') {
    if (L.line) disposeObj(L.line);
    dirty = true;
    const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]);
    if (len < unitPerPx() * 30) { toast(L.bend ? 'Draw a longer bend line' : 'Draw a longer fold line'); return; }
    makeFold(L.pl, L.a, L.b, L.bend);
  }
}
// a fill stroke that hardly moved is a tap: fill the closed area under it
function isTap(L) { let d = 0; const p = L.s.p; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i-1][0], p[i][1] - p[i-1][1]); return d < unitPerPx() * 10; }
function bucketAt(pl, at, s) {
  if (doc.tpl) return tplFill(pl, at, s);
  let r = bucketRegion(pl.strokes, at, { gap: unitPerPx() * 6 });
  if (!r && pl.kind === 'prim') {
    // nothing closed around the tap on a 3D shape: paint the whole shape, so it becomes a solid object
    // one patch per face, cut exactly at the shape's corners, so box edges and a cone's rim stay crisp
    const m = measure(pl), us = m.n >= 3 ? Array.from({ length: m.n + 1 }, (_, k) => m.P * k / m.n) : [0, m.P], vs = [0];
    for (let q = 1; q + 1 < pl.prof.length; q++) { const A = pl.prof[q - 1], B = pl.prof[q], C = pl.prof[q + 1]; let dt = Math.abs(Math.atan2(C[1] - B[1], C[0] - B[0]) - Math.atan2(B[1] - A[1], B[0] - A[0])); if (dt > Math.PI) dt = 2 * Math.PI - dt; if (dt > 0.5) vs.push(m.S[q]); }
    vs.push(m.L); snapshot();
    let at2 = pl.strokes.findIndex((q) => q.t !== 'fill'); if (at2 < 0) at2 = pl.strokes.length;
    const R = (x) => Math.round(x * 1e4) / 1e4, patches = [];
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) patches.push({ ...s, p: [[us[i], vs[j]], [us[i + 1], vs[j]], [us[i + 1], vs[j + 1]], [us[i], vs[j + 1]]].map((q) => [R(q[0]), R(q[1]), 0.03]) });
    pl.strokes.splice(at2, 0, ...patches); rebuildStrokes(pl); save();
    toast('Painted the whole shape — tap inside lines to paint parts'); return true;
  }
  if (!r) { toast('Close the shape first — draw around it, then tap inside'); return false; }
  snapshot(); const f = { ...s, p: r.poly.map((q) => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4, 0.03]) };
  // the fill sits under the ink already on the page
  // later fills sit over earlier fills, and every fill stays under the ink
  let at2 = pl.strokes.findIndex((q) => q.t !== 'fill'); if (at2 < 0) at2 = pl.strokes.length;
  pl.strokes.splice(at2, 0, f); rebuildStrokes(pl); save(); return true;
}
// Liquify (push): drag through lines and fills to bend them, like Feather's Liquify and Procreate's Push
const liquifyR = () => unitPerPx() * 34 * Math.sqrt((doc.size || 3) / 3);
function liquifyAt(L, h) {
  const du = h.u - L.last[0], dv = h.v - L.last[1]; if (Math.hypot(du, dv) < unitPerPx() * 0.8) return;
  const r = liquifyR(); let any = false;
  for (const s of L.pl.strokes) {
    if (s.L || (s.t !== 'line' && s.t !== 'fill') || !s.p || s.p.length > 4000) continue;
    const out = liquifyPush(s.p, L.last[0], L.last[1], du, dv, r); if (out) { s.p = out.map((q) => q.map((x) => Math.round(x * 1e4) / 1e4)); any = true; }
  }
  L.last = [h.u, h.v]; showLiquifyRing(L.pl, h.u, h.v);
  if (any) { L.changed = true; rebuildStrokes(L.pl); }
}
// 3D Liquify (Pro): push lines in the 3D view, on whichever surface is under the brush — the nearest one that
// has ink there. The push is turned into that surface's own coordinates, so bent lines stay on their surface.
function liquify3dAt(L, x, y) {
  const dx = x - L.last[0], dy = y - L.last[1]; showLiqRing3(x, y); if (Math.hypot(dx, dy) < 1.2) return;
  const Rpx = 34 * Math.sqrt((doc.size || 3) / 3), hits = [];
  for (const pl of doc.planes) {
    if (!pl.strokes.length || !objs.get(pl.id)) continue;
    const a = hitPlane(pl, L.last[0], L.last[1]), b = hitPlane(pl, x, y), e = hitPlane(pl, L.last[0] + Rpx, L.last[1]);
    if (!a || !b || !e || a.grazing || b.grazing || e.grazing) continue;
    const r = Math.hypot(e.u - a.u, e.v - a.v); if (!(r > 1e-5) || r > 50) continue;
    let du = b.u - a.u, dv = b.v - a.v; if (pl.kind === 'prim') du = wrapNear(pl, b.u, a.u) - a.u;
    // only a surface with ink inside the brush counts
    let near = false; for (const s of pl.strokes) { if (near) break; for (const q of s.p || []) { let qu = q[0]; if (pl.kind === 'prim') qu = wrapNear(pl, qu, a.u); if (Math.hypot(qu - a.u, q[1] - a.v) < r) { near = true; break; } } }
    if (near) hits.push({ pl, a, du, dv, r, d: a.P.distanceTo(camera.position) });
  }
  L.last = [x, y]; if (!hits.length) return;
  hits.sort((p, q) => p.d - q.d); const { pl, a, du, dv, r } = hits[0]; let any = false;
  for (const s of pl.strokes) {
    if (s.L || (s.t !== 'line' && s.t !== 'fill') || !s.p || s.p.length > 4000) continue;
    let pts = s.p, shift = 0;
    if (pl.kind === 'prim') { const P = measure(pl).P; shift = Math.round((a.u - pts[0][0]) / P) * P; if (shift) pts = pts.map((q) => [q[0] + shift, q[1], q[2]]); }
    const out = liquifyPush(pts, a.u, a.v, du, dv, r); if (out) { s.p = out.map((q) => [Math.round((q[0] - shift) * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4, q[2]]); any = true; }
  }
  if (any) { L.changed = true; L.touched.add(pl.id); rebuildStrokes(pl); }
}
function showLiqRing3(x, y) {
  let el = $('liq-ring'); if (!el) { el = document.createElement('div'); el.id = 'liq-ring'; document.body.appendChild(el); }
  const R = 34 * Math.sqrt((doc.size || 3) / 3); el.style.cssText = `position:fixed;left:${x - R}px;top:${y - R}px;width:${2 * R}px;height:${2 * R}px;border:2px solid #d9773f;border-radius:50%;pointer-events:none;z-index:6;box-sizing:border-box`;
}
function hideLiqRing3() { $('liq-ring')?.remove(); }
let liqRing = null;
function showLiquifyRing(pl, u, v) {
  hideLiquifyRing(); const o = objs.get(pl.id); if (!o) return; const r = liquifyR(), pts = [];
  for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2; pts.push(new THREE.Vector3(u + Math.cos(a) * r, v + Math.sin(a) * r, 0.01)); }
  liqRing = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd9773f, transparent: true, opacity: 0.8, depthTest: false })); liqRing.renderOrder = 6; o.group.add(liqRing); dirty = true;
}
function hideLiquifyRing() { if (liqRing) { disposeObj(liqRing); liqRing = null; dirty = true; } }
function cancelTool() {
  const L = live; live = null; hideTip(); if (!L) return;
  if (L.kind === 'part') partGhost(L, true);
  if (L.kind === 'draw') { clearTimeout(L.holdT); if (L.mesh) disposeObj(L.mesh); }
  if (L.kind === 'curveAB') clearCurve();
  if (L.kind === 'fold' && L.line) disposeObj(L.line);
  if (L.kind === 'lasso') clearLasso();
  if (L.kind === 'erase' && L.changed) { doc = JSON.parse(L.saved); rebuildAll(); }
  if (L.kind === 'liquify3d') { hideLiqRing3(); if (L.changed) { doc = JSON.parse(L.saved); rebuildAll(); } }
  dirty = true;
}

function strokeNear(points, x, y, r) {
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0,i-1)], b = points[i];
    const dx = b[0]-a[0], dy = b[1]-a[1];
    const t = Math.max(0, Math.min(1, ((x-a[0])*dx + (y-a[1])*dy) / (dx*dx+dy*dy || 1)));
    const w = (a[2] || 0)*(1-t) + (b[2] || 0)*t;
    if ((x-a[0]-t*dx)**2 + (y-a[1]-t*dy)**2 <= (r+w)**2) return true;
  }
  return false;
}
function eraseAt(pl, h) {
  if (doc.tpl) { tplErase(pl, h); return; }
  const r = unitPerPx() * 14, before = pl.strokes.length;
  pl.strokes = pl.strokes.filter((s) => {
    if (s.t === 'fill') return !pointInPoly(h.u, h.v, s.p);
    return !strokeNear(s.p, h.u, h.v, r);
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
  const R = 6, f = ptFn(pl), proj = (u, v) => { const p = f(u, v).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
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
  if (L.line) disposeObj(L.line);
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(L.a[0], L.a[1], 0.008), new THREE.Vector3(L.b[0], L.b[1], 0.008)]);
  L.line = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xd9773f, dashSize: 0.12, gapSize: 0.09 }));
  L.line.computeLineDistances(); L.line.renderOrder = 4; o.group.add(L.line); dirty = true;
}

// Reuse the original edge as a hinge without modifying the artist's stroke.
function hingeFromLine(stroke, minLength) {
  if (stroke?.t !== 'line' || !stroke.p || stroke.p.length < 2) return null;
  const p = stroke.p, a = p[0], b = p[p.length-1];
  const dx = b[0]-a[0], dy = b[1]-a[1], len = Math.hypot(dx,dy);
  if (!Number.isFinite(len) || len < Math.max(1e-6,minLength)) return null;
  let travel = 0;
  for (let i=1; i<p.length; i++) {
    const [x,y] = p[i];
    travel += Math.hypot(x-p[i-1][0], y-p[i-1][1]);
    if (Math.abs(dx*(y-a[1])-dy*(x-a[0])) > .06*len*len) return null;
  }
  return travel <= 1.35*len ? [a.slice(0,2), b.slice(0,2)] : null;
}
$('guide-quick').onclick = () => {
  closePops();
  if (!$('foldbar').hidden) showFoldbar(false);
  setTool(tool === 'fold' ? 'pen' : 'fold');
};
$('unlock-now').onclick = () => { showFoldbar(false); $('lock-plane').click(); };
$('from-line').onclick = () => {
  closePops();
  if (curveP || live || doc.mirror) return toast('Finish the stroke and turn off Mirror first');
  const pl = activePlane(), edge = hingeFromLine(pl.strokes[pl.strokes.length-1], unitPerPx()*30);
  if (!edge) return toast('Draw one long, nearly straight line first');
  setTool('pen');
  makeFold(pl, ...edge);
};
$('lock-plane').onclick = () => {
  doc.surfaceLock = !doc.surfaceLock;
  closePops(); updateStatus(); save();
  toast(doc.surfaceLock ? 'Locked to the selected surface' : 'Auto · nearest wall under the pen');
};
function makeFold(par, a, b, bend) {
  snapshot();
  // the new page grows on the side away from what is already drawn
  const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv), pu = -dv / L, pv = du / L;
  let cu = (par.ext[0] + par.ext[1]) / 2, cv = (par.ext[2] + par.ext[3]) / 2, n = 0, su = 0, sv = 0;
  for (const s of par.strokes) for (const q of s.p) { su += q[0]; sv += q[1]; n++; }
  if (n) { cu = su / n; cv = sv / n; }
  const side = ((cu - a[0]) * pu + (cv - a[1]) * pv) > 0 ? -1 : 1;
  const B = fullBasis(par), A = toWorld(B, a[0], a[1]);
  const toward = B.N.dot(camera.position.clone().sub(A)) >= 0 ? 1 : -1;
  const H = Math.max(2.5, L * 0.7);
  const pl = { id: doc.next++, kind: bend ? 'bend' : 'fold', parent: par.id, h0: a, h1: b, side, toward, angle: 90, ext: [-0.4, L + 0.4, 0, H], strokes: [] };
  if (bend) pl.len = H;
  doc.planes.push(pl); doc.active = pl.id;
  if (doc.mode === 'pro') { doc.surfaceLock = true; setTool('pen'); }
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
let loftA = null; // first edge of a loft, in world space
function resampleW(pts, n) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = d[d.length - 1], out = []; let j = 0;
  for (let k = 0; k < n; k++) { const t = L * k / (n - 1); while (j < pts.length - 2 && d[j + 1] < t) j++; const s = (t - d[j]) / ((d[j + 1] - d[j]) || 1); out.push(pts[j].clone().lerp(pts[j + 1], Math.min(1, Math.max(0, s)))); }
  return { pts: out, len: L };
}
function loftEdge(pl, s) {
  const f = ptFn(pl), pts = s.p.map((q) => f(q[0], q[1]));
  if (pts.length < 2) { toast('Draw a longer edge'); return; }
  const E = resampleW(pts, 40);
  if (E.len < 0.3) { toast('Draw a longer edge'); return; }
  if (!loftA) { loftA = E; toast('Now draw the second edge — on this page or another one'); $('hint').textContent = 'Draw the second edge'; return; }
  const A = loftA.pts; let B = E.pts;
  if (A[0].distanceTo(B[0]) + A[39].distanceTo(B[39]) > A[0].distanceTo(B[39]) + A[39].distanceTo(B[0])) B = B.slice().reverse();
  let ld = 0; for (let i = 0; i < 40; i++) ld += A[i].distanceTo(B[i]); ld /= 40;
  if (ld < 0.2) { toast('The two edges are on top of each other — draw the second one further away'); return; }
  const lu = (loftA.len + E.len) / 2; loftA = null;
  snapshot();
  const np = { id: doc.next++, kind: 'loft', A: A.map((v) => v.toArray().map(r4)), B: B.map((v) => v.toArray().map(r4)), lu: r4(lu), ld: r4(ld), ext: [0, r4(lu), 0, r4(ld)], strokes: [] };
  doc.planes.push(np); doc.active = np.id;
  buildPlane(np); placeAll(); styleActive(); updateUI(); save();
  setTool('pen'); view3D(); toast('New surface between the two edges — draw on it');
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

// ---------- 3D guide shapes (Feather's Cube / Pyramid / Sphere / Tube, plus Cone, Donut and Spin) ----------
// A shape is a curved page: you draw straight onto it and the ink stays on it when it moves or turns.
function addShape(id) {
  const d = shapeDef(id, 3); if (!d) return;
  snapshot();
  const C = cam.target.clone();
  // the seam (where u wraps round) goes to the back, the side away from you; boxes stay square to the world
  const away = C.clone().sub(camera.position); away.y = 0;
  const U = Math.abs(away.x) > Math.abs(away.z) ? [Math.sign(away.x) || 1, 0, 0] : [0, 0, Math.sign(away.z) || 1];
  const pl = { id: doc.next++, kind: 'prim', shape: id, n: d.n, prof: d.prof, O: C.toArray().map(r4), U, V: [0, 1, 0], strokes: [] };
  const m = measure(pl); pl.ext = [0, r4(m.P), 0, r4(m.L)];
  doc.planes.push(pl); doc.active = pl.id;
  buildPlane(pl); placeAll(); styleActive(); updateUI(); save(); closePops();
  setTool('pen'); dirty = true;
  // come close enough to draw on it, keeping the angle you were looking from
  animateTo({ target: C.clone(), r: Math.min(cam.r, fitRadius(5.5, 5.5)), theta: cam.theta, phi: cam.phi });
  toast(`${SHAPES.find((x) => x.id === id).name} guide — draw on it · the joystick moves, turns and sizes it`);
  return pl;
}
// Spin (lathe): half an outline drawn beside the page's centre line turns into a shape — a vase, a lamp, a donut
function spinFrom(pl, s) {
  const prof = spinProfile(s.p);
  if (!prof) { toast('Draw a longer outline beside the dashed centre line'); return; }
  snapshot();
  const b = basisOf(pl);
  const np = { id: doc.next++, kind: 'prim', shape: 'spin', n: 0, prof, O: b.O.toArray().map(r4), U: b.U.toArray().map(r4), V: b.V.toArray().map(r4), strokes: [] };
  const m = measure(np); np.ext = [0, r4(m.P), 0, r4(m.L)];
  doc.planes.push(np); doc.active = np.id;
  buildPlane(np); placeAll(); styleActive(); updateUI(); save();
  setTool('pen'); animateTo({ target: pivotOf(np), r: Math.min(cam.r, fitRadius(2 * measure(np).Rm + 2.5, measure(np).L + 2)), theta: cam.theta + 0.5, phi: Math.min(cam.phi, 1.25) });
  toast('Your outline spun into a 3D shape — draw on it');
}
let spinAxisObj = null;
function showSpinAxis(on) {
  if (spinAxisObj) { disposeObj(spinAxisObj); spinAxisObj = null; dirty = true; }
  if (!on || !doc) return; const pl = activePlane(), o = objs.get(pl.id); if (!o || isCurved(pl)) return;
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, pl.ext[2] - 3, 0.012), new THREE.Vector3(0, pl.ext[3] + 3, 0.012)]);
  spinAxisObj = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xd9773f, dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.9, depthTest: false }));
  spinAxisObj.computeLineDistances(); spinAxisObj.renderOrder = 5; o.group.add(spinAxisObj); dirty = true;
}
// the see-through solid you draw on: lit from the same sun as Render, with its edges marked
let primGuide = null;
function updatePrimGuides() {
  if (primGuide) { scene.remove(primGuide); primGuide.traverse((c) => { c.geometry?.dispose(); c.material?.dispose(); }); primGuide = null; }
  if (!doc || doc.render) return;
  const prims = doc.planes.filter((p) => p.kind === 'prim' && (p.id === doc.active || doc.guides)); if (!prims.length) return;
  primGuide = new THREE.Group(); const k0 = (doc.guideOp ?? 24) / 24;
  for (const pl of prims) {
    const on = pl.id === doc.active, f = surfOf(pl).f, us = samplesU(pl, 0.12), vs = samplesV(pl, 0.12), nu = us.length - 1, nv = vs.length - 1, m = measure(pl);
    const base = new THREE.Color(doc.dark ? 0x9aa3ad : 0xb9b0a3), pos = [], col = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = us[i], v = vs[j], P = f(u, v); pos.push(P.x, P.y, P.z);
      // shade from the face, not the vertex, so box faces read flat
      const N = normalAt(f, i < nu ? u + (us[i + 1] - u) * 0.5 : u - (u - us[i - 1]) * 0.5, j < nv ? v + (vs[j + 1] - v) * 0.5 : v - (v - vs[j - 1]) * 0.5) || new THREE.Vector3(0, 1, 0);
      const k = 0.7 + 0.42 * Math.max(0, N.dot(SUN)) - 0.12 * Math.max(0, -N.y); col.push(base.r * k, base.g * k, base.b * k);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: Math.min(0.6, (on ? 0.3 : 0.14) * k0), side: THREE.DoubleSide, depthWrite: false }));
    mesh.renderOrder = 0.3; primGuide.add(mesh);
    // edges: box and pyramid corners, the outline's corners, and a few rings and meridians on round shapes
    const lines = [], line = (pts) => { for (let q = 0; q + 1 < pts.length; q++) lines.push(pts[q], pts[q + 1]); };
    const meridians = m.n >= 3 ? Array.from({ length: m.n }, (_, q) => m.P * q / m.n) : Array.from({ length: 8 }, (_, q) => m.P * q / 8);
    // meridians only on the walls; on flat lids (box tops, cone bases) they would draw false diagonals
    const isWall = (v) => { let q = m.S.findIndex((x) => x > v) - 1; if (q < 0) q = m.S.length - 2; q = Math.min(pl.prof.length - 2, Math.max(0, q)); const A = pl.prof[q], B = pl.prof[q + 1]; return Math.abs(B[1] - A[1]) > 0.25 * Math.abs(B[0] - A[0]); };
    const wallV = vs.filter((v) => isWall(v - 1e-6) || isWall(v + 1e-6));
    const runs = []; let cur = []; for (const v of vs) { if (wallV.includes(v)) cur.push(v); else { if (cur.length > 1) runs.push(cur); cur = []; } } if (cur.length > 1) runs.push(cur);
    for (const u of meridians) for (const r of runs) line(r.map((v) => f(u, v)));
    const corners = []; for (let q = 1; q + 1 < pl.prof.length; q++) { const a = pl.prof[q - 1], b = pl.prof[q], c = pl.prof[q + 1]; const t1 = Math.atan2(b[1] - a[1], b[0] - a[0]), t2 = Math.atan2(c[1] - b[1], c[0] - b[0]); let dt = Math.abs(t2 - t1); if (dt > Math.PI) dt = 2 * Math.PI - dt; if (dt > 0.5) corners.push(m.S[q]); }
    const rings = corners.length || m.n >= 3 ? corners : Array.from({ length: 5 }, (_, q) => m.L * (q + 1) / 6);
    for (const v of rings) line(us.map((u) => f(u, v)));
    const lg = new THREE.BufferGeometry().setFromPoints(lines);
    const lm = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: on ? 0xd9773f : 0x8a8178, transparent: true, opacity: on ? 0.55 : 0.25, depthWrite: false }));
    lm.renderOrder = 0.4; primGuide.add(lm);
  }
  scene.add(primGuide); dirty = true;
}

// ---------- joystick: move, turn and size a shape or a standing page (Feather's 3D joystick) ----------
const JOY_KINDS = new Set(['prim', 'card']);
let joyMode = 'move', joyDrag = null;
function joyTarget() { if (!doc || doc.mode !== 'pro' || doc.render) return null; const pl = activePlane(); return pl && JOY_KINDS.has(pl.kind) ? pl : null; }
function pivotOf(pl) {
  if (pl.kind === 'prim') { const ys = pl.prof.map((q) => q[1]); return v3(pl.O).addScaledVector(v3(pl.V).normalize(), (Math.min(...ys) + Math.max(...ys)) / 2); }
  const [u0, u1, v0, v1] = pl.ext; return ptFn(pl)((u0 + u1) / 2, (v0 + v1) / 2);
}
function drawJoy() {
  const el = $('joy'); if (!el) return; const pl = joyTarget(); el.hidden = !pl; if (!pl) return;
  if (joyDrag && joyDrag.redraw === false) return;
  const parts = ['<circle r="64" class="j-bg"/>', '<circle r="54" class="j-ring" data-j="rot"/>'];
  for (const k of ['x', 'y', 'z']) {
    const s = axisScreen(k), L = Math.hypot(s.x, s.y), sx = L > 0.15 ? s.x / L : 0, sy = L > 0.15 ? s.y / L : (k === 'y' ? -1 : 1), r = 34;
    const x = sx * r, y = sy * r, a = Math.atan2(sy, sx) * 180 / Math.PI;
    parts.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})" data-j="${k}"><rect x="-11" y="-6.5" width="22" height="13" rx="6.5" fill="${AX[k].col}" class="j-ax" data-j="${k}"/></g>`);
  }
  parts.push('<circle r="15" class="j-mid" data-j="move"/>');
  parts.push('<g data-j="size" transform="translate(38 42)"><circle r="10" class="j-size" data-j="size"/><path d="M-4 4l8-8M1-4h3v3M-4 1v3h3" class="j-size-i" data-j="size"/></g>');
  $('joy-svg').innerHTML = parts.join('');
  // while dragging, the label above shows how far: +2.40 along an axis, +15° turned, ×1.30 bigger
  const rd = joyDrag && joyDrag.read;
  $('joy-mode').textContent = rd ? rd : (joyMode === 'move' ? 'Move' : 'Turn'); $('joy-mode').classList.toggle('reading', !!rd);
}
function joyApply(J, e) {
  const pl = J.pl, b = J.base, dx = e.clientX - J.x, dy = e.clientY - J.y, k = unitPerPx();
  pl.O = b.O.slice(); pl.U = b.U.slice(); pl.V = b.V.slice();
  const O = v3(pl.O), C = J.C.clone(); let q = null, T = null, sc = 1;
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), fwd = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2);
  if (J.j === 'move') { T = right.multiplyScalar(dx * k).addScaledVector(up, -dy * k); J.read = ''; }
  else if (J.j === 'rot') {
    const a0 = Math.atan2(J.y - J.cy, J.x - J.cx), a1 = Math.atan2(e.clientY - J.cy, e.clientX - J.cx);
    let deg = THREE.MathUtils.radToDeg(a1 - a0); deg = ((deg + 540) % 360) - 180; deg = J.turns * 360 + deg;
    const snap = Math.round(deg / 15) * 15; if (Math.abs(deg - snap) < 3) deg = snap;
    q = new THREE.Quaternion().setFromAxisAngle(fwd, -THREE.MathUtils.degToRad(deg)); J.read = (deg > 0 ? '+' : '') + Math.round(deg) + '°';
  } else if (J.j === 'size') { sc = Math.min(6, Math.max(0.15, Math.exp((dx - dy) * 0.006))); J.read = '×' + sc.toFixed(2); }
  else {
    const n = v3(AX[J.j].n), s = axisScreen(J.j), L = Math.hypot(s.x, s.y);
    if (joyMode === 'move') { const px = L > 0.15 ? (dx * s.x + dy * s.y) / L : -dy; const d = px * k / Math.max(L, 0.25); T = n.multiplyScalar(d); J.read = (d > 0 ? '+' : '') + d.toFixed(2); }
    else { let deg = (dx - dy) * 0.5; const snap = Math.round(deg / 15) * 15; if (Math.abs(deg - snap) < 3) deg = snap; q = new THREE.Quaternion().setFromAxisAngle(n, THREE.MathUtils.degToRad(deg)); J.read = (deg > 0 ? '+' : '') + Math.round(deg) + '°'; }
  }
  if (T) O.add(T);
  if (q) { O.sub(C).applyQuaternion(q).add(C); pl.U = v3(pl.U).applyQuaternion(q).toArray(); pl.V = v3(pl.V).applyQuaternion(q).toArray(); }
  if (J.j === 'size') {
    pl.ext = b.ext.slice(); if (pl.kind === 'prim') pl.prof = b.prof.map((p) => p.slice()); pl.strokes.forEach((s, i) => { if (s.p) s.p = b.sp[i].map((p) => p.slice()); });
    if (pl.kind === 'prim') scalePrim(pl, sc); else { pl.ext = pl.ext.map((x) => x * sc); for (const s of pl.strokes) if (s.p) s.p = s.p.map((p) => [p[0] * sc, p[1] * sc, p[2] * sc]); }
    O.sub(C).multiplyScalar(sc).add(C); J.scaled = true;
  }
  pl.O = O.toArray().map(r4); pl.U = pl.U.map(r4); pl.V = pl.V.map(r4);
  if (J.scaled) { rebuildStrokes(pl); sizePaper(pl); }
  placeAll(); updatePrimGuides(); dirty = true;
}
{
  const el = $('joy');
  el.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('[data-j]'); if (!t) return; const pl = joyTarget(); if (!pl) return;
    e.preventDefault(); e.stopPropagation(); closePops(); stopAnim(); el.setPointerCapture(e.pointerId);
    const r = $('joy-svg').getBoundingClientRect();
    snapshot();
    joyDrag = { pl, j: t.dataset.j, x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2, C: pivotOf(pl), turns: 0, lastA: null, read: '',
      base: { O: pl.O.slice(), U: pl.U.slice(), V: pl.V.slice(), ext: pl.ext.slice(), prof: pl.prof ? pl.prof.map((p) => p.slice()) : null, sp: pl.strokes.map((s) => (s.p ? s.p.map((p) => p.slice()) : null)) } };
    el.classList.add('dragging');
  });
  el.addEventListener('pointermove', (e) => {
    const J = joyDrag; if (!J) return;
    if (J.j === 'rot') { const a = Math.atan2(e.clientY - J.cy, e.clientX - J.cx) - Math.atan2(J.y - J.cy, J.x - J.cx); const w = ((THREE.MathUtils.radToDeg(a) + 540) % 360) - 180; if (J.lastA !== null && Math.abs(w - J.lastA) > 180) J.turns += w < J.lastA ? 1 : -1; J.lastA = w; }
    joyApply(J, e); drawJoy();
  });
  const end = () => { const J = joyDrag; if (!J) return; joyDrag = null; el.classList.remove('dragging');
    if (J.pl.kind === 'prim' || J.scaled) J.pl.strokes.forEach((s) => { if (s.p) s.p = s.p.map((q) => q.map((x) => Math.round(x * 1e4) / 1e4)); });
    if (J.x === undefined) return; drawJoy(); save(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  $('joy-mode').addEventListener('click', (e) => { e.stopPropagation(); joyMode = joyMode === 'move' ? 'turn' : 'move'; drawJoy(); toast(joyMode === 'move' ? 'Coloured handles slide along X, Y and Z' : 'Coloured handles turn around X, Y and Z'); });
  document.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => addShape(b.dataset.shape)));
}

// ---------- camera gestures ----------
const pointers = new Map();
let gesture = null, penSeen = false;
canvas.addEventListener('pointerdown', (ev) => {
  closePops(); canvas.setPointerCapture(ev.pointerId);
  if (ev.pointerType === 'pen') {
    if (live) cancelTool();
    for (const [id,p] of pointers) if (p.type === 'touch') pointers.delete(id);
    gesture = null; pinch = null;
  }
  pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, type: ev.pointerType });
  if (ev.pointerType === 'pen' && !penSeen) { penSeen = true; setTool(tool); }
  stopAnim(); fling = null;
  if (document.body.classList.contains('showcase')) { gesture={mode:ev.pointerType==='touch'?'touch':cityMode&&(ev.button===2||ev.button===1||ev.shiftKey)?'pan':'orbit'};resetPinch();return; }
  if (ev.pointerType === 'mouse' && (ev.button === 2 || ev.button === 1 || ev.shiftKey || ev.altKey)) { gesture = { mode: ev.button === 1 || ev.shiftKey ? 'pan' : 'orbit' }; return; }
  if (ev.pointerType === 'touch' && [...pointers.values()].some(p => p.type === 'pen')) {
    pointers.delete(ev.pointerId); return;
  }
  const touches = [...pointers.values()].filter((p) => p.type === 'touch');
  if (ev.pointerType === 'touch' && (touches.length >= 2 || penSeen)) {
    if (live) cancelTool();
    const was = gesture && gesture.mode === 'touch' ? gesture : null;
    gesture = { mode: 'touch', multi: touches.length >= 2, t0: was ? was.t0 : performance.now(), moved: was ? was.moved : 0, maxN: Math.max(touches.length, was ? was.maxN : 0) }; resetPinch(); return;
  }
  // on a ready building, a drag that starts beside it turns the view
  if (!gesture && doc.tpl && (archOpen || garageLook() || !pageUnder(ev.clientX, ev.clientY).wall)) { gesture = ev.pointerType === 'touch' ? { mode: 'touch', multi: false, t0: performance.now(), moved: 0, maxN: 1 } : { mode: 'orbit' }; resetPinch(); return; }
  if (!gesture) startTool(ev);
});
canvas.addEventListener('pointermove', (ev) => {
  const p = pointers.get(ev.pointerId); if (!p) return;
  const dx = ev.clientX - p.x, dy = ev.clientY - p.y; p.x = ev.clientX; p.y = ev.clientY;
  if (gesture) {
    if (gesture.mode === 'orbit') orbit(dx, dy);
    else if (gesture.mode === 'pan') pan(dx, dy);
    else { if (p.type === 'touch' && gesture.mode === 'touch') gesture.moved = (gesture.moved || 0) + Math.abs(dx) + Math.abs(dy); touchGesture(); }
    return;
  }
  moveTool(ev);
});
function endPointer(ev) {
  if (!pointers.has(ev.pointerId)) return; pointers.delete(ev.pointerId);
  if (gesture) { if (!pointers.size) { tapShortcut(gesture); gesture = null; releaseFling(); releaseGlide(); } else resetPinch(true); return; }
  endTool();
}
// Procreate-style taps that Feather lacks: two fingers undo, three fingers redo.
// With a pen in use one finger turns the view, and a double tap snaps it to the nearest straight view.
let lastTap = 0;
function tapShortcut(g) {
  if (cam.limit) { if (cam.brush && g.maxN === 2 && (g.moved || 0) < 22 && performance.now() - g.t0 < 380) cam.brush.undo(); return; } // in the city a tap walks or paints
  if (g.mode !== 'touch' || !g.t0 || (g.moved || 0) > 22 || performance.now() - g.t0 > 380) return;
  if (g.maxN === 2) { if (undoStack.length) { undo(); toast('Undo'); } return; }
  if (g.maxN === 3) { if (redoStack.length) { redo(); toast('Redo'); } return; }
  if (g.maxN === 1) { const now = performance.now(); if (now - lastTap < 320) { lastTap = 0; perfectView(); } else lastTap = now; }
}
const PERFECT = [['Front', 0, Math.PI/2], ['Right', Math.PI/2, Math.PI/2], ['Back', Math.PI, Math.PI/2], ['Left', -Math.PI/2, Math.PI/2], ['Top', 0, 0.06], ['Bottom', 0, Math.PI - 0.06]];
function perfectView() {
  const dir = (th, ph) => new THREE.Vector3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
  const d = dir(cam.theta, cam.phi); let best = PERFECT[0], bs = -2;
  for (const v of PERFECT) { const sc = d.dot(dir(v[1], v[2])); if (sc > bs) { bs = sc; best = v; } }
  stopAnim(); animateTo({ theta: best[0] === 'Top' || best[0] === 'Bottom' ? Math.round(cam.theta / (Math.PI/2)) * (Math.PI/2) : best[1], phi: best[2] }, 380); toast(best[0] + ' view');
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', (ev) => { if (!pointers.delete(ev.pointerId)) return; if (!gesture) cancelTool(); if (!pointers.size) gesture = null; else resetPinch(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
// mouse wheel and trackpad: a wheel notch eases in over a few frames instead of one jump
let wheelZ = null;
canvas.addEventListener('wheel', (e) => { e.preventDefault(); stopAnim(); fling = null;
  const f = Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
  if (Math.abs(e.deltaY) < 40 || e.ctrlKey) { zoom(f, e.clientX, e.clientY); return; } // trackpads already send smooth steps
  wheelZ = { ...(wheelZ || {}), left: Math.log(f) + (wheelZ ? wheelZ.left : 0), x: e.clientX, y: e.clientY };
  if (!wheelZ.run) { wheelZ.run = true; (function step() { if (!wheelZ) return; const part = wheelZ.left * 0.3; wheelZ.left -= part; zoom(Math.exp(part), wheelZ.x, wheelZ.y); if (Math.abs(wheelZ.left) > 0.002) requestAnimationFrame(step); else wheelZ = null; })(); }
}, { passive: false });

let pinch = null;
function touchPts() { return [...pointers.values()].filter((p) => p.type === 'touch'); }
// Pinch like Feather: the point under your two fingers stays under them while they move apart (zoom)
// and move together (pan). Worked out from where the gesture began, not step by step, so it never drifts or jumps.
function resetPinch(keep) {
  const t = touchPts(); pinch = mid(t); fling = null; glide = null; if (!keep) goalSamples = [];
  if (pinch && pinch.n === 2 && doc.mode === 'pro') withGoal(() => {
    const f = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2).negate();
    pinch.r0 = cam.r; pinch.A = pinchAnchor(pinch.x, pinch.y); pinch.depth = pinch.A.clone().sub(camera.position).dot(f);
  });
}
function pinchAnchor(x, y) {
  const h = hitPlane(activePlane(), x, y, true);
  const f = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2).negate();
  if (h && h.P && h.P.distanceTo(camera.position) < 4 * cam.r && h.P.clone().sub(camera.position).dot(f) > cam.r * 0.15) return h.P.clone();
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  return ray.ray.at(cam.r / Math.max(0.1, ray.ray.direction.dot(f)), new THREE.Vector3());
}
function pinchTo(m) {
  const lo = 0.18 * lensK(), k = pinch.d / Math.max(10, m.d), r = THREE.MathUtils.clamp(pinch.r0 * k, lo, (cam.maxR || 120) * lensK());
  const f = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2).negate();
  ndc.set((m.x / innerWidth) * 2 - 1, -(m.y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const w = ray.ray.direction, depth = pinch.depth * r / pinch.r0;
  const C = pinch.A.clone().addScaledVector(w, -depth / Math.max(0.05, w.dot(f)));
  cam.target.copy(C).addScaledVector(f, r); cam.r = r; applyCamera();
}
function mid(t) {
  if (!t.length) return null; let x = 0, y = 0; t.forEach((p) => { x += p.x; y += p.y; }); x /= t.length; y /= t.length;
  const d = t.length > 1 ? Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y) : 0; return { x, y, d, n: t.length };
}
// Pro (Feather's gestures): one finger turns (when you draw with a pen), two fingers pinch-zoom and move,
// three fingers turn when you draw with your finger. Learn keeps two fingers to turn, as its hint says.
let touchQ = false;
function touchGesture() { if (!touchQ) { touchQ = true; requestAnimationFrame(touchFrame); } }
function touchFrame() {
  touchQ = false;
  const t = touchPts(), m = mid(t); if (!m || !pinch || m.n !== pinch.n) { resetPinch(); return; }
  if (m.n < 2 && gesture?.multi) { pinch = { ...pinch, x: m.x, y: m.y }; return; }
  if (doc.mode === 'pro' && m.n === 2 && pinch.A) { onGoal(() => pinchTo(m)); sampleGoal(); return; }
  const dx = m.x - pinch.x, dy = m.y - pinch.y;
  if (doc.mode === 'pro') { onGoal(() => orbit(dx, dy)); trackFling(dx, dy); }
  else onGoal(() => { if (m.n >= 3) pan(dx, dy); else orbit(dx, dy); if (m.n >= 2 && pinch.d > 10 && m.d > 10) zoom(pinch.d / m.d, m.x, m.y); });
  pinch = { ...pinch, x: m.x, y: m.y, d: m.d };
}
// a turn keeps gliding a little after the finger lets go, then settles
let fling = null, flingT = 0;
function trackFling(dx, dy) { const now = performance.now(), dt = Math.max(8, now - flingT); flingT = now; const vx = dx / dt, vy = dy / dt; fling = fling && fling.live ? { live: true, vx: fling.vx * 0.5 + vx * 0.5, vy: fling.vy * 0.5 + vy * 0.5 } : { live: true, vx, vy }; }
function releaseFling() { if (!fling) return; if (performance.now() - flingT > 60 || Math.hypot(fling.vx, fling.vy) < 0.15) { fling = null; return; } fling.live = false; fling.t = performance.now(); }
function stepFling(now) {
  if (!fling || fling.live) return; const dt = Math.min(40, now - fling.t); fling.t = now;
  onGoal(() => orbit(fling.vx * dt, fling.vy * dt)); const d = Math.pow(0.9, dt / 16); fling.vx *= d; fling.vy *= d;
  if (Math.hypot(fling.vx, fling.vy) < 0.02) fling = null;
}
// v25 · smooth like Feather: fingers move a goal camera and the view eases after it in a few frames,
// which hides the shake of real fingers; a pinch that lets go while moving glides on and slows down.
const camState = () => ({ t: cam.target.clone(), r: cam.r, th: cam.theta, ph: cam.phi });
function setCam(g) { cam.target.copy(g.t); cam.r = g.r; cam.theta = g.th; cam.phi = g.ph; applyCamera(); }
function withGoal(fn) { if (!camGoal) return fn(); const shown = camState(); setCam(camGoal); try { return fn(); } finally { setCam(shown); } }
function onGoal(fn) {
  if (!smoothOn) { fn(); return; }
  const shown = camState(); if (camGoal) setCam(camGoal);
  fn(); camGoal = camState(); setCam(shown);
}
function stopGoal() { camGoal = null; glide = null; goalSamples = []; }
function sampleGoal() { if (!camGoal) return; const now = performance.now(); goalSamples.push({ now, t: camGoal.t.clone(), lr: Math.log(camGoal.r), A: pinch && pinch.A ? pinch.A.clone() : null }); while (goalSamples.length > 2 && now - goalSamples[0].now > 90) goalSamples.shift(); }
function releaseGlide() {
  const S = goalSamples, now = performance.now(); goalSamples = [];
  if (!smoothOn || !camGoal || S.length < 2 || now - S[S.length - 1].now > 70) return;
  const a = S[0], b = S[S.length - 1], dt = Math.max(16, b.now - a.now);
  const vl = (b.lr - a.lr) / dt, A = b.A || camGoal.t.clone();
  // split the move into zoom about the finger point A and a plain slide, so the glide keeps A under the fingers
  const v = b.t.clone().sub(a.t).divideScalar(dt).addScaledVector(b.t.clone().sub(A), -vl);
  if (v.length() / unitPerPx() < 0.22 && Math.abs(vl) < 0.0005) return;
  glide = { v, vl: vl * 0.6, A, t: now };
}
function stepGoal(now) {
  if (glide && camGoal) {
    const dt = Math.min(40, now - glide.t); glide.t = now;
    const r1 = THREE.MathUtils.clamp(camGoal.r * Math.exp(glide.vl * dt), 0.18 * lensK(), (cam.maxR || 120) * lensK()), k = r1 / camGoal.r;
    glide.A.addScaledVector(glide.v, dt); camGoal.t.addScaledVector(glide.v, dt).sub(glide.A).multiplyScalar(k).add(glide.A); camGoal.r = r1;
    glide.v.multiplyScalar(Math.pow(0.9, dt / 16)); glide.vl *= Math.pow(0.82, dt / 16);
    if (glide.v.length() / unitPerPx() < 0.01 && Math.abs(glide.vl) < 0.00002) glide = null;
  }
  if (!camGoal) return;
  if (cam.limit) { const shown = camState(); setCam(camGoal); camGoal = camState(); setCam(shown); }
  const dt = Math.min(50, now - (stepGoal.t || now)); stepGoal.t = now;
  const a = 1 - Math.exp(-Math.max(dt, 1) / 42), g = camGoal;
  cam.target.lerp(g.t, a); cam.r = Math.exp(THREE.MathUtils.lerp(Math.log(cam.r), Math.log(g.r), a));
  cam.theta += (g.th - cam.theta) * a; cam.phi += (g.ph - cam.phi) * a;
  const close = cam.target.distanceTo(g.t) < cam.r * 1e-4 && Math.abs(cam.r / g.r - 1) < 1e-4 && Math.abs(cam.theta - g.th) < 1e-4 && Math.abs(cam.phi - g.ph) < 1e-4;
  if (close && !glide && !pointers.size && !fling) { setCam(g); camGoal = null; } else applyCamera();
}
function orbit(dx, dy) { if (cam.brush) return; /* one finger paints */ if (cam.look === -1) { dx = -dx * 0.62; dy = -dy * 0.62; } /* through someone's eyes the street moves with the finger */ cam.theta -= dx * 0.0075; cam.phi = THREE.MathUtils.clamp(cam.phi - dy * 0.0075, 0.06, Math.PI - 0.06); applyCamera(); }
function pan(dx, dy) {
  const k = unitPerPx(), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  cam.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k); applyCamera();
}
function zoom(f, x = innerWidth/2, y = innerHeight/2) {
  const pro = doc.mode === 'pro';
  const r = THREE.MathUtils.clamp(cam.r * f, (pro ? 0.18 : 1.5) * lensK(), (cam.maxR || 120) * lensK());
  if (pro) {
    // Scale about the point under the cursor, including on an oblique plane.
    const h = hitPlane(activePlane(), x, y);
    const anchor = h?.P && h.P.distanceTo(camera.position) < 5*cam.r
      ? h.P : ray.ray.at(cam.r / Math.max(.1, -ray.ray.direction.dot(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2))), new THREE.Vector3());
    cam.target.lerp(anchor, 1 - r/cam.r);
  }
  cam.r = r; applyCamera();
}

// how far the camera stands back for the current lens, compared with the 35mm default (zoom limits scale with it)
function lensK() { return Math.tan(THREE.MathUtils.degToRad(19)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); }
// animated camera moves
let anim = null;
function stopAnim() { anim = null; stopGoal(); }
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
const RAIL = 66; // px on the left taken by the tool rail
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
  const target = ptFn(pl)((u0 + u1) / 2, (v0 + v1) / 2);
  const r = fitRadius(u1 - u0, v1 - v0) * 0.9;
  const phi = Math.acos(THREE.MathUtils.clamp(N.y, -1, 1)), theta = Math.abs(N.y) > 0.98 ? cam.theta : Math.atan2(N.x, N.z);
  railShift(target, r, theta);
  animateTo({ target, r, theta, phi });
  $('face').classList.add('on'); $('orbit-view').classList.remove('on');
}
function boxOf(planes) {
  const box = new THREE.Box3();
  for (const pl of planes) {
    const f = ptFn(pl); let [u0, u1, v0, v1] = pl.ext;
    // frame the drawing, not the whole sheet, when there is drawing
    let n = 0;
    for (const s of pl.strokes) for (const q of s.p) {
      if (!n++) { u0 = u1 = q[0]; v0 = v1 = q[1]; }
      u0 = Math.min(u0,q[0]); u1 = Math.max(u1,q[0]); v0 = Math.min(v0,q[1]); v1 = Math.max(v1,q[1]);
    }
    if (n <= 4) [u0,u1,v0,v1] = pl.ext;
    const k = isCurved(pl) ? 6 : 1; // a curved page is sampled, its corners alone do not bound it
    for (let i = 0; i <= k; i++) for (let j = 0; j <= k; j++) box.expandByPoint(f(u0 + (u1 - u0) * i / k, v0 + (v1 - v0) * j / k));
  }
  return box;
}
function sphereRadius(box) {
  const s = box.getBoundingSphere(new THREE.Sphere()).radius;
  const vf = THREE.MathUtils.degToRad(camera.fov / 2), hf = Math.atan(Math.tan(vf) * camera.aspect * (innerWidth - RAIL * 2) / innerWidth);
  return Math.max(s / Math.sin(Math.min(vf, hf)) * 0.78, 3 * lensK());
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
  const pl = activePlane();
  if (typeof updateStatus === 'function') { updateStatus(); markQuick(); drawGizmo(); }
  $('swatch').style.background = doc.color; syncRail();
  if (!$('foldbar').hidden) {
    if (!HINGED.has(pl.kind) || $('foldbar').dataset.plane !== String(pl.id)) showFoldbar(false);
    else { $('angle').value = pl.angle; $('angle-out').textContent = Math.round(pl.angle) + '°'; }
  }
  if (typeof syncRefBar === 'function' && $('ref') && !$('ref').hidden) syncRefBar();
}
function showFoldbar(on) {
  const pl = activePlane(), ok = on && HINGED.has(pl.kind); $('foldbar').hidden = !ok;
  $('foldbar').dataset.plane = on ? String(pl.id) : '';
  if (objs.size) styleActive();
  if (ok) {
    $('angle').value = pl.angle; $('angle-out').textContent = Math.round(pl.angle) + '°';
    $('fold-lbl').textContent = pl.kind === 'bend' ? 'Bend' : 'Fold';
    $('bend-toggle').classList.toggle('on', pl.kind === 'bend'); $('bend-toggle').title = pl.kind === 'bend' ? 'Make it a sharp fold' : 'Make it a smooth bend';
  }
}
// a fold can become a smooth bend and back; whatever is drawn on it follows
$('bend-toggle').onclick = () => {
  const pl = activePlane(); if (!HINGED.has(pl.kind)) return;
  if (descendants(pl.id).length) { toast('This page has folds on it — a bend needs to be the last page in the chain'); return; }
  snapshot(); pl.kind = pl.kind === 'bend' ? 'fold' : 'bend'; if (pl.kind === 'bend' && !pl.len) pl.len = Math.max(1, pl.ext[3]);
  rebuildAll(); updateUI(); showFoldbar(true); save(); toast(pl.kind === 'bend' ? 'Smooth bend' : 'Sharp fold');
};
let angleSnapTaken = false;
$('angle').addEventListener('pointerdown', () => { if (!angleSnapTaken) { snapshot(); angleSnapTaken = true; } });
$('angle').addEventListener('input', (e) => {
  const pl = activePlane(); if (!HINGED.has(pl.kind)) return;
  if (!angleSnapTaken) { snapshot(); angleSnapTaken = true; }
  let a = +e.target.value; for (const s of [0, 45, 90, 135, 180]) if (Math.abs(a - s) < 3) a = s;
  pl.angle = a; $('angle-out').textContent = a + '°'; placeAll(); updateUI(); save();
});
$('angle').addEventListener('change', () => { angleSnapTaken = false; });
$('flip').onclick = () => { const pl = activePlane(); if (!HINGED.has(pl.kind)) return; snapshot(); pl.toward *= -1; placeAll(); save(); };
$('fold-done').onclick = () => { showFoldbar(false); setTool('pen'); toast(doc.surfaceLock ? 'Surface locked · Plane tools → Unlock for auto' : 'Draw on the new surface'); };

document.querySelectorAll('.tool').forEach((b) => (b.onclick = () => { if (!b.closest('#brush-pop')) closePops(); setTool(b.dataset.tool, b.dataset.brush); save(); }));
$('undo').onclick = undo; $('redo').onclick = redo;
$('ruler').onclick = () => { doc.ruler = !doc.ruler; $('ruler').classList.toggle('on', !!doc.ruler); if (tool !== 'pen') setTool('pen'); updateStatus(); toast(doc.ruler ? 'Ruler on — every line is straight' : 'Ruler off — hold still at the end of a line to straighten it'); save(); };
$('face').onclick = faceActive; $('orbit-view').onclick = view3D;

// colour pop
PALETTE.forEach((c) => { const b = document.createElement('button'); b.style.background = c; b.title = c; b.onclick = () => { doc.color = c; markSwatch(); updateUI(); save(); }; $('swatches').appendChild(b); });
function markSwatch() { [...$('swatches').children].forEach((b) => b.classList.toggle('cur', b.title === doc.color)); }
$('color-btn').onclick = (e) => { e.stopPropagation(); const p = $('color-pop'); const was = p.hidden; closePops(); p.hidden = !was; markSwatch(); $('size').value = doc.size; $('opacity').value = doc.opacity; };
// v31 · colour wheel: 24 hues round, six tones from dark (inside) to light (outside), a grey disc in the middle
(() => {
  const cv = $('wheel'); if (!cv) return; const g = cv.getContext('2d'), S = cv.width, C = S / 2, R = C - 4, TAU = Math.PI * 2;
  const grd = g.createRadialGradient(C, C, 0, C, C, R * WHEEL.greyR); grd.addColorStop(0, '#fff'); grd.addColorStop(1, '#000');
  g.fillStyle = grd; g.beginPath(); g.arc(C, C, R * WHEEL.greyR, 0, TAU); g.fill();
  const tn = WHEEL.tones.length, dr = (WHEEL.r1 - WHEEL.r0) / tn;
  for (let h = 0; h < WHEEL.hues; h++) for (let t = 0; t < tn; t++) {
    const a0 = h / WHEEL.hues * TAU, a1 = (h + 1) / WHEEL.hues * TAU, r0 = (WHEEL.r0 + t * dr) * R, r1 = (WHEEL.r0 + (t + 1) * dr) * R;
    g.fillStyle = wheelColor((a0 + a1) / 2, WHEEL.r0 + (t + 0.5) * dr); g.beginPath(); g.arc(C, C, r1, a0, a1); g.arc(C, C, r0, a1, a0, true); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.stroke();
  }
  let down = false;
  const pick = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, rr = Math.hypot(x, y) * (C / R), col = wheelColor(Math.atan2(y, x), rr); if (!col) return; doc.color = col; markSwatch(); updateUI(); };
  cv.onpointerdown = (e) => { down = true; cv.setPointerCapture(e.pointerId); pick(e); };
  cv.onpointermove = (e) => { if (down) pick(e); };
  cv.onpointerup = cv.onpointercancel = () => { if (down) { down = false; save(); } };
})();
$('size').oninput = (e) => { doc.size = +e.target.value; syncRail(); save(); };
$('stab').oninput = (e) => { doc.stab = +e.target.value; save(); };
// chain library: image-led list, each style drawn with the real brush geometry
function drawChainPreview(cv, id) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, u = H * 0.2, pts = []; g.clearRect(0, 0, W, H);
  for (let x = u * 1.5; x <= W - u * 1.5; x += 2) pts.push([x, H / 2 + Math.sin(x / W * Math.PI * 2) * H * 0.12, u]);
  const c = new THREE.Color(doc.color || '#2f2b2e').convertLinearToSRGB(), G = chainGeometry(pts, id, u, [c.r, c.g, c.b], 0); if (!G) return;
  for (let i = 0; i < G.idx.length; i += 3) {
    const [a, b, d] = [G.idx[i], G.idx[i + 1], G.idx[i + 2]], k = a * 3;
    g.fillStyle = `rgb(${G.col[k] * 255 | 0},${G.col[k + 1] * 255 | 0},${G.col[k + 2] * 255 | 0})`;
    g.beginPath(); g.moveTo(G.pos[a * 3], H - G.pos[a * 3 + 1]); g.lineTo(G.pos[b * 3], H - G.pos[b * 3 + 1]); g.lineTo(G.pos[d * 3], H - G.pos[d * 3 + 1]); g.closePath(); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; g.stroke();
  }
}
function fillChainLib() {
  const box = $('chain-lib'); box.innerHTML = '';
  for (const ch of CHAINS) {
    const b = document.createElement('button'); b.className = 'chainb' + ((doc.chain || 'balls') === ch.id ? ' on' : ''); b.dataset.chain = ch.id; b.title = ch.name;
    const cv = document.createElement('canvas'); cv.width = 260; cv.height = 46; const sp = document.createElement('span'); sp.textContent = ch.name;
    b.append(sp, cv); drawChainPreview(cv, ch.id);
    b.onclick = () => { doc.chain = ch.id; setTool('pen', 'chain'); fillChainLib(); save(); };
    box.appendChild(b);
  }
}
function fillStampLib() {
  const box = $('stamp-lib'); box.innerHTML = ''; const c = new THREE.Color(doc.color || '#2f2b2e').convertLinearToSRGB(), tint = '#' + c.getHexString();
  const atlas = document.createElement('canvas'); atlas.width = CELL; atlas.height = CELL; const ag = atlas.getContext('2d');
  for (const st of STAMPS) {
    const b = document.createElement('button'); b.className = 'chainb' + ((doc.stamp || 'lace') === st.id ? ' on' : ''); b.title = st.name;
    const cv = document.createElement('canvas'); cv.width = 260; cv.height = 50; const g = cv.getContext('2d'), sp = document.createElement('span'); sp.textContent = st.name;
    ag.clearRect(0, 0, CELL, CELL); drawStamp(ag, st.id); if (!st.color) { ag.globalCompositeOperation = 'source-in'; ag.fillStyle = tint; ag.fillRect(0, 0, CELL, CELL); ag.globalCompositeOperation = 'source-over'; }
    const pts = []; for (let x = 18; x <= 242; x += 2) pts.push([x, 25 + Math.sin(x / 260 * Math.PI * 2) * 5, 26]);
    const cache = {}; const imgFor = (k) => { const sk = STAMPS[k]; if (sk === st && !st.mix) return atlas; if (!cache[k]) { const cv2 = document.createElement('canvas'); cv2.width = cv2.height = CELL; drawStamp(cv2.getContext('2d'), sk.id); cache[k] = cv2; } return cache[k]; };
    for (const q of stampLayout(pts, st.id, 26)) { g.save(); g.translate(q.u, q.v); g.rotate(q.a); g.drawImage(imgFor(q.k), -q.s / 2, -q.s / 2, q.s, q.s); g.restore(); }
    b.append(sp, cv); b.onclick = () => { doc.stamp = st.id; setTool('pen', 'stamp'); fillStampLib(); save(); }; box.appendChild(b);
  }
}
$('glow-amt').oninput = (e) => { doc.glow = +e.target.value; dirty = true; save(); };
$('dof-amt').oninput = (e) => { doc.dof = +e.target.value; dirty = true; save(); };
// light controls: everything painted re-lights at once; ground shadows follow the sun a moment later
function lightChanged() { setSun(); shadeFills(); updatePrimGuides(); clearTimeout(shadowT); shadowT = setTimeout(updateShadows, 120); fillLightCols(); syncLightCard(); dirty = true; save(); }
for (const [id, k] of [['sun-az', 'az'], ['sun-el', 'el'], ['sun-str', 'str']]) $(id).oninput = (e) => { doc.light = { ...lightOf(), [k]: +e.target.value }; lightChanged(); };
function fillLightCols() {
  const L = lightOf(); for (const id of ['light-cols', 'lc-cols']) { const box = $(id); if (!box) continue;
  box.innerHTML = Object.entries(LIGHTS).map(([k, v]) => `<button data-light="${k}" class="${k === L.col ? 'on' : ''}" style="background:linear-gradient(135deg,${v.lit} 0 55%,${v.shade} 55%)">${v.name}</button>`).join('');
  box.querySelectorAll('button').forEach((b) => (b.onclick = () => { doc.light = { ...lightOf(), col: b.dataset.light }; lightChanged(); toast(LIGHTS[b.dataset.light].name + ' light'); })); }
}
// v26 · light card (Pro, from the sun in the quick bar): a dial seen from above with you at the bottom.
// Drag the sun round to turn it, toward the middle to raise it. Strength, ground shadow and toon shading sit beside it.
const LC_R = 46, GRAPHIC_BG = '#4f86d8';
const isGraphic = () => doc.bg === GRAPHIC_BG && !!lightOf().toon;
function syncLightCard() {
  const c = $('light-card'); if (!c || c.hidden || !doc) return; const L = lightOf();
  $('lc-read').textContent = Math.round(L.az) + '° · ' + Math.round(L.el) + '°'; $('lc-str').value = L.str; $('lc-str-v').textContent = L.str;
  $('lc-shadow').setAttribute('aria-checked', String(L.shadow !== false)); $('lc-toon').setAttribute('aria-checked', String(!!L.toon)); $('lc-graphic').classList.toggle('on', isGraphic()); drawLightDial();
}
function drawLightDial() {
  const L = lightOf(), rel = THREE.MathUtils.degToRad(L.az) - cam.theta, rho = (85 - THREE.MathUtils.clamp(L.el, 8, 85)) / 77 * LC_R;
  const x = Math.sin(rel) * rho, y = Math.cos(rel) * rho, f = (v) => v.toFixed(1);
  $('lc-svg').innerHTML = `<circle r="54" class="disc"/><circle r="${LC_R}" class="ring"/><circle r="${f(LC_R * 40 / 77)}" class="ring"/><circle r="2" class="you" />`
    + `<path d="M-5 58l5-6 5 6z" class="you"/><text y="-49">behind</text><line x1="0" y1="0" x2="${f(x)}" y2="${f(y)}" class="ray"/><circle cx="${f(x)}" cy="${f(y)}" r="7" class="sun"/>`;
}
function lightCard(open) {
  const c = $('light-card'); c.hidden = !open;
  if (open) { closePops(); if (!doc.render) { doc.render = true; applyLook(); fillLayerMenu(); toast('Render on — light shows in Render'); } syncLightCard(); }
  syncRail();
}
(() => {
  const dial = $('lc-dial'); let on = false;
  const set = (e) => { const r = dial.getBoundingClientRect(), k = 120 / r.width, x = (e.clientX - r.left - r.width / 2) * k, y = (e.clientY - r.top - r.height / 2) * k;
    const az = (THREE.MathUtils.radToDeg(cam.theta + Math.atan2(x, y)) % 360 + 360) % 360, el = 85 - Math.min(1, Math.hypot(x, y) / LC_R) * 77;
    doc.light = { ...lightOf(), az: Math.round(az), el: Math.round(el) }; lightChanged(); };
  dial.addEventListener('pointerdown', (e) => { e.preventDefault(); dial.setPointerCapture(e.pointerId); on = true; set(e); });
  dial.addEventListener('pointermove', (e) => { if (on) set(e); });
  const up = () => { on = false; }; dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up);
  $('lc-str').oninput = (e) => { doc.light = { ...lightOf(), str: +e.target.value }; lightChanged(); };
  $('lc-shadow').onclick = () => { doc.light = { ...lightOf(), shadow: lightOf().shadow === false }; lightChanged(); updateShadows(); };
  $('lc-toon').onclick = () => { doc.light = { ...lightOf(), toon: !lightOf().toon }; lightChanged(); updateShadows(); toast(lightOf().toon ? 'Toon shading: flat bands of light and shade' : 'Smooth shading'); };
  $('lc-close').onclick = () => lightCard(false);
  // v27 · Graphic look in one tap: saturated blue ground, toon light, crisp tinted shadow (Feather's poster look). Tap again to go back.
  $('lc-graphic').onclick = () => {
    const on = isGraphic();
    if (on) { const w = doc.graphicWas || {}; doc.bg = w.bg || BG_LIGHT[0]; doc.paper = w.paper || 'plain'; doc.light = { ...lightOf(), toon: !!w.toon, str: w.str ?? 70 }; delete doc.graphicWas; }
    else { doc.graphicWas = { bg: doc.bg, paper: doc.paper, toon: !!lightOf().toon, str: lightOf().str }; doc.dark = false; doc.paper = 'plain'; doc.bg = GRAPHIC_BG; doc.render = true; doc.light = { ...lightOf(), toon: true, shadow: true, str: 85, col: 'day' }; }
    applyLook(); lightChanged(); updateShadows(); fillLayerMenu(); toast(on ? 'Graphic look off' : 'Graphic look: blue ground, toon light, crisp shadows');
  };
})();
// v26 · camera lens. Changing lens is a dolly zoom: the view narrows and steps back together, so what you
// look at keeps its size while depth stretches or flattens. Orthographic is a 1° lens from far away: parallel lines stay parallel.
const LENSES = [14, 18, 24, 35, 50, 85, 135, 'ortho'];
const BASE_HALF = THREE.MathUtils.degToRad(19);
const fovOf = (l) => (l === 'ortho' ? 1 : 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(BASE_HALF) * 35 / l)));
const lensName = (l) => (l === 'ortho' ? 'Ortho' : l + 'mm');
const lensNow = () => (doc && doc.mode === 'pro' ? doc.lens || 35 : 35);
let lensAnim = null;
function applyFov(f) {
  const h = cam.r * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); camera.fov = f; cam.r = h / Math.tan(THREE.MathUtils.degToRad(f / 2));
  const k = lensK(); camera.near = 0.05 * Math.min(1, k); camera.far = 500 * Math.max(1, k); camera.updateProjectionMatrix(); applyCamera();
}
function syncLens() { // after loading a drawing or switching mode: the right lens at once, no animation
  const chip = $('lens-chip'); if (chip) chip.textContent = lensName(lensNow());
  if (!lensAnim && Math.abs(camera.fov - fovOf(lensNow())) > 1e-6) applyFov(fovOf(lensNow()));
}
function setLens(l) {
  doc.lens = l; $('lens-chip').textContent = lensName(l); fillLens(); stopAnim(); save(); $('toast').hidden = true;
  const fl = $('lens-flash') || Object.assign(document.createElement('div'), { id: 'lens-flash', className: 'lens-flash' }); fl.textContent = l === 'ortho' ? 'Orthographic' : l + 'mm'; document.body.appendChild(fl); fl.hidden = false; clearTimeout(setLens.t); setLens.t = setTimeout(() => (fl.hidden = true), 1100);
  if (isTest) { applyFov(fovOf(l)); lensDone(); return; }
  const lt = (f) => Math.log(Math.tan(THREE.MathUtils.degToRad(f / 2))); lensAnim = { a: lt(camera.fov), b: lt(fovOf(l)), t0: performance.now() };
}
function stepLens(now) {
  if (!lensAnim) return; const k = Math.min(1, (now - lensAnim.t0) / 480), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  applyFov(2 * THREE.MathUtils.radToDeg(Math.atan(Math.exp(lensAnim.a + (lensAnim.b - lensAnim.a) * e))));
  if (k >= 1) { lensAnim = null; applyFov(fovOf(lensNow())); lensDone(); }
}
function lensDone() { if (doc.render) applyLook(); if (doc.vp) drawVP(); dirty = true; }
function fillLens() {
  const row = $('lens-row'); if (!row) return; const cur = lensNow();
  row.innerHTML = LENSES.map((l) => `<button data-lens="${l}" class="${l === cur ? 'on' : ''}">${l === 'ortho' ? 'Ortho' : l}</button>`).join('');
  row.querySelectorAll('button').forEach((b) => (b.onclick = () => setLens(b.dataset.lens === 'ortho' ? 'ortho' : +b.dataset.lens)));
}
$('lens-chip').onclick = (e) => { e.stopPropagation(); const p = $('lens-pop'), was = p.hidden; closePops(); if (was) { fillLens(); p.hidden = false; } };
$('neon-btn').onclick = () => { doc.neon = !doc.neon; $('neon-btn').classList.toggle('on', doc.neon); rebuildAll(); applyLook(); save(); toast(doc.neon ? 'Neon ink: every line glows in Render' : 'Neon ink off'); };
$('transfer-btn').onclick = () => { doc.transfer = !doc.transfer; $('transfer-btn').classList.toggle('on', !!doc.transfer); toast(doc.transfer ? 'Pressure → opacity on · press lightly for soft, faint lines' : 'Pressure → opacity off'); save(); };
$('guide-op').oninput = (e) => { doc.guideOp = +e.target.value; styleActive(); save(); };
$('opacity').oninput = (e) => { doc.opacity = +e.target.value; syncRail(); save(); };

// layer menu
$('layer-chip').onclick = (e) => { e.stopPropagation(); const m = $('layer-menu'); const was = m.hidden; closePops(); if (was) { fillLayerMenu(); m.hidden = false; } };
function fillLayerMenu() {
  fillGallery();
  const list = $('layer-list'); list.innerHTML = '';
  for (const pl of doc.planes) {
    const b = document.createElement('button'); b.className = pl.id === doc.active ? 'cur' : '';
    b.textContent = planeLabel(pl) + (pl.strokes.length ? "" : " · empty");
    if (pl.kind !== 'root') { const x = document.createElement('span'); x.className = 'del'; x.textContent = '×'; x.title = 'Delete'; x.onclick = (ev) => { ev.stopPropagation(); deletePlane(pl.id); fillLayerMenu(); }; b.appendChild(x); }
    b.onclick = () => { selectPlane(pl.id); closePops(); };
    list.appendChild(b);
  }
  if (HINGED.has(activePlane().kind)) { const b = document.createElement('button'); b.textContent = activePlane().kind === 'bend' ? 'Change bend' : 'Change fold angle'; b.onclick = () => { closePops(); showFoldbar(true); view3D(); }; list.appendChild(b); }
  document.querySelector('[data-act=guides]').textContent = doc.guides ? 'Hide fold lines' : 'Show fold lines';
  document.querySelector('[data-act=render]').classList.toggle('on', !!doc.render);
  document.querySelector('[data-act=vp]').classList.toggle('on', !!doc.vp);
  document.querySelector('[data-act=spin]')?.classList.toggle('on', turntable);
  document.querySelector('[data-act=theme]').classList.toggle('on', !!doc.dark);
  document.querySelector('[data-act=orbit1f]')?.classList.toggle('on', !!doc.orbit1F);
}
function selectPlane(id) { setActive(id); styleActive(); updateUI(); save(); faceActive(); }
function deletePlane(id) {
  if (doc.tpl && planeById(id)?.strokes.some((s) => s.L)) { toast('This wall holds the building up. Paint it or draw on it'); return; }
  snapshot(); const gone = new Set([id, ...descendants(id).map((p) => p.id)]);
  doc.planes = doc.planes.filter((p) => !gone.has(p.id)); if (gone.has(doc.active)) doc.active = doc.planes[0].id;
  rebuildAll(); updateUI(); save();
}
$('layer-menu').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act; if (!act) return;
  if (act === 'guides') { doc.guides = !doc.guides; styleActive(); save(); fillLayerMenu(); }
  if (act === 'png') { closePops(); savePng(); }
  if (act === 'render') { doc.render = !doc.render; applyLook(); save(); fillLayerMenu(); toast(doc.render ? 'Render mode: depth haze and shadows, guides hidden' : 'Render mode off'); }
  if (act === 'vp') { doc.vp = !doc.vp; drawVP(); save(); fillLayerMenu(); }
  if (act === 'film') { closePops(); setFilm(true); }
  if (act === 'spin') { turntable = !turntable; spinT = 0; fillLayerMenu(); if (turntable) { closePops(); toast('Auto-spin on — touch the drawing to stop'); } }
  if (act === 'cafe') {flushDrawing();location.assign('?cafe');}
  if (act === 'lesson') { closePops(); startLesson(); }
  if (act === 'theme') { doc.dark = !doc.dark; if (doc.dark && doc.color === '#2f2b2e') doc.color = '#ffffff'; if (!doc.dark && doc.color === '#ffffff') doc.color = '#2f2b2e'; applyLook(); updateUI(); save(); fillLayerMenu(); }
  if (act === 'bg') { const L = doc.dark ? BG_DARK : BG_LIGHT; doc.bg = L[(L.indexOf(doc.bg) + 1) % L.length]; applyLook(); save(); }
  if (act === 'video') { closePops(); recordTurntable(); }
  if (act === 'sheet') { closePops(); practiceSheet(); }
  if (act === 'obj') { closePops(); exportOBJ(); }
  if (act === 'glb') { closePops(); exportGLB(); }
  if (act === 'ar') { closePops(); startAR(); }
  if (act === 'savefile') { closePops(); download(new Blob([JSON.stringify({ app: 'perspective-sketch-surface', v: 2, doc, ref: refData || null })], { type: 'application/json' }), 'drawing.surface.json'); }
  if (act === 'openfile') { closePops(); $('proj-file').click(); }
  if (act === 'orbit1f') { $('st-orbit').click(); fillLayerMenu(); }
  syncRail();
  if (act === 'clear') { closePops(); if (confirm('Clear the whole drawing?')) { snapshot(); const mode = doc.mode; doc = newDoc(); doc.mode = mode; rebuildAll(); setMode(mode); setTool('pen','pen'); updateUI(); save(); faceActive(); } }
});
function savePng() {
  const id = doc.paper || 'plain';
  cleanRender(() => {
    let url = canvas.toDataURL('image/png');
    if (id !== 'plain') { // the textured paper goes into the picture too, under the drawing
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const g = c.getContext('2d'), tile = new Image();
      tile.src = paperURL(id, doc.bg); const k = canvas.width / innerWidth;
      const pat = g.createPattern(tile, 'repeat'); if (pat && pat.setTransform) pat.setTransform(new DOMMatrix().scale(k, k));
      g.fillStyle = pat || doc.bg; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0); url = c.toDataURL('image/png'); window.__lastPaperPng = url.length;
    }
    const a = document.createElement('a'); a.download = 'surface-sketch.png'; a.href = url; a.click();
  }, id !== 'plain');
}
// film mode + turntable: record a clean video of a drawing with the phone's own screen recorder
let turntable = false, spinT = 0;
function setFilm(on) { document.body.classList.toggle('film', on); $('film-exit').hidden = !on; $('toast').hidden = true; dirty = true; }
$('film-exit').onclick = () => setFilm(false);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('film')) setFilm(false); });
$('stage').addEventListener('pointerdown', () => { if (turntable) { turntable = false; fillLayerMenu(); } });
$('vp-bar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.vpx) { doc.vpOff = { ...(doc.vpOff || {}) }; doc.vpOff[b.dataset.vpx] = !doc.vpOff[b.dataset.vpx]; }
  else doc.vpBold = !doc.vpBold;
  drawVP(); save();
});
function closePops() { $('layer-menu').hidden = true; $('color-pop').hidden = true; document.querySelectorAll('.flyout').forEach((f) => (f.hidden = true)); }
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.sheet,.pop,.flyout,.rail,#layer-chip,#color-btn,#menu-btn,#ld-colour')) closePops(); });
// any control that moves the view itself (dial, joystick, buttons) takes over from a pinch still easing
document.addEventListener('pointerdown', (e) => { if (e.target !== canvas) stopGoal(); }, true);
let toastT = 0;
// v25 · a tip like "Cube guide — draw on it · the joystick…" is shown in full twice, then only its short name
const tipsSeen = (() => { try { return JSON.parse(localStorage.getItem('ps-surface-tips') || '{}'); } catch (e) { return {}; } })();
function toast(msg) {
  const head = String(msg).split(/ — | · /)[0];
  if (head !== msg && head.length >= 4 && head.length <= 20) { const n = tipsSeen[head] = (tipsSeen[head] || 0) + 1; try { localStorage.setItem('ps-surface-tips', JSON.stringify(tipsSeen)); } catch (e) {} if (n > 2) msg = head; }
  const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), msg.length > 40 ? 2600 : 1500);
}
// v25 · brush values always on the rail: colour, size and opacity (drag the number up or down), eyedropper
let picking = false;
function syncRail() {
  const sw = $('rail-swatch'); if (!sw || !doc) return;
  sw.style.background = doc.color; $('rv-size').textContent = doc.size; $('rv-op').textContent = doc.opacity; $('rb-pick').classList.toggle('on', picking);
  const q = $('quick'); if (q) { q.querySelector('[data-q=vp]').classList.toggle('on', !!doc.vp); q.querySelector('[data-q=render]').classList.toggle('on', !!doc.render); q.querySelector('[data-q=theme]').classList.toggle('on', !!doc.dark); q.querySelector('[data-q=light]').classList.toggle('on', !$('light-card').hidden); }
}
function knobTip(el, key) {
  const tip = $('knob-tip'), r = el.getBoundingClientRect(), dot = $('knob-dot');
  if (key === 'size') { const d = Math.round(Math.min(34, 3 + doc.size * 2.6)); dot.style.cssText = `width:${d}px;height:${d}px;background:#fff;opacity:1`; $('knob-val').textContent = 'Size ' + doc.size; }
  else { dot.style.cssText = `width:24px;height:24px;background:${doc.color};opacity:${doc.opacity / 100};box-shadow:0 0 0 1.5px #fff`; $('knob-val').textContent = doc.opacity + '%'; }
  tip.hidden = false; tip.style.left = (r.right + 10) + 'px'; tip.style.top = (r.top + r.height / 2 - tip.offsetHeight / 2) + 'px';
}
function railKnob(id, key, min, max, pxPer) {
  const el = $(id); let st = null;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); st = { y: e.clientY, v: doc[key], moved: 0 }; });
  el.addEventListener('pointermove', (e) => {
    if (!st) return; const dy = st.y - e.clientY; st.moved = Math.max(st.moved, Math.abs(dy)); if (st.moved < 5) return;
    const v = Math.round(THREE.MathUtils.clamp(st.v + dy / pxPer, min, max));
    if (v !== doc[key]) { doc[key] = v; $(key).value = v; syncRail(); }
    knobTip(el, key);
  });
  const end = () => { if (!st) return; const tap = st.moved < 5; st = null; $('knob-tip').hidden = true; if (tap) $('rb-brush').click(); else save(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', (e) => e.stopPropagation());
}
railKnob('rb-size', 'size', 1, 12, 14); railKnob('rb-op', 'opacity', 15, 100, 2.2);
$('rb-color').onclick = (e) => { e.stopPropagation(); $('color-btn').onclick(e); };
$('rb-pick').onclick = (e) => { e.stopPropagation(); closePops(); picking = !picking; syncRail(); toast(picking ? 'Tap a line or paint to take its colour' : 'Eyedropper off'); };
// the eyedropper reads the finished picture, so it takes the colour you see (light and shading included)
canvas.addEventListener('pointerdown', (ev) => { if (!picking) return; ev.stopImmediatePropagation(); ev.preventDefault(); picking = false; pickColour(ev.clientX, ev.clientY); syncRail(); }, true);
function pickColour(x, y) {
  setBatched(false); mapCurved(); renderFrame();
  const k = canvas.width / innerWidth, c = document.createElement('canvas'); c.width = c.height = 7;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(canvas, Math.round(x * k) - 3, Math.round(y * k) - 3, 7, 7, 0, 0, 7, 7);
  const d = g.getImageData(0, 0, 7, 7).data; let best = 0, bs = -1e9;
  for (let i = 0; i < d.length; i += 4) { const j = i / 4, px = j % 7 - 3, py = (j / 7 | 0) - 3, sc = d[i + 3] * 100 - (px * px + py * py); if (sc > bs) { bs = sc; best = i; } }
  if (d[best + 3] < 40) { toast('Nothing to pick there — tap on a line or paint'); return null; }
  const hex = '#' + [d[best], d[best + 1], d[best + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  doc.color = hex; markSwatch(); updateUI(); save(); toast('Colour picked'); return hex;
}
// quick view toggles at the top right run the same switches as the menu
document.querySelectorAll('#quick [data-q]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); if (b.dataset.q === 'light') { lightCard($('light-card').hidden); return; } document.querySelector('[data-act=' + b.dataset.q + ']').click(); syncRail(); }));
// the dial and joystick fade back while you draw, and come back when you touch any control
let calmT = 0;
canvas.addEventListener('pointerdown', () => { clearTimeout(calmT); calmT = setTimeout(() => document.body.classList.add('calm'), 500); });
document.addEventListener('pointerdown', (e) => { if (e.target === canvas) return; clearTimeout(calmT); document.body.classList.remove('calm'); calmT = setTimeout(() => document.body.classList.add('calm'), 5000); }, true);
addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  const k = { p: 'pen', b: 'pen', f: 'fill', e: 'erase', l: 'fold', c: 'card' }[e.key]; if (k && !e.metaKey && !e.ctrlKey) setTool(k);
});


// ---------- curve tool: drag the two ends, then drag to bend ----------
let curveP = null, curveMesh = null;
function curvePts(a, b, through, w) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = through ? [2 * through[0] - m[0], 2 * through[1] - m[1]] : m, out = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1], w]); }
  return out;
}
function drawCurvePreview(a, b, through) {
  const pl = (live && live.pl) || (curveP && curveP.pl), o = objs.get(pl.id); disposeObj(curveMesh);
  const s = { t: 'line', c: doc.color, o: brushO(), p: curvePts(a, b, through, (live && live.w) || (curveP && curveP.w) || brushW({})) };
  if (doc.brush && doc.brush !== 'pen') s.b = doc.brush;
  curveMesh = strokeMesh(s, pl.strokes.length); if (curveMesh) o.strokes.add(curveMesh); dirty = true;
}
function startCurve(pl, ev) {
  const h = hitPlane(pl, ev.clientX, ev.clientY); if (!h || h.grazing) return;
  if (curveP && curveP.pl === pl) { live = { kind: 'curveBend', pl }; curveP.through = [h.u, h.v]; drawCurvePreview(curveP.a, curveP.b, curveP.through); return; }
  clearCurve(); const a = snapEndpoint(pl, [h.u, h.v]);
  live = { kind: 'curveAB', pl, a, b: a.slice(), w: brushW(ev) };
}
function clearCurve() { disposeObj(curveMesh); curveMesh = null; curveP = null; $('curvebar').hidden = true; dirty = true; }
function commitCurve() {
  if (!curveP) return; const c = curveP, s = { t: 'line', c: doc.color, o: brushO(), p: curvePts(c.a, c.b, c.through, c.w).map((q) => q.map((x) => Math.round(x * 1e4) / 1e4)) };
  if (doc.brush && doc.brush !== 'pen') s.b = doc.brush;
  clearCurve(); commitStroke(c.pl, s);
}
$('curve-done').onclick = () => commitCurve();
function commitStroke(pl, s, noMirror) {
  snapshot(); pl.strokes.push(s); for (const q of s.p) extend(pl, q[0], q[1]);
  rebuildStrokes(pl); if (doc.mirror && !noMirror) mirrorStroke(pl, s); save();
}

// ---------- text tool: a simple stroke font, written on the page ----------
const FONT = {
  A: '0,0 2,6 4,0|1,2.6 3,2.6', B: '0,0 0,6 2.8,6 3.6,5.2 3.6,3.8 2.8,3 0,3|2.8,3 3.8,2.2 3.8,.8 3,0 0,0', C: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1', D: '0,0 0,6 2.5,6 4,4.5 4,1.5 2.5,0 0,0',
  E: '4,6 0,6 0,0 4,0|0,3 3,3', F: '4,6 0,6 0,0|0,3 3,3', G: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2.6 2.4,2.6', H: '0,0 0,6|4,0 4,6|0,3 4,3', I: '1,6 3,6|2,6 2,0|1,0 3,0',
  J: '4,6 4,1 3,0 1,0 0,1', K: '0,0 0,6|4,6 0,2.4|1.3,3.4 4,0', L: '0,6 0,0 4,0', M: '0,0 0,6 2,3 4,6 4,0', N: '0,0 0,6 4,0 4,6', O: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0',
  P: '0,0 0,6 3,6 4,5 4,3.8 3,2.8 0,2.8', Q: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0|2.6,1.4 4,0', R: '0,0 0,6 3,6 4,5 4,3.8 3,2.8 0,2.8|2,2.8 4,0',
  S: '4,5 3,6 1,6 0,5 0,4 1,3 3,3 4,2 4,1 3,0 1,0 0,1', T: '0,6 4,6|2,6 2,0', U: '0,6 0,1 1,0 3,0 4,1 4,6', V: '0,6 2,0 4,6', W: '0,6 1,0 2,3.5 3,0 4,6', X: '0,0 4,6|0,6 4,0',
  Y: '0,6 2,3 4,6|2,3 2,0', Z: '0,6 4,6 0,0 4,0', 0: '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0|.5,1 3.5,5', 1: '1,5 2,6 2,0|1,0 3,0', 2: '0,5 1,6 3,6 4,5 4,4 0,0 4,0',
  3: '0,5 1,6 3,6 4,5 4,4 3,3 1.5,3|3,3 4,2 4,1 3,0 1,0 0,1', 4: '3,0 3,6 0,2 4,2', 5: '4,6 0,6 0,3.4 3,3.4 4,2.4 4,1 3,0 0,0', 6: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2.4 3,3.4 0,3.4',
  7: '0,6 4,6 1.5,0', 8: '1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3 1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3', 9: '0,1 1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,3.6 1,2.6 4,2.6',
  '.': '2,0 2,.3', ',': '2,.4 1.6,-.6', '!': '2,6 2,1.6|2,0 2,.3', '?': '0,5 1,6 3,6 4,5 4,4 2,2.6 2,1.6|2,0 2,.3', '-': '1,3 3,3', "'": '2,6 2,4.8', '&': '4,0 1,4.4 1,5.4 2,6 3,5.4 3,4.6 0,2 0,1 1,0 2.4,0 4,2',
};
const ACCENT = { 'É': ['E', '1.6,6.8 2.6,7.8'], 'È': ['E', '1.4,7.8 2.4,6.8'], 'Ê': ['E', '1.2,6.8 2,7.6 2.8,6.8'], 'Á': ['A', '1.6,6.8 2.6,7.8'], 'À': ['A', '1.4,7.8 2.4,6.8'], 'Ó': ['O', '1.6,6.8 2.6,7.8'], 'Ö': ['O', '1.2,7 1.2,7.3|2.8,7 2.8,7.3'], 'Ü': ['U', '1.2,7 1.2,7.3|2.8,7 2.8,7.3'], 'Ä': ['A', '1.2,7 1.2,7.3|2.8,7 2.8,7.3'], 'Ç': ['C', '2,0 2,-.8 1.4,-1.1'], 'Ñ': ['N', '.6,6.9 1.6,7.5 2.4,6.9 3.4,7.5'], 'Í': ['I', '1.6,6.8 2.6,7.8'], 'Ú': ['U', '1.6,6.8 2.6,7.8'] };
function placeText(pl, ev) {
  const h = hitPlane(pl, ev.clientX, ev.clientY); if (!h || h.grazing) return;
  const txt = (window.__textAnswer ?? prompt('Text to write on the page')) || ''; window.__textAnswer = undefined; if (!txt.trim()) return;
  const up = txt.toUpperCase(), H = Math.max(unitPerPx() * 44, doc.size * 0.1), k = H / 6, w = brushW(ev), strokes = []; let x = h.u, skipped = false;
  for (const ch of up) {
    if (ch === ' ') { x += 3.2 * k; continue; }
    const acc = ACCENT[ch], g = acc ? FONT[acc[0]] + '|' + acc[1] : FONT[ch];
    if (!g) { skipped = true; x += 3.2 * k; continue; }
    for (const part of g.split('|')) strokes.push({ t: 'line', c: doc.color, o: brushO(), ...(doc.brush && doc.brush !== 'pen' ? { b: doc.brush } : {}), p: part.trim().split(' ').map((q) => { const [a, b] = q.split(',').map(Number); return [Math.round((x + a * k) * 1e4) / 1e4, Math.round((h.v + b * k) * 1e4) / 1e4, w]; }) });
    x += 5.2 * k;
  }
  snapshot(); for (const s of strokes) { pl.strokes.push(s); for (const q of s.p) extend(pl, q[0], q[1]); }
  rebuildStrokes(pl); save(); if (skipped) toast('Only Latin letters and numbers for now');
}

// ---------- mirror (symmetry across x = 0) ----------
const reflect = (v) => new THREE.Vector3(-v.x, v.y, v.z);
function mirrorStroke(pl, s) {
  if (isCurved(pl)) return;
  const b = fullBasis(pl), O2 = reflect(b.O), N2 = reflect(b.N);
  let tgt = null;
  if (Math.abs(N2.dot(b.N)) > 0.9999 && Math.abs(O2.clone().sub(b.O).dot(b.N)) < 1e-4) tgt = pl;
  else tgt = doc.planes.find((p) => { if (isCurved(p)) return false; const q = fullBasis(p); return Math.abs(q.N.dot(N2)) > 0.9999 && Math.abs(q.O.clone().sub(O2).dot(q.N)) < 1e-3; });
  if (!tgt) {
    if (pl.kind === 'axis' || pl.kind === 'root') {
      const ax = axisOf(pl), A = AX[ax], off = ax === 'x' ? -offOf(pl) : offOf(pl);
      tgt = { id: doc.next++, kind: 'axis', axis: ax, off, O: v3(A.n).multiplyScalar(off).toArray(), U: A.U, V: A.V, ext: pl.ext.slice(), strokes: [] };
    } else tgt = { id: doc.next++, kind: 'card', mirrorOf: pl.id, O: O2.toArray(), U: reflect(b.U).toArray(), V: reflect(b.V).toArray(), ext: pl.ext.slice(), strokes: [] };
    doc.planes.push(tgt); buildPlane(tgt); placeAll();
  }
  const t = fullBasis(tgt); let same = tgt === pl, maxd = 0;
  const p2 = s.p.map((q) => { const P = reflect(toWorld(b, q[0], q[1])).sub(t.O); const r = [P.dot(t.U), P.dot(t.V), q[2]]; maxd = Math.max(maxd, Math.hypot(r[0] - q[0], r[1] - q[1])); return r.map((x) => Math.round(x * 1e4) / 1e4); });
  if (same && maxd < 1e-3) return; // drawn on the mirror plane itself
  const s2 = { ...s, p: p2 }; tgt.strokes.push(s2); for (const q of p2) extend(tgt, q[0], q[1]);
  rebuildStrokes(tgt); styleActive();
}
let mirrorObj = null;
function updateMirrorPlane() {
  if (mirrorObj) { scene.remove(mirrorObj); mirrorObj.traverse((c) => { c.geometry?.dispose(); c.material?.dispose(); }); mirrorObj = null; }
  if (!doc.mirror) return;
  const box = boxOf(doc.planes); const sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const h = Math.max(sz.y, 4) * 1.2, d = Math.max(sz.z, 4) * 1.2;
  mirrorObj = new THREE.Group();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(d, h), new THREE.MeshBasicMaterial({ color: 0xd64b3c, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(d, h)), new THREE.LineDashedMaterial({ color: 0xd64b3c, dashSize: 0.15, gapSize: 0.1, transparent: true, opacity: 0.6 }));
  e.computeLineDistances(); mirrorObj.add(m, e); mirrorObj.rotation.y = Math.PI / 2; mirrorObj.position.set(0, c.y, c.z); m.renderOrder = 0.4;
  scene.add(mirrorObj); dirty = true;
}

// ---------- lasso select + transform ----------
let sel = null, lassoLine = null;
function drawLasso() {
  clearLasso(); const L = live, o = objs.get(L.pl.id); if (L.pts.length < 2) return;
  const g = new THREE.BufferGeometry().setFromPoints(L.pts.map((q) => new THREE.Vector3(q[0], q[1], 0.01)));
  lassoLine = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xd9773f, dashSize: 0.08, gapSize: 0.06 })); lassoLine.computeLineDistances(); lassoLine.renderOrder = 5;
  o.group.add(lassoLine); dirty = true;
}
function clearLasso() { if (lassoLine) { lassoLine.parent?.remove(lassoLine); lassoLine.geometry.dispose(); lassoLine = null; dirty = true; } }
function selectInLasso(pl, poly) {
  if (poly.length < 3) { clearSel(); return; }
  const idx = [];
  pl.strokes.forEach((s, i) => { if (s.L) return; let n = 0; for (const q of s.p) if (pointInPoly(q[0], q[1], poly)) n++; if (n >= s.p.length * 0.5) idx.push(i); });
  { const G = new Set(idx.map((i) => pl.strokes[i].g).filter(Boolean)); if (G.size) pl.strokes.forEach((s, i) => { if (s.g && G.has(s.g) && !idx.includes(i)) idx.push(i); }); idx.sort((a, b) => a - b); } // a window goes as a whole
  if (!idx.length) { toast('Nothing inside — draw around the lines'); clearSel(); return; }
  sel = { pl, idx }; showSel();
}
function selBox() { let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const i of sel.idx) for (const q of sel.pl.strokes[i].p) { u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); } return [u0, u1, v0, v1]; }
function inSelBox(h) { const [u0, u1, v0, v1] = selBox(), m = unitPerPx() * 14; return h.u > u0 - m && h.u < u1 + m && h.v > v0 - m && h.v < v1 + m; }
let selBoxObj = null;
function showSel() {
  if (selBoxObj) { selBoxObj.parent?.remove(selBoxObj); selBoxObj.geometry.dispose(); selBoxObj = null; }
  $('selbar').hidden = !sel; if (!sel) { dirty = true; return; }
  const [u0, u1, v0, v1] = selBox(), m = 0.08, o = objs.get(sel.pl.id);
  const g = new THREE.BufferGeometry().setFromPoints([[u0 - m, v0 - m], [u1 + m, v0 - m], [u1 + m, v1 + m], [u0 - m, v1 + m], [u0 - m, v0 - m]].map(([a, b]) => new THREE.Vector3(a, b, 0.01)));
  selBoxObj = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xd9773f, dashSize: 0.1, gapSize: 0.07 })); selBoxObj.computeLineDistances(); selBoxObj.renderOrder = 5;
  o?.group.add(selBoxObj); dirty = true;
}
function clearSel() { sel = null; showSel(); }
function moveSel(h) { const d = [h.u - live.last[0], h.v - live.last[1]]; live.last = [h.u, h.v]; xformSel((q) => [q[0] + d[0], q[1] + d[1]]); }
function xformSel(fn) {
  if (doc.tpl) for (const i of sel.idx) if (sel.pl.strokes[i].g) sel.pl.strokes[i].m = 1; // moved by the artist
  for (const i of sel.idx) sel.pl.strokes[i].p = sel.pl.strokes[i].p.map((q) => { const r = fn(q); return [Math.round(r[0] * 1e4) / 1e4, Math.round(r[1] * 1e4) / 1e4, q[2]]; });
  for (const i of sel.idx) for (const q of sel.pl.strokes[i].p) extend(sel.pl, q[0], q[1]);
  rebuildStrokes(sel.pl); showSel(); save();
}
function selCentre() { const [u0, u1, v0, v1] = selBox(); return [(u0 + u1) / 2, (v0 + v1) / 2]; }
function selOp(op) {
  if (!sel) return; snapshot(); const [cx, cy] = selCentre();
  const fresh = new Map(), own = (s) => { if (s.g) { if (!fresh.has(s.g)) fresh.set(s.g, newPart()); s = { ...s, g: fresh.get(s.g) }; } return s; }; // a copy is a part of its own
  if (op === 'bigger' || op === 'smaller') { const k = op === 'bigger' ? 1.15 : 1 / 1.15; xformSel((q) => [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]); }
  if (op === 'rotate') { const a = Math.PI / 12, c = Math.cos(a), s2 = Math.sin(a); xformSel((q) => [cx + (q[0] - cx) * c - (q[1] - cy) * s2, cy + (q[0] - cx) * s2 + (q[1] - cy) * c]); }
  if (op === 'flip') xformSel((q) => [2 * cx - q[0], q[1]]);
  if (op === 'repeat-r' || op === 'repeat-u') {
    const [u0, u1, v0, v1] = selBox(), d = op === 'repeat-r' ? [sel.rep?.[0] || (u1 - u0) * 1.3, 0] : [0, sel.rep?.[1] || (v1 - v0) * 1.3];
    const n = sel.pl.strokes.length; sel.idx.forEach((i) => sel.pl.strokes.push({ ...own(sel.pl.strokes[i]), p: sel.pl.strokes[i].p.map((q) => [Math.round((q[0] + d[0]) * 1e4) / 1e4, Math.round((q[1] + d[1]) * 1e4) / 1e4, q[2]]) }));
    for (let i = n; i < sel.pl.strokes.length; i++) for (const q of sel.pl.strokes[i].p) extend(sel.pl, q[0], q[1]);
    sel.idx = sel.idx.map((_, k) => n + k); sel.rep = [d[0] || sel.rep?.[0], d[1] || sel.rep?.[1]]; rebuildStrokes(sel.pl); showSel(); save();
  }
  if (op === 'copy') { const n = sel.pl.strokes.length; const d = unitPerPx() * 30; sel.idx.forEach((i) => sel.pl.strokes.push({ ...own(sel.pl.strokes[i]), p: sel.pl.strokes[i].p.map((q) => [q[0] + d, q[1] - d, q[2]]) })); sel.idx = sel.idx.map((_, k) => n + k); rebuildStrokes(sel.pl); showSel(); save(); }
  if (op === 'delete') { const set = new Set(sel.idx); sel.pl.strokes = sel.pl.strokes.filter((_, i) => !set.has(i)); rebuildStrokes(sel.pl); clearSel(); save(); }
}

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
    e.stopPropagation(); e.preventDefault(); $('gizmo').setPointerCapture(e.pointerId); closePops();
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
  const end = () => {
    if (gd && !gd.moved) {
      const pl=activePlane(), last=pl.strokes.at(-1)?.p?.at(-1);
      const attach = doc.mode==='pro' && last && axisOf(pl)!==gd.k;
      const offset = attach ? toWorld(basisOf(pl),last[0],last[1]).dot(v3(AX[gd.k].n)) : gd.start;
      const next=setGuide(gd.k,axisOf(pl)===gd.k ? offOf(pl) : offset);
      if (doc.mode==='pro' && next!==pl && attach) {
        doc.surfaceLock=true; updateUI(); save();
        if(Math.abs(fullBasis(next).N.dot(camera.getWorldDirection(new THREE.Vector3())))<.3) showBoth(pl,next);
      }
      showPlaneTag();
    }
    gd=null;
  };
  $('gizmo').addEventListener('pointerup', end); $('gizmo').addEventListener('pointercancel', () => (gd = null));
}
function showPlaneTag() { const pl = activePlane(); if (pl.kind === 'axis' || pl.kind === 'root') toast(`${planeLabel(pl)} · ${AX[axisOf(pl)].name} plane at ${offOf(pl).toFixed(2)}`); }
// anchor tool: tap near any drawn line, the drawing plane moves through that point
function anchorAt(cx, cy) {
  let best = null, bd = 26; const cur = activePlane(), k0 = axisOf(cur);
  for (const pl of doc.planes) {
    const f = ptFn(pl), pen = pl.id === cur.id ? 14 : 0; // prefer points that actually move the plane
    for (const s of pl.strokes) for (let i = 0; i < s.p.length; i += Math.max(1, (s.p.length / 40) | 0)) {
      const P = f(s.p[i][0], s.p[i][1]), q = P.clone().project(camera);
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
  $('dial').addEventListener('pointerdown', (e) => { if (e.target.closest('#orbit-view,#dial-flat,[data-ax]')) return; e.preventDefault(); $('dial').setPointerCapture(e.pointerId); dd = { x: e.clientX, y: e.clientY }; stopAnim(); closePops(); });
  $('dial').addEventListener('pointermove', (e) => { if (!dd) return; orbit((e.clientX - dd.x) * 1.6, (e.clientY - dd.y) * 1.6); dd = { x: e.clientX, y: e.clientY }; $('face').classList.remove('on'); });
  const up = () => (dd = null); $('dial').addEventListener('pointerup', up); $('dial').addEventListener('pointercancel', up);
}
// quick colours / sizes / status bar
const QUICK = ['#2f2b2e', '#c0392b', '#2f6f8f', '#ffffff', '#e8862f'], SIZES = [2, 4, 8];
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
  const locked = doc.mode === 'pro' && !!doc.surfaceLock;
  $('layer-name').textContent = planeLabel(activePlane());
  $('unlock-now').hidden = !locked;
  $('guide-quick').classList.toggle('on', tool === 'fold');
  $('guide-quick').setAttribute('aria-pressed', String(tool === 'fold'));
  $('lock-plane').classList.toggle('on', locked);
  $('lock-plane').setAttribute('aria-pressed', String(locked));
  $('lock-plane').querySelector('span').textContent = locked ? 'Unlock' : 'Lock';
  $('st-plane').textContent = planeLabel(activePlane()) + (locked ? ' · Locked' : '');
  const ax = axisOf(activePlane()); $('plane-dot').style.background = ax ? AX[ax].col : '#8a8178';
  $('mirror-pill').hidden = !doc.mirror;
  document.querySelectorAll('[data-learn-axis]').forEach((b) => b.classList.toggle('on', b.dataset.learnAxis === ax));
  $('ld-pencil').classList.toggle('on', tool === 'pen' && !doc.ruler); $('ld-straight').classList.toggle('on', tool === 'pen' && !!doc.ruler); $('ld-erase').classList.toggle('on', tool === 'erase');
  $('ld-swatch').style.background = doc.color;
  $('rb-brush').classList.toggle('on', tool === 'pen' && !doc.ruler && !doc.circleMode);
  $('rb-shape').classList.toggle('on', ['curve', 'fill', 'stripes', 'text'].includes(tool) || (tool === 'pen' && (!!doc.ruler || !!doc.circleMode)));
  $('rb-plane').classList.toggle('on', ['anchor', 'fold', 'bend', 'loft', 'card', 'spin'].includes(tool));
}
$('st-brush').onclick = () => { const order = ['pen', 'pencil', 'marker'], b = order[(order.indexOf(doc.brush || 'pen') + 1) % 3]; setTool('pen', b); save(); };
$('st-orbit').onclick = () => { doc.orbit1F = !doc.orbit1F; updateStatus(); save(); toast(doc.orbit1F ? 'One finger turns the view · draw with a pen or the mouse' : (doc.mode === 'pro' ? 'One finger draws · two fingers move and zoom · three fingers turn' : 'One finger draws · two fingers turn the view')); };
$('st-plane').onclick = (e) => { e.stopPropagation(); $('layer-chip').click(); };
$('grid-btn').onclick = () => { if (doc.mode === 'pro') doc.proGrid = !doc.proGrid; else doc.grid = doc.grid === false; $('grid-btn').classList.toggle('on', gridOn()); styleActive(); dirty = true; save(); };

// ---------- look: render mode, dark mode, paper colour ----------
const BG_LIGHT = ['#f6f1e7', '#ffffff', '#e9eef2', '#f4e6cf', '#dcc6a0', '#e2cea6', '#f7f4ec', '#eeebe4', '#4f86d8'], BG_DARK = ['#14161d', '#10141c', '#24201c'];
let shadowObj = null, shadowT = 0;
function applyLook() {
  document.body.classList.toggle('dark', !!doc.dark);
  const L = doc.dark ? BG_DARK : BG_LIGHT; if (!L.includes(doc.bg)) doc.bg = L[0];
  renderer.setClearColor(doc.bg, 0); document.body.style.backgroundColor = doc.bg; applyPaper();
  for (const o of objs.values()) o.paper.material.color.set(doc.dark ? 0x2b2830 : 0xfffdf8);
  const box = boxOf(doc.planes), r = Math.max(box.getSize(new THREE.Vector3()).length(), 6);
  scene.fog = doc.render ? new THREE.Fog(doc.bg, cam.r * 0.9, cam.r + r * 3.2) : null;
  for (const o of objs.values()) o.group.traverse((c) => { if (c.material && !c.material.isShaderMaterial) { c.material.fog = !!doc.render; c.material.needsUpdate = true; } });
  if (doc.render) { doc.guidesWas ??= doc.guides; } updateShadows(); styleActive();
  document.body.classList.toggle('rendering', !!doc.render);
  if ($('glow-amt')) { $('glow-amt').value = doc.glow ?? 60; $('dof-amt').value = doc.dof ?? 0; $('neon-btn').classList.toggle('on', !!doc.neon); }
  if ($('sun-az')) { const L = lightOf(); $('sun-az').value = L.az; $('sun-el').value = L.el; $('sun-str').value = L.str; fillLightCols(); }
  syncLens(); syncLightCard();
}
// v23: textured paper behind the drawing (kraft, watercolour, charcoal); the drawing itself stays sharp on top
const paperCache = new Map();
function paperURL(id, bg) {
  const key = id + bg; if (paperCache.has(key)) return paperCache.get(key);
  const c = document.createElement('canvas'), n = 256; c.width = c.height = n; const hx = new THREE.Color(bg).getHexString(); // sRGB, as on screen
  drawPaper(c.getContext('2d'), id, n, [0, 2, 4].map((k) => parseInt(hx.slice(k, k + 2), 16))); const url = c.toDataURL('image/png'); paperCache.set(key, url); return url;
}
function applyPaper() {
  const id = doc.paper || 'plain', b = document.body;
  if (id === 'plain') { b.style.backgroundImage = doc.bg === '#4f86d8' ? 'none' : ''; b.style.backgroundSize = ''; }
  else { b.style.backgroundImage = `url(${paperURL(id, doc.bg)})`; b.style.backgroundSize = '256px 256px'; }
  document.querySelectorAll('[data-paper]').forEach((x) => x.classList.toggle('on', x.dataset.paper === id));
}
const PAPER_TONE = { kraft: '#e2cea6', water: '#f7f4ec', grain: '#eeebe4' };
document.querySelectorAll('[data-paper]').forEach((x) => x.addEventListener('click', () => {
  doc.paper = x.dataset.paper; if (!doc.dark && PAPER_TONE[doc.paper]) doc.bg = PAPER_TONE[doc.paper]; else if (!doc.dark && doc.paper === 'plain') doc.bg = BG_LIGHT[0];
  applyLook(); save(); toast((PAPERS.find((p) => p.id === doc.paper) || {}).name + ' paper');
}));
// soft ground shadow: every stroke flattened onto the lowest point, offset by a sun direction
function updateShadows() {
  if (shadowObj) { scene.remove(shadowObj); shadowObj.traverse((c) => { c.geometry?.dispose(); c.material?.dispose(); }); shadowObj = null; }
  if (!doc.render || lightOf().shadow === false) { dirty = true; return; }
  setSun(); const Lg = lightOf(), sx = SUN.x / Math.max(0.15, SUN.y), sz = SUN.z / Math.max(0.15, SUN.y);
  const inked = doc.planes.filter((p) => p.strokes.length), box = boxOf(inked.length ? inked : doc.planes), gy = box.min.y - 0.01, mat = new THREE.MeshBasicMaterial({ color: doc.dark || Lg.col === 'night' ? 0x000000 : 0x5a4a3a, transparent: true, opacity: (doc.dark ? 0.35 : 0.16) * (0.25 + 0.75 * Lg.str / 100), side: THREE.DoubleSide, depthWrite: false });
  if (Lg.toon && !doc.dark) { mat.color.set(doc.bg).multiply(new THREE.Color((LIGHTS[Lg.col] || LIGHTS.day).shade)).multiplyScalar(0.62); mat.opacity = 0.5 * (0.3 + 0.7 * Lg.str / 100); } // toon: a crisp shadow tinted by the ground colour
  shadowObj = new THREE.Group();
  for (const pl of doc.planes) {
    const o = objs.get(pl.id); if (!o) continue;
    const ms = []; o.strokes.traverse((c) => c.isMesh && ms.push(c));
    for (const m of ms) {
      const g = m.geometry.clone(); g.applyMatrix4(o.group.matrix); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const h = p.getY(i) - gy; p.setXYZ(i, p.getX(i) - h * sx, gy, p.getZ(i) - h * sz); }
      const sm = new THREE.Mesh(g, mat); sm.renderOrder = -1; shadowObj.add(sm);
    }
  }
  scene.add(shadowObj); dirty = true;
}
function cleanRender(fn, seeThrough = false) {
  setBatched(false);
  const ca = renderer.getClearAlpha(); if (ca < 1 && !seeThrough) renderer.setClearColor(renderer.getClearColor(new THREE.Color()), 1);
  const keep = doc.active, g = doc.grid; doc.active = -1; styleActive();
  for (const o of objs.values()) { if (o.photo) o.photo.visible = false; o.border.visible = false; }
  if (mirrorObj) mirrorObj.visible = false;
  mapCurved(); renderFrame(); fn(); renderer.setClearColor(renderer.getClearColor(new THREE.Color()), ca);
  for (const o of objs.values()) if (o.photo) o.photo.visible = true;
  doc.active = keep; doc.grid = g; styleActive();
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

// ---------- live vanishing points ----------
function vpOf(d) {
  const f = new THREE.Vector3(); camera.getWorldDirection(f);
  let dir = d.clone(); if (dir.dot(f) < 0) dir.negate(); if (dir.dot(f) < 0.03) return null;
  const p = camera.position.clone().addScaledVector(dir, 1e5).project(camera);
  return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, dir };
}
function drawVP() {
  const L = $('vp-layer'), bar = $('vp-bar'); if (!doc || !doc.vp) { L.setAttribute('hidden', ''); if (bar) bar.hidden = true; return; }
  const off = doc.vpOff || {}; L.classList.toggle('bold', !!doc.vpBold);
  if (bar) { bar.hidden = cafeMode || cityMode; bar.querySelectorAll('[data-vpx]').forEach((b) => b.classList.toggle('off', !!off[b.dataset.vpx])); bar.querySelector('[data-vpbold]').classList.toggle('on', !!doc.vpBold); }
  L.removeAttribute('hidden'); L.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
  const out = [], f = new THREE.Vector3(); camera.getWorldDirection(f);
  // horizon = where all horizontal directions vanish
  const hf = new THREE.Vector3(f.x, 0, f.z); let hz = null;
  if (hf.lengthSq() > 1e-4) {
    hf.normalize(); const a = vpOf(hf), b = vpOf(hf.clone().applyAxisAngle(UP, 0.5));
    if (a && b) { const dx = b.x - a.x, dy = b.y - a.y, k = 4000 / Math.hypot(dx, dy); hz = a;
      out.push(`<line x1="${a.x - dx * k}" y1="${a.y - dy * k}" x2="${a.x + dx * k}" y2="${a.y + dy * k}" stroke="#d9773f" stroke-width="1.5"/>`);
      out.push(`<text x="12" y="${Math.min(Math.max(a.y + (12 - a.x) * dy / dx - 6, 70), innerHeight - 10)}" fill="#d9773f" font-size="11" font-weight="700" font-family="system-ui">HORIZON · EYE LEVEL</text>`); }
  }
  const axes = [['x', '#d64b3c'], ['z', '#3d6fd1'], ['y', '#4f9a5b']], vps = {};
  for (const [k, c] of axes) { if (off[k]) continue; const v = vpOf(v3(AX[k].n)); if (v && Math.abs(v.x) < innerWidth * 6 && Math.abs(v.y) < innerHeight * 6) vps[k] = { ...v, c }; }
  // rays: every line that runs along an axis is extended to its vanishing point
  let n = 0;
  for (const pl of doc.planes) { const f = ptFn(pl); for (const s of pl.strokes) {
    if (s.t !== 'line' || n > 90) continue; const A = f(s.p[0][0], s.p[0][1]), B = f(s.p.at(-1)[0], s.p.at(-1)[1]), d = B.clone().sub(A);
    if (d.length() < 0.2) continue; d.normalize();
    for (const k of Object.keys(vps)) if (Math.abs(d.dot(v3(AX[k].n))) > 0.995) {
      const v = vps[k], pa = A.clone().project(camera), pb = B.clone().project(camera);
      for (const p of [pa, pb]) { const x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight; out.push(`<line x1="${x}" y1="${y}" x2="${v.x}" y2="${v.y}" stroke="${v.c}" stroke-width="0.8" stroke-dasharray="4 4" opacity="${k === 'y' ? 0.3 : 0.55}"/>`); n++; }
    }
  } }
  for (const k of Object.keys(vps)) {
    const v = vps[k], inside = v.x > -20 && v.y > -20 && v.x < innerWidth + 20 && v.y < innerHeight + 20;
    if (inside) { out.push(`<circle cx="${v.x}" cy="${v.y}" r="7" fill="${v.c}" stroke="#fff" stroke-width="2"/><text x="${v.x + 10}" y="${v.y - 9}" fill="${v.c}" font-size="11" font-weight="700" font-family="system-ui">VP ${k.toUpperCase()}</text>`); continue; }
    // off screen: a marker on the edge pointing to it
    const cx = innerWidth / 2, cy = innerHeight / 2, dx = v.x - cx, dy = v.y - cy, t = Math.min((innerWidth / 2 - 22) / Math.abs(dx || 1e-6), (innerHeight / 2 - 22) / Math.abs(dy || 1e-6));
    const ex = cx + dx * t, ey = cy + dy * t, a = Math.atan2(dy, dx) * 180 / Math.PI, tx = Math.min(Math.max(ex - 20, 6), innerWidth - 60);
    out.push(`<g transform="translate(${ex} ${ey}) rotate(${a})"><circle r="9" fill="${v.c}" opacity=".9"/><path d="M-3 -4L4 0L-3 4" fill="none" stroke="#fff" stroke-width="2"/></g><text x="${tx}" y="${ey + (ey < cy ? 24 : -14)}" fill="${v.c}" font-size="10" font-weight="700" font-family="system-ui">VP ${k.toUpperCase()} →</text>`);
  }
  L.innerHTML = out.join('');
}

// ---------- turntable video ----------
async function recordTurntable() {
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined') { toast('This browser cannot record video'); return; }
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const keep = { active: doc.active, vp: doc.vp, theta: cam.theta, phi: cam.phi, r: cam.r, t: cam.target.clone() };
  doc.active = -1; doc.vp = false; drawVP(); styleActive(); for (const o of objs.values()) { o.border.visible = false; if (o.photo) o.photo.visible = false; } if (mirrorObj) mirrorObj.visible = false;
  const inked = doc.planes.filter((p) => p.strokes.length); // frame what is drawn, not empty pages
  const box = boxOf(inked.length ? inked : doc.planes); cam.target.copy(box.getCenter(new THREE.Vector3())); cam.r = sphereRadius(box) * 0.95; cam.phi = 1.2; applyCamera();
  // the video is drawn on a 2D canvas: textured paper first, then the 3D drawing over it
  const paperId = doc.paper || 'plain', comp = document.createElement('canvas'); comp.width = canvas.width; comp.height = canvas.height; const g2 = comp.getContext('2d');
  let pat = null;
  if (paperId !== 'plain') { const tile = new Image(); tile.src = paperURL(paperId, doc.bg); await tile.decode().catch(() => {}); pat = g2.createPattern(tile, 'repeat'); if (pat && pat.setTransform) { const k = canvas.width / innerWidth; pat.setTransform(new DOMMatrix().scale(k, k)); } }
  renderer.setClearColor(doc.bg, pat ? 0 : 1);
  const paint = () => { g2.globalCompositeOperation = 'copy'; g2.fillStyle = pat || doc.bg; g2.fillRect(0, 0, comp.width, comp.height); g2.globalCompositeOperation = 'source-over'; g2.drawImage(canvas, 0, 0); };
  // in Render the sun travels a third of the way round during the spin, so light and shadows move on the shapes
  const L0 = doc.light ? { ...doc.light } : null, sweep = !!doc.render; let fr = 0;
  mapCurved(); renderFrame(); paint(); // the first frame is ready before recording starts
  const stream = comp.captureStream(30), rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 6e6 } : undefined), chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  $('rec').hidden = false; rec.start(200);
  const T = isTest ? 1200 : 6000, t0 = performance.now(), th0 = cam.theta;
  await new Promise((res) => { const step = (now) => { const k = Math.min(1, (now - t0) / T); cam.theta = th0 + k * Math.PI * 2; if (sweep) { doc.light = { ...lightOf(), az: (L0 ? L0.az : 65) + k * 120 }; shadeFills(); if (fr++ % 5 === 0) updateShadows(); } applyCamera(); mapCurved(); renderFrame(); paint(); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  paint(); await new Promise((r) => setTimeout(r, 250)); // let the recorder take the last frames
  rec.stop(); await done; $('rec').hidden = true; renderer.setClearColor(doc.bg, 0);
  if (sweep) { if (L0) doc.light = L0; else delete doc.light; shadeFills(); updateShadows(); }
  const blob = new Blob(chunks, { type: type || 'video/webm' }); window.__lastVideo = blob.size;
  download(blob, 'surface-turntable.' + (type.includes('mp4') ? 'mp4' : 'webm'));
  doc.active = keep.active; doc.vp = keep.vp; cam.theta = keep.theta; cam.phi = keep.phi; cam.r = keep.r; cam.target.copy(keep.t); applyCamera(); styleActive(); drawVP();
  toast('Video saved');
}

// ---------- 2D practice sheet ----------
function practiceSheet() {
  let img = null; renderer.setClearColor('#ffffff', 1); const fogKeep = scene.fog; scene.fog = null; if (shadowObj) shadowObj.visible = false;
  cleanRender(() => { img = canvas.toDataURL('image/png'); });
  renderer.setClearColor(doc.bg, 0); scene.fog = fogKeep; if (shadowObj) shadowObj.visible = true; dirty = true;
  // crop to the drawing (+ the vanishing points if they are near)
  const bx = boxOf(doc.planes); let x0s = 1e9, x1s = -1e9, y0s = 1e9, y1s = -1e9;
  for (const pl of doc.planes) { const f = ptFn(pl); for (const st of pl.strokes) for (const q of st.p) { const p = f(q[0], q[1]).project(camera); const X = (p.x + 1) / 2 * innerWidth, Y = (1 - p.y) / 2 * innerHeight; x0s = Math.min(x0s, X); x1s = Math.max(x1s, X); y0s = Math.min(y0s, Y); y1s = Math.max(y1s, Y); } }
  if (x0s > x1s) { x0s = 0; x1s = innerWidth; y0s = 0; y1s = innerHeight; }
  // keep the horizon and nearby vanishing points on the sheet
  { const f = new THREE.Vector3(); camera.getWorldDirection(f); const hf = new THREE.Vector3(f.x, 0, f.z); if (hf.lengthSq() > 1e-4) { const a = vpOf(hf.normalize()), hgt = Math.max(y1s - y0s, 60); if (a && a.y > y0s - hgt * 0.9 && a.y < y1s + hgt * 0.9) { y0s = Math.min(y0s, a.y - 10); y1s = Math.max(y1s, a.y + 10); } }
  }
  const pad = 40; let crop = { x: x0s - pad, y: y0s - pad }; crop.w = x1s + pad - crop.x; crop.h = y1s + pad - crop.y;
  const W = 1240, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2f2b2e'; g.font = '700 34px system-ui'; g.fillText('Perspective Sketch · practice sheet', 70, 90);
  g.font = '22px system-ui'; g.fillStyle = '#6b625b'; g.fillText('1. Trace over the light drawing.   2. Draw it again below, using only the horizon and vanishing points.', 70, 130);
  const im = new Image();
  im.onload = () => {
    const sx = im.width / innerWidth, boxW = W - 140, boxH = (H - 260) / 2 - 20, k = Math.min(boxW / crop.w, boxH / crop.h) * 0.92, w = crop.w * k, h = crop.h * k, x0 = 70 + (boxW - w) / 2;
    const panels = [170, 170 + boxH + 40], top = (boxH - h) / 2;
    g.save(); g.beginPath(); g.rect(70, panels[0], boxW, boxH); g.clip(); g.globalAlpha = 0.45; g.filter = 'grayscale(1)'; g.drawImage(im, 0, 0, im.width, im.height, x0 - crop.x * k, panels[0] + top - crop.y * k, innerWidth * k, innerHeight * k); g.restore();
    // horizon + VPs on both panels, from the live view
    const f = new THREE.Vector3(); camera.getWorldDirection(f); const hf = new THREE.Vector3(f.x, 0, f.z).normalize();
    const a = vpOf(hf), b = vpOf(hf.clone().applyAxisAngle(UP, 0.5)), vps = ['x', 'z', 'y'].map((q) => [q, vpOf(v3(AX[q].n))]).filter((e) => e[1]);
    for (const py of panels) {
      g.strokeStyle = '#e4dccf'; g.lineWidth = 2; g.strokeRect(70, py, boxW, boxH);
      g.save(); g.beginPath(); g.rect(70, py, boxW, boxH); g.clip();
      const X = (x) => x0 + (x - crop.x) * k, Y = (y) => py + top + (y - crop.y) * k;
      if (a && b) { const dx = b.x - a.x, dy = b.y - a.y, kk = 5000 / Math.hypot(dx, dy); g.strokeStyle = '#d9773f'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(a.x - dx * kk), Y(a.y - dy * kk)); g.lineTo(X(a.x + dx * kk), Y(a.y + dy * kk)); g.stroke(); }
      g.restore();
      if (a) { const hy = Y(a.y); if (hy < py || hy > py + boxH) { g.fillStyle = '#d9773f'; g.font = '700 19px system-ui'; g.fillText(hy < py ? '↑ Horizon (eye level) is above this frame' : '↓ Horizon (eye level) is below this frame', 70 + boxW / 2 - 190, hy < py ? py + 30 : py + boxH - 16); } }
      for (const [q, v] of vps) {
        const col = q === 'x' ? '#d64b3c' : q === 'z' ? '#3d6fd1' : '#4f9a5b', px = X(v.x), pyy = Y(v.y); g.fillStyle = col; g.font = '700 20px system-ui';
        if (px > 70 && px < 70 + boxW && pyy > py && pyy < py + boxH) { g.beginPath(); g.arc(px, pyy, 9, 0, 7); g.fill(); g.fillText('VP ' + q.toUpperCase(), px + 14, pyy - 10); continue; }
        // off the panel: arrow on the panel edge, pointing at it
        const cx = 70 + boxW / 2, cy = py + boxH / 2, dx = px - cx, dy = pyy - cy, t = Math.min((boxW / 2 - 16) / Math.abs(dx || 1e-6), (boxH / 2 - 16) / Math.abs(dy || 1e-6)), ex = cx + dx * t, ey = cy + dy * t, an = Math.atan2(dy, dx);
        g.save(); g.translate(ex, ey); g.rotate(an); g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -10); g.lineTo(-8, 10); g.closePath(); g.fill(); g.restore();
        g.fillText('VP ' + q.toUpperCase() + (dx > 0 ? ' →' : ''), Math.min(Math.max(ex - 40, 80), 70 + boxW - 90), ey + (ey < cy ? 34 : -18));
      }
    }
    g.fillStyle = '#a59b90'; g.font = '18px system-ui'; g.fillText('perspective-sketch.com', 70, H - 40);
    c.toBlob((bl) => { window.__lastSheet = bl.size; download(bl, 'practice-sheet.png'); toast('Practice sheet saved'); });
  };
  im.src = img;
}

// ---------- 3D export (.obj) ----------
function exportOBJ() {
  setBatched(false);
  const lines = ['# Perspective Sketch · Surface Studio', 'o sketch']; let base = 1, n = 0;
  for (const pl of doc.planes) { const o = objs.get(pl.id); if (!o) continue;
    const ms = []; o.strokes.traverse((c) => c.isMesh && ms.push(c));
    for (const m of ms) {
      const g = m.geometry, p = g.attributes.position, idx = g.index; if (!p) continue; n++;
      lines.push(`g stroke_${n}`);
      for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(o.group.matrix); lines.push(`v ${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)}`); }
      const ix = (i) => (idx ? idx.getX(i) : i), cnt = idx ? idx.count : p.count;
      for (let i = 0; i + 2 < cnt; i += 3) lines.push(`f ${ix(i) + base} ${ix(i + 1) + base} ${ix(i + 2) + base}`);
      base += p.count;
    } }
  if (!n) { toast('Draw something first'); return; }
  const blob = new Blob([lines.join('\n')], { type: 'text/plain' }); window.__lastObj = blob.size; download(blob, 'surface-sketch.obj'); toast('3D file saved (.obj)');
}
// ---------- v28 · View in AR ----------
// Android (Chrome with ARCore): live WebXR. A ring finds the floor or a table, a tap places the drawing, tap again to
// move it; buttons make it smaller, bigger or turn it. iPhone and iPad: a USDZ file made on the spot opens in Quick Look.
let inXR = false, arXR = false;
if (gl && navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-ar').then((v) => (arXR = v)).catch(() => {});
function arMeshes() {
  setBatched(false); const out = [];
  for (const pl of doc.planes) { const o = objs.get(pl.id); if (!o) continue; o.group.updateMatrixWorld(true);
    o.strokes.traverse((c) => { if (c.isMesh && c.visible && c.geometry.attributes.position && !c.userData.batch) out.push(c); }); }
  return out;
}
// one merged mesh per colour (and opacity) for the USDZ file
function arGroups() {
  const map = new Map(), v = new THREE.Vector3();
  for (const c of arMeshes()) {
    const g = c.geometry, p = g.attributes.position, m = c.material, col = new THREE.Color(1, 1, 1);
    if (m.vertexColors && g.attributes.color) { const ca = g.attributes.color; let r = 0, gg = 0, b = 0; for (let i = 0; i < ca.count; i++) { r += ca.getX(i); gg += ca.getY(i); b += ca.getZ(i); } col.setRGB(r / ca.count, gg / ca.count, b / ca.count); if (m.color) col.multiply(m.color); }
    else if (m.color) col.copy(m.color);
    const op = m.transparent ? Math.round(m.opacity * 20) / 20 : 1, key = col.getHexString() + op;
    if (!map.has(key)) map.set(key, { color: [col.r, col.g, col.b], opacity: op, positions: [], indices: [] });
    const G = map.get(key), base = G.positions.length / 3;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld); G.positions.push(v.x, v.y, v.z); }
    if (g.index) for (let i = 0; i < g.index.count; i++) G.indices.push(g.index.getX(i) + base); else for (let i = 0; i < p.count; i++) G.indices.push(base + i);
  }
  return [...map.values()].filter((G) => G.indices.length);
}
function quickLook() {
  const groups = arGroups(); if (!groups.length) { toast('Draw something first'); return null; }
  const fit = fitForAR(groups, 0.6), blob = new Blob([usdzFromGroups(fit.groups)], { type: 'model/vnd.usdz+zip' });
  window.__lastUsdz = blob.size;
  const a = document.createElement('a'); a.rel = 'ar'; a.download = 'surface-sketch.usdz'; a.href = URL.createObjectURL(blob); a.appendChild(document.createElement('img'));
  document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 2000); return blob;
}
let camOpening = false;
function startAR() {
  if (inXR || camOpening) return;
  // v35: iPhone and iPad draw over the live camera; Quick Look stays one button away (and is the fallback)
  if (!arXR && gl && navigator.mediaDevices?.getUserMedia && (isAppleTouch() || (isTest && QS.has('camar')))) {
    camOpening = true;
    openCameraAR(THREE, $('ar-ui')).then((d) => startXR(d)).catch((e) => { console.warn(e); inXR = false; toast('Allow the camera to draw in AR'); }).finally(() => (camOpening = false));
    return;
  }
  if (arXR) { startXR().catch((e) => { inXR = false; toast('AR could not start on this phone'); console.warn(e); }); return; }
  if (!arMeshes().length) { toast('Draw something first'); return; }
  const a = document.createElement('a'); if (a.relList && a.relList.supports && a.relList.supports('ar')) { quickLook(); return; }
  toast('AR opens on Android phones in Chrome, or on iPhone and iPad in Safari — here you can save the 3D model (.glb)');
}
async function startXR(drv = null) { // drv: the camera stand-in on iPhone
  const ui = $('ar-ui'), hint = $('ar-hint'), eyeCam = () => (drv ? drv.camera : renderer.xr.getCamera());
  const session = drv ? drv.session : await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: ui } });
  // the drawing: the real stroke meshes (same look, same ink-over-paint order), scaled so the largest side is 60 cm
  const gs = arGroups(), fit = gs.length ? fitForAR(gs, 0.6) : { s: 0.1, cx: 0, cy: 0, cz: 0, span: 6 }, arScene = new THREE.Scene(), model = new THREE.Group(), inner = new THREE.Group();
  for (const c of arMeshes()) { const m = new THREE.Mesh(c.geometry, c.material); m.matrixAutoUpdate = false; m.matrix.copy(c.matrixWorld); m.renderOrder = c.renderOrder; inner.add(m); }
  inner.scale.setScalar(fit.s); inner.position.set(-fit.cx * fit.s, -fit.cy * fit.s, -fit.cz * fit.s); model.add(inner);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
  blob.scale.setScalar(Math.max(0.15, fit.span * fit.s * 0.9)); blob.position.y = 0.002; model.add(blob);
  model.visible = false; arScene.add(model); blob.visible = !drv;
  window.__ar = { model, get placed() { return placed; } }; // test hook
  const reticle = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  reticle.matrixAutoUpdate = false; reticle.visible = false; arScene.add(reticle);
  const arCam = new THREE.PerspectiveCamera(); let hitSource = null, placed = false, hitOK = false, k = 1, turn = 0;
  let drawMode = false, drawSrc = null, cur = null, page = null, t0 = 0; const made = [];
  inXR = true; ui.hidden = false; hint.textContent = drv ? 'Starting the camera…' : 'Point at the floor about a metre away · or tap to place it in front of you';
  $('ar-ql').hidden = !drv || !document.createElement('a').relList?.supports?.('ar') || !arMeshes().length;
  $('ar-ql').onclick = () => { session.end(); quickLook(); };
  // the way out is wired first, so Done always works even if the phone is still finding surfaces
  $('ar-exit').onclick = () => session.end().catch(() => {});
  session.addEventListener('end', () => {
    inXR = false; renderer.setAnimationLoop(null); renderer.xr.enabled = false; if (hitSource) try { hitSource.cancel(); } catch (e) {}
    for (const el of [document.documentElement, document.body, renderer.domElement]) el.style.touchAction = '';
    ui.hidden = true; renderer.setClearColor(doc.bg, 0); resize(); applyCamera();
    $('ar-draw').classList.remove('on'); $('ar-undo').hidden = true;
    if (made.length) { rebuildAll(); updateUI(); save(); toast(made.length === 1 ? '1 line from AR is in your drawing' : made.length + ' lines from AR are in your drawing'); }
    dirty = true;
  });
  // v29c: stop the browser from treating a finger drag as a page gesture, which can end the XR select after one move
  for (const el of [document.documentElement, document.body, renderer.domElement]) el.style.touchAction = 'none';
  if (!drv) { renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(session); }
  renderer.setClearColor(0x000000, 0);
  if (!drv) session.requestReferenceSpace('viewer').then((sp) => session.requestHitTestSource({ space: sp })).then((h) => (hitSource = h)).catch(() => (hint.textContent = 'This phone cannot find surfaces · tap to place it in front of you'));
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const onFrame = (t, frame) => {
    if (!frame) return; const hits = hitSource ? frame.getHitTestResults(hitSource) : [];
    hitOK = hits.length > 0;
    if (!t0) t0 = t;
    if (!drv && !placed && !hitOK && t - t0 > 3500) { placeAhead(); hint.textContent = 'Placed in front of you · point at the floor and tap to move it'; }
    if (hitOK) { reticle.matrix.fromArray(hits[0].getPose(renderer.xr.getReferenceSpace()).transform.matrix); if (!placed) hint.textContent = 'Tap to place your drawing'; }
    reticle.visible = hitOK && !drawMode;
    if (cur && drawSrc) { const pose = frame.getPose(drawSrc.targetRaySpace, drv ? null : renderer.xr.getReferenceSpace()); if (pose) extendAR(pose.transform); }
    renderer.render(arScene, drv ? drv.camera : arCam);
  };
  const place = () => {
    reticle.matrix.decompose(P, Q, S); model.position.copy(P);
    const eye = eyeCam().position; // turn the side you were drawing from toward you
    model.rotation.set(0, Math.atan2(eye.x - P.x, eye.z - P.z) - cam.theta + turn, 0); model.scale.setScalar(k); model.visible = true;
  };
  session.addEventListener('select', () => {
    if (drawMode) return;
    if (!hitOK) { placeAhead(); page = null; hint.textContent = drv ? 'Moved in front of you · turn your phone to look around' : 'Placed in front of you · point at the floor and tap to move it'; return; }
    place(); placed = true; page = null; hint.textContent = 'Walk around it · tap the floor to move it'; });
  $('ar-bar').addEventListener('beforexrselect', (e) => e.preventDefault());
  // ---- v29 · draw in the air: a drag draws on an invisible standing page facing you, at the drawing's depth.
  // Lines drawn from one spot share a page; from a new angle a new page starts. After Done they are real pages and lines.
  const docOfAR = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const placeAhead = () => { const xc = eyeCam(), f = new THREE.Vector3(0, 0, -1).applyQuaternion(xc.quaternion); f.y = 0; f.normalize();
    reticle.matrix.makeTranslation(xc.position.x + f.x * 1.2, xc.position.y - (drv ? 0.3 : 1.1), xc.position.z + f.z * 1.2); place(); placed = true; };
  function pageHere() {
    const xc = eyeCam(); model.updateMatrixWorld(true); docOfAR.copy(inner.matrixWorld).invert();
    const n = new THREE.Vector3(0, 0, -1).applyQuaternion(xc.quaternion); n.y = 0; if (n.lengthSq() < 1e-4) n.set(0, 0, -1); n.normalize();
    const D = THREE.MathUtils.clamp(Math.hypot(model.position.x - xc.position.x, model.position.z - xc.position.z), 0.25, 3);
    const P0 = xc.position.clone().addScaledVector(n, D);
    if (page && page.n.angleTo(n) < 0.26 && Math.abs(P0.clone().sub(page.P0).dot(page.n)) < 0.06) return page; // same spot: same page
    const right = n.clone().cross(up).normalize(), O = P0.clone().applyMatrix4(docOfAR), U = right.clone().transformDirection(docOfAR), V = up.clone().transformDirection(docOfAR);
    const N = U.clone().cross(V).normalize(), mat = new THREE.Matrix4().makeBasis(U, V, N).setPosition(O);
    return (page = { n, P0, O, U, V, mat, pl: null });
  }
  function extendAR(T) {
    const o = new THREE.Vector3(T.position.x, T.position.y, T.position.z), d = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(T.orientation.x, T.orientation.y, T.orientation.z, T.orientation.w));
    const pg = cur.page, den = d.dot(pg.n); if (Math.abs(den) < 1e-4) return; const t = pg.P0.clone().sub(o).dot(pg.n) / den; if (t <= 0) return;
    const X = o.addScaledVector(d, t).applyMatrix4(docOfAR).sub(pg.O), u = X.dot(pg.U), v = X.dot(pg.V), P = cur.s.p, last = P[P.length - 1];
    if (last && Math.hypot(u - last[0], v - last[1]) < cur.w * 0.6) return;
    P.push([Math.round(u * 1e4) / 1e4, Math.round(v * 1e4) / 1e4, cur.w]);
    if (P.length < 2) return; if (cur.mesh) disposeObj(cur.mesh);
    const m = strokeMesh({ ...cur.s, p: P.length > 2 ? P : P.concat([P[P.length - 1]]) }, 999); if (!m) return;
    const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(pg.mat); g.add(m); inner.add(g); cur.mesh = g;
  }
  session.addEventListener('selectstart', (e) => {
    if (!drawMode) return; if (!placed) placeAhead();
    const b = BUILDERS[doc.brush] || ['stamp', 'chain', 'foliage', 'leaves', 'bulbs', ...INK_BRUSHES].includes(doc.brush) ? 'pen' : doc.brush || 'pen';
    cur = { page: pageHere(), w: Math.max(brushW({ pointerType: 'touch' }) * 2, 0.007 / Math.max(k, 0.05)), // v30: AR lines were hairlines; keep at least ~7 mm wide on screen
       s: { t: 'line', c: doc.color, o: brushO(), ...(b !== 'pen' ? { b } : {}), p: [] }, mesh: null }; drawSrc = e.inputSource;
  });
  session.addEventListener('selectend', () => {
    if (!cur) return; const c = cur; cur = null; drawSrc = null;
    if (c.s.p.length < 2) { if (c.mesh) disposeObj(c.mesh); return; }
    snapshot(); let pl = c.page.pl;
    if (!pl) { pl = c.page.pl = { id: doc.next++, kind: 'card', O: c.page.O.toArray().map((x) => +x.toFixed(4)), U: c.page.U.toArray().map((x) => +x.toFixed(5)), V: c.page.V.toArray().map((x) => +x.toFixed(5)), ext: [0, 0, 0, 0], strokes: [], fromAR: true }; doc.planes.push(pl); }
    pl.strokes.push(c.s); const us = pl.strokes.flatMap((st) => st.p.map((q) => q[0])), vs = pl.strokes.flatMap((st) => st.p.map((q) => q[1]));
    pl.ext = [Math.min(...us) - 0.3, Math.max(...us) + 0.3, Math.min(...vs) - 0.3, Math.max(...vs) + 0.3].map((x) => +x.toFixed(3));
    made.push({ pl, s: c.s, mesh: c.mesh }); $('ar-undo').hidden = false; save();
  });
  $('ar-draw').onclick = () => {
    drawMode = !drawMode; $('ar-draw').classList.toggle('on', drawMode); $('ar-undo').hidden = !drawMode || !made.length;
    if (drawMode && !placed) placeAhead();
    hint.textContent = drawMode ? (drv ? 'Drag to draw · turn your phone, stay in one spot' : 'Drag to draw in the air · lines stand on a page facing you') : drv ? 'Tap to bring the drawing in front of you' : placed ? 'Walk around it · tap the floor to move it' : 'Tap to place your drawing';
  };
  $('ar-undo').onclick = () => {
    const m = made.pop(); if (!m) return; disposeObj(m.mesh); m.pl.strokes = m.pl.strokes.filter((x) => x !== m.s);
    if (!m.pl.strokes.length && m.pl.fromAR) { doc.planes = doc.planes.filter((x) => x !== m.pl); if (page && page.pl === m.pl) page.pl = null; }
    undoStack.pop(); updateUndo(); $('ar-undo').hidden = !made.length; save();
  };
  window.__ar.drawn = () => made.length;
  $('ar-small').onclick = () => { k = Math.max(0.1, k / 1.4); model.scale.setScalar(k); };
  $('ar-big').onclick = () => { k = Math.min(12, k * 1.4); model.scale.setScalar(k); };
  $('ar-turn').onclick = () => { turn += Math.PI / 6; model.rotation.y += Math.PI / 6; };
  if (!drv) { renderer.setAnimationLoop(onFrame); return; }
  await drv.firstTurn; if (!inXR) return;
  placeAhead(); $('ar-draw').click(); // the pencil is ready straight away
  if (!drv.turns) hint.textContent = 'Motion access is off · keep the phone still while you draw';
  drv.loop(onFrame);
}
function exportGLB() {
  setBatched(false);
  const meshes = [];
  for (const pl of doc.planes) { const o = objs.get(pl.id); if (!o) continue; o.group.updateMatrixWorld(true);
    o.strokes.traverse((c) => { if (!c.isMesh || !c.geometry.attributes.position) return;
      const g = c.geometry, p = g.attributes.position, pos = [], v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld); pos.push(+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)); }
      const ca = g.attributes.color, col = ca ? Array.from({ length: p.count * 3 }, (_, i) => ca.getComponent(Math.floor(i / 3), i % 3)) : null;
      const m = c.material, cl = m.color ? m.color.clone().convertLinearToSRGB() : new THREE.Color(1, 1, 1);
      meshes.push({ name: 'surface' + pl.id + '_' + meshes.length, positions: pos, indices: g.index ? Array.from(g.index.array) : null, colors: col, color: [m.color ? m.color.r : 1, m.color ? m.color.g : 1, m.color ? m.color.b : 1], opacity: m.transparent ? m.opacity : 1 });
    }); }
  const glb = buildGLB(meshes); if (!glb) { toast('Draw something first'); return; }
  window.__lastGlb = glb.length; download(new Blob([glb], { type: 'model/gltf-binary' }), 'surface-sketch.glb'); toast('3D model saved (.glb) · opens in Blender, Windows 3D Viewer, web');
}
$('proj-file').onchange = (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  f.text().then((t) => { try { const d = JSON.parse(t), nd = d.doc || d; if (!nd.planes || !nd.planes.length) throw 0; snapshot(); doc = nd; rebuildAll(); applyLook(); setMode(doc.mode || 'learn'); updateUI(); save(); if (d.ref) { setRefImage(d.ref, true); } view3D(); toast('Project opened'); } catch (_) { toast('That is not a Surface project file'); } });
};

// ---------- guided lesson: a house in 3D ----------
const LESSON = [
  { t: 'Draw the front of a house: a box and a door. Tap Straight for clean lines.', ok: () => (planeById(1)?.strokes.length || 0) >= 4 },
  { t: 'Tap Side (X). The page jumps to the corner of your house.', ok: () => axisOf(activePlane()) === 'x' },
  { t: 'Draw the side wall on the new page.', ok: () => axisOf(activePlane()) === 'x' && activePlane().strokes.length >= 3 },
  { t: 'Tap Ground (Y) and draw the ground line.', ok: () => doc.planes.some((p) => axisOf(p) === 'y' && p.strokes.length >= 1) },
  { t: 'Tap Turn to walk around your house.', turn: true, ok: (L) => Math.abs(cam.theta - L.theta0) > 0.25 || Math.abs(cam.phi - L.phi0) > 0.2 },
  { t: 'Open the menu (•••) and turn on Vanishing points. Every wall line runs to its point on the horizon.', ok: () => !!doc.vp },
  { t: 'Well done — that is two-point perspective, built in 3D. Share a turntable video or a practice sheet from the menu.', ok: () => false, last: true },
];
let lesson = null;
function startLesson(steps = LESSON) { lesson = { i: 0, steps, theta0: cam.theta, phi0: cam.phi }; $('lesson').hidden = false; document.body.classList.add('has-lesson'); showLesson(); }
function showLesson() {
  const st = lesson.steps[lesson.i]; $('lesson-step').textContent = `Step ${lesson.i + 1} of ${lesson.steps.length}`; $('lesson-text').textContent = st.t;
  $('lesson').classList.toggle('done', !!st.last); $('lesson-next').textContent = st.place ? 'Place on plot ' + (PLOT + 1) + ' →' : st.last ? 'Finish' : 'Next';
  if (st.turn) { lesson.theta0 = cam.theta; lesson.phi0 = cam.phi; lesson.taps0 = turnTaps; }
  document.body.classList.toggle('plot-ready', !!st.place); st.enter?.();
}
function lessonNext() { if (!lesson) return; if (lesson.steps[lesson.i].last) { const place = lesson.steps[lesson.i].place; endLesson(); if (place) document.querySelector('.plot-place')?.click(); return; } lesson.i++; showLesson(); navigator.vibrate?.(10); }
function endLesson() { document.body.classList.remove('plot-ready'); lesson = null; $('lesson').hidden = true; document.body.classList.remove('has-lesson'); }
$('lesson-next').onclick = lessonNext; $('lesson-skip').onclick = endLesson; $('lesson-close').onclick = endLesson;
setInterval(() => { if (lesson && !lesson.steps[lesson.i].last && lesson.steps[lesson.i].ok(lesson)) lessonNext(); }, 450);

// ---------- buttons for mirror / circle / select bar ----------
$('mirror-btn').onclick = () => { doc.mirror = !doc.mirror; $('mirror-btn').classList.toggle('on', doc.mirror); updateMirrorPlane(); updateStatus(); save(); toast(doc.mirror ? 'Mirror on — the red plane copies every line to the other side' : 'Mirror off'); };
$('circle-btn').onclick = () => { doc.circleMode = !doc.circleMode; $('circle-btn').classList.toggle('on', doc.circleMode); if (doc.circleMode) setTool('pen'); save(); toast(doc.circleMode ? 'Circle: drag from the centre outwards' : 'Circle off · tip: draw a loop and hold still to make it round'); };
$('selbar').addEventListener('click', (e) => { const op = e.target.closest('[data-op]')?.dataset.op; if (!op) return; if (op === 'done') { clearSel(); setTool('pen'); } else selOp(op); });

// ---------- Learn / Pro interface ----------
function setMode(m) {
  doc.mode = m; if (m === 'learn') showFoldbar(false); updateStatus(); document.body.classList.toggle('mode-learn', m === 'learn'); document.body.classList.toggle('mode-pro', m === 'pro');
  $('mode-learn').classList.toggle('on', m === 'learn'); $('mode-pro').classList.toggle('on', m === 'pro');
  document.body.classList.toggle('tpl', !!doc.tpl); closePops(); if (m === 'learn' && !(doc.tpl ? ['pen', 'erase', 'fill', 'part', 'select'] : ['pen', 'erase']).includes(tool)) setTool(doc.tpl ? 'fill' : 'pen');
  $('grid-btn').classList.toggle('on', gridOn()); if (objs.size) styleActive(); syncLens(); save();
}
$('mode-learn').onclick = () => setMode('learn'); $('mode-pro').onclick = () => setMode('pro');
$('menu-btn').onclick = (e) => { e.stopPropagation(); $('layer-chip').click(); };
// Learn dock
$('ld-pencil').onclick = () => { if (doc.ruler) $('ruler').click(); if (doc.circleMode) $('circle-btn').click(); setTool('pen', 'pen'); save(); };
$('ld-straight').onclick = () => { if (tool !== 'pen') setTool('pen', 'pen'); if (!doc.ruler) $('ruler').click(); updateStatus(); };
$('ld-erase').onclick = () => { setTool('erase'); };
$('ld-undo').onclick = () => undo();
$('ld-colour').onclick = (e) => { e.stopPropagation(); $('color-btn').click(); };
// Front / Side / Ground: put the page where a beginner expects it
function smartAxis(k) {
  let off = 0; const pts = [];
  for (const pl of doc.planes) { const f = ptFn(pl); for (const st of pl.strokes) for (const q of st.p) pts.push(f(q[0], q[1])); }
  if (pts.length) { const bx = new THREE.Box3().setFromPoints(pts); if (k === 'x') off = bx.max.x; if (k === 'y') off = bx.min.y; if (k === 'z') off = 0; }
  const q = Math.round(off * 4) / 4; if (Math.abs(q - off) < 0.08) off = q;
  setGuide(k, off); if (tool !== 'pen' && tool !== 'erase') setTool('pen');
  if (k === 'z') faceActive(); else view3D();
  toast(k === 'x' ? 'Side page — at the right edge of your drawing' : k === 'y' ? 'Ground page — under your drawing' : 'Front page');
}
document.querySelectorAll('[data-learn-axis]').forEach((b) => (b.onclick = () => smartAxis(b.dataset.learnAxis)));
let turnTaps = 0; $('learn-turn').onclick = () => { turnTaps++; view3D(); }; $('learn-flat').onclick = () => faceActive(); $('dial-flat').onclick = () => faceActive();
// Pro rail flyouts
document.querySelectorAll('.rb[data-pop]').forEach((b) => (b.onclick = (e) => {
  e.stopPropagation(); const f = $(b.dataset.pop), was = f.hidden; closePops(); f.hidden = !was;
  if (b.id === 'rb-brush') { if (tool !== 'pen') setTool('pen'); if (doc.ruler) $('ruler').click(); if (doc.circleMode) $('circle-btn').click(); $('size').value = doc.size; $('opacity').value = doc.opacity; $('stab').value = doc.stab ?? 35; $('transfer-btn').classList.toggle('on', !!doc.transfer); fillChainLib(); fillStampLib(); markQuick(); }
  if (b.id === 'rb-plane') $('guide-op').value = doc.guideOp ?? 24;
}));
document.querySelectorAll('#shape-pop .tool, #plane-pop .tool').forEach((b) => b.addEventListener('click', () => closePops()));
{ const more = document.createElement('button'); more.title = 'More colours'; more.innerHTML = '<i style="background:conic-gradient(#c0392b,#f2c14e,#4f9a5b,#2f6f8f,#6c4fa3,#c0392b)"></i>'; more.onclick = (e) => { e.stopPropagation(); $('color-btn').click(); }; $('quick-colors').appendChild(more); }
// tests and help: show the control that holds an element
window.__closeFlyouts = () => document.querySelectorAll('.flyout').forEach((f) => (f.hidden = true));
window.__reveal = (sel) => { const el = document.querySelector(sel); if (!el) return false; if (el.closest('.pro-only, .flyout, .rail') && !document.body.classList.contains('mode-pro')) setMode('pro'); const f = el.closest('.flyout'); if (f && f.hidden) { closePops(); f.hidden = false; } return true; };

// ---------- my drawings: several drawings kept on this device ----------
const GAL = cafeMode ? 'ps-cafe-moda-gallery' : 'ps-surface-gallery';
const galList = () => { try { return JSON.parse(localStorage.getItem(GAL) || '[]'); } catch (e) { return []; } };
function thumb() {
  let url = ''; cleanRender(() => {
    const c = document.createElement('canvas'), k = 240 / Math.max(canvas.width, canvas.height); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k);
    const g = c.getContext('2d'); g.fillStyle = doc.bg || '#f6f1e7'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0, c.width, c.height); url = c.toDataURL('image/jpeg', 0.7);
  });
  return url;
}
function storeCurrent() {
  if (cityMode) return;
  if (!doc.id) doc.id = 'd' + Date.now().toString(36);
  const has = doc.planes.some((p) => p.strokes.length);
  let list = galList().filter((e) => e.id !== doc.id);
  if (!has) { try { localStorage.setItem(GAL, JSON.stringify(list)); localStorage.removeItem((cafeMode ? 'ps-cafe-doc-' : 'ps-surface-doc-') + doc.id); } catch (e) {} return; }
  const entry = { id: doc.id, name: doc.name || 'Drawing', thumb: thumb(), t: Date.now() };
  list.unshift(entry);
  try { localStorage.setItem((cafeMode ? 'ps-cafe-doc-' : 'ps-surface-doc-') + doc.id, JSON.stringify(doc)); localStorage.setItem(GAL, JSON.stringify(list.slice(0, 40))); }
  catch (e) { toast('Phone storage is full — save the drawing as a file from the menu'); }
}
function openDoc(nd) {
  const keep = { mode: doc.mode, dark: doc.dark, bg: doc.bg };
  doc = nd; Object.assign(doc, { mode: keep.mode }); undoStack.length = 0; redoStack.length = 0; updateUndo();
  if (sel) clearSel(); rebuildAll(); applyLook(); setMode(doc.mode || 'learn'); updateUI(); save(); faceActive(); fillGallery();
}
function newDrawing() {
  storeCurrent();
  const keep = { dark: doc.dark, bg: doc.bg, color: doc.color, size: doc.size, brush: doc.brush, mode: doc.mode };
  const nd = newDoc(); Object.assign(nd, keep, { id: 'd' + Date.now().toString(36) });
  if (nd.dark && nd.color === '#2f2b2e') nd.color = '#ffffff';
  openDoc(nd); closePops(); toast('New drawing — your last one is saved in My drawings');
}
function fillGallery() {
  const g = $('gallery'); if (!g) return; g.innerHTML = '';
  const list = galList().filter((e) => e.id !== doc.id);
  if (!list.length) { g.innerHTML = '<span class="empty">Your drawings appear here when you start a new one.</span>'; return; }
  for (const e of list) {
    const b = document.createElement('div'); b.className = 'gi';
    const open = document.createElement('button'); open.title = 'Open'; open.innerHTML = (e.thumb ? `<img alt="" src="${e.thumb}">` : '<span class="ph"></span>') + `<span>${new Date(e.t).toLocaleDateString()}</span>`;
    open.onclick = () => { try { const nd = JSON.parse(localStorage.getItem((cafeMode ? 'ps-cafe-doc-' : 'ps-surface-doc-') + e.id)); if (!nd) throw 0; storeCurrent(); openDoc(nd); closePops(); toast('Drawing opened'); } catch (_) { toast('That drawing could not be opened'); } };
    const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.title = 'Delete';
    x.onclick = (ev) => { ev.stopPropagation(); if (!confirm('Delete this drawing?')) return; try { localStorage.removeItem((cafeMode ? 'ps-cafe-doc-' : 'ps-surface-doc-') + e.id); localStorage.setItem(GAL, JSON.stringify(galList().filter((q) => q.id !== e.id))); } catch (_) {} fillGallery(); };
    b.append(open, x); g.appendChild(b);
  }
}
$('new-drawing').onclick = (e) => { e.stopPropagation(); newDrawing(); };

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
if (kaedeMode) { // look presets: flat ink by default; ?render=1&light=day|golden for the Studio's lit render, ?light=night for the night palette
  const L = QS.get('light'); if (QS.get('render') === '1' && !NIGHT) { doc.render = true; doc.light = { az: 52, el: 38, str: 70, col: L || 'day', toon: QS.get('toon') !== '0', shadow: QS.get('shadow') === '1' }; }
  if (NIGHT) doc.dark = true;
}
// Café Kaede camera presets (?cafe=kaede&view=hero|front|east|plan|night): h/w = metres in view at the target
const KAEDE_VIEWS = {
  hero: { theta: .62, phi: 1.345, t: [1.2, 2.6, -.8], h: 13.2, w: 17.2 },
  front: { theta: 0, phi: Math.PI / 2, t: [0, 3.4, 0], h: 8.6, w: 11, lens: 'ortho' },
  east: { theta: Math.PI / 2, phi: Math.PI / 2, t: [0, 3.4, -2.8], h: 8.6, w: 11, lens: 'ortho' },
  plan: { theta: 0, phi: .012, t: [40, 0, -.6], h: 14.4, w: 19.5 },
  close: { theta: .35, phi: 1.28, t: [-.4, 1.6, 0], h: 6.6, w: 8.4 },
};
function cafeView() {
  stopAnim();
  if (kaedeMode) {
    const v = KAEDE_VIEWS[QS.get('view')] || KAEDE_VIEWS.hero;
    const want = v.lens || 35; if (doc.lens !== want) { doc.lens = want; applyFov(fovOf(want)); }
    cam.theta = v.theta; cam.phi = v.phi; cam.target.set(...v.t);
    const H = Math.max(v.h, v.w / camera.aspect); cam.r = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    applyCamera(); camera.near = Math.max(.05, cam.r * (camera.fov < 20 ? .6 : .3)); camera.far = cam.r * 2.2 + 120; camera.updateProjectionMatrix(); // tight depth range: flat marks on one page keep their order
    if (doc.render) applyLook(); return;
  }
  cam.theta=.575; cam.phi=1.282;
  cam.target.set(.32,2.05,-.85);
  cam.r=Math.max(16.45,17.9/camera.aspect);
  applyCamera();
}
if (cafeMode) {
  document.body.classList.add('cafe','showcase');
  if (kaedeMode) { const n = document.querySelector('.cafe-name'); n.innerHTML = '<small>KYOTO &nbsp; / &nbsp; 02</small><strong>Café Kaede</strong>'; }
  $('cafe-edit').onclick=()=>{
    const view=document.body.classList.toggle('showcase');
    $('cafe-edit').textContent=view?'Edit sketch':'View';
    closePops(); if(!view){setMode('pro');setTool('pen');}
  };
  $('cafe-home').onclick=cafeView;
  addEventListener('resize',()=>{ if(document.body.classList.contains('showcase'))requestAnimationFrame(cafeView); });
}
resize(); addEventListener('resize', () => { resize(); });
doc.orbit1F = false;
rebuildAll(); setMode(doc.mode || 'learn'); updateUI(); updateUndo(); setTool('pen', doc.brush || 'pen'); $('ruler').classList.toggle('on', !!doc.ruler); $('grid-btn').classList.toggle('on', gridOn()); markQuick(); drawGizmo(); applyLook(); $('mirror-btn').classList.toggle('on', !!doc.mirror); $('circle-btn').classList.toggle('on', !!doc.circleMode); drawVP();
try { const r = localStorage.getItem(REF_KEY); if (r) { setRefImage(r, false); placeRefUI(); if (doc.refUI?.open) showRef(true); } } catch (e) {}
{ // start looking straight at the active page, like a sheet of paper
  const pl = activePlane(); camera.aspect = innerWidth / innerHeight;
  const b = fullBasis(pl), [u0, u1, v0, v1] = pl.ext;
  cam.target.copy(ptFn(pl)((u0 + u1) / 2, (v0 + v1) / 2)); cam.r = fitRadius(u1 - u0, v1 - v0) * 0.9;
  const N = b.N; cam.phi = THREE.MathUtils.clamp(Math.acos(N.y), 0.06, Math.PI - 0.06); cam.theta = Math.atan2(N.x, N.z);
  railShift(cam.target, cam.r, cam.theta);
  applyCamera(); $('face').classList.add('on');
}
if(cafeMode) cafeView();
if (cityMode) {
  document.body.classList.add('showcase', 'city');
  import('./surface-city.mjs?v=52').then((m) => m.start({ THREE, scene, camera, renderer, canvas, cam, objs, applyCamera, placeAll, kaede, cafe, toast,
    get doc() { return doc; }, show(nd) { doc = nd; rebuildAll(); applyLook(); dirty = true; }, redraw() { dirty = true; }, stopGoal() { fling = null; stopGoal(); },
    // move the whole view along, fingers and all: a turn or pinch in progress goes on from the new place
    carry(x, y, z) { const d = new THREE.Vector3(x, y, z); cam.target.add(d); if (camGoal) camGoal.t.add(d); if (glide) glide.A.add(d); if (pinch && pinch.A) pinch.A.add(d); }, touching: () => pointers.size }));
} else if (CAR) queueMicrotask(carSession);
else if (PLOT >= 0) queueMicrotask(plotSession); // after the rest of this file is ready
// ---------- the art garage (?car=…): a driver's car on the bench, then back to the street ----------
function garageLook() { return !!(CAR && document.body.classList.contains('car-look')); } // while you choose a painter or a part, a finger only turns the car
function carSession() {
  import('./surface-garage-bench.mjs?v=2').then((m) => m.start({ job: CAR, THREE, objs, cam, get doc() { return doc; }, get tool() { return tool; }, openDoc, storeCurrent, rebuildAll, snapshot, undo, save, setTool, setMode, updateUI, toast, animateTo, boxOf, camera, closePops, colorMenu: () => $('color-btn').click(), straight(on) { if (!!doc.ruler !== on) $('ruler').click(); if (doc.circleMode) $('circle-btn').click(); }, redraw() { dirty = true; } }));
}
// ---------- building for a city plot: draw, then place it in the Artist City ----------
function plotSession() {
  const KEY = 'ps-city3d-v1';
  let rec = {}; try { rec = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  const plots = rec.plots || {}, mine = plots[PLOT];
  let opened = false;
  if (mine && mine.doc && !QS.get('tpl') && !(doc.tpl && doc.plot === PLOT && doc.id !== mine.doc)) { try { const nd = JSON.parse(localStorage.getItem('ps-surface-doc-' + mine.doc)); if (nd && nd.planes) { storeCurrent(); openDoc(nd); opened = true; } } catch (e) {} }
  // a ready building chosen in the city: a fresh copy for this artist; a reload goes on with the same one
  const ready = templateOf(QS.get('tpl'));
  if (ready) { storeCurrent(); const nd = ready.make(); nd.id = 'd' + Date.now().toString(36); nd.plot = PLOT; openDoc(nd); setMode('learn'); opened = true; history.replaceState(null, '', location.pathname + '?plot=' + PLOT); }
  else if (doc.tpl && doc.plot === PLOT && (!mine || mine.doc !== doc.id) && !opened) { opened = true; openDoc(doc); }
  if (!opened) { newDrawing(); doc.name = 'Plot ' + (PLOT + 1); }
  const bar = document.createElement('div'); bar.className = 'plot-bar';
  bar.innerHTML = '<a href="../../city/" class="plot-back">← City</a><button class="plot-place">Place on plot ' + (PLOT + 1) + ' →</button>';
  document.body.append(bar);
  bar.querySelector('.plot-place').onclick = () => {
    if (!doc.planes.some((p) => p.strokes.length)) { toast('Draw your building first'); return; }
    if (doc.tpl && changes(doc) < NEED) { toast('Make it yours first: ' + (NEED - changes(doc)) + ' more change' + (NEED - changes(doc) > 1 ? 's' : '') + '. Colour a wall, draw on it or add a part'); return; }
    storeCurrent();
    plots[PLOT] = { doc: doc.id, name: doc.name || ('Plot ' + (PLOT + 1)), t: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, plots })); } catch (e) { toast('Storage is full. Delete an old drawing first.'); return; }
    location.href = '../../city/?placed=' + PLOT;
  };
  const track = (n) => { try { window.psTrack && window.psTrack(n); } catch (e) {} };
  track(ready ? 'plot-ready-' + ready.id : opened ? 'plot-edit' : 'plot-guide-start');
  if (doc.tpl) { tplBench(); return; }
  if (opened) toast('Editing your building for plot ' + (PLOT + 1));
  else startLesson([
    { t: 'Draw the front of your building: walls, a door and windows. Tap Straight for clean lines.', ok: () => (planeById(1)?.strokes.length || 0) >= 3 },
    { t: 'Tap Side (X). A new page stands at the corner of your building.', ok: () => axisOf(activePlane()) === 'x' },
    { t: 'Draw the side wall on this page. Its lines run back, away from the front.', ok: () => axisOf(activePlane()) === 'x' && activePlane().strokes.length >= 2 },
    { t: 'Tap Turn and look around. Your building stands in 3D.', turn: true, enter: () => track('plot-guide-side-done'), ok: (L) => turnTaps > L.taps0 || Math.abs(cam.theta - L.theta0) > 0.25 || Math.abs(cam.phi - L.phi0) > 0.2 },
    { t: 'Your building is ready for the city. Place it now, or close this card to add a roof and more pages first.', ok: () => false, last: true, place: true },
  ]);
}
// v25 · while the view moves, the plain ink lines of each flat page are drawn as one merged mesh: one draw
// call per page instead of one per line (the café scene went from 3,193 calls). When the view rests the real
// lines come back at once, so drawing, erasing, selecting and exporting always work on the real lines.
// solid ink keeps painter order inside a page, so merging in stroke order draws the same picture
// ---------- a ready building on the workbench ----------
// The body stays, so all four sides and the roof are always there. Everything else is the artist's: colours, own lines, parts added, moved and taken away.
let partNow = 0, partGhostObj = null, lastTint = null;
function newPart() { let n = 0; for (const p of doc.planes) for (const s of p.strokes) if (s.g && s.g[0] === 'u') n = Math.max(n, parseInt(s.g.slice(1), 36) || 0); newPart.n = Math.max(newPart.n || 0, n) + 1; return 'u' + newPart.n.toString(36); }
function tplFill(pl, at, s) {
  const own = pl.strokes.filter((q) => !q.L && !q.g && q.t === 'line'), hit = under(pl.strokes, at[0], at[1]), r = own.length ? bucketRegion(own, at, { gap: unitPerPx() * 6 }) : null;
  if (r && !(hit && !hit.s.L && !hit.s.g)) { // a shape the artist drew
    let a = 0; r.poly.forEach((q, i) => { const p = r.poly[(i + r.poly.length - 1) % r.poly.length]; a += (p[0] + q[0]) * (p[1] - q[1]); });
    if (!hit || hit.s.L || Math.abs(a / 2) < hit.size) { snapshot(); pl.strokes.splice(pl.strokes.indexOf(own[0]), 0, { ...s, p: r.poly.map((q) => [r4(q[0]), r4(q[1]), 0.03]) }); rebuildStrokes(pl); save(); return true; }
  }
  if (!hit) return false; const q = hit.s;
  if (!q.L && !q.g) { snapshot(); q.c = s.c; q.o = s.o; rebuildStrokes(pl); save(); return true; }
  // the same colour on the same thing again: everything like it, on every side
  if (q.c === s.c && lastTint && lastTint.c === s.c && lastTint.s === q) {
    snapshot(); q.c = lastTint.old; recolour(doc.planes, pl, q, s.c, true); lastTint = null; for (const p of doc.planes) rebuildStrokes(p); save(); toast('Every side has this colour now'); return true;
  }
  if (q.c === s.c) return false;
  snapshot(); const old = q.c; recolour(doc.planes, pl, q, s.c, false); lastTint = { s: q, old, c: s.c }; rebuildStrokes(pl); save(); if (!tplFill.told) { tplFill.told = true; toast('Tap it again to colour every side'); } return true;
}
function tplErase(pl, h) {
  const r = unitPerPx() * 14, hit = (s) => (s.t === 'fill' ? pointInPoly(h.u, h.v, s.p) : strokeNear(s.p, h.u, h.v, r)), own = pl.strokes.filter((s) => !s.L && !s.g && hit(s));
  let gone = null;
  if (own.length) { live.own = true; const S = new Set(own); gone = (s) => S.has(s); }
  else if (!live.own && !live.part) { let k = null; for (const s of pl.strokes) if (s.g && s.t === 'fill' && pointInPoly(h.u, h.v, s.p)) k = s.g; if (k) { live.part = true; gone = (s) => s.g === k; } }
  if (gone) { pl.strokes = pl.strokes.filter((s) => !gone(s)); live.changed = true; rebuildStrokes(pl); }
}
function partAt(L) { const y = L.at[1] < 1.3 && /^(Door|Plant|Ivy)$/.test(PARTS[partNow][1]) && L.pl.V[1] > 0.9 && L.pl.O[1] < 0.1 ? 0.02 : L.at[1] - (PARTS[partNow][1] === 'Door' ? 1.2 : 0.9); return partStrokes(partNow, L.at[0], y, 5 + L.pl.strokes.length); }
function partGhost(L, off) {
  if (partGhostObj) { disposeObj(partGhostObj); partGhostObj = null; dirty = true; } if (off) return;
  partGhostObj = new THREE.Group(); partAt(L).forEach((s, i) => { const m = strokeMesh(s, 5000 + i, L.pl.sh); if (m) { m.material.depthTest = false; m.renderOrder = 20 + i / 1000; partGhostObj.add(m); } }); objs.get(L.pl.id).group.add(partGhostObj); dirty = true;
}
function placePart(L) { snapshot(); const g = newPart(); for (const s of partAt(L)) L.pl.strokes.push({ ...s, g }); rebuildStrokes(L.pl); save(); navigator.vibrate?.(10); }
const SIDES = [['3D', 0.62, 1.16], ['Front', 0, 1.5], ['Right', Math.PI / 2, 1.5], ['Back', Math.PI, 1.5], ['Left', -Math.PI / 2, 1.5], ['Roof', 0.35, 0.42]];
function seeSide(i) {
  const [, theta, phi] = SIDES[i], b = boxOf(doc.planes), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), vf = THREE.MathUtils.degToRad(camera.fov / 2), free = Math.max(0.35, (innerHeight - 350) / innerHeight);
  const w = i === 1 || i === 3 ? s.x : i === 2 || i === 4 ? s.z : Math.hypot(s.x, s.z) * 0.96, h = i === 5 ? Math.hypot(s.z, s.x) * 0.8 + s.y * 0.35 : s.y * 1.02 + (i ? 0 : s.z * 0.35), deep = i === 1 || i === 3 ? s.z / 2 : i === 2 || i === 4 ? s.x / 2 : 0;
  const r = Math.max(h / 2 / Math.tan(vf) / free, w / 2 / (Math.tan(vf) * Math.min(1.2, camera.aspect)) * 1.07) + deep; c.y -= 14 / innerHeight * 2 * r * Math.tan(vf); animateTo({ target: c, r, theta, phi }, 620);
  document.querySelectorAll('.tpl-sides button').forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
}
const NEED = 3;
function tplBench() {
  const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.append(d); return d; }, ico = (p) => `<svg viewBox="0 0 24 24">${p}</svg>`;
  const sides = el('tpl-sides tpl-only', SIDES.map((s) => `<button aria-pressed="false">${s[0]}</button>`).join('')); [...sides.children].forEach((b, i) => { b.onclick = () => seeSide(i); });
  const strip = el('tpl-strip tpl-only', ''), dock = el('tpl-dock tpl-only', [['fill', 'Colour', '<path d="M5 11l7-7 7.5 7.5-6.5 6.5a2 2 0 01-2.8 0L5 13a1.4 1.4 0 010-2z"/><path d="M5 12h14M20.5 15.5s-1.5 2-1.5 3a1.5 1.5 0 003 0c0-1-1.5-3-1.5-3z"/>'], ['pen', 'Pencil', '<path d="M4 20l1.2-4.4L16 4.8l3.2 3.2L8.4 18.8z"/><path d="M14 6.8l3.2 3.2"/>'], ['line', 'Straight', '<path d="M4 19L20 5"/><circle cx="4" cy="19" r="1.6" class="dot"/><circle cx="20" cy="5" r="1.6" class="dot"/>'], ['part', 'Add', '<rect x="4" y="4" width="11" height="16" rx="1"/><path d="M9.5 4v16M4 12h11M19 9v6M16.5 12h5"/>'], ['select', 'Move', '<path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>'], ['erase', 'Eraser', '<path d="M8 20h12M5 15.5l8.5-9.5 6 6-7 8H9z"/>'], ['undo', 'Undo', '<path d="M9 6L4 11l5 5"/><path d="M4 11h10a5 5 0 010 10h-2"/>']].map(([k, n, p]) => `<button data-k="${k}">${ico(p)}<span>${n}</span></button>`).join(''));
  // small pictures of the parts, drawn from the same strokes that go on the wall
  const pic = (i) => { const S = partStrokes(i, 0, 0), q = S.flatMap((s) => s.p), x0 = Math.min(...q.map((p) => p[0])) - 0.1, x1 = Math.max(...q.map((p) => p[0])) + 0.1, y0 = Math.min(...q.map((p) => p[1])) - 0.1, y1 = Math.max(...q.map((p) => p[1])) + 0.1; return `<svg viewBox="${x0} ${-y1} ${x1 - x0} ${y1 - y0}">` + S.map((s) => `<path d="M${s.p.map((p) => p[0].toFixed(2) + ' ' + (-p[1]).toFixed(2)).join('L')}" ${s.t === 'fill' ? `style="fill:${s.c};stroke:none"` : `style="fill:none;stroke:${s.c};stroke-width:${Math.max(0.03, s.p[0][2])}"`}/>`).join('') + '</svg>'; };
  const COLOURS = ['#c0392b', '#e0673a', '#f2b63d', '#f3c98f', '#fff3da', '#ffffff', '#ec9f86', '#d97aa6', '#6c4fa3', '#1f6f9c', '#7fb8d8', '#2fa6a3', '#1f5a55', '#4f9a5b', '#9cc95a', '#8b5a3c', '#8d8278', '#2f2b33'];
  let shown = '';
  const sync = () => {
    const k = tool === 'pen' ? (doc.ruler ? 'line' : 'pen') : tool; dock.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    const want = tool === 'part' ? 'parts' : tool === 'fill' || tool === 'pen' ? 'colours' : ''; if (want !== shown) { shown = want; strip.hidden = !want; strip.innerHTML = ''; strip.scrollLeft = 0;
      if (want === 'parts') PARTS.forEach((p, i) => { const b = document.createElement('button'); b.className = 'pt'; b.innerHTML = pic(i) + `<span>${p[1]}</span>`; b.onclick = () => { partNow = i; sync(); toast('Tap a wall to put it there'); }; strip.append(b); });
      if (want === 'colours') { COLOURS.forEach((c) => { const b = document.createElement('button'); b.className = 'sw'; b.dataset.c = c; b.style.background = c; b.setAttribute('aria-label', 'Colour ' + c); b.onclick = () => { doc.color = c; updateUI(); save(); }; strip.append(b); }); const m = document.createElement('button'); m.className = 'sw more'; m.setAttribute('aria-label', 'More colours'); m.onclick = (e) => { e.stopPropagation(); $('color-btn').click(); }; strip.prepend(m); } }
    [...strip.children].forEach((b, i) => b.setAttribute('aria-pressed', String(shown === 'parts' ? i === partNow : b.dataset.c === doc.color)));
    if (sync.c !== shown + doc.color) { sync.c = shown + doc.color; const b = strip.querySelector('[aria-pressed="true"]'); if (b) strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + 20 }); }
    const place = document.querySelector('.plot-place'), n = doc.tpl ? changes(doc) : NEED; if (place) { const t = n < NEED ? 'Make it yours · ' + n + '/' + NEED : 'Place in the city →'; if (place.textContent !== t) place.textContent = t; place.classList.toggle('wait', n < NEED); if (n >= NEED && !sync.done) { sync.done = true; if (sync.ran) toast('It is yours now. Go on, or place it in the city'); } sync.ran = true; }
  };
  dock.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; closePops(); if (k === 'undo') { undo(); return; } if (k === 'pen' || k === 'line') { if (!!doc.ruler !== (k === 'line')) $('ruler').click(); if (doc.circleMode) $('circle-btn').click(); setTool('pen', 'pen'); } else setTool(k); sync(); save(); };
  if (doc.color === '#2f2b2e') doc.color = '#c0392b'; document.body.classList.add('tpl'); if (tool !== 'fill') setTool('fill'); sync(); setInterval(sync, 300); seeSide(0); toast(changes(doc) ? 'Your ' + doc.name : 'Pick a colour, then tap a wall, a window or the roof');
}

const batchable = (c) => c.isMesh && c.visible && c.layers.mask === 1 && c.material && c.material.isMeshBasicMaterial && !c.material.map && !c.material.vertexColors && !c.material.transparent && c.material.opacity === 1 && (doc.solidInk ? c.renderOrder >= 1 && c.renderOrder < 2 && c.userData.solid : c.renderOrder === 2 && c.material.polygonOffset) && c.matrixAutoUpdate && c.position.lengthSq() === 0 && c.rotation.x === 0 && c.rotation.y === 0 && c.rotation.z === 0 && c.scale.x === 1 && c.scale.y === 1 && c.scale.z === 1 && c.geometry && c.geometry.index && !c.geometry.userData.flat;
function inkBatch(o) {
  const kids = o.strokes.children, sig = kids.length + ':' + (kids[0] && kids[0].id) + ':' + (kids.length && kids[kids.length - 1].id) + ':' + !!doc.solidInk + !!doc.render + !!doc.dark + lightKey();
  if (o.batchSig === sig) return o.batch;
  if (o.batch) { o.group.remove(o.batch); o.batch.geometry.dispose(); o.batch = null; }
  o.batchSig = sig; const use = kids.filter(batchable); if (use.length < 6) return null;
  let n = 0, m = 0; for (const c of use) { n += c.geometry.attributes.position.count; m += c.geometry.index.count; }
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let vo = 0, io = 0;
  for (const c of use) {
    const g = c.geometry, k = g.attributes.position.count, cc = c.material.color, ix = g.index.array;
    pos.set(g.attributes.position.array.subarray(0, k * 3), vo * 3);
    for (let i = 0; i < k; i++) { col[(vo + i) * 3] = cc.r; col[(vo + i) * 3 + 1] = cc.g; col[(vo + i) * 3 + 2] = cc.b; }
    for (let i = 0; i < ix.length; i++) idx[io + i] = ix[i] + vo; vo += k; io += ix.length;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const b = new THREE.Mesh(g, doc.solidInk ? batchMatSolid : batchMat); b.renderOrder = doc.solidInk ? 1 : 2; b.visible = false; b.userData.use = use; b.userData.batch = true; o.group.add(b); o.batch = b; return b;
}
function setBatched(on) {
  if (on === batched) return; batched = on;
  for (const [id, o] of objs) {
    const pl = planeById(id);
    if (on) { if (!pl || isCurved(pl)) continue; const b = inkBatch(o); if (!b) continue; b.visible = true; for (const c of b.userData.use) c.visible = false; o.batchShown = b; }
    else if (o.batchShown) { o.batchShown.visible = false; for (const c of o.batchShown.userData.use) c.visible = true; o.batchShown = null; }
  }
  dirty = true;
}
// Architecture workbench — separate from ink tools and the existing object joystick.
let archOpen=false, archId='all', archDrag=null, archSections=[], archDoc=null, archPlanes=null;
const archBtn=$('arch-toggle'), archPanel=$('arch-panel'), archOverlay=$('arch-overlay'), archSel=$('arch-section'), archHandles=[...archOverlay.querySelectorAll('button')];
const archNames=['Width','Height','Depth'];
function archSync(){
  if(archDoc!==doc || archPlanes!==doc.planes){
    archDoc=doc; archPlanes=doc.planes; archSections=cityMode||CAR?[]:sections(doc);
    if(!archSections.some(s=>s.id===archId))archId='all';
    archSel.replaceChildren(...archSections.map(s=>new Option(s.name,s.id))); archSel.value=archId;
  }
  const allowed=archSections.length>0&&!document.body.classList.contains('showcase');
  archBtn.hidden=!allowed; if(!allowed)archOpen=false;
  archPanel.hidden=archOverlay.hidden=!archOpen;
  archBtn.setAttribute('aria-pressed',String(archOpen));
}
function archProjection(p){const q=v3(p).project(camera);return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2];}
function archDraw(){
  archSync(); if(!archOpen)return;
  const section=archSections.find(s=>s.id===archId); if(!section)return;
  const b={min:section.min.slice(),max:section.max.slice()};
  if(archDrag){const a=archDrag.axis,f=archDrag.plan.factor,d=(b.max[a]-b.min[a])*(f-1); if(a===1)b.max[a]+=d;else{b.min[a]-=d/2;b.max[a]+=d/2;}}
  const c=b.min.map((x,i)=>(x+b.max[i])/2);
  const positions=[],panelBox=archPanel.getBoundingClientRect();
  archHandles.forEach((h,a)=>{
    const p=c.slice(); p[a]=a===2&&camera.position.z<c[2]?b.min[a]:a===0&&camera.position.x<c[0]?b.min[a]:b.max[a];
    let [x,y]=archProjection(p), left=innerWidth<500?78:95;
    x=Math.max(left,Math.min(innerWidth-30,x)); y=Math.max(194,Math.min(innerHeight-154,y));
    if(x+24>panelBox.left&&y-24<panelBox.bottom&&y+24>panelBox.top)y=Math.min(innerHeight-66,panelBox.bottom+28);
    for(const [px,py] of positions)if(Math.hypot(px-x,py-y)<52){if(y+54<innerHeight-90)y+=54;else x=Math.max(left,x-54);}
    positions.push([x,y]);h.style.left=x+'px';h.style.top=y+'px';
    h.setAttribute('aria-valuenow',(b.max[a]-b.min[a]).toFixed(2));h.setAttribute('aria-valuetext',(b.max[a]-b.min[a]).toFixed(2)+' metres');
  });
  $('arch-size').textContent=b.max.map((x,i)=>(x-b.min[i]).toFixed(1)).join(' × ')+' m';
}
function archSet(open){
  if(archDrag)return; archOpen=open;closePops();stopAnim();fling=null;
  if(open){if(sel)clearSel();archPlanes=null;archSync();if(archSections.some(s=>s.id==='tower')){archId='tower';archSel.value=archId;}}
  dirty=true;archDraw();
}
archBtn.onclick=()=>archSet(!archOpen);
$('arch-close').onclick=()=>archSet(false);
archSel.onchange=()=>{if(!archDrag){archId=archSel.value;archDraw();dirty=true;}};
function archPreview(J,f){
  const plan=architecturePlan(doc,archId,J.axis,f); if(!plan)return;J.plan=plan;
  for(const {id,s,t} of plan.items){const o=objs.get(id);if(!o)continue;const m=new THREE.Matrix4().makeScale(...s).setPosition(...t);o.group.matrix.copy(J.matrices.get(id)).premultiply(m);o.group.matrixWorldNeedsUpdate=true;}
  dirty=true;archDraw();
}
function archFinish(commit){
  const J=archDrag;if(!J)return;archDrag=null;archSel.disabled=false;
  if(doc===J.doc&&doc.planes===J.planes){
    placeAll();
    if(commit&&Math.abs(J.plan.factor-1)>.006){snapshot();applyArchitecture(doc,J.plan);rebuildAll();updateUI();save();}
  }
  archPlanes=null;dirty=true;archDraw();
}
function archStep(axis,f){
  if(archDrag)return;const p=architecturePlan(doc,archId,axis,f);if(!p||Math.abs(p.factor-1)<.006)return;
  snapshot();applyArchitecture(doc,p);rebuildAll();updateUI();save();archPlanes=null;dirty=true;archDraw();
}
archHandles.forEach((h,axis)=>{
  h.onpointerdown=e=>{
    if(archDrag||e.button!==0)return;e.preventDefault();e.stopPropagation();closePops();stopAnim();fling=null;h.setPointerCapture(e.pointerId);
    const plan=architecturePlan(doc,archId,axis,1);if(!plan)return;const b=plan.section, c=b.min.map((x,i)=>(x+b.max[i])/2),end=c.slice();
    const sign=axis===0&&camera.position.x<c[0]||axis===2&&camera.position.z<c[2]?-1:1;
    end[axis]=sign<0?b.min[axis]:b.max[axis];const [x0,y0]=archProjection(c),[x1,y1]=archProjection(end),dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy);
    archDrag={doc,planes:doc.planes,axis,id:e.pointerId,x:e.clientX,y:e.clientY,dx:L>12?dx/L:axis===1?0:1,dy:L>12?dy/L:axis===1?-1:0,k:Math.max(35,L*(axis===1?2:1)),plan,matrices:new Map([...objs].map(([id,o])=>[id,o.group.matrix.clone()]))};
    archSel.disabled=true;
  };
  h.onpointermove=e=>{const J=archDrag;if(!J||J.id!==e.pointerId)return;e.preventDefault();if(J.doc!==doc||J.planes!==doc.planes){archFinish(false);return;}archPreview(J,1+((e.clientX-J.x)*J.dx+(e.clientY-J.y)*J.dy)/J.k);};
  h.onpointerup=e=>{if(archDrag?.id===e.pointerId)archFinish(true);};
  h.onpointercancel=h.onlostpointercapture=e=>{if(archDrag?.id===e.pointerId)archFinish(false);};
  h.onkeydown=e=>{if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','+','-'].includes(e.key)){e.preventDefault();e.stopPropagation();archStep(axis,['ArrowUp','ArrowRight','+'].includes(e.key)?1.05:.95);}};
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&archOpen){if(archDrag)archFinish(false);else archSet(false);}});
let archTap=null;
canvas.addEventListener('pointerdown',e=>{if(archOpen&&!archDrag&&!archTap)archTap={id:e.pointerId,x:e.clientX,y:e.clientY};else archTap=null;});
canvas.addEventListener('pointerup',e=>{const T=archTap;archTap=null;if(!archOpen||!T||T.id!==e.pointerId||Math.hypot(e.clientX-T.x,e.clientY-T.y)>8)return;const hit=pageUnder(e.clientX,e.clientY);const id=hit.wall&&towerGroup(hit.pl);if(id&&archSections.some(s=>s.id===id)){archId=id;archSel.value=id;archDraw();dirty=true;}});
canvas.addEventListener('pointercancel',()=>archTap=null);
addEventListener('blur',()=>archFinish(false));
document.addEventListener('pointerdown',e=>{if(archOpen&&!archDrag&&e.target.closest('.rail,.learn-dock,.tpl-dock,.tpl-strip'))archSet(false);},true);

let keptLight = '';
function frame(now) { if (inXR) { requestAnimationFrame(frame); return; } if (turntable) { if (spinT) { cam.theta += Math.min(0.05, (now - spinT) / 1000) * 0.32; applyCamera(); dirty = true; } spinT = now; } stepAnim(now); stepFling(now); stepGoal(now); stepLens(now); if (dirty && !$('light-card').hidden) drawLightDial();
  const mv = now - lastMove < 160;
  // the city and ready buildings have thousands of marks: there each page stays one mesh all the time, not only while the view moves
  const keep = !!doc && (cityMode || !!doc.tpl) && !doc.neon; if (keep && batched && keptLight !== lightKey()) setBatched(false); keptLight = keep ? lightKey() : '';
  if ((mv || keep) && !batched && gl && !sel && (!live || keep) && doc && !doc.neon) setBatched(true); else if (!mv && !keep && batched) setBatched(false);
  if (dirty && !window.__cityHold) { mapCurved(); renderFrame(); drawGizmo(); drawJoy(); archDraw(); if (doc.vp) drawVP(); dirty = false; } requestAnimationFrame(frame); }
requestAnimationFrame(frame);

window.__surface = { get doc() { return doc; }, cam, pose: (t, r, theta, phi) => { stopAnim(); fling = null; cam.target.set(...t); cam.r = r; cam.theta = theta; cam.phi = phi; applyCamera(); }, quickLook: () => quickLook(), arGroups: () => arGroups(), get arXR() { return arXR; }, setLens: (l) => setLens(l), get fov() { return camera.fov; }, lightCard: (o) => lightCard(o), pickColour: (x, y) => pickColour(x, y), batch: (on) => setBatched(on), setSmooth: (on) => { smoothOn = on; stopGoal(); }, get goal() { return camGoal && { r: camGoal.r, t: camGoal.t.toArray() }; }, get gliding() { return !!glide; }, frameStats: () => { const a = performance.now(); mapCurved(); const b = performance.now(); renderFrame(); const c = performance.now(); const i = renderer.info ? renderer.info.render : {}; return { mapMs: b - a, renderMs: c - b, calls: i.calls, tris: i.triangles, meshes: (() => { let n = 0; scene.traverse((o) => { if (o.isMesh || o.isLine) n++; }); return n; })() }; }, STAMPS, CHAINS, exportGLB, addShape, SHAPES, loadDoc: (d) => restore(JSON.stringify(d)), hitAt: (x, y) => doc.planes.map((pl) => { const h = hitPlane(pl, x, y); return [pl.kind, h && (h.grazing ? "graze" : [h.u, h.v])]; }), setActive: (id) => { setActive(id); styleActive(); updateUI(); }, primPoint: (u, v) => surfOf(activePlane()).f(u, v).toArray(), bucketAt: (u, v) => bucketAt(activePlane(), [u, v], { t: 'fill', c: doc.color, o: doc.opacity }), perfectView, tapShortcut, setGuide: (a, o) => setGuide(a, o), toClient: (u, v) => toClient(activePlane(), u, v), project: (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, orbit: (dx, dy) => orbit(dx, dy), setTool, faceActive, view3D,
  // test helper: every vertex drawn on a curved page sits on the surface (off it only by its small lift)
  curveCheck: (id) => { const pl = planeById(id), o = objs.get(id); mapCurved(); const S = surfOf(pl); let n = 0, maxErr = 0;
    o.strokes.traverse((c) => { const g = c.geometry; if (!g || !g.userData.flat) return; const F = g.userData.flat, a = g.attributes.position.array;
      for (let i = 0; i < F.length; i += 3) { const d = S.f(F[i], F[i + 1]).distanceTo(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); maxErr = Math.max(maxErr, Math.abs(d - Math.abs(F[i + 2]))); n++; } });
    return { n, maxErr }; },
  render: () => { mapCurved(); renderFrame(); } };

