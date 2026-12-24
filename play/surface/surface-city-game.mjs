// My First Street: Mira's one next step, and the private atelier.
import { ITEMS, wallet, buy, hang, inspectRoom } from './surface-city-room-core.mjs?v=2';
import { inspect } from './surface-city-living-core.mjs?v=2';
import { isKid, lessonWorks } from './surface-city-lessons.mjs?v=3';
const KEYS = ['horizon', 'road', 'volume', 'windows-doors', 'first-house'];
const NAMES = ['The Horizon', 'The Road', 'The First Volume', 'Windows & Doors', 'My First House'];
const SEEN = 'ps-city-mira-seen';

// one goal at a time, from what is really saved on this device
export function goal({ lessons, commission, hung, commissionBlocked = false, roomBlocked = false, active = null }) {
  const next = lessons.findIndex((done) => !done), count = lessons.filter(Boolean).length;
  const lesson = next < 0 ? null : { act: 'lesson', key: KEYS[next], label: (count ? 'Continue · ' : 'Start your story · ') + NAMES[next] };
  if (!commissionBlocked && active) return { say: 'Your current commission is waiting. Continue when you are ready.', main: { act: 'missions', label: 'Continue commission' }, other: lesson };
  if (!roomBlocked && commission && !hung) return { say: 'Your drawing is ready. Give it a place in your atelier.', main: { act: 'atelier', label: 'Open my atelier' }, other: lesson };
  if (!commissionBlocked && !commission && count >= 2) return { say: 'My café needs a drawing of the avenue. Will you make it?', main: { act: 'draw', label: 'Draw for Mira · 45 C' }, other: lesson };
  if (!lesson) return null;
  return { say: count ? 'Welcome back. Your street is waiting for its next part.' : 'Welcome to Artist Avenue. Let’s draw your first street.', main: lesson, other: null };
}
export function lessonsDone(local, kid) {
  return KEYS.map((k) => { try { return JSON.parse(local.getItem('ps.preview.' + (kid ? 'kd' : 'op') + '.' + k))?.done === true; } catch { return false; } });
}

const CSS = `
.mira{position:absolute;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 84px);max-width:420px;margin:auto;padding:14px;border-radius:20px;background:#fbf8ef;color:#17483e;box-shadow:0 10px 34px #10252166;font:15px/1.4 system-ui;pointer-events:auto;z-index:6}
.mira p{margin:0 36px 10px 0}.mira b{display:block;color:#a74726;font-size:12px;letter-spacing:1px}
.mira .row,.atelier .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.mira button,.mira a,.atelier button,.atelier a{min-height:44px;display:inline-flex;align-items:center;justify-content:center;padding:9px 14px;border-radius:22px;border:1px solid #b1c2b8;background:#fffaf0;color:#17483e;font:600 14px system-ui;text-decoration:none;cursor:pointer}
.mira .main,.atelier .main{background:#14554c;border-color:#14554c;color:#fff}
.mira .x{position:absolute;top:8px;right:8px;width:44px;padding:0;border:0;font-size:22px;background:none}
body.in-gallery .mira,body.in-museum .mira,body.city-painting .mira,body.riding .mira{display:none}
.atelier{width:min(640px,calc(100% - 16px));max-height:calc(100dvh - 16px);overflow:auto;padding:14px;border:1px solid #d5d2c4;border-radius:20px;background:#faf5e9;color:#17483e;font:15px/1.4 system-ui;pointer-events:auto}
.atelier::backdrop{background:#142e2bd9}.atelier header{display:flex;justify-content:space-between;align-items:center;gap:8px}.atelier h2,.atelier h3{font-family:Georgia,serif;margin:0}.atelier h3{margin:16px 0 8px}
.atelier canvas{display:block;width:100%;border-radius:14px;margin-top:10px}
.atelier .works{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px}.atelier .works button{flex:none;flex-direction:column;gap:3px;padding:6px;border-radius:12px;max-width:128px}.atelier .works small{font-size:11px;line-height:1.3;max-width:110px;overflow-wrap:anywhere}.atelier .works button[aria-pressed=true]{outline:3px solid #c76a3d}.atelier .works img{width:110px;height:82px;object-fit:cover;border-radius:8px}
.atelier .shop{display:grid;gap:8px}.atelier .item{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:#fffdf6}.atelier .item small{display:block;opacity:.75}.atelier button:disabled{opacity:.5;cursor:default}`;

