// The museums across the river. One set of halls, hung anew for every painter: walk through it, touch a painting, see it on the whole screen.
import { marked, inked } from './surface-city-paint.mjs?v=4';
import { makeMap } from './surface-city-walk.mjs?v=6';
import { stand } from './surface-city-hallcam.mjs?v=1';
export const ROOM_Z = 1000;
export const MUSEUMS = [null,
  { id: 'vangogh', x: -66, name: 'Van Gogh Museum', painter: 'Vincent van Gogh', years: '1853–1890', text: 'Yellow houses, cypresses like flames and a sky that turns. He painted for only ten years.', wall: 0x2b4a86, floor: 0xffffff, bench: 0x7a4a22, color: '#2b4a86', door: [-66, 201], view: [[-52, 7, 232], [-66, 8, 186]] },
  { id: 'davinci', x: -22, name: 'Leonardo da Vinci Museum', painter: 'Leonardo da Vinci', years: '1452–1519', text: 'He looked at everything and drew it: faces, water, wings, and the lines that meet at one point.', wall: 0x7c3a28, floor: 0xf0d8c0, bench: 0x4a2c1c, color: '#8a4630', door: [-22, 196], view: [[-10, 6, 230], [-22, 10, 186]] },
  { id: 'vermeer', x: 22, name: 'Vermeer Museum', painter: 'Johannes Vermeer', years: '1632–1675', text: 'Quiet rooms with light from the left. Follow the floor tiles: they are perfect perspective.', wall: 0x4f7480, floor: 0xe6e2dc, bench: 0x5a4630, color: '#4f7480', door: [22, 193], view: [[33, 5, 230], [22, 8, 186]] },
  { id: 'monet', x: 66, name: 'Monet Museum', painter: 'Claude Monet', years: '1840–1926', text: 'Not things but the light on them: morning, fog, snow and a pond full of lilies.', wall: 0x8fa08c, floor: 0xfff0dc, bench: 0x6a5238, color: '#7d957c', door: [66, 197], view: [[50, 6, 232], [66, 7, 186]] }];
const CSS = `
.mu-bar{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 12px);display:flex;align-items:center;gap:6px;background:#fffaf0f2;color:#17483e;border:1px solid #d9d2be;border-radius:26px;padding:6px 6px 6px 18px;box-shadow:0 8px 24px #00000030;max-width:560px;margin:auto}
.mu-bar div{flex:1;min-width:0}.mu-bar b{display:block;font:600 17px Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mu-bar span{font:12.5px system-ui;color:#4f6b62;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-bar button{border:0;background:#f3eddf;color:#17483e;border-radius:22px;min-width:44px;min-height:44px;font:600 14px system-ui;cursor:pointer;padding:0 12px}.mu-bar button.go{background:#14554c;color:#fffaf0;padding:0 16px}
.mu-fade{position:fixed;inset:0;background:#120e0c;opacity:0;pointer-events:none;transition:opacity .38s;z-index:100000;display:grid;place-items:center;color:#f6ead0;font:600 22px Georgia,serif;text-align:center;padding:24px}.mu-fade.on{opacity:1;pointer-events:auto}
.mu-full{position:fixed;inset:0;z-index:99999;background:#100d0b;color:#f6ead0;font:14px/1.45 system-ui;display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none}
.mu-stage{position:relative;flex:1;min-height:0;overflow:hidden;cursor:grab}.mu-stage img{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;box-shadow:0 0 60px #000;-webkit-user-drag:none}
.mu-stage p{position:absolute;inset:0;margin:0;display:grid;place-items:center;color:#cbbd9f}
.mu-info{padding:12px 16px calc(env(safe-area-inset-bottom) + 14px);background:#1a1512;border-top:1px solid #3a302a}.mu-info h2{margin:0;font:600 19px Georgia,serif}.mu-info .w{color:#cbbd9f;margin:1px 0 6px}.mu-info .n{margin:0 0 8px;max-width:64ch}.mu-info small{color:#9c8f77;font-size:11.5px}.mu-info small a{color:inherit}
.mu-row{display:flex;gap:8px;align-items:center;margin-top:8px}.mu-row span{flex:1;color:#9c8f77;text-align:center}
.mu-full button{border:1px solid #57493d;background:#2a221d;color:#f6ead0;border-radius:24px;min-width:48px;min-height:48px;font:600 15px system-ui;cursor:pointer;padding:0 16px}.mu-full .x{position:absolute;right:12px;top:calc(env(safe-area-inset-top) + 12px);z-index:2;font-size:24px;padding:0;background:#1a1512cc}
.mu-full button:focus-visible,.mu-bar button:focus-visible{outline:3px solid #f2a541;outline-offset:2px}
.mu-full.look .mu-info{display:none}
@media (orientation:landscape) and (max-height:560px){.mu-full{flex-direction:row}.mu-info{width:290px;overflow:auto;border-top:0;border-left:1px solid #3a302a;padding-top:70px}}
body.showcase>#mu-full{display:flex!important}body.showcase>#mu-fade{display:grid!important}
.mu-floors{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 78px);display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;max-width:560px;margin:auto;padding:2px}.mu-floors::-webkit-scrollbar{display:none}
.mu-floors button{flex:none;border:1px solid #d9d2be;background:#fffaf0e6;color:#17483e;border-radius:20px;min-height:40px;padding:0 14px;font:600 13px system-ui;cursor:pointer}.mu-floors button[aria-pressed=true]{background:#14554c;color:#fffaf0;border-color:#14554c}
body.in-museum .city-head,body.in-museum .city-views,body.in-museum .city-help,body.in-museum .cp-pill,body.in-museum [data-k=paint],body.in-museum [data-k=stroll],body.in-museum [data-k=bus],body.in-museum .city-card{display:none!important}`;

