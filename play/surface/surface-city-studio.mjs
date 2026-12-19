// Artist City studio window: step inside a building and meet the artist, what they do and their paintings.
// For now an artist's studio lives on their own device; the same window will show other artists once studios are shared.
const KEY = 'ps-city-artist-v1';
const MEDIA = ['Graphite', 'Charcoal', 'Watercolor', 'Oil', 'Acrylic', 'Ink', 'Mixed media', 'Other'];
const MAX_WORKS = 8;
const CSS = `
.cs-back{position:fixed;inset:0;z-index:60;background:#17483e66;display:grid;place-items:center;padding:12px 12px 84px}
.cs-win{background:#fffaf0;border:1px solid #d9d2be;border-radius:22px;width:min(720px,100%);max-height:min(calc(100vh - 110px),760px);overflow:auto;padding:22px 20px 20px;box-shadow:0 20px 60px #17483e55;color:#17483e;font:15px/1.5 system-ui}
.cs-win h2{margin:0;font:700 26px Georgia,serif}.cs-win small{letter-spacing:.08em;color:#6b7a70;font-weight:600}
.cs-top{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.cs-x{width:44px;height:44px;border-radius:22px;border:1px solid #c9c0aa;background:#fff;font:24px system-ui;cursor:pointer;flex:none}
.cs-win h3{margin:18px 0 6px;font:700 13px system-ui;letter-spacing:.08em;color:#a35a2a}
.cs-win p{margin:0 0 6px;overflow-wrap:anywhere}
.cs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.cs-work{margin:0;background:#f3eddf;border-radius:12px;padding:8px}
.cs-work button{display:block;width:100%;border:0;padding:0;background:#dfd4c1;border-radius:8px;overflow:hidden;cursor:zoom-in;aspect-ratio:4/3}
.cs-work img{width:100%;height:100%;object-fit:contain;display:block}
.cs-work figcaption{font-size:13px;margin-top:6px}.cs-work figcaption b{display:block}
.cs-empty{background:#f3eddf;border-radius:14px;padding:14px;color:#52625a}
.cs-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.cs-btn{min-height:44px;border-radius:22px;border:1px solid #14554c;background:#14554c;color:#fff;font:600 15px system-ui;padding:0 18px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.cs-btn.q{background:#fff;color:#14554c}
.cs-win input,.cs-win textarea,.cs-win select{width:100%;box-sizing:border-box;border:1px solid #c9c0aa;border-radius:12px;background:#fff;padding:10px 12px;font:16px system-ui;color:#17483e}
.cs-win label{display:block;font-weight:600;margin-top:12px}
.cs-edit-work{display:grid;grid-template-columns:72px 1fr auto;gap:10px;align-items:center;background:#f3eddf;border-radius:12px;padding:8px;margin-top:8px}
.cs-edit-work img{width:72px;height:54px;object-fit:cover;border-radius:6px}
.cs-edit-work .f{display:grid;gap:6px;grid-template-columns:1fr 1fr 80px}
.cs-edit-work .f input:first-child{grid-column:1/4}
.cs-big{position:fixed;inset:0;z-index:70;background:#000000d0;display:grid;place-items:center;padding:16px}
.cs-big img{max-width:100%;max-height:82vh;border-radius:8px;background:#fff}
.cs-big p{color:#fff;text-align:center;margin-top:10px}
.cs-note{font-size:13px;color:#52625a}
`;
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const txt = (t, n) => (typeof t === 'string' ? t.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n) : '');

export function readProfile() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!r || typeof r !== 'object') return null;
    const works = (Array.isArray(r.works) ? r.works : []).filter((w) => w && JPEG.test(w.image || '')).slice(0, MAX_WORKS)
      .map((w) => ({ title: txt(w.title, 80), medium: MEDIA.includes(w.medium) ? w.medium : 'Other', year: /^\d{4}$/.test(w.year || '') ? w.year : '', image: w.image }));
    return { name: txt(r.name, 40), craft: txt(r.craft, 100), bio: txt(r.bio, 300), works };
  } catch (e) { return null; }
}
function saveProfile(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch (e) { return false; } }

