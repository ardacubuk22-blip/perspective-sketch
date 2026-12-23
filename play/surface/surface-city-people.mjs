// Artist City people: everyone who has the city open appears as a small pencil figure, walks where they tap,
// waves with a few preset emotes, and can say short messages. Presence is relayed live and never stored.
import { cityNet } from './surface-city-net.mjs';
import { chat } from './surface-city-cloud.mjs';
import { toScene, toScreen } from './surface-city-paint.mjs?v=1';
import { LIMIT, MAX_PEERS, SEND_GAP, STALE_MS, BEAT_MS, COLORS, SKIN, HAIR, EMOTES, makePersona, personaName, randomId,
  cleanPos, cleanEmote, cleanChat, makeChatGate, stepWalk } from './surface-city-people-core.mjs';

import { makeMap, makeFollow, loadMap } from './surface-city-walk.mjs?v=1';

const HILL = 64; // the houses climb a hill beyond this line; people stay on the level streets
const INK = '#3b3531', PAPER = '#f3eddf', ORANGE = '#d9773f';
const CSS = `
.cp-pill{position:absolute;top:calc(env(safe-area-inset-top) + 54px);right:16px;background:#fffaf0e6;border:1px solid #d9d2be;border-radius:20px;padding:6px 12px;font:600 12px system-ui;color:#17483e;pointer-events:none}
.cp-side{position:absolute;right:12px;bottom:150px;display:flex;flex-direction:column;gap:10px;align-items:flex-end}
.cp-btn{width:48px;height:48px;border-radius:24px;border:1px solid #c9c0aa;background:#fffaf0;font:22px system-ui;cursor:pointer;box-shadow:0 4px 14px #17483e24;padding:0}
.cp-btn:focus-visible,.cp-emo button:focus-visible,.cp-chat button:focus-visible{outline:3px solid #a65b22;outline-offset:2px}
.cp-emo{display:flex;gap:6px;background:#fffaf0;border:1px solid #d9d2be;border-radius:26px;padding:6px;box-shadow:0 6px 18px #17483e2e}
.cp-emo button{width:44px;height:44px;border-radius:22px;border:0;background:#f3eddf;font:22px system-ui;cursor:pointer;padding:0}
.cp-chat{position:absolute;left:12px;right:12px;bottom:84px;max-width:440px;margin:auto;display:flex;gap:8px;background:#fffaf0;border:1px solid #d9d2be;border-radius:26px;padding:8px;box-shadow:0 8px 24px #17483e2e}
.cp-chat input{flex:1;min-width:0;border:0;background:#f3eddf;border-radius:18px;padding:0 14px;height:44px;font:16px system-ui;color:#17483e}
.cp-chat button{border:0;border-radius:22px;background:#14554c;color:#fff;font:600 15px system-ui;padding:0 18px;min-height:44px;cursor:pointer}
.cp-log{position:absolute;left:14px;bottom:150px;max-width:min(300px,60vw);display:flex;flex-direction:column;gap:4px;pointer-events:none}
.cp-log p{margin:0;background:#fffaf0d9;border-radius:12px;padding:5px 10px;font:13px/1.3 system-ui;color:#17483e;overflow-wrap:anywhere}
.cp-log b{color:#a35a2a}
.cp-pop{position:absolute;transform:translate(-50%,-100%);background:#fffaf0;border:1px solid #d9d2be;border-radius:16px;padding:8px 10px;box-shadow:0 6px 18px #17483e2e;font:13px system-ui;color:#17483e;display:flex;gap:8px;align-items:center}
.cp-pop button{border:1px solid #c9c0aa;background:#f3eddf;border-radius:14px;min-height:36px;padding:0 12px;font:600 13px system-ui;cursor:pointer}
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
  // One little artist: skin, hair style and colour, an optional hat, a coat, a pencil behind the ear. Three poses (stand, step, step).
  function drawFigure(g, look, pose, me, back) {
    const skin = SKIN[look.s] || SKIN[0], hair = HAIR[look.k] || HAIR[0], coat = COLORS[look.c] || COLORS[0], accent = COLORS[(look.c + 3) % COLORS.length];
    g.save(); g.scale(0.75, 0.75); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 6;
    if (me) { g.strokeStyle = ORANGE; g.lineWidth = 7; g.beginPath(); g.ellipse(128, 300, 56, 17, 0, 0, 7); g.stroke(); g.strokeStyle = INK; g.lineWidth = 6; }
    else { g.fillStyle = '#3b353126'; g.beginPath(); g.ellipse(128, 300, 46, 12, 0, 0, 7); g.fill(); }
    const sw = pose === 0 ? 0 : (pose === 1 ? 1 : -1); // arm and leg swing
    // legs and shoes
    g.fillStyle = '#4a4540';
    for (const side of [-1, 1]) {
      const fx = 128 + side * 16 + side * sw * 9, top = 222, foot = 292 - (side * sw > 0 ? 8 : 0);
      g.beginPath(); g.moveTo(128 + side * 15, top); g.lineTo(fx, foot); g.stroke();
      g.beginPath(); g.ellipse(fx + side * 3, foot + 2, 14, 7, 0, 0, 7); g.fill(); g.stroke();
    }
    // arms behind the coat
    for (const side of [-1, 1]) {
      const hx = 128 + side * 50 - side * sw * 8, hy = 205 + (side * sw > 0 ? -12 : 4);
      g.beginPath(); g.moveTo(128 + side * 36, 150); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = skin; g.beginPath(); g.arc(hx, hy, 8, 0, 7); g.fill(); g.stroke();
    }
    // coat
    g.fillStyle = coat; g.beginPath(); g.moveTo(92, 150); g.quadraticCurveTo(128, 134, 164, 150); g.lineTo(172, 232); g.quadraticCurveTo(128, 242, 84, 232); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(100, 158); g.quadraticCurveTo(114, 150, 120, 154); g.lineTo(112, 226); g.lineTo(92, 224); g.closePath(); g.fill();
    if (back) { g.lineWidth = 4; g.beginPath(); g.moveTo(128, 196); g.lineTo(128, 236); g.moveTo(106, 194); g.lineTo(150, 194); g.stroke(); g.lineWidth = 6; } // the belt and the slit of the coat
    else { g.lineWidth = 4; g.beginPath(); g.moveTo(128, 150); g.lineTo(128, 236); g.stroke(); g.fillStyle = accent; g.beginPath(); g.arc(128, 178, 4, 0, 7); g.arc(128, 204, 4, 0, 7); g.fill(); g.lineWidth = 6; }
    g.fillStyle = accent; g.beginPath(); g.moveTo(106, 146); g.lineTo(128, 164); g.lineTo(150, 146); g.lineTo(144, 140); g.lineTo(128, 150); g.lineTo(112, 140); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke(); g.lineWidth = 6;
    if (back) { drawBack(g, look, skin, hair, accent); g.restore(); return; }
    // hair behind the head
    g.fillStyle = hair;
    if (look.h === 1) { g.beginPath(); g.moveTo(92, 92); g.quadraticCurveTo(88, 170, 104, 176); g.lineTo(152, 176); g.quadraticCurveTo(168, 170, 164, 92); g.closePath(); g.fill(); g.stroke(); }
    if (look.h === 2) { g.beginPath(); g.arc(128, 50, 17, 0, 7); g.fill(); g.stroke(); }
    if (look.h === 4) { g.beginPath(); g.moveTo(156, 84); g.quadraticCurveTo(190, 96, 178, 150); g.quadraticCurveTo(160, 130, 154, 110); g.closePath(); g.fill(); g.stroke(); }
    // head
    g.fillStyle = skin; g.beginPath(); g.ellipse(128, 96, 36, 38, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#e8847a55'; g.beginPath(); g.arc(106, 108, 7, 0, 7); g.arc(150, 108, 7, 0, 7); g.fill();
    // hair front
    g.fillStyle = hair;
    if (look.h === 0 || look.h === 2 || look.h === 4) { g.beginPath(); g.moveTo(92, 92); g.quadraticCurveTo(94, 52, 128, 54); g.quadraticCurveTo(164, 52, 164, 92); g.quadraticCurveTo(150, 74, 128, 76); g.quadraticCurveTo(106, 74, 92, 92); g.fill(); g.stroke(); }
    if (look.h === 1) { g.beginPath(); g.moveTo(90, 96); g.quadraticCurveTo(90, 50, 128, 52); g.quadraticCurveTo(166, 50, 166, 96); g.quadraticCurveTo(150, 70, 118, 72); g.quadraticCurveTo(100, 76, 90, 96); g.fill(); g.stroke(); }
    if (look.h === 3) { for (const [cx, cy, r] of [[98, 78, 15], [116, 62, 16], [140, 62, 16], [158, 78, 15], [128, 70, 15]]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke(); } }
    if (look.h === 5) { g.beginPath(); g.moveTo(94, 88); g.quadraticCurveTo(96, 58, 128, 58); g.quadraticCurveTo(160, 58, 162, 88); g.quadraticCurveTo(128, 70, 94, 88); g.fill(); }
    // face
    g.fillStyle = INK; g.beginPath(); g.ellipse(114, 98, 4, 5.5, 0, 0, 7); g.ellipse(142, 98, 4, 5.5, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(115.5, 96, 1.6, 0, 7); g.arc(143.5, 96, 1.6, 0, 7); g.fill();
    g.lineWidth = 4; g.beginPath(); g.moveTo(108, 86); g.quadraticCurveTo(114, 82, 120, 86); g.moveTo(136, 86); g.quadraticCurveTo(142, 82, 148, 86); g.stroke();
    g.beginPath(); g.arc(128, 108, 10, 0.25, Math.PI - 0.25); g.stroke(); g.lineWidth = 6;
    // pencil behind the ear
    g.save(); g.translate(164, 92); g.rotate(0.5); g.fillStyle = '#e6b43a'; g.fillRect(-3.5, -20, 7, 26); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(-3.5, -20, 7, 26); g.fillStyle = '#f0b9a0'; g.fillRect(-3.5, -24, 7, 5); g.restore();
    // hats
    if (look.t === 1) { g.fillStyle = accent; g.beginPath(); g.ellipse(120, 62, 44, 17, -0.18, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(112, 46, 4, 0, 7); g.fill(); g.stroke(); }
    if (look.t === 2) { g.fillStyle = accent; g.beginPath(); g.moveTo(90, 74); g.quadraticCurveTo(128, 38, 166, 74); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(150, 72); g.lineTo(190, 76); g.lineTo(186, 82); g.lineTo(150, 80); g.fill(); g.stroke(); }
    if (look.t === 3) { g.strokeStyle = accent; g.lineWidth = 10; g.beginPath(); g.moveTo(92, 78); g.quadraticCurveTo(128, 64, 164, 78); g.stroke(); g.strokeStyle = INK; g.lineWidth = 6; }
    g.restore();
  }
  // the same head seen from behind, for someone who walks away from you
  function drawBack(g, look, skin, hair, accent) {
    if (look.h === 2) { g.fillStyle = hair; g.beginPath(); g.arc(128, 50, 17, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = skin; g.beginPath(); g.ellipse(128, 98, 36, 36, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = hair; g.beginPath();
    if (look.h === 1) { g.moveTo(90, 96); g.quadraticCurveTo(88, 50, 128, 50); g.quadraticCurveTo(168, 50, 166, 96); g.quadraticCurveTo(170, 166, 156, 182); g.quadraticCurveTo(128, 190, 100, 182); g.quadraticCurveTo(86, 166, 90, 96); }
    else { g.moveTo(91, 100); g.quadraticCurveTo(88, 52, 128, 52); g.quadraticCurveTo(168, 52, 165, 100); g.quadraticCurveTo(160, 124, 128, 128); g.quadraticCurveTo(96, 124, 91, 100); }
    g.fill(); g.stroke();
    if (look.h === 3) { for (const [x, y, r] of [[98, 78, 15], [116, 62, 16], [140, 62, 16], [158, 78, 15], [96, 102, 14], [160, 102, 14], [112, 118, 13], [144, 118, 13], [128, 92, 18]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); } }
    if (look.h === 4) { g.beginPath(); g.moveTo(118, 88); g.quadraticCurveTo(104, 140, 126, 176); g.quadraticCurveTo(152, 140, 138, 88); g.closePath(); g.fill(); g.stroke(); g.fillStyle = accent; g.beginPath(); g.ellipse(128, 90, 12, 6, 0, 0, 7); g.fill(); }
    g.lineWidth = 3; g.globalAlpha = 0.45; g.beginPath(); for (const x of [112, 128, 144]) { g.moveTo(128 + (x - 128) * 0.5, 62); g.quadraticCurveTo(x, 84, x, look.h === 1 ? 168 : 112); } g.stroke(); g.globalAlpha = 1; g.lineWidth = 6;
    g.save(); g.translate(92, 92); g.rotate(-0.5); g.fillStyle = '#e6b43a'; g.fillRect(-3.5, -20, 7, 26); g.lineWidth = 2.5; g.strokeRect(-3.5, -20, 7, 26); g.restore();
    g.fillStyle = accent;
    if (look.t === 1) { g.beginPath(); g.ellipse(136, 62, 44, 17, 0.18, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(144, 46, 4, 0, 7); g.fill(); g.stroke(); }
    if (look.t === 2) { g.beginPath(); g.moveTo(90, 78); g.quadraticCurveTo(128, 36, 166, 78); g.quadraticCurveTo(128, 88, 90, 78); g.closePath(); g.fill(); g.stroke(); }
    if (look.t === 3) { g.strokeStyle = accent; g.lineWidth = 10; g.beginPath(); g.moveTo(92, 82); g.quadraticCurveTo(128, 92, 164, 82); g.stroke(); g.strokeStyle = INK; g.lineWidth = 6; }
  }
  // Real size: buildings are drawn in metres, so a person is about 1.8 m tall and can stand in a doorway.
  const TALL = 1.8 * 288 / 196;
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
  function figureSprite(look, me) {
    const mk = (pose, back) => { const c = document.createElement('canvas'); c.width = 192; c.height = 288; drawFigure(c.getContext('2d'), look, pose, me, back); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const tex = [mk(0), mk(1), mk(2)];
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[0], transparent: true, alphaTest: 0.08 })); s.renderOrder = 45; s.userData.tex = tex; s.userData.behind = () => { while (tex.length < 6) tex.push(mk(tex.length - 3, true)); };
    s.center.set(0.5, 1 - 225 / 288); s.scale.set(TALL * 192 / 288, TALL, 1); return s;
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
    const body = figureSprite(p, me), tag = nameTag(label, me); group.add(body, tag);
    const o = { id, me, label, a: p.a, b: p.b, c: p.c, s: p.s, h: p.h, t: p.t, k: p.k, x: p.x, z: p.z, tx: p.tx, tz: p.tz, h: 0, moving: false, body, tag, bubble: null, bubbleUntil: 0, back: false, seen: performance.now(), muted: false };
    people.set(id, o); place(o); return o;
  }
  function say(o, text, big, ms) {
    if (o.bubble) { group.remove(o.bubble); o.bubble.material.map.dispose(); o.bubble.material.dispose(); }
    o.bubble = bubbleSprite(text, big); o.bubbleUntil = performance.now() + ms; group.add(o.bubble); place(o); S.redraw();
  }
  function drop(id) {
    const o = people.get(id); if (!o || o.me) return;
    for (const s of [o.body, o.tag, o.bubble]) if (s) { group.remove(s); (s.userData.tex || [s.material.map]).forEach((t) => t.dispose()); s.material.dispose(); }
    people.delete(id); count();
  }
  function place(o, t = 0) {
    const bob = o.moving ? Math.abs(Math.sin(t * 0.011)) * 0.1 : 0;
    o.body.position.set(o.x, 0.06 + bob, o.z); o.tag.position.set(o.x, 2.05 + bob, o.z); o.tag.visible = !o.bubble; if (o.bubble) o.bubble.position.set(o.x, 2.05 + bob, o.z);
  }

  // ---------- the way round the houses, and the camera that walks along ----------
  let map = null;
  loadMap(new URL('city3d/walk.gz?v=1', import.meta.url)).then((b) => { map = makeMap(b, { x: LIMIT, z0: -HILL, z1: LIMIT }); for (const e of S.houses ? S.houses() : []) map.block(e.x - e.w * 0.4, e.z - e.d * 0.4, e.x + e.w * 0.4, e.z + e.d * 0.4, e.h); }).catch(() => {}); // without the map people walk straight, as before
  const follow = cam.follow = S.carry ? makeFollow({ cam, carry: S.carry, apply: S.applyCamera, touching: S.touching, map: () => map, tall: () => innerWidth < innerHeight, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }) : null;
  // one step along the way; the way is worked out again when the wanted place changes
  function walk(o, dt) {
    if (map && (o.forX !== o.tx || o.forZ !== o.tz)) { o.forX = o.tx; o.forZ = o.tz; o.way = Math.hypot(o.tx - o.x, o.tz - o.z) < 0.05 ? [] : map.path(o.x, o.z, o.tx, o.tz); }
    if (!map || !o.way) { const r = stepWalk(o, dt, 6.5); o.far = Math.hypot(o.tx - r.x, o.tz - r.z); return r; }
    let r = { x: o.x, z: o.z, moving: false, h: o.h }, t = dt;
    while (o.way.length && t > 1e-4) { const q = o.way[0], d = Math.hypot(q.x - r.x, q.z - r.z); r = { ...stepWalk({ x: r.x, z: r.z, tx: q.x, tz: q.z, h: r.h }, t, 6.5) }; if (d > 0.01) r.h = Math.atan2(q.x - o.x, q.z - o.z); if (r.moving) break; t -= d / 6.5; o.way.shift(); r.moving = o.way.length > 0; }
    o.far = 0; let x = r.x, z = r.z; for (const q of o.way) { o.far += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; }
    return r;
  }

  // ---------- me ----------
  const me = addPerson(myId, Object.assign({}, persona, { x: (Math.random() - 0.5) * 50, z: (Math.random() - 0.5) * 3, tx: 0, tz: 0 }), true);
  me.tx = me.x; me.tz = me.z; place(me);

  // ---------- network ----------
  let state = 'connecting', lastSend = 0, sentMsg = 0;
  const gate = makeChatGate();
  const net = (window.__cityNetFactory || cityNet)(onNet, (s) => { state = s; setTimeout(() => { if (s === 'on') { net.send('q', { id: myId }); sendPos(true); } count(); }, 0); });
  function sendPos(force) {
    const t = performance.now(); if (!force && t - lastSend < 250) return; lastSend = t;
    net.send('p', { id: myId, a: me.a, b: me.b, c: me.c, s: me.s, h: me.h, t: me.t, k: me.k, x: +me.x.toFixed(1), z: +me.z.toFixed(1), tx: +me.tx.toFixed(1), tz: +me.tz.toFixed(1) });
  }
  function onNet(ev, d) {
    if (!d || typeof d !== 'object' || mutedIds.has(d.id)) return;
    if (ev === 'p') {
      const c = cleanPos(d); if (!c || c.id === myId) return;
      let o = people.get(c.id);
      if (!o) { if (people.size > MAX_PEERS) return; o = addPerson(c.id, c, false); count(); }
      if (o.muted) return;
      o.seen = performance.now(); o.tx = c.tx; o.tz = c.tz;
      if (Math.hypot(o.x - c.x, o.z - c.z) > 2.5) { o.x = c.x; o.z = c.z; o.forX = null; }
      S.redraw();
    } else if (ev === 'e') {
      const c = cleanEmote(d), o = c && people.get(c.id); if (!o || o.muted) return;
      o.seen = performance.now(); say(o, EMOTES[c.e], true, 3500);
    } else if (ev === 'q') setTimeout(() => sendPos(true), Math.random() * 1500);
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

  // ---------- loop ----------
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; let busy = false;
    for (const o of [...people.values()]) {
      if (!o.me && now - o.seen > STALE_MS) { drop(o.id); busy = true; continue; }
      const ox = o.x, oz = o.z, r = walk(o, dt); if (r.moving) o.h = r.h; o.x = r.x; o.z = r.z; o.moving = r.moving;
      if (o.me && follow && follow.step({ x: o.x, z: o.z, moving: o.moving, h: o.h, far: o.far || 0, dx: o.x - ox, dz: o.z - oz }, dt)) busy = true;
      if (o.moving) { const vx = o.x - camera.position.x, vz = o.z - camera.position.z, away = (vx * Math.sin(o.h) + vz * Math.cos(o.h)) / (Math.hypot(vx, vz) || 1); if (away > 0.25 && !o.back) { o.back = true; o.body.userData.behind(); } else if (away < -0.1) o.back = false; }
      if (o.me && o.arrive && (!o.moving || now > o.arriveBy)) { const f = o.arrive; o.arrive = null; setTimeout(f, 250); }
      const fr = (o.back ? 3 : 0) + (o.moving ? 1 + (Math.floor(now / 170) % 2) : 0); if (o.body.userData.tex[fr] && o.body.material.map !== o.body.userData.tex[fr]) { o.body.material.map = o.body.userData.tex[fr]; busy = true; }
      if (o.moving || o.bubble) { place(o, now); busy = true; }
      if (o.bubble && now > o.bubbleUntil) { group.remove(o.bubble); o.bubble.material.map.dispose(); o.bubble.material.dispose(); o.bubble = null; place(o, now); busy = true; }
    }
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
    '<button class="cp-btn" data-k="emo" aria-label="Wave or react">😊</button><button class="cp-btn" data-k="me" aria-label="Find me">📍</button>';
  ui.append(side);
  const emo = side.querySelector('.cp-emo');
  EMOTES.forEach((e, i) => { const b = document.createElement('button'); b.textContent = e; b.setAttribute('aria-label', 'Emote ' + (i + 1)); b.onclick = () => { emo.hidden = true; say(me, e, true, 3500); net.send('e', { id: myId, e: i }); track('city-emote'); }; emo.append(b); });
  side.querySelector('[data-k=emo]').onclick = () => { emo.hidden = !emo.hidden; closeChat(); };
  side.querySelector('[data-k=me]').onclick = () => { S.fly({ t: [me.x, 1.6, me.z], r: innerWidth < innerHeight ? 15 : 11, theta: cam.theta, phi: 1.3 }); };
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
    me.arrive = null; me.tx = Math.max(-LIMIT, Math.min(LIMIT, pt.x)); me.tz = Math.max(-HILL, Math.min(LIMIT, pt.z));
    if (map) { const q = map.nearest(me.tx, me.tz); if (q) { me.tx = q.x; me.tz = q.z; } }
    if (follow) { S.stopGoal(); follow.start(); } sendPos(); S.redraw();
  }
  function walkTo(x, z, done) { me.arrive = done || null; me.arriveBy = performance.now() + 3000; me.tx = Math.max(-LIMIT, Math.min(LIMIT, x)); me.tz = Math.max(-HILL, Math.min(LIMIT, z)); sendPos(); S.redraw(); }
  window.__cityPeople = { tap, walkTo, state: () => ({ state, id: myId, me: { x: me.x, z: me.z, tx: me.tx, tz: me.tz, back: me.back, moving: me.moving, follow: !!(follow && follow.on), map: !!map }, others: [...people.values()].filter((o) => !o.me).map((o) => ({ id: o.id, name: o.label, x: o.x, z: o.z })), chat: chatOn }) };
  track('city-people-on');
}
