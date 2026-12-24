import { createLook, RIVER } from './surface-city-look.mjs?v=8';
import { createGallery, SITE } from './surface-city-gallery.mjs?v=8';
import { createTown } from './surface-city-town.mjs?v=7';
import { WORLDS } from './surface-city-worlds.mjs?v=13';
import { MUSEUMS } from './surface-city-museum.mjs?v=7';
import { createPainter, toScene, soft } from './surface-city-paint.mjs?v=6';
import { TEMPLATES } from './surface-templates.mjs?v=1';
import { startCalm } from './surface-city-calm.mjs?v=1';
import { startLiving } from './surface-city-living.mjs?v=3';
import { start as startExpedition } from './surface-city-expedition.mjs?v=9';
// Artist City — a pencil-sketch city that artists colour in with their own Surface drawings.
// Every coloured building is a real Surface document placed on a plot; nothing is redrawn or simplified.
// The base (streets, blocks, trees) is drawn as pencil and ink so artists' work is what stands out.
const KEY = 'ps-city3d-v1';
const PLOT = 16, ROAD = 8, WALK = 2.5;
const ROW = ROAD / 2 + WALK + PLOT / 2; // plot centre distance from the avenue axis
const XS = [-36, -12, 12, 36];
// 8 artist plots on Artist Avenue: north row then south row
const LOTS = [...XS.map((x) => ({ x, z: -ROW, face: 0 })), ...XS.map((x) => ({ x, z: ROW, face: Math.PI }))];
// two showcase neighbours drawn in Surface, beyond the cross streets
const SHOW = [
  { id: 'kaede', x: -60, z: -ROW, size: 16, face: 0, name: 'Café Kaede', by: 'Showcase · drawn in Surface' },
  { id: 'moda', x: 60, z: ROW, size: 16, face: Math.PI, name: 'Café Moda', by: 'Showcase · drawn in Surface' },
];
const INK = 0x3b3531, PENCIL = 0x958d82, PAPER = 0xf3eddf, ROADC = 0xa3a39b, ORANGE = 0xd9773f;

function readCity() { try { const r = JSON.parse(localStorage.getItem(KEY) || '{}'); return r && typeof r.plots === 'object' && r.plots ? r.plots : {}; } catch (e) { return {}; } }
function readDoc(id) { try { const d = JSON.parse(localStorage.getItem('ps-surface-doc-' + id)); return d && Array.isArray(d.planes) ? d : null; } catch (e) { return null; } }
function lessonsDone() {
  try { const kid = sessionStorage.getItem('ps.horizon.kids') === '1', pre = 'ps.preview.' + (kid ? 'kd' : 'op') + '.';
    return ['horizon', 'road', 'volume', 'windows-doors', 'first-house'].filter((k) => { try { return JSON.parse(localStorage.getItem(pre + k) || '{}').done === true; } catch (e) { return false; } }).length;
  } catch (e) { return 0; }
}
// two plots are open from the first visit; each Chapter 1 lesson opens one more; the last opens with a placed building
function unlocked(done, built) { return Math.min(LOTS.length, 2 + done + (built > 0 ? 1 : 0)); }