function shrink(file) { // any picture -> a JPEG small enough to keep on the device
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url); const k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      let q = 0.82, d = c.toDataURL('image/jpeg', q); while (d.length > 420000 && q > 0.4) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
      JPEG.test(d) && d.length <= 600000 ? res(d) : rej(new Error('too big'));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('not a picture')); };
    im.src = url;
  });
}

let styled = false;
const host = () => document.getElementById('city-ui') || document.body; // the city page hides every other body child
export function openStudio(o) {
  if (!styled) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); styled = true; }
  const opener = document.activeElement;
  const back = document.createElement('div'); back.className = 'cs-back';
  const win = document.createElement('div'); win.className = 'cs-win'; win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true'); back.append(win);
  const el = (tag, cls, text, parent) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; if (parent) parent.append(n); return n; };
  function close() { back.remove(); removeEventListener('keydown', onKey); if (opener && opener.focus) try { opener.focus(); } catch (e) {} }
  function onKey(ev) { if (ev.key === 'Escape') { const big = document.querySelector('.cs-big'); if (big) big.remove(); else close(); } }
  addEventListener('keydown', onKey);
  back.addEventListener('pointerdown', (ev) => { if (ev.target === back) close(); });
  function zoom(w) {
    const b = el('div', 'cs-big'); b.addEventListener('click', () => b.remove());
    const im = el('img', null, null, b); im.src = w.image; im.alt = w.title || 'Painting'; el('p', null, [w.title, w.medium, w.year].filter(Boolean).join(' · '), b); host().append(b);
  }
  function header(kicker, title) {
    const top = el('div', 'cs-top', null, win), left = el('div', null, null, top); el('small', null, kicker, left); el('h2', null, title, left);
    const x = el('button', 'cs-x', '×', top); x.setAttribute('aria-label', 'Close'); x.onclick = close; setTimeout(() => x.focus(), 0);
  }
  function worksGrid(list, parent) {
    const g = el('div', 'cs-grid', null, parent);
    for (const w of list) {
      const f = el('figure', 'cs-work', null, g), b = el('button', null, null, f); b.setAttribute('aria-label', 'View ' + (w.title || 'painting'));
      const im = el('img', null, null, b); im.src = w.image; im.alt = w.title || 'Painting'; im.loading = 'lazy'; b.onclick = () => zoom(w);
      const c = el('figcaption', null, null, f); el('b', null, w.title || 'Untitled', c); el('span', null, [w.medium, w.year].filter(Boolean).join(' · '), c);
    }
  }
  function view() {
    win.textContent = '';
    if (o.kind === 'show') {
      header('SHOWCASE STUDIO', o.title);
      el('h3', null, 'ABOUT', win); el('p', null, o.text || 'A whole building drawn as pages in Surface.', win);
      el('h3', null, 'WHAT IT SHOWS', win); el('p', null, 'Every page of this building is a real drawing: front, side and ground. Open it to see how it was built.', win);
      const row = el('div', 'cs-row', null, win); if (o.href) { const a = el('a', 'cs-btn', 'Open the drawing →', row); a.href = o.href; }
      const c = el('button', 'cs-btn q', 'Close', row); c.onclick = close; return;
    }
    const p = readProfile();
    header('YOUR STUDIO' + (o.plot != null ? ' · PLOT ' + (o.plot + 1) : ''), (p && p.name) || o.title || 'My studio');
    if (!p || (!p.name && !p.bio && !p.craft && !p.works.length)) {
      el('div', 'cs-empty', 'Your studio is empty. Add your name, what you do and a few paintings so visitors know who built this building.', win).style.marginTop = '14px';
    } else {
      if (p.craft) { el('h3', null, 'WHAT I DO', win); el('p', null, p.craft, win); }
      if (p.bio) { el('h3', null, 'ABOUT ME', win); el('p', null, p.bio, win); }
      el('h3', null, 'PAINTINGS (' + p.works.length + ')', win);
      if (p.works.length) worksGrid(p.works, win); else el('div', 'cs-empty', 'No paintings yet.', win);
    }
    el('p', 'cs-note', 'Saved on this device. Sharing studios with the whole city is the next step.', win).style.marginTop = '14px';
    const row = el('div', 'cs-row', null, win);
    el('button', 'cs-btn', p && (p.name || p.works.length) ? 'Edit my studio' : 'Set up my studio', row).onclick = edit;
    if (o.plot != null) { const a = el('a', 'cs-btn q', 'Edit the building', row); a.href = '../surface/?plot=' + o.plot; }
    el('button', 'cs-btn q', 'Close', row).onclick = close;
  }
  function edit() {
    const p = readProfile() || { name: '', craft: '', bio: '', works: [] }; win.textContent = '';
    header('MY STUDIO', 'Edit my studio');
    const field = (label, tag, key, max, hint) => { const l = el('label', null, label, win), f = document.createElement(tag); f.value = p[key]; f.maxLength = max; if (tag === 'textarea') f.rows = 3; if (hint) f.placeholder = hint; l.append(f); return f; };
    const name = field('Name', 'input', 'name', 40, 'How visitors will know you'), craft = field('What I do', 'input', 'craft', 100, 'For example: perspective drawing, ink, urban sketching'), bio = field('About me', 'textarea', 'bio', 300);
    el('h3', null, 'PAINTINGS (UP TO ' + MAX_WORKS + ')', win); const list = el('div', null, null, win), msg = el('p', 'cs-note', '', win);
    function paint() {
      list.textContent = '';
      p.works.forEach((w, i) => {
        const r = el('div', 'cs-edit-work', null, list), im = el('img', null, null, r); im.src = w.image; im.alt = '';
        const f = el('div', 'f', null, r), t = el('input', null, null, f); t.value = w.title; t.maxLength = 80; t.placeholder = 'Title'; t.setAttribute('aria-label', 'Title'); t.oninput = () => { w.title = t.value; };
        const m = el('select', null, null, f); m.setAttribute('aria-label', 'Medium'); MEDIA.forEach((x) => { const op = el('option', null, x, m); op.value = x; }); m.value = w.medium; m.onchange = () => { w.medium = m.value; };
        const y = el('input', null, null, f); y.value = w.year; y.maxLength = 4; y.inputMode = 'numeric'; y.placeholder = 'Year'; y.setAttribute('aria-label', 'Year'); y.oninput = () => { w.year = /^\d{0,4}$/.test(y.value) ? y.value : w.year; };
        const d = el('button', 'cs-btn q', 'Remove', r); d.onclick = () => { p.works.splice(i, 1); paint(); };
      });
    }
    paint();
    const pick = el('input', null, null, win); pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true;
    const add = el('button', 'cs-btn q', 'Add a painting', win); add.style.marginTop = '10px';
    add.onclick = () => { if (p.works.length >= MAX_WORKS) { msg.textContent = 'You can show up to ' + MAX_WORKS + ' paintings.'; return; } pick.click(); };
    pick.onchange = async () => { const f = pick.files && pick.files[0]; pick.value = ''; if (!f) return; msg.textContent = 'Preparing the picture…';
      try { p.works.push({ title: '', medium: 'Graphite', year: '', image: await shrink(f) }); msg.textContent = ''; paint(); } catch (e) { msg.textContent = 'That file could not be used. Try a JPG or PNG picture.'; } };
    const row = el('div', 'cs-row', null, win);
    el('button', 'cs-btn', 'Save', row).onclick = () => {
      const out = { name: txt(name.value, 40), craft: txt(craft.value, 100), bio: txt(bio.value, 300), works: p.works.map((w) => ({ title: txt(w.title, 80), medium: MEDIA.includes(w.medium) ? w.medium : 'Other', year: /^\d{4}$/.test(w.year) ? w.year : '', image: w.image })) };
      if (!saveProfile(out)) { msg.textContent = 'This device has no room left. Remove a painting and try again.'; return; } view();
    };
    el('button', 'cs-btn q', 'Cancel', row).onclick = view;
  }
  view(); host().append(back);
}