export function createMuseums(S) {
  const { THREE, scene, ui, cam, me, toast, track, group, town } = S, base = new URL('museum/', import.meta.url);
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = (t, c, x, to) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; if (to) to.append(e); return e; };
  let chips = null, list = null, hall = null, now = 0, busy = false, hid = [], bar = null, at = -1, spots = [], view = null, side = 1, floor = 0, targets = []; const hang = new THREE.Group();
  const data = fetch(new URL('works.json?v=2', base)).then((r) => r.json()).then((d) => (list = d)).catch(() => null);
  const fade = el('div', 'mu-fade', '', document.body); fade.id = 'mu-fade'; fade.setAttribute('aria-hidden', 'true'); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pics = (w) => ({ small: new URL('t/' + w.f + '.webp', base).href, full: new URL('f/' + w.f + '.webp', base).href });

  // a few pictures at a time
  const line = []; let busyPics = 0; const nextPic = () => { while (busyPics < 4 && line.length) { const [im, src] = line.shift(); busyPics++; let over = false; const end = () => { if (over) return; over = true; busyPics--; nextPic(); }; im.addEventListener('load', end); im.addEventListener('error', end); im.src = src; } };

  async function build() {
    if (hall) return hall; const { model, pic } = town.kit, [m, light, floor] = await Promise.all([model('hall'), pic('light-hall-day', { light: true }), pic('parquet')]), root = new THREE.Group(), mats = {}; root.name = 'museum-hall';
    for (const [k, g] of m.groups) { const q = k === 'sky' ? new THREE.MeshBasicMaterial({ color: 0xfff6e2 }) : new THREE.MeshBasicMaterial({ map: k === 'floor' ? floor : null, vertexColors: true, lightMap: light, lightMapIntensity: 4 * Math.PI }); if (k === 'trim') q.color.set(0xf3e9d3); if (k === 'vault') q.color.set(0xf1ead9); if (k === 'gold') q.color.set(0xe0a63c); if (S.painted()) marked(q); mats[k] = q; const o = new THREE.Mesh(g, q); o.position.z = ROOM_Z; root.add(o); }
    hang.position.z = ROOM_Z; root.add(hang); root.visible = false; scene.add(root); const H = m.head;
    const map = makeMap(null, { x: 6.35, z0: ROOM_Z + 0.7, z1: ROOM_Z + 49.3 }, { w: 18, h: 56, ox: -9, oz: ROOM_Z - 3, at: [0, ROOM_Z + 2] }), Z = ROOM_Z; for (const x of [-1, 1]) map.block(Math.min(x * 7.2, x * 9), Z - 3, Math.max(x * 7.2, x * 9), Z + 52, 7); map.block(-9, Z - 3, 9, Z - 0.6, 7); map.block(-9, Z + 50.2, 9, Z + 52.9, 7);
    for (const [a, b] of [[16, 16.95], [33, 33.95]]) for (const x of [-1, 1]) map.block(Math.min(x * 2.6, x * 7), Z + a, Math.max(x * 2.6, x * 7), Z + b, 7); for (const c of [8, 25, 42]) map.block(-0.45, Z + c - 1.6, 0.45, Z + c + 1.6, 0.5);
    return (hall = { root, mats, slots: H.slots, map });
  }
  // the order of a walk: down the left side of the halls, past the great wall at the end, and back along the right side to the door
  const WALK = [0, 1, 2, 18, 20, 6, 7, 8, 22, 24, 12, 13, 14, 28, 17, 16, 15, 25, 23, 11, 10, 9, 21, 19, 5, 4, 3], DROP = [24, 20, 25, 21, 18, 22, 19, 23, 13, 16, 7, 10, 1, 4, 12, 15, 8, 11, 6, 9, 2, 5];
  const frameM = marked(new THREE.MeshBasicMaterial({ color: 0xb98a3a })), innerM = marked(new THREE.MeshBasicMaterial({ color: 0x5a4020 })), plaqueC = (w) => { const c = document.createElement('canvas'); c.width = 320; c.height = 150; const g = c.getContext('2d'); g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 320, 150); g.fillStyle = '#1d2b27'; g.font = '600 27px Georgia,serif'; const L = []; let l = ''; for (const q of w.t.split(' ')) { const t = l ? l + ' ' + q : q; if (g.measureText(t).width > 288 && l) { L.push(l); l = q; } else l = t; } L.push(l); L.slice(0, 2).forEach((t, i) => g.fillText(t, 16, 40 + i * 32, 290)); g.fillStyle = '#5d6b65'; g.font = '22px system-ui,sans-serif'; g.fillText(w.y, 16, 126); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  function show(id) {
    for (const c of [...hang.children]) { hang.remove(c); c.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); if (m.material.map) { m.material.map.dispose(); m.material.dispose(); } }); } spots = []; targets = []; line.length = 0;
    const M = MUSEUMS[id], works = list[M.id][floor].w.slice(), use = WALK.slice(); for (const d of DROP) if (use.length > works.length) use.splice(use.indexOf(d), 1); const hero = works.findIndex((w) => w.hero); if (hero >= 0) works.splice(use.indexOf(28), 0, works.splice(hero, 1)[0]);
    works.slice(0, use.length).forEach((w, i) => {
      const [x, y, z, nx, nz, mw, mh] = hall.slots[use[i]], g = new THREE.Group(), ar = w.w / w.h, k = Math.min(mw / ar, mh) * 0.9, W = k * ar, H = k; g.position.set(x, y, z); g.rotation.y = Math.atan2(nx, nz);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: 0x8d7a5c })), fr = new THREE.Mesh(new THREE.BoxGeometry(W + 0.30, H + 0.30, 0.10), frameM), inn = new THREE.Mesh(new THREE.BoxGeometry(W + 0.07, H + 0.07, 0.03), innerM), pl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.215), new THREE.MeshBasicMaterial({ map: plaqueC(w) }));
      fr.position.z = 0.05; inn.position.z = 0.092; pic.position.z = 0.112; pl.position.set(Math.min(W / 2 + 0.48, mw / 2 + 0.3), -Math.min(H / 2 - 0.1, 1.05), 0.03); g.add(fr, inn, pic, pl); hang.add(g); pic.userData.work = fr.userData.work = i; targets.push(pic, fr); spots.push({ w, W, H, at: { x, z, nx, nz, W, H, y } });
      const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { if (!pic.parent || !pic.parent.parent) return; const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; pic.material.map = t; pic.material.color.set(0xffffff); pic.material.needsUpdate = true; S.redraw(); }; line.push([im, pics(w).small]);
    }); nextPic();
    hall.mats.wall.color.set(M.wall); hall.mats.floor.color.set(M.floor); hall.mats.bench.color.set(M.bench);
  }
  async function enter(id) {
    if (busy || now === id) return; busy = true; const M = MUSEUMS[id]; fade.textContent = M.name; fade.classList.add('on');
    try { await Promise.all([data, build(), wait(420)]); if (!list) throw new Error('works'); floor = 0; if (now) out(); show(id); now = id; hid = scene.children.filter((c) => c !== hall.root && c !== group && c.visible); hid.forEach((c) => { c.visible = false; }); hall.root.visible = true; cam.room = { x: 6.6, z0: ROOM_Z + 0.3, z1: ROOM_Z + 49.7 }; document.body.classList.add('in-museum'); const card = ui.querySelector('.city-card'); if (card) card.hidden = true; S.move(id, hall.map, 0, ROOM_Z + 5.4, 0); at = -1; view = null; topBar(M); track('city-museum-' + M.id); await wait(260); } catch (e) { console.warn('museum', e); toast && toast('The museum could not open. Check the connection and try again.'); }
    fade.classList.remove('on'); busy = false; S.redraw();
  }
  function out() { hid.forEach((c) => { c.visible = true; }); hid = []; hall.root.visible = false; cam.room = null; document.body.classList.remove('in-museum'); if (bar) { bar.remove(); bar = null; } if (chips) { chips.remove(); chips = null; } now = 0; view = null; }
  async function leave() { if (busy || !now) return; busy = true; const M = MUSEUMS[now]; fade.textContent = ''; fade.classList.add('on'); await wait(400); out(); S.move(0, null, M.door[0], M.door[1] + 4.5, 0); await wait(200); fade.classList.remove('on'); busy = false; S.redraw(); }
  // another floor: the same halls with other works
  async function climb(i) { if (busy || i === floor || !now) return; busy = true; const M = MUSEUMS[now]; fade.textContent = list[M.id][i].n; fade.classList.add('on'); await wait(420); floor = i; show(now); at = -1; view = null; S.move(now, hall.map, 0, ROOM_Z + 5.4, 0); bar.note.textContent = spots.length + ' works · touch one to see it whole'; for (const [k, b] of [...chips.children].entries()) b.setAttribute('aria-pressed', String(k === i)); track('city-museum-floor'); await wait(260); fade.classList.remove('on'); busy = false; S.redraw(); }
  function topBar(M) {
    bar = el('section', 'mu-bar', '', ui); bar.setAttribute('aria-label', M.name); const d = el('div', '', '', bar); el('b', '', M.painter, d); const s = el('span', '', spots.length + ' works · touch one to see it whole', d); s.setAttribute('role', 'status'); bar.note = s;
    for (const [t, n, k] of [['‹', 'Previous work', -1], ['›', 'Next work', 1]]) { const b = el('button', '', t, bar); b.setAttribute('aria-label', n); b.onclick = () => go(at < 0 ? (k > 0 ? 0 : spots.length - 1) : at + k); } const l = el('button', 'go', 'Leave', bar); l.onclick = leave;
    const F = list[M.id]; if (F.length > 1) { chips = el('div', 'mu-floors', '', ui); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Floors'); F.forEach((q, i) => { const b = el('button', '', q.n, chips); b.setAttribute('aria-pressed', String(i === floor)); b.onclick = () => climb(i); }); }
  }
  // walk to a work: you stand beside it, or right before it when you look through your own eyes
  const lens = () => [Math.tan(S.camera.fov * Math.PI / 360), S.camera.aspect];
  function go(i) { at = (i + spots.length) % spots.length; const s = spots[at], q = stand(s.at, S.mode() === 'eyes', ...lens()); view = s; side = q.k || 1; if (S.again) S.again(); S.go(q.x, q.z + ROOM_Z); if (bar) bar.note.textContent = s.w.t + (s.w.y ? ' · ' + s.w.y : ''); }

  // ---------- the whole painting on the whole screen: pinch or wheel to come close, drag to move ----------
  let full = null;
  function open(i) {
    if (full) full.close(); at = i; const s = spots[i], w = s.w, box = el('div', 'mu-full', '', document.body); box.id = 'mu-full'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', w.t); const x = el('button', 'x', '×', box), stage = el('div', 'mu-stage', '', box), info = el('div', 'mu-info', '', box); x.setAttribute('aria-label', 'Close');
    const load = el('p', '', 'Bringing the painting…', stage), im = el('img', '', '', stage); im.alt = w.t + ', ' + MUSEUMS[now].painter; im.draggable = false; im.src = pics(w).small; const big = new Image(); big.onload = () => { im.src = big.src; load.remove(); }; big.onerror = () => { load.textContent = ''; }; big.src = pics(w).full;
    el('h2', '', w.t, info); el('p', 'w', [w.y, w.m, w.p].filter(Boolean).join(' · '), info); if (w.n) el('p', 'n', w.n, info); const cr = el('small', '', '', info); cr.textContent = 'Public domain. Picture: '; const a = el('a', '', w.c || 'Wikimedia Commons', cr); a.href = w.s; a.target = '_blank'; a.rel = 'noopener';
    const row = el('div', 'mu-row', '', info), p = el('button', '', '‹', row); el('span', '', i + 1 + ' / ' + spots.length, row); const n = el('button', '', '›', row); p.setAttribute('aria-label', 'Previous work'); n.setAttribute('aria-label', 'Next work'); p.onclick = () => open((i + spots.length - 1) % spots.length); n.onclick = () => open((i + 1) % spots.length);
    let k = 1, px = 0, py = 0, fit = 1, tap = 0, moved = 0; const pts = new Map(), W = w.w, H = w.h; const lim = () => { const r = stage.getBoundingClientRect(), a2 = W * fit * k, b2 = H * fit * k; px = a2 <= r.width ? (r.width - a2) / 2 : Math.min(0, Math.max(r.width - a2, px)); py = b2 <= r.height ? (r.height - b2) / 2 : Math.min(0, Math.max(r.height - b2, py)); im.style.width = W * fit + 'px'; im.style.height = H * fit + 'px'; im.style.transform = `translate(${px}px,${py}px) scale(${k})`; };
    const size = () => { const r = stage.getBoundingClientRect(); fit = Math.min((r.width - 16) / W, (r.height - 16) / H); lim(); }, zoom = (f, cx, cy) => { const r = stage.getBoundingClientRect(), q = Math.min(8, Math.max(1, k * f)); cx -= r.left; cy -= r.top; px = cx - (cx - px) * q / k; py = cy - (cy - py) * q / k; k = q; lim(); };
    size(); requestAnimationFrame(size); const ro = new ResizeObserver(size); ro.observe(stage);
    stage.onpointerdown = (e) => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; }; stage.onpointermove = (e) => { const o = pts.get(e.pointerId); if (!o) return; const other = [...pts].find(([id]) => id !== e.pointerId); if (other) { const q = other[1], d0 = Math.hypot(o[0] - q[0], o[1] - q[1]), d1 = Math.hypot(e.clientX - q[0], e.clientY - q[1]); px += (e.clientX - o[0]) / 2; py += (e.clientY - o[1]) / 2; zoom(d1 / Math.max(1, d0), (e.clientX + q[0]) / 2, (e.clientY + q[1]) / 2); moved = 99; } else { px += e.clientX - o[0]; py += e.clientY - o[1]; moved += Math.abs(e.clientX - o[0]) + Math.abs(e.clientY - o[1]); o.dx = (o.dx || 0) + e.clientX - o[0]; lim(); } const c = [e.clientX, e.clientY]; c.dx = o.dx; pts.set(e.pointerId, c); };
    stage.onpointerup = stage.onpointercancel = (e) => { const o = pts.get(e.pointerId); pts.delete(e.pointerId); if (pts.size || !o || e.type !== 'pointerup') return; if (moved < 8) { const t = e.timeStamp; if (t - tap < 320) { tap = 0; if (k > 1.05) { k = 1; lim(); } else zoom(2.8, e.clientX, e.clientY); } else { tap = t; setTimeout(() => { if (tap === t) { tap = 0; box.classList.toggle('look'); } }, 330); } } else if (k <= 1.02 && Math.abs(o.dx || 0) > 70) (o.dx < 0 ? n : p).click(); };
    stage.onwheel = (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY); };
    const key = (e) => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') n.click(); else if (e.key === 'ArrowLeft') p.click(); else return; e.preventDefault(); e.stopPropagation(); }, close = () => { ro.disconnect(); removeEventListener('keydown', key, true); box.remove(); full = null; if (now) go(at); }; addEventListener('keydown', key, true); x.onclick = close; full = { close: () => { ro.disconnect(); removeEventListener('keydown', key, true); box.remove(); full = null; } }; x.focus({ preventScroll: true }); track('city-work-open');
  }
  data.then(() => { if (list) S.ready && S.ready(); });
  return { enter, leave, go, open, inside: () => now, targets: () => targets, cover(id) { const M = MUSEUMS.find((m) => m && m.id === id), w = M && list && (list[id][0].w.find((q) => q.hero) || list[id][0].w[0]); return { color: M ? M.color : '#14554c', image: w ? pics(w).small : '', note: M ? (list ? list[id].reduce((n, q) => n + q.w.length, 0) + ' works · ' : '') + M.years : '' }; },
    // stand still and turn: to the painting, or away from it when the camera looks at you
    frame(dt) { if (!now || !view || me.moving) return false; const p = view.at, front = S.mode() === 'front', a = (front ? Math.atan2(p.nx, p.nz) - side * 0.12 : S.mode() === 'eyes' ? Math.atan2(-p.nx, -p.nz) : Math.atan2(p.x + p.nx * 0.2 - me.x - p.nx * 0.9, p.z + p.nz * 0.2 + ROOM_Z - me.z - p.nz * 0.9)) - me.h, t = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(t) < 0.01) return false; me.h += t * (1 - Math.exp(-dt * 4)); me.aim = me.h; return true; },
    // what the camera should show: the work you went to, and on which side of it you stand
    shot: () => (now && view ? { spot: view.at, k: side } : null), look() { if (!view) return 0; const p = view.at; return Math.PI / 2 + Math.atan2(p.y - 1.64, Math.max(1, Math.hypot(p.x - me.x, p.z + ROOM_Z - me.z))); },
    restage() { if (now && view) go(at); }, walked() { view = null; }, state: () => ({ now, works: spots.length, floors: list && now ? list[MUSEUMS[now].id].length : 0, floor, at, view: !!view, full: !!full }) };
}
