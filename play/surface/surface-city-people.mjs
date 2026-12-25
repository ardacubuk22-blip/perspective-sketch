// Artist City people: everyone who has the city open appears as a small pencil figure, walks where they tap,
// waves with a few preset emotes, and can say short messages. Presence is relayed live and never stored.
import { cityNet } from './surface-city-net.mjs';
import { chat } from './surface-city-cloud.mjs';
import { toScene, toScreen, soft } from './surface-city-paint.mjs?v=6';
import { LIMIT, SOUTH, ROOM_Z, MAX_PEERS, SEND_GAP, STALE_MS, BEAT_MS, EMOTES, makePersona, personaName, randomId,
  cleanPos, cleanEmote, cleanChat, makeChatGate } from './surface-city-people-core.mjs?v=8';

import { makeMap, makeFollow, loadMap, stroll, MODES } from './surface-city-walk.mjs?v=9';
import { TOP } from './surface-city-ride.mjs?v=1';
import { createBus } from './surface-city-bus.mjs?v=9';
import { createMuseums, gateAt, MUSEUMS } from './surface-city-museum.mjs?v=7';
import { createLetters } from './surface-city-letters.mjs?v=16';
import { createWorlds, edgeAt, WORLDS } from './surface-city-worlds.mjs?v=15';
import { makeHallCam } from './surface-city-hallcam.mjs?v=4';
import { createFigures, EYES } from './surface-city-figure.mjs?v=9';
import { createTraffic } from './surface-city-cars.mjs?v=2';
import { createDaily } from './surface-city-daily.mjs?v=1';
import { createPigeons } from './surface-city-pigeons.mjs?v=2';

const HILL = 64; // the houses climb a hill beyond this line; people stay on the level streets
const INK = '#3b3531', PAPER = '#f3eddf', ORANGE = '#d9773f';
const CSS = `
.cp-pill{position:absolute;top:calc(env(safe-area-inset-top) + 54px);right:16px;background:#fffaf0e6;border:1px solid #d9d2be;border-radius:20px;padding:6px 12px;font:600 12px system-ui;color:#17483e;pointer-events:none}
.cp-side{position:absolute;left:12px;top:calc(env(safe-area-inset-top) + 66px);bottom:auto;display:flex;flex-direction:column;gap:10px;align-items:flex-start}
body.mounted [data-k=paint],body.mounted [data-k=stroll],body.mounted [data-k=bus]{display:none!important}body.mounted .city-views,body.mounted .city-help{display:none!important}.bs-ride.rd-bar{top:calc(env(safe-area-inset-top) + 92px)}.rd-bar button{white-space:nowrap}
.cp-btn{width:48px;height:48px;border-radius:24px;border:1px solid #c9c0aa;background:#fffaf0;font:22px system-ui;cursor:pointer;box-shadow:0 4px 14px #17483e24;padding:0}
.cp-btn:focus-visible,.cp-emo button:focus-visible,.cp-chat button:focus-visible{outline:3px solid #a65b22;outline-offset:2px}
.cp-emo{display:flex;gap:6px;background:#fffaf0;border:1px solid #d9d2be;border-radius:26px;padding:6px;box-shadow:0 6px 18px #17483e2e}
.cp-emo button{width:44px;height:44px;border-radius:22px;border:0;background:#f3eddf;font:22px system-ui;cursor:pointer;padding:0}
.cp-chat{position:absolute;left:12px;right:12px;bottom:84px;max-width:440px;margin:auto;display:flex;gap:8px;background:#fffaf0;border:1px solid #d9d2be;border-radius:26px;padding:8px;box-shadow:0 8px 24px #17483e2e}
.cp-chat input{flex:1;min-width:0;border:0;background:#f3eddf;border-radius:18px;padding:0 14px;height:44px;font:16px system-ui;color:#17483e}
.cp-chat button{border:0;border-radius:22px;background:#14554c;color:#fff;font:600 15px system-ui;padding:0 18px;min-height:44px;cursor:pointer}
.cp-log{position:absolute;left:14px;bottom:222px;max-width:min(300px,60vw);display:flex;flex-direction:column;gap:4px;pointer-events:none}
.cp-log p{margin:0;background:#fffaf0d9;border-radius:12px;padding:5px 10px;font:13px/1.3 system-ui;color:#17483e;overflow-wrap:anywhere}
.cp-log b{color:#a35a2a}
.cp-pop{position:absolute;transform:translate(-50%,-100%);background:#fffaf0;border:1px solid #d9d2be;border-radius:16px;padding:8px 10px;box-shadow:0 6px 18px #17483e2e;font:13px system-ui;color:#17483e;display:flex;gap:8px;align-items:center}
.cp-pop button{border:1px solid #c9c0aa;background:#f3eddf;border-radius:14px;min-height:36px;padding:0 12px;font:600 13px system-ui;cursor:pointer}
body.city .cp-btn.on{background:#14554c;border-color:#14554c}
.cp-view{display:flex;background:#fffaf0;border:1px solid #c9c0aa;border-radius:22px;padding:3px;box-shadow:0 4px 14px #17483e24}
.cp-view button{border:0;background:none;border-radius:19px;min-height:38px;padding:0 11px;font:600 13px system-ui;color:#17483e;cursor:pointer}
.cp-view button[aria-pressed=true]{background:#14554c;color:#fffaf0}
.cp-view button:focus-visible{outline:3px solid #a65b22;outline-offset:1px}
.cp-joy{position:absolute;left:16px;bottom:102px;width:108px;height:108px;border-radius:50%;background:#fffaf066;border:2px solid #fffaf0c9;box-shadow:0 4px 18px #17483e30;touch-action:none;cursor:grab}
.cp-joy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:#fffaf0;border:1px solid #c9c0aa;box-shadow:0 3px 10px #17483e3d;pointer-events:none}
.city-card:not([hidden])~.cp-joy,body.in-gallery .cp-joy,body.in-gallery .cp-view{display:none}
.cp-note{position:absolute;left:12px;right:12px;bottom:150px;text-align:center;font:12px system-ui;color:#6b7a70;pointer-events:none}
`;