export function paintRoom(canvas, room, pictures) {
  const g = canvas.getContext('2d'); canvas.width = 800; canvas.height = 520;
  const has = (id) => room.owned.includes(id);
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const poly = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
  box(0, 0, 800, 520, has('paint') ? '#c98265' : '#e9e1cc');
  poly('#a98763', [[0, 400], [800, 400], [800, 520], [0, 520]]);
  g.strokeStyle = '#8c6d4d'; g.lineWidth = 2; for (let x = -400; x <= 1200; x += 100) { g.beginPath(); g.moveTo(400 + (x - 400) * .55, 400); g.lineTo(x, 520); g.stroke(); }
  box(590, 70, 160, 200, '#fffaf0'); box(600, 80, 140, 180, '#9cc7cf'); box(668, 80, 5, 180, '#fffaf0'); box(600, 168, 140, 5, '#fffaf0'); dot(710, 112, 18, '#fff0b8');
  const spots = has('wall') ? [[40, 90, 160, 120], [220, 90, 160, 120], [400, 90, 160, 120]] : [[130, 60, 340, 255]];
  spots.forEach(([x, y, w, h], i) => {
    if (has('frame')) { box(x - 14, y - 14, w + 28, h + 28, '#6d4a30'); box(x - 6, y - 6, w + 12, h + 12, '#d9b277'); }
    box(x, y, w, h, '#fffdf8');
    const p = pictures[i];
    if (p) { const k = Math.min(w / p.width, h / p.height); g.drawImage(p, x + (w - p.width * k) / 2, y + (h - p.height * k) / 2, p.width * k, p.height * k); }
    else { g.fillStyle = '#9a9384'; g.font = '16px system-ui'; g.textAlign = 'center'; g.fillText('Your drawing', x + w / 2, y + h / 2); }
    if (!has('frame')) { box(x + w / 2 - 28, y - 10, 56, 18, '#e8d9a8cc'); }
  });
  const big = has('desk'), dx = big ? 170 : 230, dw = big ? 370 : 250;
  box(dx, 370, dw, 18, big ? '#8a5a34' : '#7d6a58'); box(dx + 14, 388, 14, 96, '#5d4a3a'); box(dx + dw - 28, 388, 14, 96, '#5d4a3a');
  box(dx + 40, 362, 90, 8, '#fffdf8'); box(dx + 140, 364, 60, 6, '#d9773f');
  if (big) { box(dx + dw - 70, 320, 6, 50, '#35443f'); poly('#14554c', [[dx + dw - 96, 322], [dx + dw - 40, 322], [dx + dw - 54, 296], [dx + dw - 82, 296]]); dot(dx + dw - 68, 326, 8, '#fff0b8'); }
  if (has('plant')) { poly('#b95f3c', [[640, 420], [720, 420], [708, 485], [652, 485]]); [[680, 370, 34], [648, 398, 24], [714, 394, 26], [690, 334, 22]].forEach(([x, y, r]) => dot(x, y, r, '#3f7258')); }
}

