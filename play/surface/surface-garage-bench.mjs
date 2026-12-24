// The bench of the art garage: a painter's manner with one tap, parts that click into place, colours and your own pencil, then back to the driver.
import { SLOTS, STYLES, START, wishes, inspect, finish, buyPart, owns, priceOf } from './surface-garage-core.mjs?v=1';
import { makeCar, fit, paint, pack, unpack, stateOf } from './surface-garage.mjs?v=1';
import { wallet } from './surface-city-room-core.mjs?v=3';
const COLOURS = ['#c0392b', '#e0673a', '#f2b63d', '#f3c98f', '#fff3da', '#ffffff', '#ec9f86', '#d97aa6', '#6c4fa3', '#1f6f9c', '#7fb8d8', '#2fa6a3', '#1f5a55', '#4f9a5b', '#9cc95a', '#8b5a3c', '#8d8278', '#2f2b33'];
const VIEWS = [['3D', 0.78, 1.12], ['Right', 0, 1.42], ['Front', Math.PI / 2, 1.38], ['Left', Math.PI, 1.42], ['Back', -Math.PI / 2, 1.38], ['Top', 0.02, 0.2]], AT = { wheels: [0.5, 1.4], wing: [-1.05, 1.2], lights: [1.25, 1.25], roof: [0.6, 0.95] };
const CSS = `
body.car-bench .toast{top:calc(var(--st) + 236px)!important;bottom:auto!important}
.car-wish{position:fixed;left:8px;right:8px;top:calc(var(--st) + 178px);z-index:4;justify-content:center;gap:5px;flex-wrap:wrap;pointer-events:none}
.car-wish span{display:flex;align-items:center;gap:6px;min-height:32px;padding:0 10px 0 6px;border-radius:17px;background:#fffaf0f2;border:1px solid #d9d2be;font:600 12.5px system-ui;color:#17483e;white-space:nowrap}
.car-wish i{width:18px;height:18px;border-radius:50%;border:2px solid #a9b8ae;box-sizing:border-box;font:700 12px/15px system-ui;text-align:center;color:#fff}
.car-wish .ok{background:#e2efe0}.car-wish .ok i{background:#2c7a55;border-color:#2c7a55}.car-wish .ok i::after{content:'✓'}
.tpl-strip .cr{flex:none;width:92px;height:92px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px 2px 5px;font:600 12px system-ui;color:var(--ink);position:relative}
.tpl-strip .cr canvas{width:86px;height:64px}
.tpl-strip .cr[aria-pressed="true"]{background:var(--soft);box-shadow:inset 0 0 0 2px var(--ink)}
.tpl-strip .cr em{position:absolute;right:5px;top:5px;font:700 11px system-ui;background:#a74726;color:#fff;border-radius:10px;padding:2px 7px}
.tpl-strip .sl{flex:none;align-self:center;writing-mode:vertical-rl;transform:rotate(180deg);font:700 11px system-ui;color:#6b7a70;padding:0 2px}`;

// a small picture of some pages, seen from the front corner
function picture(planes, w, h, { turn = 0.72, tilt = 0.42, still = null } = {}) {
  const c = document.createElement('canvas'), d = 2; c.width = w * d; c.height = h * d; const g = c.getContext('2d'), S = Math.sin, C = Math.cos, eye = [S(turn) * C(tilt), S(tilt), C(turn) * C(tilt)], flat = ([x, y, z]) => [x * C(turn) - z * S(turn), y * C(tilt) - (x * S(turn) + z * C(turn)) * S(tilt)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const list = planes.map((p) => { const n = [p.U[1] * p.V[2] - p.U[2] * p.V[1], p.U[2] * p.V[0] - p.U[0] * p.V[2], p.U[0] * p.V[1] - p.U[1] * p.V[0]], q = p.strokes[0].p, m = [0, 1, 2].map((i) => p.O[i] + (p.U[i] * q.reduce((a, b) => a + b[0], 0) + p.V[i] * q.reduce((a, b) => a + b[1], 0)) / q.length); return { p, n: dot(n, eye), z: dot(m, eye) }; }).filter((q) => q.n > 0.02 || q.p.name === 'Fin').sort((a, b) => a.z - b.z);
  const at = (p, [u, v]) => flat([0, 1, 2].map((i) => p.O[i] + p.U[i] * u + p.V[i] * v)); const b = [1e9, -1e9, 1e9, -1e9]; for (const { p } of list) for (const s of p.strokes) for (const q of s.p) { const [x, y] = at(p, q); b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); }
  if (still) still.forEach((v, i) => { b[i] = v; }); const k = Math.min((w - 4) / (b[1] - b[0]), (h - 4) / (b[3] - b[2])) * d; g.translate(w * d / 2 - (b[0] + b[1]) / 2 * k, h * d / 2 + (b[2] + b[3]) / 2 * k); g.scale(k, -k); g.lineJoin = g.lineCap = 'round';
  for (const { p } of list) for (const s of p.strokes) { g.beginPath(); s.p.forEach((q, i) => { const [x, y] = at(p, q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (s.t === 'fill') { g.fillStyle = s.c; g.fill(); } else { g.strokeStyle = s.c; g.lineWidth = Math.max(0.02, s.p[0][2]); g.stroke(); } }
  return c;
}
// the sound of a part that finds its place
let ac = null;
function click(kind) {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, tone = (f, a, d, v, type = 'triangle') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + a); g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(v, t + a + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + a + d); o.connect(g); g.connect(ac.destination); o.start(t + a); o.stop(t + a + d + 0.02); };
    if (kind === 'part') { tone(190, 0.34, 0.09, 0.22, 'square'); tone(940, 0.36, 0.12, 0.12); } else if (kind === 'paint') [392, 494, 587, 784].forEach((f, i) => tone(f, i * 0.07, 0.35, 0.09)); else [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, 0.12)); } catch (e) { /* no sound here */ }
}

