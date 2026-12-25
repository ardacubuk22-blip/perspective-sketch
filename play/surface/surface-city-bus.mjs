// The bus itself, its stops and the little menu that asks where you want to go.
import { STOPS, makeTrip, pickup, nearest, door, aside, around } from './surface-city-bus-core.mjs?v=6';
import { soft } from './surface-city-paint.mjs?v=6';
const CSS = `
.bs-sheet{position:absolute;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 84px);max-width:440px;margin:auto;background:#fffaf0;border:1px solid #d9d2be;border-radius:24px;padding:16px 14px 12px;box-shadow:0 16px 44px #17483e4d;color:#17483e;font:14px/1.4 system-ui;z-index:6;max-height:66vh;overflow:auto;overscroll-behavior:contain}
.bs-sheet h2{margin:0 40px 10px 4px;font:600 20px Georgia,serif}
.bs-sheet button{font:inherit;color:inherit;cursor:pointer}
.bs-go{display:flex;width:100%;align-items:center;gap:12px;border:0;background:none;text-align:left;padding:9px 6px;min-height:56px;border-radius:14px}
.bs-go:hover{background:#f3eddf}.bs-go:focus-visible,.bs-x:focus-visible{outline:3px solid #a65b22;outline-offset:1px}
.bs-go i{flex:0 0 42px;height:42px;border-radius:12px;background:var(--c) center/cover;border:1px solid #17483e22}
.bs-go b{display:block;font-size:15px}.bs-go span{color:#4f6b62;font-size:13px}
.bs-x{position:absolute;right:10px;top:10px;width:44px;height:44px;border:0;background:none;font-size:24px!important}
.bs-ride{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top) + 150px);display:flex;justify-content:center;gap:8px;pointer-events:none}
.bs-ride>*{pointer-events:auto;background:#fffaf0f0;color:#17483e;border:1px solid #d9d2be;border-radius:22px;padding:0 16px;min-height:44px;display:flex;align-items:center;font:600 14px system-ui;box-shadow:0 6px 18px #17483e2e}
.bs-ride button{background:#14554c;color:#fffaf0;border:0;cursor:pointer}
body.riding .cp-joy,body.riding [data-k=paint],body.riding [data-k=stroll],body.riding [data-k=bus],body.riding [data-k=horse],body.riding [data-k=me],body.riding .city-help{display:none!important}
body.city-painting .bs-sheet,body.in-gallery .bs-sheet{display:none}`;