const el = (tag, text, parent, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; parent.append(e); return e; };
const button = (parent, text, fn, cls) => { const b = el('button', text, parent, cls); b.type = 'button'; b.onclick = fn; return b; };
const picture = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export function startGame({ ui, toast, living, expedition }) {
  el('style', CSS, document.head);
  const q = new URLSearchParams(location.search), kid = isKid(sessionStorage, localStorage);
  const came = ['lesson', 'street', 'exhibit', 'lessonKey'].some((k) => q.get(k));
  let dialog = null, card = null;
  const lessonURL = (key) => new URL('../../learn/horizon/' + (key === 'horizon' ? './' : 'chapter.html#' + key), import.meta.url).href;
  function act(a) {
    card?.remove();
    if (a.act === 'lesson') location.assign(lessonURL(a.key));
    else if (a.act === 'draw') living.startJob('avenue');
    else if (a.act === 'missions') living.open();
    else atelier();
  }
  function mira(explicit = true) {
    card?.remove();
    const commissions = inspect(localStorage), room = inspectRoom(localStorage);
    const g = goal({ lessons: lessonsDone(localStorage, kid), commission: commissions.state.done.includes('avenue'), hung: room.room.hung.some(id => !id.startsWith('lesson:') || id.startsWith('lesson:' + (kid ? 'kd' : 'op') + ':')), active: commissions.state.active, commissionBlocked: commissions.status === 'blocked', roomBlocked: room.status === 'blocked' });
    if (!g) { if (explicit) toast('No story step right now. Explore the city or open your atelier.'); return; }
    card = el('section', '', ui, 'mira'); card.setAttribute('aria-label', 'Mira');
    const p = el('p', '', card); el('b', 'MIRA · CAFÉ OWNER', p); p.append(g.say);
    button(card, '×', () => card.remove(), 'x').setAttribute('aria-label', 'Close and explore');
    const row = el('div', '', card, 'row');
    button(row, g.main.label, () => act(g.main), 'main');
    if (g.other) button(row, g.other.label, () => act(g.other));
    el('a', 'Studio', row).href = new URL('../../studio-hub/', import.meta.url).href;
  }
  let opening = 0;
  async function atelier(preferred) {
    card?.remove();
    const request = ++opening;
    const [book, lessons] = await Promise.allSettled([expedition.book.list(), lessonWorks(kid)]);
    if (request !== opening) return;
    let works = [];
    if (book.status === 'fulfilled') works = book.value;
    else toast('Your City drawings could not be opened.');
    if (lessons.status === 'fulfilled') works = [...works, ...lessons.value];
    else toast('Lesson drawings could not be opened. Your City drawings are still available.');
    if (typeof preferred === 'string') works = [...works].sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred));
    dialog?.remove();
    const d = dialog = el('dialog', '', ui, 'atelier'); d.setAttribute('aria-label', 'My atelier');
    d.addEventListener('close', () => { d.remove(); if (dialog === d) dialog = null; });
    d.addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD])/.test(e.code)) e.stopPropagation(); });
    const head = el('header', '', d); el('h2', 'My atelier', head); const money = el('strong', '', head); button(head, 'Close', () => d.close());
    const canvas = el('canvas', '', d); canvas.setAttribute('role', 'img');
    el('h3', 'My drawings', d);
    const list = el('div', '', d, 'works');
    if (works.some(w => w.source === 'lesson')) el('p', 'Choose a lesson drawing or a City sketch to hang. Lesson originals stay in Learn.', d);
    if (!works.length) { el('p', 'Nothing to hang yet. Finish a drawing in Learn or draw for Mira.', d); button(el('div', '', d, 'row'), 'Draw for Mira', () => { d.close(); living.startJob('avenue') || toast('Mira already has her drawing. Use Sketch to make a new one.'); }, 'main'); }
    el('h3', 'Make it yours', d);
    const notice = el('p', '', d); notice.setAttribute('role', 'status');
    const shop = el('div', '', d, 'shop');
    el('p', 'Private · saved on this device. Credits come from commissions, never from money.', d);
    let revision = 0;
    async function show() {
      const ticket = ++revision, funds = wallet(localStorage), room = funds.room.room, places = room.owned.includes('wall') ? 3 : 1;
      const hung = room.hung.map((id) => works.find((w) => w.id === id)).filter(Boolean).slice(0, places);
      const images = await Promise.all(hung.map((w) => picture(w.image)));
      if (ticket !== revision || !d.isConnected) return;
      paintRoom(canvas, room, images);
      canvas.setAttribute('aria-label', 'Your room, ' + hung.length + ' drawing' + (hung.length === 1 ? '' : 's') + ' on the wall');
      money.textContent = funds.blocked ? '— C' : funds.credits + ' C';
      notice.textContent = funds.blocked ? 'Saved progress needs recovery. Existing records have been kept. Purchases are paused.' : '';
      list.replaceChildren(); shop.replaceChildren();
      works.forEach((w, i) => { const b = button(list, '', () => { if (!hang(localStorage, w.id)) toast('Could not save your room.'); show(); }); b.setAttribute('aria-label', 'Hang ' + (w.title || 'sketch') + ' ' + (works.length - i)); b.disabled = funds.room.status === 'blocked'; b.setAttribute('aria-pressed', String(hung.includes(w))); const img = el('img', '', b); img.src = w.image; img.alt = ''; el('small', (w.source === 'lesson' ? 'Lesson · ' : 'City · ') + (w.title || 'Sketch'), b); });
      for (const item of ITEMS) {
        const row = el('div', '', shop, 'item'), text = el('div', item.name, row); el('small', item.note, text);
        const owned = room.owned.includes(item.id), b = button(row, owned ? 'Yours ✓' : item.price + ' C', () => { const r = buy(localStorage, item.id); if (r === 'unsaved' || r === 'blocked') toast('Could not save. Existing progress was kept.'); dispatchEvent(new Event('ps-city-wallet')); show(); });
        b.disabled = owned || funds.blocked || funds.credits < item.price; b.setAttribute('aria-label', (owned ? 'Owned: ' : 'Buy ') + item.name);
      }
    }
    d.showModal(); await show(); d.scrollTop = 0;
  }
  const nav = ui.querySelector('.city-views');
  if (nav) { button(nav, 'My next step', mira); button(nav, 'My atelier', () => atelier()); }
  let seen = false; try { seen = sessionStorage.getItem(SEEN) === '1'; } catch { /* private window */ }
  if (!came && !seen) { mira(false); try { sessionStorage.setItem(SEEN, '1'); } catch { /* private window */ } }
  return { atelier, mira };
}