export async function start(S) {
  const { THREE, scene, camera, canvas, cam, ui } = S;
  if (!(S.renderer && S.renderer.isWebGLRenderer)) return; // the plain canvas fallback has no sprites
  let cfg = { enabled: true, chat: false };
  try { const r = await fetch(new URL('city-people-config.json', import.meta.url), { cache: 'no-store' }); if (r.ok) cfg = Object.assign(cfg, await r.json()); } catch (e) {}
  if (!cfg.enabled) return;
  const kids = (() => { try { return sessionStorage.getItem('ps.horizon.kids') === '1'; } catch (e) { return false; } })();
  const chatOn = !!cfg.chat && !kids;
  const track = (n) => { try { window.psTrack && window.psTrack(n); } catch (e) {} };

  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  let persona; try { persona = JSON.parse(localStorage.getItem('ps-city-me-v1')); } catch (e) {}
  if (!persona || ![persona.a, persona.b, persona.c, persona.s, persona.h, persona.t, persona.k].every(Number.isInteger)) { persona = Object.assign(makePersona(), persona && [persona.a, persona.b, persona.c].every(Number.isInteger) ? { a: persona.a, b: persona.b, c: persona.c } : {}); try { localStorage.setItem('ps-city-me-v1', JSON.stringify(persona)); } catch (e) {} }
  const myId = randomId(), mutedIds = new Set();

  // ---------- drawing the people ----------
  const group = new THREE.Group(); group.name = 'city-people'; scene.add(group);
  const figures = createFigures(THREE); figures.setLight();
  // sprites that keep one size on the screen, so a small person far away can still be found and read
  const onScreen = (canvasEl, share, order) => {
    const t = new THREE.CanvasTexture(canvasEl); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false })); s.renderOrder = order; s.center.set(0.5, 0);
    const k = share * 2 * Math.tan((camera.fov || 38) * Math.PI / 360); s.scale.set(k * canvasEl.width / canvasEl.height, k, 1); return s;
  };
  function nameTag(label, me) {
    const c = document.createElement('canvas'), m = c.getContext('2d'); m.font = '600 40px system-ui,sans-serif'; const w = Math.min(420, m.measureText(label).width + 48); c.width = w; c.height = 78;
    const g = c.getContext('2d'); g.font = '600 40px system-ui,sans-serif'; g.textAlign = 'center'; g.fillStyle = me ? '#c86a35' : '#17594e'; g.beginPath(); g.roundRect(1, 1, w - 2, 60, 30); g.fill(); g.beginPath(); g.moveTo(w / 2 - 11, 58); g.lineTo(w / 2, 76); g.lineTo(w / 2 + 11, 58); g.fill();
    g.fillStyle = '#fffaf0'; g.fillText(label, w / 2, 45, w - 24); return onScreen(c, 0.036, 47);
  }
  function bubbleSprite(text, big) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 200; const g = c.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (big) { g.font = '110px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.fillText(text, 256, 100); }
    else {
      g.font = '600 34px system-ui,sans-serif';
      const lines = [], words = text.split(' '); let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > 440 && cur) { lines.push(cur); cur = w; } else cur = t; }
      lines.push(cur); const shown = lines.slice(0, 3), h = 28 + shown.length * 44, top = 190 - h;
      g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(24, top, 464, h - 12, 26); g.fill(); g.stroke();
      g.fillStyle = INK; shown.forEach((l, i) => g.fillText(l, 256, top + 16 + 24 + i * 44 - 4));
    }
    return onScreen(c, 0.11, 48);
  }
  const people = new Map(); // id -> person
  function addPerson(id, p, me) {
    const label = me ? 'You' : personaName(p);
    const fig = figures.make(p, me), tag = nameTag(label, me); group.add(fig.obj, tag);
    const o = { id, me, label, a: p.a, b: p.b, c: p.c, s: p.s, h: p.h, t: p.t, k: p.k, x: p.x, z: p.z, tx: p.tx, tz: p.tz, h: Math.random() * 6 - 3, moving: false, way: [], wave: 0, fig, tag, bubble: null, bubbleUntil: 0, seen: performance.now(), muted: false };
    people.set(id, o); place(o); return o;
  }
  function say(o, text, big, ms) {
    if (o.bubble) { group.remove(o.bubble); o.bubble.material.map.dispose(); o.bubble.material.dispose(); }
    o.bubble = bubbleSprite(text, big); o.bubbleUntil = performance.now() + ms; group.add(o.bubble); place(o); S.redraw();
  }
  function drop(id) {
    const o = people.get(id); if (!o || o.me) return; if (traffic) traffic.left(id); if (magic) magic.left(id);
    for (const q of [o.tag, o.bubble]) if (q) { group.remove(q); q.material.map.dispose(); q.material.dispose(); }
    group.remove(o.fig.obj); o.fig.free();
    people.delete(id); count();
  }
  function place(o, t = 0) {
    const K = big(); o.fig.obj.scale.setScalar(K); o.fig.pose(o.x, o.z, o.h, o.ride ? 0 : (o.v || 0) / K, o.ride ? 0 : (o.gone || 0) / K, t, o.wave > performance.now(), o.bend || 0);
    if (o.ride) { o.fig.sit(o.ride.seat()); o.sat = true; } else if (o.sat) { o.sat = false; o.fig.stand(); }
    o.tag.position.set(o.x, 2.02, o.z); o.tag.visible = !o.bubble && !o.hidden && !(o.me && o.z > 900); if (o.bubble) { o.bubble.position.set(o.x, 2.02 * K, o.z); o.bubble.visible = !o.hidden; }
  }

  // ---------- the way round the houses, and the camera that walks along ----------
  let map = null, townMap = null, room = 0, bus = null, museums = null, worlds = null, letters = null, traffic = null, daily = null, magic = null, carSent = 0; const big = () => (room === 7 ? 3.6 : 1); // his bedroom is modelled large, so people grow with it: a chair is a chair again
  // room: 0 = the town, otherwise the number of the museum you are in
  const atX = (x) => (room > 4 ? Math.max(-38, Math.min(38, x)) : room ? Math.max(-6.3, Math.min(6.3, x)) : Math.max(-LIMIT, Math.min(LIMIT, x))), atZ = (z) => (room > 4 ? Math.max(ROOM_Z, Math.min(ROOM_Z + 128, z)) : room ? Math.max(ROOM_Z + 0.8, Math.min(ROOM_Z + 49.2, z)) : Math.max(-HILL, Math.min(SOUTH, z)));
  loadMap(new URL('city3d/walk.gz?v=3', import.meta.url)).then((b) => { townMap = makeMap(b, { x: LIMIT, z0: -HILL, z1: SOUTH }); if (!room) map = townMap; for (const e of S.houses ? S.houses() : []) townMap.block(e.x - e.w * 0.4, e.z - e.d * 0.4, e.x + e.w * 0.4, e.z + e.d * 0.4, e.h); fillStreets(); S.redraw(); }).catch(() => {}); // without the map people walk straight, as before
  const follow = cam.follow = S.carry ? makeFollow({ cam, carry: S.carry, apply: S.applyCamera, touching: S.touching, map: () => map, tall: () => innerWidth < innerHeight, eyes: EYES, onMode: (m) => showMode(m), calm: matchMedia('(prefers-reduced-motion: reduce)').matches }) : null;
  const hallcam = follow ? makeHallCam({ cam, camera, apply: S.applyCamera, touching: S.touching, base: ROOM_Z, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }) : null; let fresh = false;
  // one step along the way; the way is worked out again when the wanted place changes
  function walk(o, dt, opt) {
    if (!(opt && opt.drive) && (o.forX !== o.tx || o.forZ !== o.tz)) { o.forX = o.tx; o.forZ = o.tz; o.way = Math.hypot(o.tx - o.x, o.tz - o.z) < 0.05 ? [] : map ? map.path(o.x, o.z, o.tx, o.tz) : [{ x: o.tx, z: o.tz }]; }
    const h = o.h, n = Math.max(1, Math.ceil((o.v || 0) * dt / 0.4)); let gone = 0; for (let i = 0; i < n; i++) { stroll(o, dt / n, map, opt); gone += o.gone; } o.gone = gone; o.moving = gone > 1e-5; // small steps, so that nobody runs through a wall
    let b = (o.h - h) / Math.max(dt, 0.008); if (Math.abs(b) > 6) b = 0; o.bend = Math.max(-1, Math.min(1, b * 0.45));
  }

  // ---------- me ----------
  const me = addPerson(myId, Object.assign({}, persona, { x: (Math.random() - 0.5) * 50, z: (Math.random() - 0.5) * 3, tx: 0, tz: 0 }), true);
  me.tx = me.x; me.tz = me.z; place(me);

  // ---------- network ----------
  let state = 'connecting', lastSend = 0, sentMsg = 0;
  const gate = makeChatGate();
  const net = (window.__cityNetFactory || cityNet)(onNet, (s) => { state = s; setTimeout(() => { if (s === 'on') { net.send('q', { id: myId }); sendPos(true); setTimeout(sendCar, 700); } count(); }, 0); });
  const r1 = (v) => +v.toFixed(1);
  function where() { if (!room) return { x: r1(me.x), z: r1(me.z), tx: r1(me.tx), tz: r1(me.tz) }; const d = (MUSEUMS[room] || WORLDS[room]).door; return { x: d[0], z: d[1] + 4, tx: d[0], tz: d[1] + 4, r: room, rx: r1(me.x), rz: r1(me.z - ROOM_Z), rtx: r1(me.tx), rtz: r1(me.tz - ROOM_Z) }; }
  function sendPos(force) {
    const t = performance.now(); if (!force && t - lastSend < 250) return; lastSend = t;
    net.send('p', { id: myId, a: me.a, b: me.b, c: me.c, s: me.s, h: persona.h, t: me.t, k: me.k, ...where() });
  }
  function sendCar() { if (magic) magic.hello(); const t = performance.now(), car = traffic && (!carSent || t - carSent > 9000) && traffic.mineToSend(); if (car) { carSent = t; net.send('c', { id: myId, car }); } if (daily && (!sendCar.o || t - sendCar.o > 9000)) { sendCar.o = t; for (const [k, p] of daily.mine()) net.send('o', { id: myId, k, p: p.slice(-300) }); } }
  function onNet(ev, d) {
    if (!d || typeof d !== 'object' || mutedIds.has(d.id)) return;
    if (ev === 'p') {
      const c = cleanPos(d); if (!c || c.id === myId) return;
      let o = people.get(c.id);
      if (!o) { if (people.size > MAX_PEERS) return; o = addPerson(c.id, c, false); count(); }
      if (o.muted) return;
      o.seen = performance.now(); o.tx = c.tx; o.tz = c.tz; if ((o.r || 0) !== c.r) { o.r = c.r; o.x = c.x; o.z = c.z; o.forX = null; }
      const gap = Math.hypot(o.x - c.x, o.z - c.z); if (gap > 9) { o.x = c.x; o.z = c.z; o.forX = null; } else o.pull = gap > 1.2 ? { x: c.x - o.x, z: c.z - o.z } : null; // a small drift is walked off, not jumped
      S.redraw();
    } else if (ev === 'e') {
      const c = cleanEmote(d), o = c && people.get(c.id); if (!o || o.muted) return;
      o.seen = performance.now(); say(o, EMOTES[c.e], true, 3500); if (c.e === 0) o.wave = performance.now() + 2600;
    } else if (ev === 'w') { if (brush) brush.ask(); }
    else if (ev === 'c') { const o = typeof d.id === 'string' && people.get(d.id); if (traffic && o && !o.me && !o.muted) traffic.peer(o.id, d.car, o.label, kids); }
    else if (ev === 'o') { const o = typeof d.id === 'string' && people.get(d.id); if (daily && o && !o.me && !o.muted && typeof d.k === 'string') daily.peer(d.k, d.p); }
    else if (ev === 'm') { const o = typeof d.id === 'string' && people.get(d.id); if (magic && o && !o.me && !o.muted) magic.peer(o, d); }
    else if (ev === 'q') setTimeout(() => { sendPos(true); sendCar(); }, Math.random() * 1500);
    else if (ev === 'b' && typeof d.id === 'string') drop(d.id);
  }

  // ---------- chat: stored and checked on the server (city-chat-v1.sql), read here every few seconds ----------
  const ownChat = new Set(); let chatAfter = 0, baselined = false;
  async function pollChat() {
    if (!chatOn || document.hidden) return;
    let rows; try { rows = await chat.recent(chatAfter); } catch (e) { return; }
    if (!Array.isArray(rows)) return;
    if (!baselined) { baselined = true; if (rows.length) chatAfter = Math.max(...rows.map((r) => r.id)); return; } // what was said before you came is not replayed
    for (const r of rows) {
      if (typeof r.id !== 'number' || r.id <= chatAfter) continue; chatAfter = r.id;
      if (ownChat.has(r.id)) continue;
      const t = cleanChat(r.body); if (!t.ok) continue;
      const name = typeof r.name === 'string' ? r.name.slice(0, 30) : 'Visitor';
      const fig = typeof r.fig === 'string' ? people.get(r.fig) : null;
      // the bubble only appears over a nearby figure whose name matches the message, so nobody can speak for a stranger
      const match = !!fig && !fig.me && !fig.muted && personaName(fig) === name;
      if (match && Math.hypot(fig.x - me.x, fig.z - me.z) < 24) { fig.seen = performance.now(); say(fig, t.text, false, 6000); }
      log(name, t.text, r.id, match ? fig : null);
    }
  }
  if (chatOn) { pollChat(); setInterval(pollChat, 3000); }

  // ---------- passers-by: townspeople who give the streets life. They are not visitors, carry no name and are not counted. ----------
  const LANES = [ // pavements they stroll along, as loops
    [[-74, 6.4], [76, 6.4], [77, 27], [77, 43], [0, 43.2], [-76, 43.2], [-77, 24]], [[74, -6.4], [-74, -6.4], [-77, -24], [-77, -43.2], [0, -43.2], [76, -43.2], [77, -24]],
    [[-76, -53.6], [-20, -53.6], [40, -53.6], [77, -53.6], [77, -43.4], [20, -43.4], [-50, -43.4], [-77, -44]], [[76, 53], [10, 53], [-50, 53], [-77, 53], [-77, 43], [-10, 43], [50, 43], [77, 44]], [[-66, 6.4], [66, 6.4], [68, -6.4], [-66, -6.4]],
  ];
  const crowd = []; let awake = performance.now() + 14000;
  const wake = () => { awake = performance.now() + 14000; S.redraw(); };
  const MIRA_WALKS = false; let pigeons = null; const MIRA_LOOP = [[8, 11], [19, 11], [19, 18], [8, 18]]; // Mira walks her own round outside her café, always
  function fillStreets() {
    if (!map || crowd.length) return; if (!pigeons) pigeons = createPigeons({ THREE, group, map, camera, me, spots: LANES.flat(), kit: figures.kit }); const n = matchMedia('(max-width: 700px)').matches ? 16 : 22;
    for (let i = 0; i < n; i++) {
      const lane = LANES[i % LANES.length].slice(); if (i % 2) lane.reverse(); const k = Math.floor(Math.random() * lane.length), a = lane[k], b = lane[(k + 1) % lane.length], u = Math.random(), q = map.nearest(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); if (!q) continue;
      const fig = figures.make(makePersona(), false); group.add(fig.obj); const side = (Math.random() - 0.5) * 1.1;
      crowd.push({ x: q.x, z: q.z, h: Math.atan2(b[0] - a[0], b[1] - a[1]), way: [], fig, lane, next: (k + 1) % lane.length, side, pace: 1.05 + Math.random() * 0.5, rest: 0 }); fig.pose(q.x, q.z, crowd[crowd.length - 1].h, 0, 0, 0, false);
    }
    // Mira: the café owner is out on her round, with her name over her head
    const loop = MIRA_LOOP.map(([x, z]) => { const q = map.nearest(x, z) || { x, z }; return [q.x, q.z]; }), fig = figures.make(makePersona(() => 0.37), false), mira = { x: loop[0][0], z: loop[0][1], h: 0, way: [], fig, lane: loop, next: 1, side: 0, pace: 0.85, rest: 0, stay: true, mira: true, tag: nameTag('Mira', me) };
    if (MIRA_WALKS) { group.add(fig.obj, mira.tag); crowd.push(mira); fig.pose(mira.x, mira.z, 0, 0, 0, 0, false); } // off until her spot and look are checked: see MIRA_WALKS
  }
  function townsfolk(dt, now) {
    let busy = false; const goAll = now < awake && cam.r < 70;
    for (const o of crowd) {
      const go = (goAll || o.stay) && cam.r < 70;
      const dx = o.x - camera.position.x, dz = o.z - camera.position.z, d = Math.hypot(dx, dz); o.fig.obj.visible = d < 95 && d > 0.9; if (o.tag) { o.tag.position.set(o.x, 2.02, o.z); o.tag.visible = o.fig.obj.visible; }
      // someone who is far from you by now turns up again round another corner, out of sight, so your streets are never empty
      const mx = o.x - me.x, mz = o.z - me.z;
      if (go && !o.stay && Math.hypot(mx, mz) > 58) { const lane = LANES[Math.floor(Math.random() * LANES.length)], k = Math.floor(Math.random() * lane.length), a = lane[k], b = lane[(k + 1) % lane.length], u = Math.random(), q = map.nearest(a[0] + (b[0] - a[0]) * u + o.side, a[1] + (b[1] - a[1]) * u + o.side);
        if (q) { const g = Math.hypot(q.x - me.x, q.z - me.z), ahead = ((q.x - camera.position.x) * (me.x - camera.position.x) + (q.z - camera.position.z) * (me.z - camera.position.z)) > 0; if (g < 52 && g > (ahead ? 34 : 9)) { o.lane = Math.random() < 0.5 ? lane : lane.slice().reverse(); o.x = q.x; o.z = q.z; o.way = []; o.v = 0; o.far = 0; const n = o.lane.indexOf(b), i = o.lane.indexOf(a); o.next = o.lane === lane ? n : i; const t = o.lane[o.next]; o.h = Math.atan2(t[0] - q.x, t[1] - q.z); } } }
      if (!go && !(o.v > 0)) continue;
      if (go) {
        if (o.rest > 0) { o.rest -= dt; o.way = []; }
        else if (!o.way.length || (o.far < 3 && o.far > 0)) { const q = o.lane[o.next], e = o.way.length ? o.way[o.way.length - 1] : o; o.next = (o.next + 1) % o.lane.length; o.way = o.way.concat(map.path(e.x, e.z, q[0] + o.side, q[1] + o.side)); if (Math.random() < 0.12) o.rest = 2 + Math.random() * 4; }
        // make room for people coming the other way, and for you
        for (const p of [me, ...crowd]) if (p !== o) { const ex = o.x - p.x, ez = o.z - p.z, g = Math.hypot(ex, ez); if (g < 0.9 && g > 0.01) { const s = (0.9 - g) * 2.2 * dt, nx = o.x + (ex / g + ez / g * 0.6) * s, nz = o.z + (ez / g - ex / g * 0.6) * s; if (map.open(nx, nz)) { o.x = nx; o.z = nz; } } }
      }
      const h = o.h; stroll(o, dt, map, go && o.rest <= 0 ? { pace: o.pace, hurry: o.pace } : { drive: { h: o.h, v: 0 } }); const glad = !!magic && magic.cheer(o, now); if (glad) { o.rest = Math.max(o.rest, 1.4); o.way = []; if (!(o.v > 0.1)) o.h += Math.atan2(Math.sin(Math.atan2(me.x - o.x, me.z - o.z) - o.h), Math.cos(Math.atan2(me.x - o.x, me.z - o.z) - o.h)) * Math.min(1, dt * 5); } o.fig.pose(o.x, o.z, o.h, o.v, o.gone, dt, glad, 0); busy = busy || o.fig.obj.visible;
    }
    return busy;
  }

  // ---------- steering by hand, and a stroll through the whole town ----------
  let stick = null, tour = null, lastDrive = 0; const keys = new Set();
  const STOPS = [[66, 6.2], [77, 22], [77, 43], [34, 43.4], [4, 52.6], [-46, 43.4], [-77, 44], [-77, 22], [-60, 5.8], [-88, 9], [-88, -9], [-70, -6.2], [-77, -26], [-77, -43.4], [-40, -43.4], [-14, -53.4], [30, -53.4], [66, -43.4], [77, -24], [66, -6.4], [20, -6.4], [-20, -2], [-62, -2], [-70, 6.4], [-24, 6.4], [24, 6.4]];
  const SHOTS = [['behind', 13], ['front', 8], ['eyes', 15], ['behind', 11], ['eyes', 13], ['front', 7]]; // the views a stroll goes through
  function strollOn(on) {
    if (!on) { if (tour) { tour = null; me.tx = me.x; me.tz = me.z; me.forX = me.tx; me.forZ = me.tz; const e = me.way.length ? { x: me.x + Math.sin(me.h) * Math.min(1.2, me.far), z: me.z + Math.cos(me.h) * Math.min(1.2, me.far) } : null; me.way = e && (!map || map.open(e.x, e.z)) ? [e] : []; sendPos(true); } }
    else if (map) { let k = 0, bd = 1e9; STOPS.forEach((q, i) => { const g = Math.hypot(q[0] - me.x, q[1] - me.z), d = g + 9 * (1 - Math.cos(Math.atan2(q[0] - me.x, q[1] - me.z) - me.h)); if (g > 6 && d < bd) { bd = d; k = i; } }); S.stopGoal(); tour = { k, shot: 0, until: performance.now() + SHOTS[0][1] * 1000, auto: true }; me.arrive = null; aim(); follow.set(SHOTS[0][0]); track('city-stroll'); }
    const b = side && side.querySelector('[data-k=stroll]'); if (b) { b.setAttribute('aria-pressed', String(!!tour)); b.classList.toggle('on', !!tour); } wake();
  }
  function aim() { const q = STOPS[tour.k], e = me.way.length ? me.way[me.way.length - 1] : me; tour.k = (tour.k + 1) % STOPS.length; me.way = me.way.concat(map.path(e.x, e.z, q[0], q[1])); const l = me.way[me.way.length - 1]; if (l) { me.tx = me.forX = l.x; me.tz = me.forZ = l.z; } sendPos(true); }
  function steer(now) {
    let x = stick ? stick.x : 0, y = stick ? stick.y : 0; if (keys.size) { x = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0); y = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (!keys.has('ShiftLeft')) { x *= 0.95; y *= 0.95; } }
    const m = Math.hypot(x, y); if (m < 0.12) return null; const top = me.ride ? TOP : (room === 7 ? 9 : room && room < 5 ? 4.4 : 7.5) * (letters ? letters.boost() : 1), v = m > 0.92 ? top : 0.5 + m * top * 0.5;
    if (follow.mode !== 'eyes') return { h: cam.theta + Math.PI - Math.atan2(x, y), v }; // away from you, wherever you look
    const t = -x * 0.95; if (y < -0.35 && !me.ride) return { h: me.h + t * 0.5, v: Math.min(2, v), back: true };
    return { h: me.h + t, v: y < 0.2 ? Math.max(0, y) * 2 : v };
  }

  // ---------- loop ----------
  let last = performance.now(), wasDriving = false, brush = null;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000), long = Math.min(0.1, (now - last) / 1000); last = now; let busy = false; figures.setLight();
    const drive = follow ? steer(now) : null;
    if (drive) { if (tour) strollOn(false); if (!follow.on) { S.stopGoal(); follow.start(); } me.arrive = null; awake = now + 14000; wasDriving = true; if (now - lastDrive > 700) { lastDrive = now; const s = Math.min(6, (me.v || 0) * 0.8) * (drive.back ? -1 : 1), q = map ? map.nearest(me.x + Math.sin(me.h) * s, me.z + Math.cos(me.h) * s) : me; me.tx = q.x; me.tz = q.z; sendPos(true); } }
    else if (wasDriving) { wasDriving = false; me.tx = me.forX = me.x + Math.sin(me.h) * 0.01; me.tz = me.forZ = me.z; me.way = []; sendPos(true); }
    if (tour) { awake = now + 14000; if (me.far < 5) aim(); if (tour.auto && now > tour.until) { tour.shot = (tour.shot + 1) % SHOTS.length; tour.until = now + SHOTS[tour.shot][1] * 1000; follow.set(SHOTS[tour.shot][0]); } }
    const turned = (brush && !room ? brush.frame(long) : false) || (museums ? museums.frame(long) : false) || (worlds ? worlds.frame(now) : false); const idle = follow && follow.mode === 'front' && !drive && !me.moving && !tour && !(bus && (bus.waiting() || bus.aboard())) && !(museums && museums.shot()); let faced = false; if (idle) { const a = Math.atan2(Math.sin(cam.theta - me.h), Math.cos(cam.theta - me.h)); if (Math.abs(a) > 0.01) { me.h += a * (1 - Math.exp(-long * 5)); me.aim = me.h; faced = true; } }
    if (turned || faced) busy = true; if (letters && letters.frame(long, now)) busy = true;
    if (bus && bus.step(long)) { busy = true; if (!room) awake = Math.max(awake, now + 6000); } const aboard = bus && bus.aboard() ? bus.at() : null; if (drive && museums) museums.walked();
    for (const o of [...people.values()]) {
      if (!o.me && now - o.seen > STALE_MS) { drop(o.id); busy = true; continue; }
      if ((o.r || 0) !== room && !o.me) { o.fig.obj.visible = o.tag.visible = false; if (o.bubble) o.bubble.visible = false; continue; } o.fig.obj.visible = !(o.me && worlds && worlds.filming()); if (o.fig.obj.scale.x !== big()) place(o);
      const was = o.moving; if (o.me && aboard) { o.x = aboard.x; o.z = aboard.z; o.h = aboard.h; o.v = 0; o.gone = 0; o.moving = false; o.way = []; o.tx = o.forX = o.x; o.tz = o.forZ = o.z; } else walk(o, long, o.me ? (o.ride ? { drive, pace: 4, hurry: TOP, kick: 4.6, brake: 4.2 } : tour ? { drive, pace: 1.75, hurry: 1.75 } : room === 7 ? { drive, pace: 7, hurry: 8, kick: 16, brake: 10 } : room && room < 5 ? { drive, pace: 2.4, hurry: 4.4, kick: 5, brake: 4 } : { drive, pace: 3.4, hurry: 7.5 * (letters ? letters.boost() : 1), kick: 9, brake: 7 }) : { pace: 2.6, hurry: 7.5, kick: 9, brake: 7 }); if (o.me && bus && !aboard && !room) bus.block(o); if (o.me && museums && !room && !aboard && !tour && o.moving) { const g = gateAt(o.x, o.z, o.h); if (g) museums.enter(g); else { const e = worlds ? edgeAt(o.x, o.z, o.h) : 0; if (e) worlds.enter(e); } }
      if (o.pull) { const k = Math.min(1, long * 0.9), nx = o.x + o.pull.x * k, nz = o.z + o.pull.z * k; if (!map || map.open(nx, nz)) { o.x = nx; o.z = nz; } o.pull.x *= 1 - k; o.pull.z *= 1 - k; if (Math.hypot(o.pull.x, o.pull.z) < 0.05) o.pull = null; busy = true; }
      if (o.me && o.ride) { o.ride.show(!(worlds && worlds.filming())); if (o.moving || now - (o.rode || 0) > 40) { o.ride.step(Math.min(0.1, (now - (o.rode || now)) / 1000), now / 1000); o.rode = now; place(o, long); busy = true; } }
      if (o.me && o.arrive && (!o.moving || now > o.arriveBy)) { const f = o.arrive; o.arrive = null; setTimeout(f, 250); }
      if (o.me && o.moving) awake = Math.max(awake, now + 9000);
      if (o.me && follow && room && room < 5 && follow.mode !== 'eyes') { const q = museums.shot(); follow.stop(); if (hallcam.step({ x: o.x, z: o.z - ROOM_Z, h: o.moving ? o.aim ?? o.h : o.h, moving: o.moving, mode: follow.mode, spot: q && q.spot, k: q ? q.k : 1 }, long, fresh)) busy = true; fresh = false; }
      else if (o.me && follow && (hallcam.stop(), follow.step(aboard ? { x: o.x, z: o.z, aim: o.h, v: aboard.v * 0.3, moving: true, busy: true, bob: 0, mid: 2.3, eye: 2.25 } : { x: o.x, z: o.z, aim: o.aim ?? o.h, look: room && !o.moving && !o.ride && museums ? museums.look() : 0, v: o.v, moving: o.moving, hold: !tour, mid: o.ride ? 1.95 : room === 7 ? 1.35 * big() : undefined, eye: o.ride ? 2.45 : room === 7 ? (EYES + 0.05) * big() : undefined, tilt: room === 7 ? 1.47 : room > 4 ? 1.52 : 0, busy: !!(tour || drive || room), bob: o.ride ? o.ride.seat().y * 0.5 - 0.78 : Math.cos(o.fig.phase() * 2) * 0.017 * o.fig.amp() }, long))) busy = true;
      const eye = Math.hypot(o.x - camera.position.x, (EYES * big() - camera.position.y) * 0.7, o.z - camera.position.z); o.hidden = eye < 1.15 * big() || !!(o.me && aboard); o.fig.solid.visible = !o.hidden; o.fig.ground.visible = !(o.me && (aboard || o.ride || (follow && follow.eye > 0.6)));
      if (o.moving || was || o.bubble || o.fig.working() || (o.me && (turned || faced)) || o.fig.amp() > 0.004 || o.wave > now - 600 || (o.sat && !o.ride)) { place(o, long); busy = true; } else o.tag.visible = !o.bubble && !o.hidden && !(o.me && o.z > 900);
      if (o.bubble && now > o.bubbleUntil) { group.remove(o.bubble); o.bubble.material.map.dispose(); o.bubble.material.dispose(); o.bubble = null; place(o); busy = true; }
    }
    if (group.visible && !room && townsfolk(long, now)) busy = true; if (pigeons) { const on = group.visible && !room; pigeons.show(on); if (on && pigeons.tick(long, now)) busy = true; } if (nags(long, now, !!drive)) busy = true; if (traffic) { const on = group.visible && !room; traffic.show(on); if (on && traffic.frame(long, now, now < awake && cam.r < 150 && !(daily && daily.painting()), !!drive, magic ? crowd.concat(magic.blocks().map(([x, z]) => ({ x, z }))) : crowd, daily && daily.painting())) busy = true; if (daily) { daily.show(on); if (on && daily.frame(long, now, now < awake, !!drive)) busy = true; } }
    if (magic && magic.frame(long, now)) { busy = true; awake = Math.max(awake, now + 4000); }
    if (busy) S.redraw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  setInterval(() => { if (!document.hidden) sendPos(true); }, BEAT_MS);
  addEventListener('pagehide', () => net.send('b', { id: myId }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) net.send('b', { id: myId }); else sendPos(true); });

  // ---------- interface ----------
  const pill = document.createElement('div'); pill.className = 'cp-pill'; pill.setAttribute('role', 'status'); ui.append(pill);
  const side = document.createElement('div'); side.className = 'cp-side';
  side.innerHTML = '<div class="cp-emo" hidden></div>' + (chatOn ? '<button class="cp-btn" data-k="chat" aria-label="Say something">💬</button>' : '') +
    '<button class="cp-btn" data-k="emo" aria-label="Wave or react">😊</button><button class="cp-btn" data-k="me" aria-label="Find me">📍</button>' +
    (follow ? '<button class="cp-btn" data-k="bus" aria-label="Take the bus to the museums" hidden>🚌</button><button class="cp-btn" data-k="horse" aria-label="Call the horse" hidden>🐎</button><button class="cp-btn" data-k="paint" aria-label="Paint the town" hidden>🎨</button><button class="cp-btn" data-k="stroll" aria-label="Stroll through the town" aria-pressed="false">🚶</button><div class="cp-view" role="group" aria-label="Camera"><button data-m="behind">Behind</button><button data-m="front">Front</button><button data-m="eyes">Eyes</button></div>' : '');
  ui.append(side);
  const showMode = (m) => side.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m))); showMode('behind');
  if (follow) {
    side.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { if (tour) tour.auto = false; S.stopGoal(); if (cam.brush) cam.brush.tilt = 0; follow.set(b.dataset.m); if (room) { hallcam.again(); museums.restage(); } wake(); track('city-camera-' + b.dataset.m); }; });
    side.querySelector('[data-k=stroll]').onclick = () => strollOn(!tour);
    const joy = document.createElement('div'); joy.className = 'cp-joy'; joy.setAttribute('aria-hidden', 'true'); joy.innerHTML = '<i></i>'; ui.append(joy); const knob = joy.firstChild; let pid = null;
    const put = (ev) => { const r = joy.getBoundingClientRect(), R = r.width * 0.36; let x = (ev.clientX - r.left - r.width / 2) / R, y = -(ev.clientY - r.top - r.height / 2) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick = { x, y }; knob.style.transform = `translate(${x * R}px,${-y * R}px)`; };
    const end = (ev) => { if (ev.pointerId !== pid) return; pid = null; stick = null; knob.style.transform = ''; };
    joy.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); pid = ev.pointerId; try { joy.setPointerCapture(pid); } catch (e) {} closePop(); put(ev); track('city-joystick'); }); joy.addEventListener('pointermove', (ev) => { if (ev.pointerId === pid) put(ev); }); joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end); joy.addEventListener('lostpointercapture', end);
    const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)), WALK = /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/;
    addEventListener('keydown', (ev) => { if (typing(ev.target) || ev.ctrlKey || ev.metaKey || ev.altKey || document.body.classList.contains('in-gallery')) return; if (WALK.test(ev.code)) { keys.add(ev.code); ev.preventDefault(); } }); addEventListener('keyup', (ev) => keys.delete(ev.code)); addEventListener('blur', () => { keys.clear(); stick = null; });
  }
  const emo = side.querySelector('.cp-emo');
  EMOTES.forEach((e, i) => { const b = document.createElement('button'); b.textContent = e; b.setAttribute('aria-label', 'Emote ' + (i + 1)); b.onclick = () => { emo.hidden = true; say(me, e, true, 3500); if (i === 0) me.wave = performance.now() + 2600; net.send('e', { id: myId, e: i }); track('city-emote'); }; emo.append(b); });
  side.querySelector('[data-k=emo]').onclick = () => { emo.hidden = !emo.hidden; closeChat(); };
  side.querySelector('[data-k=me]').onclick = () => { if (follow) { S.stopGoal(); follow.set('behind'); wake(); } else S.fly({ t: [me.x, 1.6, me.z], r: 11, theta: cam.theta, phi: 1.3 }); };
  const logBox = document.createElement('div'); logBox.className = 'cp-log'; ui.append(logBox);
  function log(name, text, id, fig) {
    const p = document.createElement('p'), b = document.createElement(fig ? 'button' : 'b'); b.textContent = name + ': ';
    if (fig) { b.style.cssText = 'border:0;background:none;padding:0;font:inherit;font-weight:700;cursor:pointer;color:inherit'; b.setAttribute('aria-label', 'Find ' + name); b.onclick = () => { if (people.get(fig.id)) S.fly({ t: [fig.x, 1.6, fig.z], r: innerWidth < innerHeight ? 15 : 11, theta: cam.theta, phi: 1.3 }); }; }
    p.append(b, document.createTextNode(text));
    if (id != null && !ownChat.has(id)) { const rb = document.createElement('button'); rb.textContent = '⚑'; rb.setAttribute('aria-label', 'Report this message'); rb.style.cssText = 'border:0;background:none;cursor:pointer;margin-left:6px;font-size:14px'; rb.onclick = () => { rb.disabled = true; chat.report(id).then(() => S.toast && S.toast('Thank you. Reported messages are reviewed.')).catch((e) => S.toast && S.toast(e.message || 'Could not report')); }; p.append(rb); }
    logBox.append(p);
    while (logBox.children.length > 4) logBox.firstChild.remove(); setTimeout(() => p.remove(), 12000);
  }
  let chatBar = null;
  function closeChat() { if (chatBar) { chatBar.remove(); chatBar = null; } }
  if (chatOn) side.querySelector('[data-k=chat]').onclick = () => {
    if (chatBar) { closeChat(); return; }
    emo.hidden = true; const card = ui.querySelector('.city-card'); if (card) card.hidden = true;
    chatBar = document.createElement('form'); chatBar.className = 'cp-chat'; chatBar.innerHTML = '<input maxlength="60" autocomplete="off" aria-label="Message" placeholder="Say something nice (60 letters)"><button>Send</button>';
    ui.append(chatBar); const inp = chatBar.querySelector('input'); inp.focus();
    chatBar.onsubmit = (ev) => {
      ev.preventDefault(); const now = performance.now();
      if (now - sentMsg < SEND_GAP) { S.toast && S.toast('Wait a moment before the next message'); return; }
      const r = cleanChat(inp.value); if (!r.ok) { S.toast && S.toast(r.why === 'empty' ? 'Write a message first' : 'Messages cannot have links, numbers or rude words'); return; }
      sentMsg = now; inp.value = ''; closeChat(); track('city-chat');
      chat.send(personaName(me), r.text, myId).then((res) => { ownChat.add(res.id); say(me, r.text, false, 6000); log('You', r.text); }).catch((e) => S.toast && S.toast(e.message || 'Message not sent'));
    };
  };
  const note = document.createElement('p'); note.className = 'cp-note'; note.hidden = true; ui.append(note);
  function count() {
    const n = people.size;
    pill.textContent = state === 'on' ? (n > 1 ? '● ' + n + ' artists here' : '● You are the first one here') : state === 'connecting' ? 'Connecting…' : 'Offline · the city is quiet';
    pill.style.opacity = state === 'on' ? 1 : 0.8;
  }
  count();

  // ---------- taps: mute someone, or walk ----------
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pt = new THREE.Vector3();
  let pop = null;
  const closePop = () => { if (pop) { pop.remove(); pop = null; } };
  function personAt(cx, cy) {
    const r = canvas.getBoundingClientRect(); let best = null, bd = 36;
    for (const o of people.values()) {
      if (o.me) continue; const v = new THREE.Vector3(o.x, 1.4, o.z).project(camera); if (v.z > 1) continue; if (document.body.classList.contains('city-painted')) toScreen(v);
      const d = Math.hypot(r.left + (v.x + 1) / 2 * r.width - cx, r.top + (1 - v.y) / 2 * r.height - cy); if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  function tap(cx, cy) {
    closePop(); emo.hidden = true;
    const o = personAt(cx, cy);
    if (o) {
      pop = document.createElement('div'); pop.className = 'cp-pop'; pop.style.left = cx + 'px'; pop.style.top = (cy - 12) + 'px';
      const span = document.createElement('span'); span.textContent = o.label; const b = document.createElement('button'); b.textContent = 'Mute';
      b.onclick = () => { mutedIds.add(o.id); drop(o.id); closePop(); };
      pop.append(span, b); ui.append(pop); return;
    }
    const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    if (document.body.classList.contains('city-painted')) toScene(ndc); ray.setFromCamera(ndc, camera); if (!ray.ray.intersectPlane(plane, pt)) return;
    me.arrive = null; me.tx = atX(pt.x); me.tz = atZ(pt.z); if (museums) museums.walked(); if (bus) bus.later();
    if (map) { const q = map.nearest(me.tx, me.tz); if (q) { me.tx = q.x; me.tz = q.z; } }
    if (tour) strollOn(false); if (follow) { S.stopGoal(); follow.start(); } sendPos(); wake();
  }
  function walkTo(x, z, done) { if (tour) strollOn(false); me.arrive = done || null; me.arriveBy = performance.now() + 3000; me.tx = atX(x); me.tz = atZ(z); sendPos(); S.redraw(); }
  window.__cityPeople = { tap, walkTo, state: () => ({ state, id: myId, me: { x: me.x, z: me.z, tx: me.tx, tz: me.tz, h: me.h, v: me.v, moving: me.moving, follow: !!(follow && follow.on), view: follow && follow.mode, eye: follow && follow.eye, strolling: !!tour, map: !!map, room, bus: bus && bus.state(), museum: museums && museums.state(), crowd: crowd.length }, others: [...people.values()].filter((o) => !o.me).map((o) => ({ id: o.id, name: o.label, x: o.x, z: o.z })), chat: chatOn }) };
  // ---------- the horse: it waits by the avenue, comes when it is called and carries you to the City of Long Shadows ----------
  let stable = null, stableP = null, auto = false, dest = null, rideB = null, rideBar = null, barKey = '', greeted = false, slow = 0; const HOME = { x: 13, z: 8.2, h: 2.2, v: 0 }, SHADOWS = 8;
  const nag = () => (room === 0 ? stable && stable.steed : room === SHADOWS && worlds && worlds.world() && worlds.world().beings && worlds.world().beings() ? worlds.world().beings().steed : null);
  const hoof = (v) => letters && letters.shot && letters.shot('hoof', v, Math.floor(Math.random() * 4) * 0.25 + 0.01, 0.23, 0.92 + Math.random() * 0.14);
  function townHorse() {
    if (stableP) return stableP; return stableP = (async () => {
      if ((navigator.deviceMemory || 8) <= 2) throw new Error('small phone'); const [m, stone] = await Promise.all([import('./surface-city-beings.mjs?v=2'), new THREE.TextureLoader().loadAsync(new URL('city3d/shadows-stone.webp?v=1', import.meta.url).href)]); stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.colorSpace = THREE.NoColorSpace;
      const U = { time: { value: 0 }, calm: { value: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1 }, dusk: { value: 0 }, mark: { value: 0 }, stone: { value: stone } }, l = Math.hypot(0.78, 0.66, 0.6), K = m.bodies({ THREE, ROOM_Z: 0, SUN: [0.78, 0.66, 0.6].map((v) => (v / l).toFixed(5)), U, town: true, get: async (f) => { const r = await fetch(new URL('city3d/' + f, import.meta.url)); if (!r.ok) throw new Error(f); return r; } });
      const { steed } = await import('./surface-city-ride.mjs?v=1'), horse = K.being(await K.load('horse.bin.gz?v=1'), true), dust = K.dust(); let ago = 0;
      const land = (leg, x, z, k, run) => { const d = Math.hypot(me.x - x, me.z - z), t = performance.now(); if (d < 30 && t - ago > 55) { ago = t; hoof(Math.pow(1 - d / 30, 2) * (0.42 + 0.25 * run) * k); } if (run > 0.35) dust.puff(x, z, run * 0.7); };
      stable = { U, root: K.root, dust, steed: steed({ horse, me, land, map: () => townMap, home: () => HOME, limit: 70 }) }; stable.steed.step(0.016, 0); group.add(K.root); S.redraw(); return stable;
    })().catch((e) => { stableP = null; throw e; });
  }
  function mount(quick) { const n = nag(); if (!n || me.ride) return; if (tour) strollOn(false); if (brush && document.body.classList.contains('city-painting')) return; n.mount(quick === true); n.show(true); n.step(0.016, performance.now() / 1000); me.rode = performance.now(); S.stopGoal(); follow.resize(1.22); follow.start(); if (follow.mode === 'front') follow.set('behind'); document.body.classList.add('mounted'); sendPos(true); wake(); track('city-ride'); if (room === SHADOWS && !greeted) { greeted = true; S.toast && S.toast('He likes you. Bring him back when you have seen enough.'); } }
  function getOff() { const n = me.ride; if (!n) return; auto = false; n.leave(); me.sat = true; follow.resize(room > 4 ? 0.95 : 1); follow.start(); place(me); sendPos(true); wake(); }
  function callHorse() { const go = () => { const n = nag(); if (!n) return; if (n.far() < 3.4) { mount(); return; } if (n.call()) S.toast && S.toast('Your horse is coming'); wake(); }; if (nag()) go(); else if (!room) { S.toast && S.toast('Your horse is coming'); townHorse().then(go).catch(() => { S.toast && S.toast('The horse could not come. Check the connection and try again.'); }); } track('city-horse-call'); }
  function toShadows() { if (!me.ride || room) return; goTo(0, 300); auto = true; follow.set('behind'); track('city-ride-shadows'); }
  // once a frame: the horse that nobody rides, and the buttons that belong to it
  // the horse goes where the rider points; a stop with a world opens its door, any other stop you get off there
  function goHorse(q) { if (!me.ride || room) return; dest = q; auto = true; if (q.world === SHADOWS) { dest = null; toShadows(); return; } goTo(q.curb[0], q.curb[1]); follow.set('behind'); track('city-ride-to-' + q.id); }
  function nags(dt, now, steered) {
    let busy = false; const n = nag(), open = !document.body.classList.contains('city-painting') && !document.body.classList.contains('in-gallery') && !(bus && (bus.aboard() || bus.waiting())) && !(worlds && worlds.filming());
    if (stable) { stable.root.visible = !room; if (!room) { const c = document.body.classList, h = stable.steed; stable.U.time.value = (now / 1000) % 3600; stable.U.dusk.value = c.contains('city-night') ? 1 : 0; stable.U.mark.value = c.contains('city-painted') ? 1 : 0; if (stable.dust.step(dt)) busy = true; const seen = h.state !== 'home' || Math.hypot(camera.position.x - h.at.x, camera.position.z - h.at.z) < 75; if (h.state !== 'ridden') { h.show(seen); if (seen && (h.state !== 'home' || now - slow > 80)) { h.step(Math.min(0.1, (now - slow) / 1000), now / 1000); slow = now; busy = true; } } else slow = now; } }
    if (!me.ride && document.body.classList.contains('mounted')) { document.body.classList.remove('mounted'); follow.resize(room > 4 ? (room === 7 ? 2 : 0.95) : room ? 0.6 : 1); }
    if (steered) { auto = false; dest = null; } if (dest && me.ride && !room && !me.moving && !me.way.length && Math.hypot(me.x - me.tx, me.z - me.tz) < 1.2) { const q = dest; dest = null; auto = false; getOff(); if (q.world) worlds.enter(q.world); } if (auto && me.ride && !me.moving && !me.way.length && now - me.rode < 60 && Math.hypot(me.x - me.tx, me.z - me.tz) < 1) auto = false;
    const by = open && n && !me.ride && n.state !== 'come' && n.far() < 3.6 && !ui.querySelector('.mu-into:not(.ride-b)');
    if (!!rideB !== !!by) { if (rideB) { rideB.remove(); rideB = null; } else { rideB = document.createElement('button'); rideB.className = 'mu-into ride-b'; rideB.textContent = room ? 'Ride the horse' : 'Ride to the City of Long Shadows'; rideB.onclick = () => { const town = !room; mount(); if (town) setTimeout(toShadows, 750); }; ui.append(rideB); } }
    const key = me.ride && open ? (room ? 'w' : auto ? 'a' : 't') : ''; if (key !== barKey) { barKey = key; if (rideBar) { rideBar.remove(); rideBar = null; } if (key) { rideBar = document.createElement('div'); rideBar.className = 'bs-ride rd-bar'; const add = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; rideBar.append(b); }; if (key === 'a') add('Skip the ride', () => { auto = false; worlds.enter(SHADOWS); }); if (key === 't') add('To the City of Long Shadows', toShadows); if (key === 't' || key === 'a') add('Where to?', () => bus && bus.ask(goHorse)); add('Get off', getOff); ui.append(rideBar); } }
    return busy;
  }

  // go to a place on foot, the camera behind you
  const goTo = (x, z) => { const q = map ? map.nearest(atX(x), atZ(z)) : { x, z }; if (!q) return; if (tour) strollOn(false); me.arrive = null; me.tx = q.x; me.tz = q.z; S.stopGoal(); if (follow) follow.start(); sendPos(true); wake(); };
  // step into a museum hall, or back out to its door
  function moveTo(n, m, x, z, h) {
    room = n; map = n ? m : townMap; const q = map ? map.nearest(x, z) : { x, z }; me.x = me.tx = me.forX = q.x; me.z = me.tz = me.forZ = q.z; me.way = []; me.v = 0; me.h = me.aim = h; me.arrive = null; if (tour) strollOn(false);
    const rode = me.ride; if (rode) rode.release(); auto = false; for (const o of crowd) o.fig.obj.visible = !n; if (bus) bus.show(!n); S.stopGoal(); follow.stop(); follow.resize(n === 7 ? 2 : n > 4 ? 0.95 : n ? 0.6 : 1); cam.target.set(q.x, n === 7 ? 4.9 : 1.5, q.z); cam.r = n === 7 ? 19 : n > 4 ? 8.5 : n ? 4.3 : 9; cam.theta = h + Math.PI; cam.phi = 1.4; fresh = true; S.applyCamera(); if (follow.mode === 'front') follow.set('behind'); else follow.start(); hallcam.stop(); place(me); sendPos(true); wake();
    if (rode && n === 8) { const w = worlds.world(); w.coming.then(() => { if (room === 8 && !me.ride && nag()) { me.z = me.tz = me.forZ = q.z + 4.5; mount(true); } }); } else if (rode && !n && nag()) mount(true); // you come out as you went in: on horseback
  }
  if (follow && S.town && S.town()) {
    museums = createMuseums({ world: (id) => worlds.enter(id, { quit: () => museums.quit(), back: () => museums.enter(1) }), THREE, scene, group, ui, cam, me, toast: S.toast, track, record: S.record, redraw: S.redraw, town: S.town(), painted: () => document.body.classList.contains('city-painted'), go: goTo, move: moveTo, camera, mode: () => follow.mode, again: () => hallcam.again(), ready() { const w = new URLSearchParams(location.search).get('museum'), i = MUSEUMS.findIndex((m) => m && m.id === w); if (i > 0) (function wait() { if (townMap && S.town().ready()) museums.enter(i); else setTimeout(wait, 400); })(); } });
    bus = createBus({ steering: () => !!stick || keys.size > 0, THREE, group, kit: figures.kit, ui, me, toast: S.toast, track, record: S.record, go: goTo, about: (q) => (q.museum ? museums.cover(q.id) : { color: q.world ? WORLDS[q.world].sign : q.id === 'riverside' ? '#4fa3c7' : q.id === 'gallery' ? '#2f7f6f' : '#c86a35', image: q.direct ? new URL('city3d/gate-shadows.webp', import.meta.url).href : '', note: q.note }),
      board(on, q) { if (!on && q.direct) setTimeout(() => { if (!room && !me.ride) worlds.enter(q.world); }, 650); if (on) { follow.resize(1.75); follow.start(); return; } const p = map.nearest(q.curb[0], q.curb[1]); me.x = me.tx = me.forX = p.x; me.z = me.tz = me.forZ = p.z; me.h = me.aim = q.direct ? 0 : q.world ? (q.world === 5 ? Math.PI / 2 : -Math.PI / 2) : q.museum ? Math.PI : q.id === 'riverside' ? 0 : q.z ? Math.PI : 0; follow.resize(1); follow.start(); place(me); sendPos(true); if (q.world && !q.direct && !room) setTimeout(() => S.toast && S.toast('Walk to the golden door'), 900); if (q.museum && cam.quarter) setTimeout(() => { if (!room) cam.quarter.card(q.museum, true); }, 700); } });
    traffic = createTraffic({ THREE, group, camera, cam, me, ui, toast: S.toast, track, applyCamera: S.applyCamera, stopGoal: S.stopGoal, touching: S.touching, wake, figure: (k) => figures.make(makePersona(() => k), false), tag: (t) => nameTag(t, true), aboard: () => !!(bus && bus.aboard()), bus: () => (bus && (bus.aboard() || bus.waiting()) ? bus.at() : null),
      sound: () => !!(letters && letters.shot && S.sound && S.sound.on()), shot: (f, v) => letters.shot(f, v) });
    daily = createDaily({ THREE, group, camera, cam, canvas, me, ui, toast: S.toast, track, applyCamera: S.applyCamera, stopGoal: S.stopGoal, touching: S.touching, redraw: S.redraw, wake, go: (x, z) => goTo(x, z), map: () => (room ? null : townMap), figure: (k) => figures.make(makePersona(() => k), false), tag: (t) => nameTag(t, true), aboard: () => !!(bus && bus.aboard()) || !!me.ride,
      stand(x, z, h) { if (tour) strollOn(false); me.x = me.tx = me.forX = x; me.z = me.tz = me.forZ = z; me.way = []; me.v = 0; me.h = me.aim = h; me.arrive = null; place(me); sendPos(true); }, send: (k, p) => net.send('o', { id: myId, k, p: p.slice(-300) }), sound: () => !!(letters && letters.shot && S.sound && S.sound.on()), shot: (f, v, rate) => letters.shot(f, v, 0, undefined, rate) }); window.__daily = daily; window.__traffic = traffic; setTimeout(sendCar, 1500);
    worlds = createWorlds({ sound: { shot: (...a) => letters && letters.shot && letters.shot(...a) }, THREE, scene, group, ui, cam, me, toast: S.toast, track, redraw: S.redraw, town: S.town(), applyCamera: S.applyCamera, hold(v) { if (v) { me.tx = me.forX = me.x; me.tz = me.forZ = me.z; me.way = []; S.stopGoal(); follow.stop(); } else { follow.set('behind'); cam.r = 19; follow.start(); } }, move: moveTo, night: S.night, away: () => room > 0 }); { const q = new URLSearchParams(location.search).get('world'), i = Object.keys(WORLDS).find((k) => WORLDS[k].id === q); if (i) (function go() { if (townMap && S.town().ready()) worlds.enter(+i); else setTimeout(go, 400); })(); }
    cam.quarter = Object.assign(cam.quarter || {}, { world: (i) => worlds.enter(i),  enter: (i) => museums.enter(i), bus: () => bus.ask(), ride: (id) => bus.ride(id), inside: () => room, tapBus: (ray) => !room && (bus.tap(ray) || daily.tap(ray) || traffic.tap(ray)),  tapWork(ray) { if (room > 4) return false; const h = ray.intersectObjects(museums.targets(), false)[0]; if (!h) return museums.tapDoor(ray.ray); const w = ray.intersectObject ? h.object.userData.work : 0; museums.open(w); return true; }, far: (i) => Math.hypot(me.x - MUSEUMS[i].door[0], me.z - MUSEUMS[i].door[1]) });
    const halt = () => { if (tour) strollOn(false); me.tx = me.forX = me.x; me.tz = me.forZ = me.z; me.way = []; me.arrive = null; sendPos(true); };
    if (S.sound) { letters = createLetters({ THREE, group, kit: figures.kit, ui, me, cam, map: () => map, toast: S.toast, track, record: S.record, redraw: S.redraw, sound: S.sound, room: () => room, bus: () => (bus.state() || {}).phase || null, ready: () => !!townMap && S.town().ready(), go: goTo, halt, leave: () => (room > 4 ? worlds.leave() : museums.leave()), ride: (id) => bus.ride(id), bedroom: () => worlds.enter(7, room ? { door: 6, quit: () => museums.quit() } : null), finished: () => worlds.unlock() }); cam.quarter.letters = () => letters.tell(); }
    const b = side.querySelector('[data-k=bus]'); b.hidden = false; b.onclick = () => { closePop(); closeChat(); emo.hidden = true; bus.ask(); }; window.__cityQuarter = { museums, bus, worlds, letters, pigeons: () => (pigeons ? pigeons.birds.map((o) => [o.x, o.z, o.state]) : []), mira: () => { const m = crowd.find((o) => o.mira); return m ? [m.x, m.z] : null; }, horse: { state: () => ({ state: nag() && nag().state, riding: !!me.ride, auto, at: nag() && { x: nag().at.x, z: nag().at.z, v: nag().at.v } }), call: callHorse, mount: () => mount(), off: getOff, go: toShadows, ready: () => !!nag() } }; const hb = side.querySelector('[data-k=horse]'); hb.hidden = (navigator.deviceMemory || 8) <= 2; hb.onclick = () => { closePop(); closeChat(); emo.hidden = true; if (me.ride) getOff(); else callHorse(); }; setTimeout(() => townHorse().catch(() => {}), 5000);
    // the magic brush: comes when the town is there, so that nothing waits for it
    (function wand() { if (!townMap || !S.town().ready()) { setTimeout(wand, 500); return; } Promise.all([import('./surface-city-magic.mjs?v=2'), import('./surface-garage-core.mjs?v=1')]).then(([m, g]) => { magic = m.createMagic({ THREE, group, camera, me, ui, toast: S.toast, track, soft, kids, map: () => (room ? null : townMap), room: () => room, close() { if (!follow.on || cam.r > 26) { S.stopGoal(); if (follow.mode !== 'eyes') follow.set('behind'); follow.start(); wake(); } }, aboard: () => !!(bus && bus.aboard()), sound: () => !!(letters && letters.shot && S.sound && S.sound.on()), shot: (f, v) => letters.shot(f, v), told: () => false, wake, redraw: S.redraw, halt, closePops() { closePop(); closeChat(); emo.hidden = true; },
      heading: () => (me.moving && follow.mode !== 'behind' ? me.h : follow.mode === 'front' ? cam.theta : cam.theta + Math.PI), turn(h) { if (!me.moving) { me.h = me.aim = h; me.tx = me.forX = me.x; me.tz = me.forZ = me.z; place(me); sendPos(true); } }, send: (d) => net.send('m', { id: myId, ...d }), go: (x, z) => goTo(x, z), daily: () => daily.board(), commission: () => cam.quarter.commissions && cam.quarter.commissions(), nextCar: () => { const j = g.nextJob(g.inspect(localStorage).state); return j ? j.id : ''; }, watching: () => !!(daily && daily.painting()) || document.body.classList.contains('car-ride') }); magic.hello(); window.__magic = magic; S.redraw(); }).catch((e) => console.warn('magic brush', e)); })();
  }
  // the paint box: comes once the town and its trees are there
  if (follow) (function ready() {
    if (!map || !S.trees || !S.trees().length) { setTimeout(ready, 500); return; }
    import('./surface-city-brush.mjs?v=6').then((m) => {
      brush = m.start({ THREE, renderer: S.renderer, scene, camera, canvas, cam, ui, toast: S.toast, redraw: S.redraw, track, me, follow, fly: S.fly, stopGoal: S.stopGoal, trees: S.trees, walls: S.walls, kids, melt: S.melt, map: () => map, figure: () => me.fig, stroll: strollOn, tell: () => net.send('w', { id: myId }), halt: () => { me.tx = me.forX = me.x; me.tz = me.forZ = me.z; me.way = []; sendPos(true); }, tag: (v) => { for (const o of people.values()) o.tag.visible = v && !o.hidden; }, go: (x, z) => { const q = map.nearest(x, z); if (q) { me.arrive = null; me.tx = q.x; me.tz = q.z; sendPos(); wake(); } } });
      if (!brush) return; const b = side.querySelector('[data-k=paint]'); b.hidden = false; b.onclick = () => { closePop(); closeChat(); emo.hidden = true; brush.open(); }; window.__cityBrush = brush;
    }).catch((e) => console.warn('paint box', e));
  })();
  track('city-people-on');
}