export function start(S) {
  const { THREE, scene, camera, canvas, cam } = S;
  const base = new THREE.Group(); base.name = 'city-base'; scene.add(base);
  const webgl = !!(S.renderer && S.renderer.isWebGLRenderer);
  const freeSignsOnly = new URLSearchParams(location.search).get('signs') === 'free'; // filming: keep only Build here signs // the canvas fallback paints in depth order and has no sprites
  const marks = new THREE.Group(); scene.add(marks);
  // a wide lens, bent like a sketch from a rooftop; without the needed graphics support the city stays a plain picture
  const FOV = 60, LENS = 35 * Math.tan(19 * Math.PI / 180) / Math.tan(FOV / 2 * Math.PI / 180), NEARER = Math.tan(19 * Math.PI / 180) / Math.tan(FOV / 2 * Math.PI / 180);
  camera.fov = FOV; camera.updateProjectionMatrix();
  const painter = webgl ? createPainter({ THREE, renderer: S.renderer, scene, camera, redraw: () => S.redraw() }) : null;
  if (painter) { document.body.classList.add('city-painted'); painter.start(); }
  let seed = 7; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);

  // ---------- pencil base ----------
  const fill = (c) => new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), fill(PAPER)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.4; ground.renderOrder = -3; base.add(ground);
  const painted = webgl; // the canvas fallback keeps the plain pencil base
  if (painted) ground.position.y = -2.5; // far below the painted ground, so the two never flicker in the map view
  const lineMat = (c, o) => new THREE.LineBasicMaterial({ color: c, transparent: o < 1, opacity: o });
  const seg = { ink: [], pencil: [], faint: [] };
  const L = (k, a, b) => seg[k].push(a[0], a[1], a[2], b[0], b[1], b[2]);
  const roads = [];
  const road = (x0, z0, x1, z1) => { roads.push([x0, z0, x1, z1]); };
  road(-96, -ROAD / 2, 96, ROAD / 2); // Artist Avenue
  for (const x of [-84, 84]) road(x - ROAD / 2, -96, x + ROAD / 2, 96); // cross streets
  for (const z of [-48, 48]) road(-96, z - ROAD / 2, 96, z + ROAD / 2); // back streets
  const roadGeo = [];
  for (const [x0, z0, x1, z1] of roads) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, -0.2, (z0 + z1) / 2); roadGeo.push(g);
    const horiz = x1 - x0 > z1 - z0;
    if (horiz) { L('ink', [x0, 0, z0], [x1, 0, z0]); L('ink', [x0, 0, z1], [x1, 0, z1]); for (let x = x0 + 2; x < x1 - 2; x += 6) L('pencil', [x, 0.01, (z0 + z1) / 2], [x + 3, 0.01, (z0 + z1) / 2]); }
    else { L('ink', [x0, 0, z0], [x0, 0, z1]); L('ink', [x1, 0, z0], [x1, 0, z1]); for (let z = z0 + 2; z < z1 - 2; z += 6) L('pencil', [(x0 + x1) / 2, 0.01, z], [(x0 + x1) / 2, 0.01, z + 3]); }
  }
  const mergeGeo = (list) => { // simple merge of non-indexed or indexed plane/box geometries
    let n = 0; const parts = list.map((g) => g.index ? g.toNonIndexed() : g); for (const g of parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3); let o = 0; for (const g of parts) { pos.set(g.attributes.position.array, o); o += g.attributes.position.array.length; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return out;
  };
  if (!painted) { const r = new THREE.Mesh(mergeGeo(roadGeo), fill(ROADC)); r.renderOrder = -2; base.add(r); }

  // pencil blocks around the avenue: boxes drawn as graphite edges over paper fill
  const boxes = [], edgeSrc = [], blocks = [], parks = [], trees = [], lamps = [];
  const blk = (x, z, w, d, h) => { blocks.push({ x, z, w, d, h }); const g = new THREE.BoxGeometry(w, h, d); g.translate(x, h / 2, z); boxes.push(g); edgeSrc.push(new THREE.EdgesGeometry(g)); };
  const free = (x, z, r) => !(Math.abs(z) < ROAD / 2 + r || [-84, 84].some((c) => Math.abs(x - c) < ROAD / 2 + r) || [-48, 48].some((c) => Math.abs(z - c) < ROAD / 2 + r));
  const reserved = (x, z) => (Math.abs(x) < 80 && Math.abs(z) < ROW + PLOT / 2 + 6) || LOTS.some((l) => Math.abs(x - l.x) < PLOT / 2 + 5 && Math.abs(z - l.z) < PLOT / 2 + 5) || SHOW.some((s) => Math.abs(x - s.x) < s.size / 2 + 6 && Math.abs(z - s.z) < s.size / 2 + 6);
  for (let gx = -140; gx <= 140; gx += 14) for (let gz = -140; gz <= 140; gz += 14) {
    const x = gx + (rnd() - 0.5) * 3, z = gz + (rnd() - 0.5) * 3, w = 7 + rnd() * 5, d = 7 + rnd() * 5;
    if (!free(x, z, Math.max(w, d) / 2 + WALK) || reserved(x, z)) continue;
    if (painted && z - d / 2 < RIVER.z1 + 6 && z + d / 2 > RIVER.z0 - 6) continue;
    if (painted && x - w / 2 < SITE.x1 && x + w / 2 > SITE.x0 && Math.abs(z) - d / 2 < SITE.z) continue;
    if (painted && (gx * 3 + gz * 5 + 700) % 112 === 0) { parks.push({ x: gx, z: gz }); continue; }
    const far = Math.hypot(x, z) > 120; if (far && rnd() < 0.35) continue;
    const near = Math.abs(z) < 60 && Math.abs(x) < 110;
    blk(x, z, w, d, (near ? 5 : 4) + rnd() * (near ? 14 : 24));
  }
  if (!painted) {
    const tones=[0xe4c5ad,0xe8d7b7,0xd0bead,0xd9c8ae,0xbfcfc1,0xd5b6a5,0xc8d0c9];
    for (let i=0;i<boxes.length;i++) { const mesh=new THREE.Mesh(boxes[i],fill(tones[i%tones.length]));mesh.userData.citySolid={height:blocks[i].h,width:blocks[i].w,depth:blocks[i].d};base.add(mesh); }
  }
  const eg = []; for (const g of edgeSrc) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i++) eg.push(p[i]); }
  // trees: a pencil ring and trunk, kept low-poly so hundreds stay cheap
  for (let i = 0; i < 90; i++) {
    const x = (rnd() - 0.5) * 220, z = (rnd() < 0.5 ? -1 : 1) * (ROAD / 2 + 1.2), along = true;
    const tx = along ? Math.round(x / 6) * 6 : x; if ([-84, 84].some((c) => Math.abs(tx - c) < 6) || Math.abs(tx) > 80 || LOTS.some((l) => Math.abs(tx - l.x) < 3) || reserved(tx, z * 3)) continue;
    const r = 1.3 + rnd() * 0.6, h = 3.2 + rnd();
    if (painted) continue;
    L('pencil', [tx, 0, z], [tx, h - r, z]);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = (k + 1) / 10 * Math.PI * 2; L('faint', [tx + Math.cos(a) * r, h, z + Math.sin(a) * r], [tx + Math.cos(b) * r, h, z + Math.sin(b) * r]); L('faint', [tx + Math.cos(a) * r, h + Math.sin(a) * r * 0.8, z], [tx + Math.cos(b) * r, h + Math.sin(b) * r * 0.8, z]); }
  }
  let look = null, gallery = null, town = null; const pads = [];
  if (painted) {
    // street trees skip the plots; parks and the river bank get their own
    for (const z of [-ROAD / 2 - 1.4, ROAD / 2 + 1.4, -48 - ROAD / 2 - 1.4, 48 + ROAD / 2 + 1.4]) for (let x = -78; x <= 78; x += 8) if (!LOTS.some((l) => Math.abs(x - l.x) < 5) && !SHOW.some((q) => Math.abs(x - q.x) < 9)) trees.push({ x: x + (rnd() - 0.5), z, r: 1.2 + rnd() * 0.5 });
    for (const p of parks) for (const [dx, dz] of [[-4.6, -4.2], [4.4, -4.6], [-4.2, 4.4], [4.8, 4.1], [0.5, -5.2]]) trees.push({ x: p.x + dx, z: p.z + dz, r: 1.1 + rnd() * 1.1 });
    for (let x = -150; x <= 150; x += 7) trees.push({ x: x + rnd() * 3, z: RIVER.z1 + 4.5, r: 1.4 + rnd() * 0.8 }, { x: x + rnd() * 3, z: RIVER.z0 - 4.5, r: 1.4 + rnd() * 0.8 });
    for (let x = -72; x <= 72; x += 24) lamps.push({ x, z: -ROAD / 2 - 0.8 }, { x, z: ROAD / 2 + 0.8 });
    for (const x of [-89, -79, 79, 89]) for (let z = -90; z <= 90; z += 30) if (Math.abs(z) > 8) lamps.push({ x, z });
    look = createLook({ THREE, scene, base, roads, blocks, parks, trees, lamps });
    ground.material.color.set(0xdfe0c4); look.tint(ground.material, 0x3c4872);
    gallery = createGallery({ THREE, scene, painted: !!painter, renderer: S.renderer, redraw: () => S.redraw() });
    // the finished town replaces every simple piece except the plots; plots become paved, and free ones keep a soft light
    town = createTown({ THREE, scene, painted: !!painter, reach: () => cam.r, redraw: () => S.redraw(), onReady() {
      if (painter) painter.skyReady();
      for (const c of [...base.children]) if (!c.userData.pad) { base.remove(c); if (c.geometry) c.geometry.dispose(); }
      for (const p of pads) { p.visible = p.userData.pad === 'open'; p.material.transparent = true; p.material.opacity = 0.42; p.material.depthWrite = false; if (painter) soft(THREE, p.material, false); }
    } });
  }
  const lines = (arr, c, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return new THREE.LineSegments(g, lineMat(c, o)); };
  base.add(...(painted?[lines(eg, PENCIL, 0.75)]:[]), lines(seg.ink, INK, 0.55), lines(seg.pencil, PENCIL, 0.7), lines(seg.faint, 0x7f9a7c, 0.6));

  // ---------- sprites: plot signs ----------
  function sign(text, sub, color, w = 300) {
    const c = document.createElement('canvas'); c.width = w * 2; c.height = 224; const g = c.getContext('2d'); g.scale(2, 2);
    g.fillStyle = color; g.beginPath(); g.roundRect(4, 6, w - 8, 100, 50); g.fill();
    g.fillStyle = '#fffaf0'; g.textAlign = 'center'; g.font = '600 34px system-ui,sans-serif'; g.fillText(text, w / 2, sub ? 52 : 68, w - 48);
    if (sub) { g.font = '24px system-ui,sans-serif'; g.globalAlpha = 0.85; g.fillText(sub, w / 2, 86, w - 56); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 50; s.scale.set(w / 44, 112 / 44, 1);
    // a sign the camera walks into would fill the whole phone screen: let it melt away as it comes close
    const at = new THREE.Vector3(), eye = new THREE.Vector3();
    s.material.depthWrite = false;
    // the painter keeps depth in the picture's alpha and inks its edges: a half-faded sign must leave that untouched
    Object.assign(s.material, { blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    s.onBeforeRender = (r, sc, view) => { const d = at.setFromMatrixPosition(s.matrixWorld).distanceTo(eye.setFromMatrixPosition(view.matrixWorld)), wide = s.scale.x * view.projectionMatrix.elements[0] / (2 * Math.max(d, 0.1)), k = Math.min(1, Math.max(0, (0.68 - wide) / 0.24)); s.material.opacity = k * k * (3 - 2 * k); s.material.blending = k < 0.999 ? THREE.CustomBlending : THREE.NormalBlending; };
    return s;
  }

  // ---------- plots ----------
  const hits = gallery ? [gallery.hit] : [];
  const plots = readCity();
  const done = lessonsDone();
  const built = LOTS.map((l, i) => { const p = plots[i]; const d = p && p.doc ? readDoc(p.doc) : null; return d && d.planes.some((q) => q.strokes && q.strokes.length) ? { rec: p, doc: d } : null; });
  const open = unlocked(done, built.filter(Boolean).length);
  const plotMeta = [];
  LOTS.forEach((l, i) => {
    const isOpen = i < open, mine = built[i];
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(PLOT, PLOT), fill(mine ? 0xfffbf2 : isOpen ? 0xfbf3e3 : 0xebe5d7)); pad.rotation.x = -Math.PI / 2; pad.position.set(l.x, 0.005, l.z); pad.renderOrder = -1; pad.userData.pad = mine ? 'mine' : isOpen ? 'open' : 'locked'; pads.push(pad); base.add(pad); if (look) look.tint(pad.material);
    const h = PLOT / 2, edge = [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]], dash = [];
    for (let k = 0; k < 4; k++) { const [a, b] = [edge[k], edge[k + 1]]; for (let t = 0; t < 1; t += 0.125) { const t2 = t + 0.07; dash.push(l.x + a[0] + (b[0] - a[0]) * t, 0.03, l.z + a[1] + (b[1] - a[1]) * t, l.x + a[0] + (b[0] - a[0]) * t2, 0.03, l.z + a[1] + (b[1] - a[1]) * t2); } }
    const edge2 = lines(dash, mine ? INK : isOpen ? ORANGE : PENCIL, mine ? 0.35 : 0.9); if (painter) { edge2.material.transparent = true; soft(THREE, edge2.material, false); } marks.add(edge2);
    const label = mine ? sign((mine.rec.name || 'My building').slice(0, 22), /^Plot \d$/.test(mine.rec.name || '') ? 'by you' : 'Plot ' + (i + 1) + ' · by you', '#17594e')
      : isOpen ? sign('+  Build here', 'Plot ' + (i + 1), '#c86a35', 260) : sign('Locked', i - 2 < 5 ? 'Lesson 1.' + (i - 1) : 'First building', '#8b857b', 200);
    if (!isOpen && !mine) label.scale.multiplyScalar(0.75);
    label.position.set(l.x, mine ? 0 : 3.2, l.z); label.userData.plot = i; if (webgl && !(freeSignsOnly && (mine || !isOpen))) marks.add(label);
    plotMeta.push({ i, l, open: isOpen, mine, label });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(PLOT, 14, PLOT), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(l.x, 7, l.z); hit.userData.plot = i; scene.add(hit); hits.push(hit);
  });
  SHOW.forEach((s) => {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(s.size, s.size), fill(0xfffbf2)); pad.rotation.x = -Math.PI / 2; pad.position.set(s.x, 0.005, s.z); pad.renderOrder = -1; pad.userData.pad = 'show'; pads.push(pad); base.add(pad);
    const label = sign(s.name, s.by, '#2c4f63', 330); label.position.set(s.x, 0, s.z); if (webgl && !freeSignsOnly) marks.add(label); s.label = label;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(s.size, 16, s.size), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(s.x, 8, s.z); hit.userData.show = s.id; scene.add(hit); hits.push(hit);
  });

  // ---------- compose: every drawing keeps its own pages, moved onto its plot ----------
  let entries = [];
  const shared = []; // artists' buildings from the shared city, filled in once they load
  function compose() {
    entries = [];
    const L0 = (S.doc && S.doc.planes[0]) || null;
    const lite = matchMedia('(max-width: 700px)').matches || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    SHOW.forEach((s) => { const d = s.id === 'kaede' ? S.kaede({ bare: lite }) : S.cafe(); entries.push({ d, x: s.x, z: s.z, size: s.size - 1, real: true, face: s.face, label: s.label }); });
    plotMeta.forEach((m) => { if (m.mine) entries.push({ d: m.mine.doc, x: m.l.x, z: m.l.z, size: PLOT - 1.5, face: m.l.face, label: m.label, mine: m.i }); });
    shared.forEach((s2, i) => { const lab = webgl ? sign((s2.name || 'Building').slice(0, 22), 'by ' + s2.artist, '#17594e') : null; if (lab) { lab.position.set(s2.x, 0, s2.z); marks.add(lab); } entries.push({ d: s2.doc, x: s2.x, z: s2.z, size: PLOT - 1.5, face: 0, label: lab, shared: i }); });
  let nextId = 2;
    const planes = L0 ? [L0] : [];
    for (const e of entries) {
      const map = new Map(); for (const p of e.d.planes) map.set(p.id, nextId++);
      e.ids = [];
      for (const p of e.d.planes) { const c = JSON.parse(JSON.stringify(p)); c.id = map.get(p.id); if (c.parent != null) c.parent = map.get(c.parent) ?? c.parent; c.cityM = [e.x, 0, e.z, 1, e.face]; planes.push(c); e.ids.push(c.id); }
    }
    const city = Object.assign({}, S.doc, { planes, next: nextId, active: L0 ? L0.id : 1, guides: false, solidInk: true, vp: false, name: 'Artist City', mode: 'pro', lens: LENS });
    S.show(city);
    // fit each drawing: centre it, stand it on the ground, shrink it only if it is wider than its plot
    const box = new THREE.Box3(), tmp = new THREE.Box3();
    for (const e of entries) {
      box.makeEmpty();
      for (const id of e.ids) { const o = S.objs.get(id); if (!o) continue; o.group.updateMatrixWorld(true); o.strokes.traverse((c) => { if (c.isMesh && c.geometry) { c.geometry.computeBoundingBox(); if (c.geometry.boundingBox) box.union(tmp.copy(c.geometry.boundingBox).applyMatrix4(c.matrixWorld)); } }); }
      if (box.isEmpty()) continue;
      const size = box.getSize(new THREE.Vector3()), wide = Math.max(size.x, size.z, 0.01);
      // showcases keep real metres; an artist's small sketch is enlarged to read as a building, a huge one shrinks to its plot
      const k = e.real ? Math.min(1, e.size / wide) : Math.min(e.size / wide, Math.max(1, 10 / wide));
      const cx = (box.min.x + box.max.x) / 2 - e.x, cz = (box.min.z + box.max.z) / 2 - e.z, minY = box.min.y;
      for (const p of city.planes) if (e.ids.includes(p.id)) p.cityM = [e.x - cx * k, -minY * k, e.z - cz * k, k, e.face];
      e.top = (box.max.y - minY) * k; e.fit = { size: [+size.x.toFixed(1), +size.y.toFixed(1), +size.z.toFixed(1)], k: +k.toFixed(2) };
      if (e.label) e.label.position.y = Math.max(3, e.top + 2.2);
    }
    if (look) look.contact(entries.filter((e) => e.fit).map((e) => { const a = e.fit.size[0] * e.fit.k, b = e.fit.size[2] * e.fit.k, turned = Math.abs(Math.cos(e.face)) < 0.5; return { x: e.x, z: e.z, w: turned ? b : a, d: turned ? a : b }; }));
    S.placeAll(); S.redraw();
  }
  compose();

  // ---------- camera ----------
  const tall = innerWidth < innerHeight;
  const from = (eye, t) => { const d = eye.map((v, i) => v - t[i]), r = Math.hypot(...d); return { t, r, theta: Math.atan2(d[0], d[2]), phi: Math.acos(d[1] / r) }; };
  const arriving = !!document.getElementById('city-enter'); // the entrance drawing is in front (surface-city-enter.js)
  const VIEWS = {
    dawn: from([196, 70, 12], [-30, 10, -4]), // exactly what the entrance drawing shows: change it and tools/city-enter has to run again
    overview: { t: [-42, 0, 0], r: tall ? 205 : 125, theta: Math.PI / 2 + 0.12, phi: 0.66 },
    avenue: from([148, 41, 15], [-30, 3, -7]), // from the roofs at the far end: the avenue leads the eye to the gallery
    gallery: { t: [-116, 11, 0], r: tall ? 58 : 38, theta: Math.PI / 2, phi: 1.42 }, // straight on: every arch closes on one point
  };
  // composed viewpoints, each one a kind of perspective an artist can sit down and draw
  const SCENES = [
    ['Over the roofs', 'Five-point: the edges bend', VIEWS.avenue],
    ['Looking up', 'Three-point: walls lean together', from([70, 1.7, -47.6], [47, 12.5, -48.6])],
    ['The avenue', 'One-point: everything meets at the gallery', from([62, 3.2, 2.6], [-100, 27, -1])],
    ['From the hill', 'High eye level: the town as a map', from([24, 47, -132], [-26, 2, 6])],
    ['Street corner', 'Two-point: two ways to vanish', from([97, 2.6, -36], [72, 7.5, -58])],
    ['The museum quarter', 'Two-point: four museums on one square', from([46, 24, 262], [-10, 3, 196])],
    ['Across the river', 'A low horizon and a long skyline', from([46, 5.5, 149], [-16, 17, 40])],
    ['Where the road ends', 'A door to a city that hangs upside down', from([80, 3.6, 214], [97, 5, 212])],
    ['The last door', 'Behind it the night begins to turn', from([-80, 3.6, 214], [-97, 5, 212])],
    ['The evening door', 'At the end of the park: a town of long shadows', from([2, 3.4, 282], [0, 5, 301])],
  ];
  let anim = null;
  function fly(v, ms = 900) {
    S.stopGoal(); if (cam.follow) cam.follow.stop();
    const from = { t: cam.target.clone(), r: cam.r, theta: cam.theta, phi: cam.phi };
    let dth = v.theta - from.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
    anim = { from, to: { t: new THREE.Vector3(...v.t), r: v.r, theta: from.theta + dth, phi: v.phi }, t0: performance.now(), ms };
  }
  // bounds are applied inside applyCamera, so a finger pushing past the limit cannot make the view shake
  cam.maxR = 330;
  cam.limit = () => {
    const m = (v, a, b) => Math.min(b, Math.max(a, v));
    if (cam.film) { if (camera.far !== 2200) { camera.near = 0.2; camera.far = 2200; camera.updateProjectionMatrix(); } return; }
    if (cam.room && cam.room.wide && !cam.eyes) { // a whole world: the eye stays above its ground
      const q = cam.room; cam.r = m(cam.r, 3, 26); cam.phi = m(cam.phi, 0.4, Math.min(2.3, Math.acos(m((0.55 - cam.target.y) / cam.r, -1, 1)))); cam.target.set(m(cam.target.x, -q.x, q.x), m(cam.target.y, -4, 8), m(cam.target.z, q.z0, q.z1)); if (Math.abs(camera.near - 0.2) > 0.01 || camera.far !== 2200) { camera.near = 0.2; camera.far = 2200; camera.updateProjectionMatrix(); } return;
    }
    if (cam.room && !cam.eyes) { // inside a museum the walls hold the view
      const q = cam.room; cam.r = m(cam.r, 0.4, 15); cam.phi = m(cam.phi, 0.35, Math.min(2.2, Math.acos(m((0.5 - cam.target.y) / cam.r, -1, 1)))); cam.target.set(m(cam.target.x, -q.x, q.x), m(cam.target.y, -4, 5), m(cam.target.z, q.z0 - 5, q.z1 + 5)); if (Math.abs(camera.near - 0.1) > 0.01) { camera.near = 0.1; camera.updateProjectionMatrix(); } return;
    }
    if (cam.eyes) { // through the walker's eyes: the eye stays in the head, whatever way it looks
      const q = cam.eyes; cam.r = 5; cam.phi = m(cam.phi, 0.7, 2.35); const s = Math.sin(cam.phi) * 5; cam.target.set(q.x - s * Math.sin(cam.theta), q.y - 5 * Math.cos(cam.phi), q.z - s * Math.cos(cam.theta));
      if (Math.abs(camera.near - 0.15) > 0.01) { camera.near = 0.15; camera.updateProjectionMatrix(); } return;
    }
    cam.r = m(cam.r, 5, 330 * NEARER); cam.phi = m(cam.phi, 0.12, Math.min(2.5, Math.acos(m(((cam.look === -1 ? 0.6 : 1.4) - cam.target.y) / cam.r, -1, 1)))); // the eye never sinks below the street, but it may look up
    cam.target.set(m(cam.target.x, -230, 230), m(cam.target.y, cam.look === -1 ? -4 : 0, 30), m(cam.target.z, -230, 310));
    // a near plane that follows the distance keeps far, almost-touching surfaces from flickering
    const near = m(cam.r * 0.02, 0.2, 5); if (Math.abs(camera.near - near) > near * 0.05 || camera.far !== 2200) { camera.near = near; camera.far = 2200; camera.updateProjectionMatrix(); }
  };
  function loop(now) {
    if (anim) {
      const u = Math.min(1, (now - anim.t0) / anim.ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      cam.target.lerpVectors(anim.from.t, anim.to.t, e); cam.r = anim.from.r + (anim.to.r - anim.from.r) * e;
      cam.theta = anim.from.theta + (anim.to.theta - anim.from.theta) * e; cam.phi = anim.from.phi + (anim.to.phi - anim.from.phi) * e;
      S.applyCamera(); if (u === 1) anim = null;
    }
    // signs of places that are far down the street do not float in front of the houses
    if (camera.position.y !== loop.y || camera.position.x !== loop.x || camera.position.z !== loop.z) { loop.x = camera.position.x; loop.y = camera.position.y; loop.z = camera.position.z; for (const l of marks.children) if (l.isSprite) { const d = l.position.distanceTo(camera.position); l.visible = loop.y > 26 || (l.userData.museum ? d < 170 && d > 14 : d < 90); } }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  const placed = new URLSearchParams(location.search).get('placed');
  const focus = (x, z, top = 8) => ({ t: [x, Math.min(8, top * 0.45), z], r: Math.max(26, top * 2.6) * NEARER * 1.1, theta: Math.atan2(x * 0.15 + 0.35, 1) + (z > 0 ? 0 : 0), phi: 1.2 });
  const first = arriving ? VIEWS.dawn : VIEWS.overview; Object.assign(cam, { theta: first.theta, phi: first.phi, r: first.r }); cam.target.set(...first.t); S.applyCamera();
  const track = (n) => { try { window.psTrack && window.psTrack(n); } catch (e) {} };
  track('city-open');
  if (placed != null && LOTS[+placed]) { track('city-building-placed'); track('city-buildings-' + built.filter(Boolean).length); }
  // the drawing comes alive because the view starts to move: down from the hill, onto the avenue or to the building that was just placed
  let entered = false;
  function enter() {
    if (entered) return; entered = true;
    if (placed != null && LOTS[+placed]) { const e = entries.find((x) => x.mine === +placed); setTimeout(() => fly(viewFor(LOTS[+placed], e && e.top), arriving ? 3000 : 1600), 400); setTimeout(() => S.toast('Your building is in the city · plot ' + (+placed + 1)), arriving ? 2600 : 900); }
    else setTimeout(() => fly(VIEWS.avenue, arriving ? 3800 : 1800), arriving ? 250 : 300);
  }
  if (!arriving) enter();
  function viewFor(l, top = 8) { const side = l.z < 0 ? 1 : -1, tall = innerWidth < innerHeight; return { t: [l.x, Math.min(8, top * 0.5) + (tall ? 3 : 0), l.z + side * 2], r: Math.max(tall ? 62 : 38, top * 3 + 22), theta: side > 0 ? 0.42 : Math.PI + 0.42, phi: 1.16 }; }

  // ---------- UI ----------
  const ui = document.createElement('div'); ui.className = 'city-ui'; ui.id = 'city-ui';
  const count = built.filter(Boolean).length;
  ui.innerHTML = `<header class="city-head"><div><small>ARTIST CITY · DISTRICT 1</small><h1>Artist Avenue</h1></div><span class="city-count">${count} of ${LOTS.length} plots built</span></header>
    <nav class="city-views" aria-label="City views"><button data-v="avenue">Street</button><button data-v="overview">Map</button>${gallery ? '<button id="city-gallery">Gallery</button><button id="city-scenes" aria-label="Next viewpoint">✦ Views</button>' : ''}${look ? '<button id="city-night" aria-pressed="false" aria-label="Night lights">☾</button>' : ''}</nav>
    <section class="city-card" hidden role="dialog" aria-live="polite"><button class="city-x" aria-label="Close">×</button><div class="city-card-body"></div></section>
    <p class="city-help">${webgl?"Tap the street to walk · drag to look · 🚶 to stroll":"Drag to orbit · pinch or scroll to zoom · lightweight mode"}</p>`;
  document.body.append(ui);
  startCalm(ui, canvas);
  const nightBtn = ui.querySelector('#city-night');
  if (nightBtn) {
    const setNight = (on) => { look.setNight(on); gallery.setNight(on); town.setNight(on); if (painter) painter.setNight(on); nightBtn.textContent = on ? '☀' : '☾'; nightBtn.setAttribute('aria-pressed', String(on)); nightBtn.setAttribute('aria-label', on ? 'Daylight' : 'Night lights'); try { localStorage.setItem('ps-city-night', on ? '1' : ''); } catch (e) {} S.redraw(); };
    nightBtn.onclick = () => { setNight(nightBtn.getAttribute('aria-pressed') !== 'true'); track('city-night'); };
    try { if (localStorage.getItem('ps-city-night') === '1') setNight(true); } catch (e) {}
  }
  const card = ui.querySelector('.city-card'), body = card.querySelector('.city-card-body');
  // One studio/profile for buildings, gallery and passport. No new account or storage.
  const openMyStudio = (sketch) => import('./surface-city-studio.mjs?v=7').then((m) => {
    const own = plotMeta.find(p => p.mine), free = plotMeta.find(p => p.open && !p.mine);
    card.hidden = true;
    m.openStudio({ kind: 'mine', title: 'My studio', plot: own?.i, sketch, localOnly: true,
      onBuild: !own && free ? () => showPlot(free.i) : undefined,
      onGallery: gallery && !document.body.classList.contains('in-museum') && !document.body.classList.contains('in-gallery') ? showGallery : undefined,
      onExhibition: gallery && !document.body.classList.contains('in-museum') && !document.body.classList.contains('in-gallery') ? showGallery : undefined });
  }).catch(() => S.toast('Could not open your studio. Please try again.'));
  const expedition = startExpedition({ ui, canvas, toast: S.toast, profile: () => import('./surface-city-studio.mjs?v=7').then(m=>m.readProfile()), actions: {
    Studio: { available: () => true, run: openMyStudio },
    Gallery: { available: () => !!gallery, run: () => showGallery() },
    Events: { available: () => { try { return sessionStorage.getItem('ps.horizon.kids')!=='1' && !['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode); } catch { return false; } }, run: () => location.assign('../../community/?from=surface#events') },
    Bus: { available: () => !!cam.quarter?.bus, run: () => cam.quarter?.bus?.() },
    Museums: { available: () => !!cam.quarter?.enter, run: () => { const i = expedition.state().stamps.findIndex(s => !s.visited); showMuseum(i < 0 ? 1 : i + 1); } },
    Letters: { available: () => !!cam.quarter?.letters, run: () => cam.quarter.letters() },
    Build: { available: () => true, run: () => { const m = plotMeta.find(p => p.open && !p.mine); showPlot(m ? m.i : 0); } }
  }});
  startLiving({ui,canvas,cam,scenes:SCENES,fly,expedition,toast:S.toast,nightBtn});
  built.forEach((b, i) => { if (b) expedition.earn('building', String(i), true); });
  ui.querySelector('.city-x').onclick = () => { card.hidden = true; };
  // "Go inside": the little figure walks to the door, then the studio window opens
  body.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-enter]'); if (!b) return;
    const sh = b.dataset.enter === 'show' ? SHOW.find((x) => x.id === b.dataset.show) : null, sd = b.dataset.enter === 'shared' ? shared[+b.dataset.shared] : null, pi = +b.dataset.plot, l = sh || sd || LOTS[pi];
    const open = () => import('./surface-city-studio.mjs?v=7').then((m) => {
      card.hidden = true;
      if (sh) m.openStudio({ kind: 'show', title: sh.name, text: 'A showcase building drawn in Surface by the Perspective Sketch team.', href: '../surface/?cafe=' + (sh.id === 'kaede' ? 'kaede' : '1') });
      else if (sd) m.openStudio({ kind: 'visit', studio: sd.studio, artist: sd.artist });
      else m.openStudio({ kind: 'mine', plot: pi, title: (plotMeta[pi].mine && plotMeta[pi].mine.rec.name) || 'My building' });
    });
    const size = sh ? sh.size : PLOT;
    if (window.__cityPeople) window.__cityPeople.walkTo(l.x, l.z + (l.z < 0 ? 1 : -1) * (size / 2 + 1.5), open); else open();
  });
  ui.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { card.hidden = true; fly(VIEWS[b.dataset.v]); }; });
  // ---------- the Vanishing Point Gallery: walk from work to work ----------
  let tour = null, galleryPlan = null;
  const galleryWorks = async () => {
    const own = [], add = [], m = await import('./surface-city-studio.mjs?v=7');
    const p = m.readProfile(); if (p) p.works.forEach((w) => own.push({ ...w, artist: (p.name || 'You') + ' · you' }));
    try {
      const { cloud } = await import('./surface-city-cloud.mjs'), rows = await cloud.list(), ids = [...new Map((Array.isArray(rows) ? rows : []).map((r) => [r.studio, r])).values()].slice(0, 6);
      for (const r of ids) { const st = await cloud.studio(r.studio).catch(() => null); for (const w of (st && Array.isArray(st.works) ? st.works : []).slice(0, 3)) if (w && m.isPicture(w.image)) add.push({ title: String(w.title || '').slice(0, 80), medium: String(w.medium || '').slice(0, 20), image: w.image, artist: String(r.artist || 'Artist').slice(0, 40), studio: r.studio }); }
    } catch (e) { /* offline: the showcase and your own works still hang */ }
    const show = [{ title: 'Café Kaede', medium: 'Drawn in Surface', artist: 'Showcase', image: 'art/kaede.jpg' }, { title: 'Café Moda', medium: 'Drawn in Surface', artist: 'Showcase', image: 'art/moda.jpg' }].map((w) => ({ ...w, image: new URL(w.image, import.meta.url).href }));
    const seen = new Set(), all = [...own, ...add].filter((w) => !seen.has(w.image) && seen.add(w.image)).slice(0, gallery.max - 3);
    return [...all, ...show, { empty: true, title: 'Your painting here', artist: 'This place is free' }];
  };
  function showGallery(plan) {
    galleryPlan = Array.isArray(plan?.works) && plan.works.length ? plan : null;
    fly(VIEWS.gallery, 1600); if (window.__cityPeople) window.__cityPeople.walkTo(-94, 7);
    body.innerHTML = '<small>THE END OF THE AVENUE</small><h2>Vanishing Point Gallery</h2><p>Eleven arches, each smaller than the last, all closing on one point of light. Inside hang the paintings of the city’s artists.</p><button class="city-go" data-gallery>Enter the gallery →</button>';
    if(galleryPlan){body.querySelector('small').textContent='PRIVATE EXHIBITION';body.querySelector('h2').textContent=galleryPlan.title;body.querySelector('p').textContent=galleryPlan.works.length+' selected works in your private tour. Nothing is published.';body.querySelector('[data-gallery]').textContent='Enter private exhibition →';}
    else {
      const studio=document.createElement('button');studio.className='city-go';studio.textContent='Curate my exhibition';studio.onclick=()=>openMyStudio();body.append(studio);
      import('./surface-city-studio.mjs?v=7').then(m=>{if(!card.hidden&&!galleryPlan&&body.querySelector('[data-gallery]')&&!body.querySelector('[data-community]')&&m.communityAllowed()){const a=document.createElement('a');a.className='city-go';a.dataset.community='1';a.textContent='Community exhibition · 18+';a.href=m.communityLink();body.append(a);const events=document.createElement('a');events.className='city-go';events.textContent='Live events · 18+';events.href='../../community/?from=surface#events';body.append(events);}}).catch(()=>{});
    }
    card.hidden = false; track('gallery-view');
  }
  async function enterGallery() {
    const plan=galleryPlan;galleryPlan=null;card.hidden = true; track('gallery-enter'); document.body.classList.add('in-gallery'); marks.visible = false; const pg = scene.getObjectByName('city-people'); if (pg) pg.visible = false;
    fly({ t: [-134, 5, 0], r: tall ? 21 : 15, theta: Math.PI / 2, phi: 1.5 }, 2200);
    const bar = document.createElement('section'); bar.className = 'gal-bar'; bar.setAttribute('aria-label', 'Gallery tour');
    bar.innerHTML = '<button data-g="-1" aria-label="Previous work">‹</button><div aria-live="polite"><b>Vanishing Point Gallery</b><span>Hanging the works…</span></div><button data-g="1" aria-label="Next work">›</button><button class="gal-exit">Leave</button>'; ui.append(bar);
    const me = tour = { i: -1, works: [], bar }; if(plan){bar.querySelector('b').textContent=plan.title;bar.setAttribute('aria-label','Private exhibition: '+plan.title);}
    me.leave = () => { if (tour !== me) return; tour = null; bar.remove(); document.body.classList.remove('in-gallery'); marks.visible = true; const g = scene.getObjectByName('city-people'); if (g) g.visible = true; fly(VIEWS.gallery, 1500); S.redraw(); };
    bar.querySelector('.gal-exit').onclick = me.leave;
    me.go = (i) => { if (!me.works.length) return; me.i = (i + me.works.length) % me.works.length; const w = me.works[me.i]; bar.querySelector('b').textContent = w.title || 'Untitled'; bar.querySelector('span').textContent = [plan?.title,w.artist,w.medium].filter(Boolean).join(' · ') + ' · ' + (me.i + 1) + ' / ' + me.works.length; fly(gallery.viewOf(me.i, innerWidth < innerHeight), 1300); };
    bar.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => me.go(me.i < 0 ? (b.dataset.g === '1' ? 0 : -1) : me.i + +b.dataset.g); });
    const works = plan ? plan.works.slice(0,gallery.max) : await galleryWorks(); if (tour !== me) return;
    me.works = works; gallery.hangWorks(works); expedition.earn('gallery','vanishing-point'); bar.querySelector('span').textContent = (plan?works.length:works.length-1) + ((plan?works.length:works.length-1)===1?' work':' works') + ' · tap › to walk';
  }
  function openWork(i) {
    const w = tour.works[i]; if (!w) return; if (tour.i !== i) { tour.go(i); return; }
    if (w.empty) import('./surface-city-studio.mjs?v=7').then((m) => m.openStudio({ kind: 'mine', title: 'My studio' }));
    else if (w.studio) import('./surface-city-studio.mjs?v=7').then((m) => m.openStudio({ kind: 'visit', studio: w.studio, artist: w.artist }));
  }
  body.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('[data-gallery]')) enterGallery(); });
  if (gallery) ui.querySelector('#city-gallery').onclick = showGallery;
  if (gallery) {
    let at = 0; const cap = document.createElement('div'); cap.className = 'city-cap'; cap.setAttribute('role', 'status'); cap.hidden = true; ui.append(cap);
    const scene2 = (i) => { at = (i + SCENES.length) % SCENES.length; const [name, note, v] = SCENES[at]; card.hidden = true; fly(v, 1900); cap.innerHTML = '<b></b><span></span>'; cap.firstChild.textContent = name; cap.lastChild.textContent = note; cap.hidden = false; clearTimeout(scene2.t); scene2.t = setTimeout(() => { cap.hidden = true; }, 5200); track('city-view-' + (at + 1)); };
    ui.querySelector('#city-scenes').onclick = () => scene2(at + 1); window.__cityScene = scene2;
  }
  // the museums across the river
  if (gallery) MUSEUMS.forEach((M, i) => {
    if (!M) return; const h = new THREE.Mesh(new THREE.BoxGeometry(32, 26, 30), new THREE.MeshBasicMaterial({ visible: false })); h.position.set(M.x, 13, 177); h.userData.museum = i; scene.add(h); hits.push(h);
    const l = sign(M.name, M.painter + ' · ' + M.years, '#17594e', 470); l.position.set(M.x, i === 2 ? 28 : i === 3 ? 19 : 25, 192); l.scale.multiplyScalar(1.25); l.userData.museum = i; marks.add(l);
  });
  function showMuseum(i, arrived) {
    const M = MUSEUMS[i], q = cam.quarter; if (!M) return; if (q && (arrived || q.far(i) > 26)) fly(from(...M.view), 1500); const far = q && q.far(i) > 60;
    body.innerHTML = `<small>MUSEUM QUARTER</small><h2>${esc(M.name)}</h2><p>${esc(M.text)}</p>${far ? '<button class="city-go" data-ride="' + M.id + '">Take the bus there →</button><button class="city-go quiet" data-museum="' + i + '">Go straight in →</button>' : '<button class="city-go" data-museum="' + i + '">Go in →</button>'}`; card.hidden = false; track('museum-card-' + M.id);
  }
  cam.quarter = Object.assign(cam.quarter || {}, { card: showMuseum });
  // the two doors where the road ends
  if (gallery) for (const i of [5, 6, 8]) { const W = WORLDS[i], h = new THREE.Mesh(new THREE.BoxGeometry(W.out ? 4 : 8, 11, W.out ? 8 : 4), new THREE.MeshBasicMaterial({ visible: false })); h.position.set(W.door[0], 5.5, W.door[1]); h.userData.world = i; scene.add(h); hits.push(h); const l = sign(W.name, W.out ? 'Where the road ends' : 'Where the park ends', W.sign, 500); l.position.set(W.door[0], 12.6, W.door[1]); l.userData.museum = i; marks.add(l); }
  function showWorld(i) { const W = WORLDS[i]; fly(W.out ? from([W.door[0] - W.out * 15, 3.4, W.door[1] + 1.5], [W.door[0], 4.4, W.door[1]]) : from([1.5, 3.4, W.door[1] - 16], [W.door[0], 4.4, W.door[1]]), 1600); body.innerHTML = `<small>${W.out ? 'WHERE THE ROAD ENDS' : 'WHERE THE PARK ENDS'}</small><h2>${esc(W.name)}</h2><p>${esc(W.text)}</p><button class="city-go" data-world="${i}">Step through →</button>`; card.hidden = false; track('world-card-' + W.id); }
  body.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-museum],[data-ride],[data-world]'); if (!b || !cam.quarter.enter) return; card.hidden = true; if (b.dataset.world) cam.quarter.world(+b.dataset.world); else if (b.dataset.ride) cam.quarter.ride(b.dataset.ride); else cam.quarter.enter(+b.dataset.museum); });

  // tapping a building also sends your little figure to the pavement in front of it
  const walkNear = (l, size) => { if (window.__cityPeople) window.__cityPeople.walkTo(l.x, l.z + (l.z < 0 ? 1 : -1) * (size / 2 + 1.5)); };
  // ready buildings: pick one, change it in Surface, bring it back to this plot
  const shelf = (i) => `<div class="city-ready">${TEMPLATES.map((t) => `<a href="../surface/?plot=${i}&tpl=${t.id}"><img src="${new URL('templates/' + t.id + '.webp?v=1', import.meta.url).href}" alt="" width="150" height="150" loading="lazy"><b>${esc(t.name)}</b><span>${esc(t.note)}</span></a>`).join('')}</div>`;
  let round = 0;
  function walkRound(i) { // all four sides and the roof, one after the other
    const l = LOTS[i], e = entries.find((x) => x.mine === i), top = (e && e.top) || 8, me = ++round, r = Math.max(tall ? 46 : 30, top * 2.1 + 14), t = [l.x, Math.min(9, top * 0.5), l.z], base = l.face;
    [[0, 1.2], [1, 1.2], [2, 1.2], [3, 1.2], [3.6, 0.5], [4.4, 1.12]].forEach(([k, phi], n) => setTimeout(() => { if (me === round) fly({ t, r, theta: base + k * Math.PI / 2, phi }, 1300); }, n * 1750));
  }
  canvas.addEventListener('pointerdown', () => { round++; });
  body.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-round],[data-shelf]'); if (!b) return; if (b.dataset.round) { card.hidden = true; walkRound(+b.dataset.round); track('city-four-sides'); } else { const i = +b.dataset.shelf; body.innerHTML = `<small>PLOT ${i + 1}</small><h2>Choose a new building</h2><p>It takes the place of the one on this plot. Your old drawing stays in My drawings.</p>` + shelf(i); } });
  function showPlot(i) {
    const m = plotMeta[i], e = entries.find((x) => x.mine === i);
    walkNear(m.l, PLOT);
    fly(viewFor(m.l, e && e.top));
    if (!m.mine && m.open) track('city-plot-free-tap');
    if (m.mine) body.innerHTML = `<small>PLOT ${i + 1} · YOUR BUILDING</small><h2>${esc(m.mine.rec.name || 'My building')}</h2><p>Drawn in Surface. Walk round it, or change it as often as you like.</p><button class="city-go" data-round="${i}">See all four sides</button><a class="city-go quiet" href="../surface/?plot=${i}">Edit in Surface →</a><button class="city-go quiet" data-enter="mine" data-plot="${i}">Go inside →</button><button class="city-go quiet" data-shelf="${i}">Change building</button>`;
    else if (m.open) body.innerHTML = `<small>PLOT ${i + 1} · FREE</small><h2>Build here</h2><p>Pick a ready building and make it yours: colour it, draw on it, add windows and doors. All four sides and the roof are there.</p>${shelf(i)}<a class="city-go quiet" href="../surface/?plot=${i}">Draw from nothing →</a>`;
    else body.innerHTML = `<small>PLOT ${i + 1} · LOCKED</small><h2>Opens soon</h2><p>${i - 2 < 5 ? 'Finish lesson 1.' + (i - 1) + ' to open this plot.' : 'Place your first building to open this plot.'}</p><a class="city-go quiet" href="../../learn/horizon/">Go to lessons →</a>`;
    card.hidden = false;
  }
  function showShared(i) {
    const sd = shared[i]; if (!sd) return;
    walkNear(sd, PLOT);
    fly(viewFor(sd, 8));
    body.innerHTML = `<small>SHARED CITY · BY ${esc(sd.artist)}</small><h2>${esc(sd.name)}</h2><p>A building drawn in Surface by an artist from the city. Go inside to meet them and see their paintings.</p><button class="city-go" data-enter="shared" data-shared="${i}">Go inside →</button>`;
    card.hidden = false;
  }
  function showShow(id) {
    const s = SHOW.find((x) => x.id === id), e = entries.find((x) => x.label === s.label);
    walkNear(s, s.size);
    fly(viewFor(s, e && e.top));
    body.innerHTML = `<small>SHOWCASE</small><h2>${s.name}</h2><p>A whole building drawn as pages in Surface. Every line can be opened and edited.</p><button class="city-go" data-enter="show" data-show="${id}">Go inside →</button><a class="city-go quiet" href="../surface/?cafe=${id === 'kaede' ? 'kaede' : '1'}">Open the drawing →</a>`;
    card.hidden = false;
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // tap (not drag) picks a plot
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY, t: performance.now() }; anim = null; });
  canvas.addEventListener('pointerup', (ev) => {
    if (!down || Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 8 || performance.now() - down.t > 500) { down = null; return; }
    down = null; if (cam.brush || (cam.paintTap && cam.paintTap(ev))) return; const inside = cam.quarter && cam.quarter.inside(); const r = canvas.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    if (painter) toScene(ndc); ray.setFromCamera(ndc, camera);
    if (inside) { if (!cam.quarter.tapWork(ray) && window.__cityPeople) window.__cityPeople.tap(ev.clientX, ev.clientY); return; }
    if (cam.quarter && cam.quarter.tapBus && cam.quarter.tapBus(ray)) return;
    if (tour) { const f = ray.intersectObjects(gallery.targets, false)[0]; if (f) openWork(f.object.userData.work); return; }
    const hit = ray.intersectObjects(hits, false)[0];
    if (!hit) { card.hidden = true; if (window.__cityPeople) window.__cityPeople.tap(ev.clientX, ev.clientY); return; }
    if (hit.object.userData.world) showWorld(hit.object.userData.world); else if (hit.object.userData.museum) showMuseum(hit.object.userData.museum); else if (hit.object.userData.gallery) showGallery(); else if (hit.object.userData.show) showShow(hit.object.userData.show); else if (hit.object.userData.shared != null) showShared(hit.object.userData.shared); else showPlot(hit.object.userData.plot);
  });
  // artists' buildings from the shared city; the first 24 get a place on the Shared Row, others wait for more room
  const SHARED_MAX = 24;
  (async () => {
    try {
      const { cloud } = await import('./surface-city-cloud.mjs');
      const rows = await cloud.list();
      const got = await Promise.all((Array.isArray(rows) ? rows : []).slice(0, SHARED_MAX).map((r) => cloud.building(r.id).then((d) => (d && d.doc ? { r, doc: d.doc } : null)).catch(() => null)));
      got.filter(Boolean).forEach(({ r, doc }, i) => {
        const x = -84 + (i % 8) * 24, z = 170 + Math.floor(i / 8) * 24;
        const hit = new THREE.Mesh(new THREE.BoxGeometry(PLOT, 14, PLOT), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, 7, z); hit.userData.shared = i; scene.add(hit); hits.push(hit);
        const pad = new THREE.Mesh(new THREE.PlaneGeometry(PLOT, PLOT), fill(0xfffbf2)); pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.005, z); pad.renderOrder = -1; base.add(pad);
        shared.push({ id: r.id, studio: r.studio, name: r.name || 'Building', artist: r.artist || 'Artist', doc, x, z });
      });
      if (shared.length) { compose(); S.redraw(); }
    } catch (e) { /* the city still works without the shared district */ }
  })();
  // an app that stays open for days: when a newer version is on the site, take it on coming back, or offer it while you are here
  (function fresh() {
    const at = (t) => (/surface\.js\?v=([\w.-]+)/.exec(t) || [])[1], mine = at(document.documentElement.innerHTML); if (!mine) return; let shown = false, asked = 0;
    const look = async (back) => { if (shown && !back) return; if (performance.now() - asked < 20000) return; asked = performance.now(); try { const r = await fetch(location.pathname + '?fresh=' + Date.now(), { cache: 'no-store' }), v = r.ok ? at(await r.text()) : 0; if (!v || v === mine || !document.body.classList.contains('city')) return; if (back && !cam.brush) { location.reload(); return; } if (shown) return; shown = true; const b = document.createElement('button'); b.textContent = 'New version · Refresh'; b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 150px);z-index:50;border:0;border-radius:24px;min-height:48px;padding:0 20px;background:#14554c;color:#fffaf0;font:600 15px system-ui;box-shadow:0 8px 24px #0004'; b.onclick = () => location.reload(); ui.append(b); } catch (e) { /* offline */ } };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(true); }); setInterval(() => { if (document.visibilityState === 'visible') look(false); }, 180000);
  })();
  if (new URLSearchParams(location.search).get('people') !== 'off') import('./surface-city-people.mjs?v=34').then((m) => m.start({ night(on) { const own = nightBtn && nightBtn.getAttribute('aria-pressed') === 'true', n = on === null ? own : on; town.setNight(n); if (painter) painter.setNight(n); document.body.classList.toggle('city-night', !!n); }, THREE, scene, camera, renderer: S.renderer, canvas, cam, ui, record: expedition.earn, sound: expedition.sound, toast: S.toast, redraw: () => S.redraw(), fly, applyCamera: S.applyCamera, carry: S.carry, touching: S.touching, trees: () => (town ? town.trees() : []), walls: () => (town ? town.walls() : []), town: () => town, melt: () => (town ? town.melt() : 0), stopGoal: () => { anim = null; S.stopGoal(); }, houses: () => entries.filter((e) => e.fit).map((e) => { const a = e.fit.size[0] * e.fit.k, b = e.fit.size[2] * e.fit.k, t = Math.abs(Math.cos(e.face)) < 0.5; return { x: e.x, z: e.z, w: t ? b : a, d: t ? a : b, h: e.fit.size[1] * e.fit.k }; }) })).catch(() => {});
  if (!document.getElementById('ps-tabs')) { const t = document.createElement('script'); t.src = '/ps-nav.js'; t.dataset.active = 'city'; document.body.append(t); }
  window.__city = { enter, plain: !webgl, redraw: () => S.redraw(), warm: () => (painter ? painter.warm() : Promise.resolve()), sound: expedition.sound, shared: () => shared.length, pose(v) { anim = null; S.stopGoal(); if (cam.follow) cam.follow.stop(); cam.theta = v.theta; cam.phi = v.phi; cam.r = v.r; cam.target.set(...v.t); S.applyCamera(); }, plots: plotMeta.map((m) => ({ open: m.open, built: !!m.mine })), entries: entries.length, fits: entries.map((e) => e.fit), showPlot, fly, VIEWS, townReady: () => !!(town && town.ready()), galleryReady: () => !!(gallery && gallery.finished()), gallery: showGallery, enterGallery, tour: () => tour };
}

