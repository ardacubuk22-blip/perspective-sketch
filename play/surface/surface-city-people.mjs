// Artist City people: everyone who has the city open appears as a small pencil figure, walks where they tap,
// waves with a few preset emotes, and can say short messages. Presence is relayed live and never stored.
import { cityNet } from './surface-city-net.mjs';
import { LIMIT, MAX_PEERS, SEND_GAP, STALE_MS, BEAT_MS, COLORS, EMOTES, makePersona, personaName, randomId,
  cleanPos, cleanEmote, cleanChat, makeChatGate, stepWalk } from './surface-city-people-core.mjs';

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
  if (!persona || ![persona.a, persona.b, persona.c].every(Number.isInteger)) { persona = makePersona(); try { localStorage.setItem('ps-city-me-v1', JSON.stringify(persona)); } catch (e) {} }
  const myId = randomId(), mutedIds = new Set();

  // ---------- drawing the people ----------
  const group = new THREE.Group(); group.name = 'city-people'; scene.add(group);
  function figureSprite(color, label, me) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 384; const g = c.getContext('2d');
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (me) { g.strokeStyle = ORANGE; g.lineWidth = 6; g.beginPath(); g.ellipse(128, 300, 52, 16, 0, 0, 7); g.stroke(); }
    else { g.fillStyle = '#3b353122'; g.beginPath(); g.ellipse(128, 300, 44, 12, 0, 0, 7); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 7;
    g.beginPath(); g.moveTo(112, 222); g.lineTo(104, 292); g.moveTo(144, 222); g.lineTo(152, 292); g.stroke();
    g.fillStyle = color; g.beginPath(); g.moveTo(98, 140); g.quadraticCurveTo(128, 128, 158, 140); g.lineTo(166, 226); g.lineTo(90, 226); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(98, 148); g.lineTo(78, 200); g.moveTo(158, 148); g.lineTo(178, 200); g.stroke();
    g.fillStyle = PAPER; g.beginPath(); g.arc(128, 98, 30, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(118, 96, 3.4, 0, 7); g.arc(138, 96, 3.4, 0, 7); g.fill();
    g.lineWidth = 4; g.beginPath(); g.arc(128, 104, 9, 0.2, Math.PI - 0.2); g.stroke();
    g.font = '600 30px system-ui,sans-serif'; g.textAlign = 'center';
    const w = Math.min(244, g.measureText(label).width + 28);
    g.fillStyle = me ? '#c86a35' : '#17594e'; g.beginPath(); g.roundRect(128 - w / 2, 326, w, 44, 22); g.fill();
    g.fillStyle = '#fffaf0'; g.fillText(label, 128, 357);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 45;
    s.center.set(0.5, 1 - 300 / 384); s.scale.set(6, 9, 1); return s;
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
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 46;
    s.center.set(0.5, 0); s.scale.set(14, 14 * 200 / 512, 1); return s;
  }
  const people = new Map(); // id -> person
  function addPerson(id, p, me) {
    const label = me ? 'You' : personaName(p), color = COLORS[p.c] || COLORS[0];
    const body = figureSprite(color, label, me); group.add(body);
    const o = { id, me, label, a: p.a, b: p.b, c: p.c, x: p.x, z: p.z, tx: p.tx, tz: p.tz, h: 0, moving: false, body, bubble: null, bubbleUntil: 0, seen: performance.now(), muted: false };
    body.position.set(o.x, 0, o.z); people.set(id, o); return o;
  }
  function say(o, text, big, ms) {
    if (o.bubble) { group.remove(o.bubble); o.bubble.material.map.dispose(); o.bubble.material.dispose(); }
    o.bubble = bubbleSprite(text, big); o.bubbleUntil = performance.now() + ms; group.add(o.bubble); place(o); S.redraw();
  }
  function drop(id) {
    const o = people.get(id); if (!o || o.me) return;
    for (const s of [o.body, o.bubble]) if (s) { group.remove(s); s.material.map.dispose(); s.material.dispose(); }
    people.delete(id); count();
  }
  function place(o, t = 0) {
    const bob = o.moving ? Math.abs(Math.sin(t * 0.011)) * 0.45 : 0;
    o.body.position.set(o.x, bob, o.z); if (o.bubble) o.bubble.position.set(o.x, 8.6 + bob, o.z);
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
    net.send('p', { id: myId, a: me.a, b: me.b, c: me.c, x: +me.x.toFixed(1), z: +me.z.toFixed(1), tx: +me.tx.toFixed(1), tz: +me.tz.toFixed(1) });
  }
  function onNet(ev, d) {
    if (!d || typeof d !== 'object' || mutedIds.has(d.id)) return;
    if (ev === 'p') {
      const c = cleanPos(d); if (!c || c.id === myId) return;
      let o = people.get(c.id);
      if (!o) { if (people.size > MAX_PEERS) return; o = addPerson(c.id, c, false); count(); }
      if (o.muted) return;
      o.seen = performance.now(); o.tx = c.tx; o.tz = c.tz;
      if (Math.hypot(o.x - c.x, o.z - c.z) > 2.5) { o.x = c.x; o.z = c.z; }
      S.redraw();
    } else if (ev === 'e') {
      const c = cleanEmote(d), o = c && people.get(c.id); if (!o || o.muted) return;
      o.seen = performance.now(); say(o, EMOTES[c.e], true, 3500);
    } else if (ev === 'm') {
      if (!chatOn || typeof d.id !== 'string') return;
      const o = people.get(d.id); if (!o || o.me || o.muted || !gate(d.id)) return;
      const r = cleanChat(d.s); if (!r.ok) return;
      o.seen = performance.now(); say(o, r.text, false, 6000); log(o.label, r.text);
    } else if (ev === 'q') setTimeout(() => sendPos(true), Math.random() * 1500);
    else if (ev === 'b' && typeof d.id === 'string') drop(d.id);
  }

  // ---------- loop ----------
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; let busy = false;
    for (const o of [...people.values()]) {
      if (!o.me && now - o.seen > STALE_MS) { drop(o.id); busy = true; continue; }
      const r = stepWalk(o, dt); if (r.moving) o.h = r.h; o.x = r.x; o.z = r.z; o.moving = r.moving;
      if (o.moving || o.bubble) { place(o, now); busy = true; }
      if (o.bubble && now > o.bubbleUntil) { group.remove(o.bubble); o.bubble.material.map.dispose(); o.bubble.material.dispose(); o.bubble = null; busy = true; }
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
  side.querySelector('[data-k=me]').onclick = () => { S.fly({ t: [me.x, 2, me.z], r: innerWidth < innerHeight ? 70 : 45, theta: cam.theta, phi: 1.15 }); };
  const logBox = document.createElement('div'); logBox.className = 'cp-log'; ui.append(logBox);
  function log(name, text) {
    const p = document.createElement('p'), b = document.createElement('b'); b.textContent = name + ': '; p.append(b, document.createTextNode(text)); logBox.append(p);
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
      sentMsg = now; net.send('m', { id: myId, s: r.text }); say(me, r.text, false, 6000); log('You', r.text); inp.value = ''; closeChat(); track('city-chat');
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
      if (o.me) continue; const v = new THREE.Vector3(o.x, 3.5, o.z).project(camera); if (v.z > 1) continue;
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
    ray.setFromCamera(ndc, camera); if (!ray.ray.intersectPlane(plane, pt)) return;
    me.tx = Math.max(-LIMIT, Math.min(LIMIT, pt.x)); me.tz = Math.max(-LIMIT, Math.min(LIMIT, pt.z)); sendPos(); S.redraw();
  }
  function walkTo(x, z) { me.tx = Math.max(-LIMIT, Math.min(LIMIT, x)); me.tz = Math.max(-LIMIT, Math.min(LIMIT, z)); sendPos(); S.redraw(); }
  window.__cityPeople = { tap, walkTo, state: () => ({ state, id: myId, me: { x: me.x, z: me.z, tx: me.tx, tz: me.tz }, others: [...people.values()].filter((o) => !o.me).map((o) => ({ id: o.id, name: o.label, x: o.x, z: o.z })), chat: chatOn }) };
  track('city-people-on');
}
