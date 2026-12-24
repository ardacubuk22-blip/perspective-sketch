// Artist City studio window: step inside a building and meet the artist, what they do and their paintings.
// For now an artist's studio lives on their own device; the same window will show other artists once studios are shared.
import { cloud, session, logIn, signUp, logOut } from './surface-city-cloud.mjs';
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
.cs-note{font-size:13px;color:#52625a}.cs-note[role=status]{margin-top:10px}.cs-edit-actions{position:sticky;bottom:0;z-index:1;background:#fffaf0;border-top:1px solid #d9d2be;padding:10px 0;margin-top:14px}
.cs-edit-work .f{min-width:0}.cs-edit-work .f input,.cs-edit-work .f select{min-width:0}
.cs-curate-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(136px,1fr));gap:10px;margin-top:12px}.cs-win .cs-curate-tile{display:grid;gap:6px;align-content:start;text-align:left;background:#fff;border:1px solid #d8cebb;border-radius:12px;padding:8px;min-height:44px;cursor:pointer}.cs-win .cs-curate-tile[aria-pressed=true]{border:2px solid #14554c;background:#e5eee3;padding:7px}.cs-curate-tile img{width:100%;aspect-ratio:4/3;object-fit:contain;background:#ece4d6;border-radius:8px}.cs-curate-tile span{font:600 13px system-ui;color:#17483e;overflow-wrap:anywhere}.cs-curate-tile small{font:12px system-ui;letter-spacing:0}.cs-btn:disabled{opacity:.45;cursor:default}.cs-show-preview{display:grid;gap:10px;margin-top:14px;text-align:center}.cs-show-preview img{width:100%;max-height:48vh;object-fit:contain;border-radius:12px;background:#eae2d0}.cs-show-preview .cs-row{justify-content:space-between;align-items:center;margin-top:0}
@media(max-width:520px){.cs-back{padding:8px 8px 76px}.cs-win{padding:16px;box-sizing:border-box;max-height:calc(100dvh - 92px)}.cs-win h2{font-size:23px}.cs-edit-work{grid-template-columns:56px minmax(0,1fr);gap:8px}.cs-edit-work img{width:56px;height:56px}.cs-edit-work .f{grid-template-columns:minmax(0,1fr) minmax(0,76px)}.cs-edit-work .f input:first-child{grid-column:1/-1}.cs-edit-work>.cs-btn{grid-column:2;justify-self:end}.cs-row .cs-btn{padding:0 14px}}

`;
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const txt = (t, n) => (typeof t === 'string' ? t.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n) : '');

export const isPicture = (d) => typeof d === "string" && JPEG.test(d);
export function readProfile() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!r || typeof r !== 'object') return null;
    const works = (Array.isArray(r.works) ? r.works : []).filter((w) => w && JPEG.test(w.image || '')).slice(0, MAX_WORKS)
      .map((w) => ({ title: txt(w.title, 80), medium: MEDIA.includes(w.medium) ? w.medium : 'Other', year: /^\d{4}$/.test(w.year || '') ? w.year : '', image: w.image }));
    return { name: txt(r.name, 40), craft: txt(r.craft, 100), bio: txt(r.bio, 300), works };
  } catch (e) { return null; }
}
function readRaw(key) { try { const d = JSON.parse(localStorage.getItem(key) || 'null'); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } }
function saveProfile(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch (e) { return false; } }

// Same conversion for uploads and a private city sketch. The original PNG stays untouched.
function shrinkSource(url, release = () => {}) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => {
      release();
      try {
        if (!im.naturalWidth || !im.naturalHeight) throw Error('not a picture');
        const k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        let q = 0.82, d = c.toDataURL('image/jpeg', q); while (d.length > 420000 && q > 0.4) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
        JPEG.test(d) && d.length <= 600000 ? res(d) : rej(new Error('too big'));
      } catch(e) { rej(e); }
    };
    im.onerror = () => { release(); rej(new Error('not a picture')); };
    im.src = url;
  });
}
function shrink(file) {
  const url = URL.createObjectURL(file);
  return shrinkSource(url, () => URL.revokeObjectURL(url));
}
const isSketchPNG = image => typeof image === 'string' && image.length <= 1400000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(image);

let styled = false;
const host = () => document.getElementById('city-ui') || document.body; // the city page hides every other body child
// Match the existing Artist Network child-mode check. Never bypass its own sign-in and consent.
export function communityAllowed() {
  try { return sessionStorage.getItem('ps.horizon.kids') !== '1' && !['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode); }
  catch { return false; }
}
export function communityLink(share = false) { return '../../community/?from=surface' + (share ? '#share' : ''); }
export function openStudio(o) {
  if (!styled) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); styled = true; }
  if (document.querySelector('.cs-back')) return;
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
    win.setAttribute('aria-label', title);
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
    if (o.kind === 'visit') { visit(o); return; }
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
    el('p', 'cs-note', o.localOnly ? 'Your private studio. Saved works also appear in your local Vanishing Point Gallery. Nothing is published online here.' : 'Saved on this device. Share it with the city below.', win).style.marginTop = '14px';
    if (!o.localOnly) shared(win);
    const row = el('div', 'cs-row', null, win);
    el('button', 'cs-btn', p && (p.name || p.works.length) ? 'Edit my studio' : 'Set up my studio', row).onclick = () => edit();
    if (o.onGallery && p?.works.length) el('button', 'cs-btn q', 'View in gallery', row).onclick = () => { close(); o.onGallery(); };
    if ((o.onExhibition || o.localOnly) && p?.works.length) el('button','cs-btn q','Curate exhibition',row).onclick=()=>curate(p);
    if (p?.works.length && communityAllowed()) { const link=el('a','cs-btn q','Submit to community exhibition',row);link.href=communityLink(true); }

    if (o.onBuild) el('button', 'cs-btn q', 'Build my studio', row).onclick = () => { close(); o.onBuild(); };
    if (o.plot != null) { const a = el('a', 'cs-btn q', 'Edit the building', row); a.href = '../surface/?plot=' + o.plot; }
    el('button', 'cs-btn q', 'Close', row).onclick = close;
  }
  function curate(profile) {
    win.textContent='';header('VANISHING POINT GALLERY','Curate exhibition');
    el('p','cs-note','Choose the order of your works. This is a private tour on this device, not an online event.',win);
    const label=el('label',null,'Exhibition title',win),title=el('input',null,null,label);title.maxLength=64;title.value=profile.name ? profile.name+' · Exhibition' : 'My exhibition';title.setAttribute('aria-label','Exhibition title');
    const grid=el('div','cs-curate-grid',null,win),selected=[];
    const status=el('p','cs-note','0 works selected',win);status.setAttribute('role','status');
    const row=el('div','cs-row cs-edit-actions',null,win);
    const cancel=el('button','cs-btn q','Cancel',row);cancel.onclick=view;
    const start=el('button','cs-btn','Preview exhibition',row);start.disabled=true;
    const choices=profile.works.map((w,i)=>{
      const b=el('button','cs-curate-tile',null,grid);b.type='button';b.setAttribute('aria-label','Select '+(w.title||'Untitled')+' ('+(i+1)+')');b.setAttribute('aria-pressed','false');
      const im=el('img',null,null,b);im.src=w.image;im.alt='';el('span',null,w.title||'Untitled',b);const position=el('small',null,'Not selected',b);
      b.onclick=()=>{const at=selected.indexOf(i);if(at>=0)selected.splice(at,1);else selected.push(i);sync();};return {b,position};
    });
    function sync(){choices.forEach(({b,position},i)=>{const at=selected.indexOf(i);b.setAttribute('aria-pressed',String(at>=0));position.textContent=at>=0?'Work '+(at+1):'Not selected';});status.textContent=selected.length+' of '+choices.length+' works selected';start.disabled=!selected.length||!title.value.trim();}
    title.oninput=sync;
    start.onclick=()=>{
      const fresh=readProfile(),name=title.value.trim().slice(0,64);
      if(!fresh||!name||!selected.length||selected.some(i=>JSON.stringify(fresh.works[i])!==JSON.stringify(profile.works[i]))){status.textContent='Your studio changed. Cancel and select the works again.';return;}
      const plan={title:name,works:selected.map(i=>({...fresh.works[i],artist:(fresh.name||'You')+' · you'}))};if(o.onExhibition){close();o.onExhibition(plan);}else previewExhibition(plan);
    };sync();
  }
  function previewExhibition(plan) {
    win.textContent='';header('PRIVATE EXHIBITION',plan.title);el('p','cs-note','Lightweight exhibition preview · saved studio works only',win);
    const stage=el('div','cs-show-preview',null,win),image=el('img',null,null,stage),caption=el('div',null,null,stage);caption.setAttribute('aria-live','polite');
    const row=el('div','cs-row',null,stage),prev=el('button','cs-btn q','Previous work',row),position=el('span',null,null,row),next=el('button','cs-btn q','Next work',row);let at=0;
    function show(){const w=plan.works[at];image.src=w.image;image.alt=w.title||'Untitled';caption.textContent=[w.title||'Untitled',w.medium,w.year].filter(Boolean).join(' · ');position.textContent=(at+1)+' / '+plan.works.length;prev.disabled=at===0;next.disabled=at===plan.works.length-1;}
    prev.onclick=()=>{if(at>0)at--;show()};next.onclick=()=>{if(at<plan.works.length-1)at++;show()};
    el('button','cs-btn q','Back to studio',win).onclick=view;show();
  }
  function edit(sketch = null) {
    let original = null, readable = true;
    try { original = localStorage.getItem(KEY); } catch(e) { readable = false; }
    const profile = readProfile();
    if (original !== null && !profile) readable = false;
    const p = profile || { name: '', craft: '', bio: '', works: [] }; win.textContent = '';
    header('MY STUDIO', 'Edit my studio');
    const field = (label, tag, key, max, hint) => { const l = el('label', null, label, win), f = document.createElement(tag); f.value = p[key]; f.maxLength = max; if (tag === 'textarea') f.rows = 3; if (hint) f.placeholder = hint; l.append(f); return f; };
    const name = field('Name', 'input', 'name', 40, 'How visitors will know you'), craft = field('What I do', 'input', 'craft', 100, 'For example: perspective drawing, ink, urban sketching'), bio = field('About me', 'textarea', 'bio', 300);
    el('h3', null, 'PAINTINGS (UP TO ' + MAX_WORKS + ')', win); const list = el('div', null, null, win), msg = el('p', 'cs-note', '', win); msg.setAttribute('role','status');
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
    const row = el('div', 'cs-row cs-edit-actions', null, win);
    const save = el('button', 'cs-btn', 'Save', row);
    const cancel = el('button', 'cs-btn q', 'Cancel', row); cancel.onclick = view;
    function busy(on) { add.disabled = on; save.disabled = on || !readable; }
    async function addWork(imagePromise, title = '', fromBook = false) {
      if (!readable) { msg.textContent = 'The existing studio could not be read. Nothing was changed.'; return; }
      if (p.works.length >= MAX_WORKS) { msg.textContent = 'Studio is full (8 works). Your sketch remains in the sketchbook. Remove a studio work first if you want to add it.'; return; }
      busy(true); msg.textContent = 'Preparing the picture…';
      try {
        const image = await imagePromise();
        if (!back.isConnected || !list.isConnected) return;
        if (p.works.some(w => w.image === image)) { msg.textContent = 'This artwork is already in your studio. No duplicate was added.'; return; }
        if(p.works.length >= MAX_WORKS) { msg.textContent = 'Studio is full. No artwork was removed.'; return; }
        p.works.push({title: txt(title,80), medium: fromBook ? 'Mixed media' : 'Graphite', year: '', image});
        paint(); msg.textContent = fromBook ? 'Sketch ready. Save to add it to your private studio and local gallery. The original stays in the sketchbook.' : '';
      } catch(e) { if (list.isConnected) msg.textContent = 'That file could not be used. Your previous works are unchanged.'; }
      finally { if (list.isConnected) busy(false); }
    }
    pick.onchange = () => { const f = pick.files && pick.files[0]; pick.value = ''; if (f) addWork(() => shrink(f)); };
    save.onclick = () => {
      if (!readable) return;
      try { if(localStorage.getItem(KEY) !== original) { msg.textContent = 'The studio changed in another window. Close and reopen it before saving.'; return; } }
      catch(e) { msg.textContent = 'Studio storage is unavailable. Nothing was changed.'; return; }
      const out = { name: txt(name.value, 40), craft: txt(craft.value, 100), bio: txt(bio.value, 300), works: p.works.map((w) => ({ title: txt(w.title, 80), medium: MEDIA.includes(w.medium) ? w.medium : 'Other', year: /^\d{4}$/.test(w.year || '') ? w.year : '', image: w.image })) };
      if (!saveProfile(out)) { msg.textContent = 'This device has no room left. Nothing was overwritten. Free some space or download your sketch.'; return; } view();
    };
    busy(false);
    if (!readable) msg.textContent = 'The existing studio could not be read. Nothing was changed.';
    else if (sketch) {
      if(!isSketchPNG(sketch.image)) msg.textContent = 'This sketch could not be read. Nothing was changed.';
      else addWork(() => shrinkSource(sketch.image), sketch.title || 'Urban sketch', true);
    }

  }

  // ---- shared city (needs an email account) ----
  function cityState() { try { const r = JSON.parse(localStorage.getItem('ps-city3d-v1') || '{}'); return r && typeof r === 'object' ? r : {}; } catch (e) { return {}; } }
  function plotRecord() { const r = cityState(); return (r.plots && r.plots[o.plot]) || {}; }
  function saveCloudSlot(slot) {
    const r = cityState(); if (!r.plots || !r.plots[o.plot]) return;
    if (slot == null) delete r.plots[o.plot].cloud; else r.plots[o.plot].cloud = slot;
    try { localStorage.setItem('ps-city3d-v1', JSON.stringify(r)); } catch (e) {}
  }
  function shared(parent) {
    const box = el('div', null, null, parent); box.style.cssText = 'margin-top:20px;border-top:1px solid #d9d2be;padding-top:12px';
    el('h3', null, 'SHARED CITY', box);
    const s = session();
    if (!s) {
      el('p', null, 'Log in with your email to put your studio in the shared city, so other artists can visit it.', box);
      el('button', 'cs-btn', 'Log in or create account', box).onclick = account;
      el('button', 'cs-btn q', 'Visit other artists', box).onclick = visitors;
      return;
    }
    el('p', null, 'Signed in as ' + (s.email || 'your account') + '.', box);
    const ok = el('label', null, null, box); ok.style.cssText = 'display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:10px';
    const tick = el('input', null, null, ok); tick.type = 'checkbox'; tick.style.cssText = 'width:22px;height:22px;flex:none;margin:2px 0 0';
    el('span', null, 'I am 18 or older, and this studio and these buildings are my own work.', ok);
    const msg = el('p', 'cs-note', '', box);
    const row = el('div', 'cs-row', null, box);
    const sure = () => { if (!tick.checked) { msg.textContent = 'Tick the box above first.'; return false; } return true; };
    const studioReady = () => { const p = readProfile(); if (!p || !p.name) { msg.textContent = 'Add your name to your studio first.'; return null; } return p; };
    el('button', 'cs-btn', 'Save my studio to the city', row).onclick = async () => {
      if (!sure()) return; const p = studioReady(); if (!p) return;
      msg.textContent = 'Saving…';
      try { await cloud.saveStudio(p, true); msg.textContent = 'Your studio is in the city now.'; } catch (e) { msg.textContent = e.message; }
    };
    if (o.plot != null) {
      const rec = plotRecord();
      el('button', 'cs-btn', rec.cloud != null ? 'Update my building in the city' : 'Place this building in the city', row).onclick = async () => {
        if (!sure()) return; const p = studioReady(); if (!p) return;
        const cur = plotRecord(); const doc = cur.doc ? readRaw('ps-surface-doc-' + cur.doc) : null;
        if (!doc || !Array.isArray(doc.planes)) { msg.textContent = 'Draw a building on this plot first.'; return; }
        msg.textContent = 'Placing your building in the city…';
        try {
          await cloud.saveStudio(p, true);
          const name = ((cur.name || '').trim() || 'My building').slice(0, 60);
          const r = await cloud.publish(name, doc, cur.cloud == null ? null : cur.cloud, true);
          saveCloudSlot(r.slot); msg.textContent = 'Your building is in the city now.';
        } catch (e) { msg.textContent = e.message; }
      };
      if (rec.cloud != null) el('button', 'cs-btn q', 'Remove it from the city', row).onclick = async () => {
        if (!sure()) return;
        msg.textContent = 'Removing…';
        try { await cloud.unpublish(plotRecord().cloud); saveCloudSlot(null); msg.textContent = 'Removed from the city.'; } catch (e) { msg.textContent = e.message; }
      };
    }
    el('button', 'cs-btn q', 'Visit other artists', row).onclick = visitors;
    el('button', 'cs-btn q', 'Log out', row).onclick = () => { logOut(); view(); };
  }
  function account() {
    win.textContent = ''; header('SHARED CITY', 'Log in');
    el('p', null, 'Use your email and a password of your own. When you create an account we send a link to confirm your email.', win);
    const field = (label, type) => { const l = el('label', null, label, win), f = el('input', null, null, l); f.type = type; f.maxLength = 120; f.autocomplete = type === 'password' ? 'current-password' : 'email'; return f; };
    const email = field('Email', 'email'), pass = field('Password (at least 6 characters)', 'password');
    const msg = el('p', 'cs-note', '', win), row = el('div', 'cs-row', null, win);
    const run = async (fn) => { msg.textContent = 'Please wait…'; try { return await fn(email.value.trim(), pass.value); } catch (e) { msg.textContent = e.message || 'Something went wrong.'; return undefined; } };
    el('button', 'cs-btn', 'Log in', row).onclick = async () => { if (await run(logIn)) view(); };
    el('button', 'cs-btn q', 'Create account', row).onclick = async () => {
      const r = await run(signUp); if (r === undefined) return;
      if (r) { view(); return; }
      msg.textContent = 'We sent a link to your email. Open it to confirm, then log in here.';
    };
    el('button', 'cs-btn q', 'Cancel', row).onclick = view;
  }
  async function visitors() {
    win.textContent = ''; header('SHARED CITY', 'Artists in the city');
    const msg = el('p', 'cs-note', 'Loading…', win), list = el('div', null, null, win);
    try {
      const rows = await cloud.list(); msg.textContent = rows.length ? '' : 'No buildings are shared yet. Be the first to place one.';
      for (const b of rows) { const btn = el('button', 'cs-btn q', (b.name || 'Building') + ' · ' + (b.artist || 'Artist'), list); btn.style.cssText = 'display:flex;width:100%;margin:6px 0'; btn.onclick = () => visit(b); }
    } catch (e) { msg.textContent = e.message; }
    el('div', 'cs-row', null, win); const row = win.lastElementChild; el('button', 'cs-btn q', 'Back', row).onclick = view;
  }
  async function visit(b) {
    win.textContent = ''; header('VISITING', b.artist || 'Artist');
    const body = el('div', null, null, win), msg = el('p', 'cs-note', 'Loading…', win);
    try {
      const p = await cloud.studio(b.studio); msg.textContent = '';
      if (!p) msg.textContent = 'This studio is not available any more.';
      else {
        if (p.craft) { el('h3', null, 'WHAT I DO', body); el('p', null, String(p.craft).slice(0, 100), body); }
        if (p.bio) { el('h3', null, 'ABOUT ME', body); el('p', null, String(p.bio).slice(0, 300), body); }
        const works = (Array.isArray(p.works) ? p.works : []).filter((w) => w && typeof w.image === 'string' && w.image.startsWith('data:image/jpeg;base64,')).slice(0, MAX_WORKS)
          .map((w) => ({ title: String(w.title || '').slice(0, 80), medium: MEDIA.includes(w.medium) ? w.medium : 'Other', year: /^\d{4}$/.test(w.year || '') ? w.year : '', image: w.image }));
        el('h3', null, 'PAINTINGS (' + works.length + ')', body);
        if (works.length) worksGrid(works, body); else el('div', 'cs-empty', 'No paintings yet.', body);
      }
    } catch (e) { msg.textContent = e.message; }
    const row = el('div', 'cs-row', null, win);
    el('button', 'cs-btn q', 'Back', row).onclick = () => (o.kind === 'visit' ? close() : visitors());
    el('button', 'cs-btn q', 'Report this studio', row).onclick = async () => {
      if (!session()) { msg.textContent = 'Log in to report a studio.'; return; }
      try { await cloud.report(b.studio, 'Reported in the city'); msg.textContent = 'Thank you. Reported studios are reviewed.'; } catch (e) { msg.textContent = e.message; }
    };
  }
  host().append(back); if (o.kind === 'mine' && o.sketch) edit(o.sketch); else view();
}