export function start(S) {
  const { job, toast } = S, WIP = 'ps-garage-wip-' + job.id, el = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.append(d); return d; }, track = (n) => { try { window.psTrack && window.psTrack(n); } catch (e) {} };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, state = () => stateOf(S.doc), list = () => wishes(job, state()), ready = () => list().every((q) => q.ok);
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); document.body.classList.add('car-bench');
  // the car that was on the bench, the finished one, or a new one of blank paper
  const read = (id) => { try { const d = id && JSON.parse(localStorage.getItem('ps-surface-doc-' + id)); return d && d.planes && d.tpl && d.tpl.car && d.tpl.car.job === job.id ? d : null; } catch (e) { return null; } }, rec = inspect(localStorage), had = rec.state.cars[job.id]; let wip = null; try { wip = localStorage.getItem(WIP); } catch (e) {}
  if (!(S.doc.tpl && S.doc.tpl.car && S.doc.tpl.car.job === job.id)) { const d = read(wip) || (had && (read(had.doc) || unpack(had.car))) || makeCar(job.id); if (!d.id) d.id = 'd' + Date.now().toString(36); d.name = job.name + '’s car'; S.storeCurrent(); S.openDoc(d); } else S.openDoc(S.doc);
  try { localStorage.setItem(WIP, S.doc.id); } catch (e) {} S.setMode('learn'); document.body.classList.add('tpl'); track('garage-open-' + job.id);

  const bar = el('plot-bar', '<a class="plot-back" href="../../city/">← City</a><button class="plot-place"></button>'), place = bar.querySelector('button'), wish = el('car-wish tpl-only', '');
  const sides = el('tpl-sides tpl-only', VIEWS.map((s) => `<button aria-pressed="false">${s[0]}</button>`).join('')), strip = el('tpl-strip tpl-only', '');
  const ico = (p) => `<svg viewBox="0 0 24 24">${p}</svg>`, dock = el('tpl-dock tpl-only', [['style', 'Masters', '<path d="M4 20c3 0 4-1.500 4-3.500a2.500 2.500 0 00-4-2c-1 2 .5 3.500-1.500 5"/><path d="M8.500 15L19 4.500l1.500 1.500L10 16.500"/><path d="M15 17l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>'], ['part', 'Parts', '<path d="M4 9h4a2.200 2.200 0 114 0h4v4a2.200 2.200 0 110 4v3H4z"/>'], ['fill', 'Colour', '<path d="M5 11l7-7 7.5 7.5-6.5 6.5a2 2 0 01-2.8 0L5 13a1.4 1.4 0 010-2z"/><path d="M5 12h14M20.5 15.5s-1.5 2-1.5 3a1.5 1.5 0 003 0c0-1-1.5-3-1.5-3z"/>'], ['pen', 'Pencil', '<path d="M4 20l1.2-4.4L16 4.8l3.2 3.2L8.400 18.800z"/><path d="M14 6.800l3.200 3.200"/>'], ['line', 'Straight', '<path d="M4 19L20 5"/><circle cx="4" cy="19" r="1.6" class="dot"/><circle cx="20" cy="5" r="1.6" class="dot"/>'], ['erase', 'Eraser', '<path d="M8 20h12M5 15.5l8.500-9.500 6 6-7 8H9z"/>'], ['undo', 'Undo', '<path d="M9 6L4 11l5 5"/><path d="M4 11h10a5 5 0 010 10h-2"/>']].map(([k, n, p]) => `<button data-k="${k}">${ico(p)}<span>${n}</span></button>`).join(''));
  let mode = '', shown = '';
  function see(theta, phi, i = -1, near = 1) {
    const b = S.boxOf(S.doc.planes), c = b.getCenter(new S.THREE.Vector3()), s = b.getSize(new S.THREE.Vector3()), t = Math.tan(S.camera.fov * Math.PI / 360), free = Math.max(0.35, (innerHeight - 400) / innerHeight), side = Math.abs(Math.sin(theta)), wide = s.x * (1 - side) + s.z * side + (i === 0 || i < 0 ? 3.6 : 0), up = i === 5 ? s.z * 1.1 : s.y * 1.25 + (i ? 0 : s.z * 0.4), r = Math.max(up / 2 / t / free, wide / 2 / (t * Math.min(1.2, S.camera.aspect)) * 1.1) * near + (i > 0 && i < 5 ? (s.z * (1 - side) + s.x * side) / 2 : 0); c.y -= 0.02 * r; S.animateTo({ target: c, r, theta, phi }, 620); [...sides.children].forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
  }
  [...sides.children].forEach((b, i) => { b.onclick = () => see(VIEWS[i][1], VIEWS[i][2], i); });
  // a new part flies in and clicks into its place
  function fly(ids, slot) {
    if (calm) return; const dir = { wheels: [0, 0, 1], wing: [-1, 0.7, 0], lights: [1, 0.3, 0], roof: [0, 1, 0] }[slot], t0 = performance.now(), gs = ids.map((id) => ({ g: S.objs.get(id)?.group, p: S.doc.planes.find((q) => q.id === id) })).filter((q) => q.g).map((q) => ({ g: q.g, m: q.g.matrix.clone(), s: slot === 'wheels' && q.p.O[2] < 0 ? -1 : 1 }));
    (function step(now) { const u = Math.min(1, Math.max(0, (now - t0) / 380)), k = Math.pow(1 - u, 3) * 2.6; for (const q of gs) { q.g.matrix.copy(q.m); q.g.matrix.elements[12] += dir[0] * k; q.g.matrix.elements[13] += dir[1] * k; q.g.matrix.elements[14] += dir[2] * k * q.s; q.g.matrixWorldNeedsUpdate = true; } S.redraw(); if (u < 1 && gs.every((q) => q.g.parent)) requestAnimationFrame(step); })(t0);
  }
  function setStyle(id) { if (state().style === id) return; S.snapshot(); paint(S.doc, id); S.rebuildAll(); S.save(); if (id) { click('paint'); track('garage-style-' + id); } sync(); }
  function setPart(slot, id) {
    const name = SLOTS.find((s) => s.id === slot).parts.find((p) => p[0] === id)[1];
    if (!owns(inspect(localStorage).state, slot, id)) { const w = wallet(localStorage), r = w.blocked ? 'blocked' : buyPart(localStorage, slot, id, w.credits); if (r === 'short') { toast(name + ' costs ' + priceOf(slot, id) + ' C. You have ' + w.credits + ' C. Finish this car to earn ' + job.coins + ' C'); return; } if (r !== 'bought') { toast('Could not save. Your credits were kept.'); return; } toast(name + ' is yours now · −' + priceOf(slot, id) + ' C'); track('garage-buy-' + id); }
    see(...AT[slot], -1, 0.92); if (state().kit[slot] === id) { fill(); return; } S.snapshot(); const ids = fit(S.doc, slot, id); S.rebuildAll(); fly(ids, slot); S.save(); click('part'); navigator.vibrate?.(12); track('garage-part-' + id); fill(); sync();
  }
  const pics = new Map(), pic = (key, make) => { if (!pics.has(key)) pics.set(key, make()); return pics.get(key); };
  function button(label, canvas, on, tap, price) { const b = document.createElement('button'); b.className = 'cr'; b.append(canvas); const s = document.createElement('span'); s.textContent = label; b.append(s); if (price) { const e = document.createElement('em'); e.textContent = price + ' C'; b.append(e); } b.setAttribute('aria-pressed', String(on)); b.onclick = tap; strip.append(b); return b; }
  function fill() {
    const left = strip.scrollLeft; strip.innerHTML = '';
    if (mode === 'style') for (const [id, name] of STYLES) button(name, pic('s:' + id, () => picture(makeCar('', id).planes, 86, 64)), state().style === id, () => { setStyle(id); fill(); });
    else if (mode === 'part') { const own = inspect(localStorage).state; for (const s of SLOTS) { const l = document.createElement('span'); l.className = 'sl'; l.textContent = s.name; strip.append(l); for (const [id, name, price] of s.parts) button(name, pic(s.id + ':' + id, () => { const all = makeCar('', '', { ...START, [s.id]: id }).planes; return s.id === 'wheels' ? picture(all.filter((p) => p.w === 0), 86, 64, { turn: 0.35, tilt: 0.1 }) : picture(all, 86, 64, s.id === 'wing' ? { turn: -0.75 } : s.id === 'lights' ? { turn: 1.15, tilt: 0.3 } : {}); }), state().kit[s.id] === id, () => setPart(s.id, id), price && !owns(own, s.id, id) ? price : 0); } }
    else if (mode !== 'erase') { const m = document.createElement('button'); m.className = 'sw more'; m.setAttribute('aria-label', 'More colours'); m.onclick = (e) => { e.stopPropagation(); S.colorMenu(); }; strip.append(m); COLOURS.forEach((c) => { const b = document.createElement('button'); b.className = 'sw'; b.style.background = c; b.setAttribute('aria-label', 'Colour ' + c); b.setAttribute('aria-pressed', String(S.doc.color === c)); b.onclick = () => { S.doc.color = c; S.updateUI(); S.save(); fill(); }; strip.append(b); }); }
    strip.hidden = mode === 'erase'; if (shown === mode) strip.scrollLeft = left; else strip.scrollLeft = 0; shown = mode;
  }
  function go(k) {
    S.closePops(); if (k === 'undo') { S.undo(); fill(); sync(); return; } mode = k; document.body.classList.toggle('car-look', k === 'style' || k === 'part');
    if (k === 'pen' || k === 'line') { S.setTool('pen', 'pen'); S.straight(k === 'line'); } else S.setTool(k === 'erase' ? 'erase' : 'fill'); if (k === 'pen' && !go.told) { go.told = true; toast('Draw on any side of the car. Two fingers turn it'); }
    dock.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k))); fill(); sync(); S.save();
  }
  dock.onclick = (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.k); };
  let key = '', was = ready();
  function sync() {
    const l = list(), k = JSON.stringify(l) + S.doc.color; if (k === key) return; key = k; const done = ready(); wish.innerHTML = l.map((q) => `<span class="${q.ok ? 'ok' : ''}"><i></i>${q.t}${q.n != null && !q.ok ? ' ' + q.n + '/3' : ''}</span>`).join('');
    place.textContent = done ? (had ? 'Back to the street →' : 'Give it to ' + job.name + ' · +' + job.coins + ' C') : l.filter((q) => q.ok).length + ' of 3 wishes'; place.classList.toggle('wait', !done); if (done && !was) { click('done'); toast(job.name + ' will love it. Go on, or give the car back'); } was = done;
  }
  place.onclick = () => {
    const open = list().find((q) => !q.ok); if (open) { toast(open.k === 'own' ? 'Now take the pencil and draw something of your own on the car' : open.k === 'style' ? 'Open Masters and choose: ' + open.t : 'Open Parts and choose: ' + open.t.toLowerCase()); go(open.k === 'own' ? 'pen' : open.k); return; }
    S.storeCurrent(); const r = finish(localStorage, job.id, S.doc.id, pack(S.doc)); if (!r) { toast('Could not save the car. Your drawing is still here; delete an old one and try again.'); return; } track('garage-done-' + job.id); location.href = '../../city/?drove=' + job.id + (r === 'new' ? '&paid=1' : '');
  };
  if (S.doc.color === '#2f2b2e') S.doc.color = '#fff3da'; if (!S.doc.tpl.car.pen) { S.doc.tpl.car.pen = 1; S.doc.size = 9; S.updateUI(); } go(state().style ? 'fill' : 'style'); see(VIEWS[0][1], VIEWS[0][2], 0); setInterval(sync, 300); toast(had ? 'Your car for ' + job.name : 'Choose a master for ' + job.name + '’s car');
  window.__garage = { state, list, setStyle, setPart, go, see };
}