export function createBus(S) {
  const { THREE, group, kit, ui, me, toast, track } = S, { part, at, rod, ball, skinM } = kit, box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  // ---------- the bus: cream above, teal below, big windows ----------
  const obj = new THREE.Group(), wheels = [], L = 8.6, W = 2.35, TEAL = '#1f7a6c', CREAM = '#fbeecb', GLASS = '#33505c', RIM = '#c9cfd0'; obj.visible = false; group.add(obj);
  const slab = (w, h, d, r, c, y, z = 0, x = 0) => { const s = new THREE.Shape(), a = d / 2, b = w / 2; s.moveTo(-b + r, -a); s.lineTo(b - r, -a); s.quadraticCurveTo(b, -a, b, -a + r); s.lineTo(b, a - r); s.quadraticCurveTo(b, a, b - r, a); s.lineTo(-b + r, a); s.quadraticCurveTo(-b, a, -b, a - r); s.lineTo(-b, -a + r); s.quadraticCurveTo(-b, -a, -b + r, -a); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-Math.PI / 2); return [g, c, at(x, y, z)]; };
  const P = [slab(W, 0.95, L, 0.5, TEAL, 0.38), slab(W + 0.03, 0.07, L + 0.03, 0.5, '#e8b44c', 1.30), slab(W - 0.04, 1.05, L - 0.06, 0.48, CREAM, 1.37), slab(W, 0.30, L, 0.5, CREAM, 2.42), slab(W - 0.34, 0.12, L - 0.6, 0.45, '#e6d7ae', 2.72)];
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const z = -3.45 + i * 1.24; if (i === 2 || (s === -1 && i === 5)) { P.push([box(0.03, 1.95, 0.98), GLASS, at(s * (W / 2 + 0.005), 1.42, z)], [box(0.045, 1.95, 0.05), CREAM, at(s * (W / 2 + 0.01), 1.42, z)]); continue; } P.push([box(0.03, 0.82, 1.04), GLASS, at(s * (W / 2 - 0.01), 1.90, z)]); } for (const z of [-2.5, 2.35]) P.push([rod(0.56, 0.56, 0.05, 18), '#17443d', at(s * (W / 2 + 0.012), 0.5, z, 1, 1, 1, 0, 0, Math.PI / 2 * s)]); }
  for (const s of [-1, 1]) P.push([box(1.95, 0.92, 0.03), GLASS, at(0, 1.90, s * (L / 2 + 0.005))], [ball(0.13, 10, 8), s > 0 ? '#fff3c4' : '#c8402f', at(0.82, 0.78, s * (L / 2), 1, 1, 0.4)], [ball(0.13, 10, 8), s > 0 ? '#fff3c4' : '#c8402f', at(-0.82, 0.78, s * (L / 2), 1, 1, 0.4)], [box(2.1, 0.14, 0.12), RIM, at(0, 0.46, s * (L / 2 + 0.02))]);
  P.push([rod(0.03, 0.03, 0.42, 6), '#38423f', at(1.3, 2.25, L / 2 - 0.2, 1, 1, 1, 0, 0, 0.6)], [box(0.06, 0.3, 0.16), '#38423f', at(1.42, 1.98, L / 2 - 0.1)]); const shell = part(P); obj.add(shell);
  for (const x of [-1, 1]) for (const z of [-2.5, 2.35]) { const w = part([[new THREE.CylinderGeometry(0.46, 0.46, 0.28, 18), '#26282a', at(0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2)], [new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), RIM, at(0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2)], [box(0.31, 0.09, 0.4), '#8b9293', at(0, 0, 0)]]); w.position.set(x * (W / 2 - 0.12), 0.46, z); obj.add(w); wheels.push(w); }
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 72; const sg = sc.getContext('2d'), sT = new THREE.CanvasTexture(sc); sT.colorSpace = THREE.SRGBColorSpace; const write = (t) => { sg.fillStyle = '#1c2623'; sg.fillRect(0, 0, 512, 72); sg.fillStyle = '#ffd77a'; sg.font = '600 40px system-ui,sans-serif'; sg.textAlign = 'center'; sg.fillText(t, 256, 50, 490); sT.needsUpdate = true; };
  const mark = (m) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=min(.42,gl_FragCoord.w);'); }; return m; }, signM = mark(new THREE.MeshBasicMaterial({ map: sT }));
  for (const [x, z, r, w] of [[0, L / 2 + 0.03, 0, 1.9], [0, -L / 2 - 0.03, Math.PI, 1.9], [-W / 2 - 0.02, 0.9, -Math.PI / 2, 2.4]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.27), signM); m.position.set(x, 2.58, z); m.rotation.y = r; obj.add(m); }
  const shC = document.createElement('canvas'); shC.width = shC.height = 64; { const g = shC.getContext('2d'); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(14,18,44,.75)'; g.fillRect(12, 8, 40, 48); } const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 11), soft(THREE, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), false)); sh.rotation.x = -Math.PI / 2; sh.position.set(-0.7, 0.04, -0.5); sh.renderOrder = 3; obj.add(sh);

  // ---------- the stops: a post with a round sign and a glass shelter ----------
  const poles = new THREE.Group(); group.add(poles);
  for (const q of STOPS) {
    const along = Math.abs(q.curb[0] - q.x) > Math.abs(q.curb[1] - q.z), out = along ? [Math.sign(q.curb[0] - q.x), 0] : [0, Math.sign(q.curb[1] - q.z)], g = new THREE.Group(), T = TEAL; const road = along ? 4.5 : 4.4; g.position.set(q.x + out[0] * road + (along ? 0 : 2.6), 0, q.z + out[1] * road + (along ? 2.6 : 0)); g.rotation.y = Math.atan2(-out[0], -out[1]);
    g.add(part([[rod(0.045, 0.045, 2.9), '#2c4a44', at(0, 2.9, 0)], [new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24), T, at(0, 2.75, 0, 1, 1, 1, Math.PI / 2)], [new THREE.CylinderGeometry(0.30, 0.30, 0.08, 24), CREAM, at(0, 2.75, 0, 1, 1, 1, Math.PI / 2)], [box(0.34, 0.2, 0.1), T, at(0, 2.77, 0)], [box(0.28, 0.07, 0.11), CREAM, at(0, 2.79, 0)], [box(0.62, 0.42, 0.05), CREAM, at(0, 2.05, 0)], [box(0.5, 0.05, 0.06), T, at(0, 2.14, 0)], [box(0.5, 0.03, 0.06), '#9aa39c', at(0, 2.03, 0)], [box(0.5, 0.03, 0.06), '#9aa39c', at(0, 1.95, 0)]])); poles.add(g);
  }

  // ---------- where to? ----------
  let sheet = null, bar = null, trip = null, dest = null; const el = (t, c, x, to) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; if (to) to.append(e); return e; }, close = () => { if (sheet) { sheet.remove(); sheet = null; } };
  function ask(onPick) { // onPick: someone else is choosing (the horse); the list is the same, the choice goes to them
    if (trip && trip.phase !== 'gone' && trip.phase !== 'leave') return; close(); const card = ui.querySelector('.city-card'); if (card) card.hidden = true;
    sheet = el('section', 'bs-sheet', '', ui); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Bus'); el('h2', '', onPick ? 'Where to, rider?' : 'Where shall the bus take you?', sheet); const x = el('button', 'bs-x', '×', sheet); x.setAttribute('aria-label', 'Close'); x.onclick = close;
    const list = [...STOPS.filter((q) => q.direct), ...STOPS.filter((q) => q.museum), ...STOPS.filter((q) => !q.museum && !q.direct)]; for (const q of list) { const d = Math.hypot(q.curb[0] - me.x, q.curb[1] - me.z); if (!onPick && d < 26 && !q.direct) continue; const b = el('button', 'bs-go', '', sheet), i = el('i', '', '', b), t = el('div', '', '', b), info = S.about(q); i.style.setProperty('--c', info.color); if (info.image) i.style.backgroundImage = `url("${info.image}")`; el('b', '', q.name, t); el('span', '', info.note, t); b.onclick = () => { if (onPick) { close(); onPick(q); } else ride(q); }; }
    x.focus({ preventScroll: true }); track('city-bus-open');
  }
  function note(t, skip, on) { if (!bar) { bar = el('div', 'bs-ride', '', ui); bar.setAttribute('role', 'status'); } bar.innerHTML = ''; el('span', '', t, bar); if (skip) { const b = el('button', '', 'Skip the ride', bar); b.onclick = () => trip && trip.skip(); } if (on) { const b = el('button', '', 'Get on', bar); b.onclick = getOn; } }
  const clear = () => { if (bar) { bar.remove(); bar = null; } };
  let pick = null, allow = 9000, going = 0; // going: when you set off for the door
  function getOn() { if (!trip || trip.phase !== 'board') return; const [x, z] = door(trip, me.x, me.z); going = performance.now(); allow = 5000 + Math.hypot(me.x - x, me.z - z) * 600; S.go(x, z); note('Getting on…'); }
  function ride(q) { close(); if (q.direct && Math.hypot(q.curb[0] - me.x, q.curb[1] - me.z) < 34) { S.board(false, q); return; } dest = q; pick = pickup(me.x, me.z); trip = makeTrip(pick.s, nearest(q.x, q.z).s); if (trip.len < 12) { if (q.direct) { trip = dest = null; S.board(false, q); return; } S.go(q.curb[0], q.curb[1]); trip = null; return; } write(q.name); S.go(pick.curb[0], pick.curb[1]); going = 0; note('The bus is coming'); track('city-bus-to-' + q.id); }
  function step(dt) { // true while anything moves
    if (!trip) return false; const was = trip.phase, now = performance.now(), far = Math.hypot(me.x - trip.x, me.z - trip.z); let on = false;
    if (was === 'board') { const [x, z] = door(trip, me.x, me.z), d = Math.hypot(me.x - x, me.z - z); if (going > 0 && trip.wait === 0 && S.steering()) api.later(); on = trip.wait > 0 || d < 0.55 || (going > 0 && (d < 0.9 || now - going > allow)); if (going === 0 && far < 13 && !S.steering()) getOn(); } // at the door, or on the way there for too long: you are in
    if ((was === 'come' || was === 'board') && Math.hypot(me.x - pick.curb[0], me.z - pick.curb[1]) > 60 && !me.moving) { api.cancel(); toast && toast('The bus went on without you'); }
    if ((was === 'come' || was === 'board') && !me.moving && far < 30) { const a = Math.atan2(Math.sin(Math.atan2(trip.x - me.x, trip.z - me.z) - me.h), Math.cos(Math.atan2(trip.x - me.x, trip.z - me.z) - me.h)); me.h += a * (1 - Math.exp(-dt * 3)); me.aim = me.h; } // look at the bus
    trip.step(dt, on); obj.visible = true; obj.position.set(trip.x, 0.02, trip.z); obj.rotation.y = trip.h; const d = trip.v * dt; for (const w of wheels) w.rotation.x += d / 0.46; obj.children[0].position.y = trip.v > 0.3 ? Math.sin(performance.now() * 0.021) * 0.006 : 0;
    if (trip.phase !== was) {
      if (trip.phase === 'board' && going === 0) note('The bus is waiting for you', false, true);
      if (trip.phase === 'ride') { document.body.classList.add('riding'); S.board(true); note('Next stop: ' + dest.name, true); }
      if (trip.phase === 'off') { document.body.classList.remove('riding'); clear(); S.board(false, dest); S.record?.('bus',dest.id); }
      if (trip.phase === 'gone') { obj.visible = false; trip = null; }
    }
    return true;
  }
  const api = { ask, step, ride: (id) => { const q = STOPS.find((s) => s.id === id); if (q) ride(q); }, close, state: () => (trip ? { phase: trip.phase, x: trip.x, z: trip.z, left: trip.left } : null), show(v) { poles.visible = v; if (!v) { obj.visible = false; if (trip && trip.phase !== 'gone') { trip = null; clear(); } close(); } }, aboard: () => !!trip && trip.phase === 'ride', at: () => trip,
    cancel() { if (trip && trip.phase !== 'ride') { if (trip.phase === 'come' || trip.phase === 'board') { trip.phase = 'leave'; trip.left = 70; trip.v = Math.max(trip.v, 1); } clear(); } }, waiting: () => !!trip && (trip.phase === 'come' || trip.phase === 'board'),
    // a tap on the bus means: get on
    tap(ray) { if (!trip || !obj.visible || trip.phase === 'ride') return false; if (!ray.intersectObject(shell, false).length) return false; if (trip.phase === 'board') getOn(); else if (trip.phase === 'leave' || trip.phase === 'off') ask(); return true; },
    // you walked somewhere else while it waits: it stays, with the button to get on
    later() { if (trip && trip.phase === 'board' && trip.wait === 0) { going = -1; note('The bus is waiting for you', false, true); } },
    // the bus is solid
    block(o) { if (!trip || !obj.visible || trip.phase === 'ride') return; const p = aside(trip, o.x, o.z); if (!p) return; const w = o.way && o.way.length ? o.way[o.way.length - 1] : null; if (w && !o.way.round) { const c = around(trip, o.x, o.z, w.x, w.z); if (c.length) { o.way = c.map(([x, z]) => ({ x, z })).concat(w); o.way.round = true; } } o.x = p[0]; o.z = p[1]; } };
  return api;
}

