import { MAX_ENTRIES, load, save, stats, record } from './surface-city-expedition-core.mjs?v=2';
import { loadPersona, saveAppearance, personaName, COLORS as COATS, SKIN, HAIR } from './surface-city-people-core.mjs?v=6';
import { read as readCareer, coins } from './surface-city-living-core.mjs?v=1';
const BOOK = 'ps-city-sketchbook-v1';
const COLORS = ['#302d35','#78614d','#a84232','#cb8c2d','#2d7364','#336b9e','#744e9b','#ffffff'];
const CSS = `
.city-views .ex-btn{background:#17483e;color:#fffaf0;border-color:#17483e;min-height:44px;display:inline-flex;align-items:center;gap:6px}.ex-btn svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
body.city-painting .ex-btn,body.riding .ex-btn{display:none!important}
.ex-city-notice{position:absolute;top:calc(env(safe-area-inset-top) + 190px);left:50%;transform:translateX(-50%);padding:8px 15px;border-radius:20px;white-space:nowrap;background:#17483e;color:#fffaf0;font:600 13px system-ui;pointer-events:none;box-shadow:0 5px 14px #173b3933}.ex-city-notice[hidden]{display:none!important}.ex-dialog{color:#203a32;background:#f9f5eb;border:1px solid #d8cebb;border-radius:22px;box-shadow:0 24px 90px #121c2255;box-sizing:border-box;width:min(580px,calc(100% - 24px));max-height:calc(100% - 28px);padding:0;overflow:auto;font:14px/1.45 system-ui;overscroll-behavior:contain;pointer-events:auto}.ex-dialog::backdrop{background:#132c32b8;backdrop-filter:blur(3px)}.ex-dialog *{box-sizing:border-box}.ex-dialog h2,.ex-dialog h3,.ex-dialog p{margin:0}.ex-dialog h2{font:600 27px/1.08 Georgia,serif;color:#153f36}.ex-dialog h3{font:600 18px Georgia,serif}.ex-header{position:sticky;top:0;background:#f9f5eb;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 20px 12px;border-bottom:1px solid #e0d7c7}.ex-header p{font-size:12px;color:#617066;margin-top:3px}.ex-dialog button,.ex-dialog a.ex-button{font:600 13px system-ui;min-height:44px;min-width:44px;border:1px solid #cec5b4;border-radius:22px;background:#fffdf7;color:#17483e;cursor:pointer;padding:8px 14px;text-decoration:none;display:inline-flex;justify-content:center;align-items:center;gap:5px}.ex-dialog button:focus-visible,.ex-dialog a:focus-visible{outline:3px solid #c2863f;outline-offset:2px}.ex-dialog button:disabled{opacity:.4;cursor:default}.ex-dialog button.primary{background:#17483e;color:#fffaf0;border-color:#17483e}.ex-dialog .ex-close{font-size:23px;padding:0}.ex-content{padding:16px 20px 20px;display:grid;gap:14px}.ex-progress{background:#e9eee0;border-radius:16px;padding:15px;display:flex;align-items:center;gap:12px}.ex-progress strong{font:600 30px Georgia,serif;color:#17483e}.ex-progress small{display:block;color:#52665e}.ex-progress>div{flex:1}.ex-meter{height:6px;background:#cdd8c8;overflow:hidden;border-radius:5px;margin-top:7px}.ex-meter i{display:block;background:#33775d;height:100%;border-radius:5px}.ex-tabs{display:flex;gap:7px}.ex-tabs button{flex:1;min-width:0}.ex-tabs .ex-studio{border-color:#17483e;color:#17483e}.ex-entry .ex-actions .ex-studio{min-height:44px;border-color:#17483e;color:#17483e}.ex-tabs button[aria-pressed=true]{background:#17483e;color:#fff;border-color:#17483e}.ex-task{display:grid;grid-template-columns:1fr auto;gap:10px;padding:13px 0;border-bottom:1px solid #e5ddcf;align-items:center}.ex-task h3{font-size:17px}.ex-task p{font-size:12px;color:#53665c;margin:4px 0}.ex-task small{color:#537764;font-size:12px;font-weight:700}.ex-task .ex-done{color:#2b785b;font-size:13px;font-weight:700}.ex-stamps{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:5px 0}.ex-stamp{min-width:0;border:1px dashed #aaab9b;border-radius:12px;padding:10px 4px;text-align:center;color:#69766d;font:600 12px system-ui;min-height:56px}.ex-stamp.visited{border:1px solid #2d7364;color:#17483e;background:#e1ede1}.ex-stamp b{display:block;font:600 17px Georgia,serif}.ex-status{font-size:12px;color:#52665e;min-height:16px}.ex-book{display:grid;gap:10px}.ex-entry{display:flex;align-items:center;gap:12px;background:#fffdf7;border:1px solid #e4dac8;border-radius:14px;padding:8px}.ex-entry img{width:96px;height:72px;object-fit:contain;background:#fff;border-radius:7px}.ex-entry div{flex:1;min-width:0}.ex-entry h3{font-size:15px}.ex-entry small{display:block;color:#627269;font-size:12px}.ex-entry .ex-button{padding:8px 10px}.ex-entry button{padding:8px 10px}.ex-entry .ex-actions{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.ex-entry .ex-actions button,.ex-entry .ex-actions a{min-height:36px;font-size:11.5px}.ex-empty{padding:25px;text-align:center;border:1px dashed #c9c0b0;border-radius:16px}
.ex-sketch{width:min(1050px,calc(100% - 16px));height:min(850px,calc(100% - 16px));max-height:calc(100% - 16px);overflow:hidden}.ex-sketch[open]{display:flex;flex-direction:column}.ex-sketch .ex-header{flex-shrink:0}.ex-sketch-wrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:#d8d6ca;padding:10px;overflow:hidden}.ex-paper{position:relative;max-width:100%;max-height:100%;background:#fffdf8;box-shadow:0 1px 16px #1a302b33;overflow:hidden;flex:none}.ex-paper img,.ex-paper canvas{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain}.ex-paper img{pointer-events:none}.ex-paper canvas{touch-action:none;cursor:crosshair}.ex-tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:7px;background:#f9f5eb;padding:10px;flex-shrink:0}.ex-tools label{font-size:12px;display:flex;align-items:center;gap:4px}.ex-tools input[type=range]{width:80px;accent-color:#17483e}.ex-palette{display:flex;gap:5px;align-items:center;flex-wrap:wrap}.ex-dialog .ex-palette button{min-width:29px;min-height:29px;width:29px;height:29px;border:2px solid #fff;padding:0;box-shadow:0 0 0 1px #b5aa98;border-radius:50%}.ex-dialog .ex-palette button[aria-pressed=true]{box-shadow:0 0 0 2px #17483e}.ex-sketch .ex-status{padding:0 12px 8px;text-align:center;flex-shrink:0}.ex-tool-active{background:#e1ede1!important;border-color:#17483e!important}.ex-notice{font-size:12px;color:#53665c}
.ex-identity{display:flex;align-items:center;gap:12px;border:1px solid #ddd5c4;border-radius:15px;background:#fffdf7;padding:12px}.ex-identity>div{flex:1;min-width:0}.ex-identity h3{overflow-wrap:anywhere}.ex-identity small{color:#52665e;display:block;font-size:12px}.ex-id-dot{width:42px;height:42px;flex:none;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #c6b9a1}.ex-wardrobe{display:grid;gap:12px}.ex-wardrobe fieldset{padding:0;border:0;min-width:0;margin:0}.ex-wardrobe legend{font-weight:600;margin-bottom:7px}.ex-swatches{display:flex;gap:8px;flex-wrap:wrap}.ex-dialog .ex-swatches button{width:44px;height:44px;padding:0;border:4px solid #fffdf7;box-shadow:0 0 0 1px #c6b9a1;border-radius:50%}.ex-dialog .ex-swatches button[aria-pressed=true]{box-shadow:0 0 0 3px #17483e}.ex-wardrobe-field{display:grid;gap:5px}.ex-wardrobe label{font-weight:600}.ex-wardrobe select{font:inherit;min-height:44px;border:1px solid #cec5b4;background:#fffdf7;color:#17483e;border-radius:12px;padding:8px}.ex-wardrobe-actions{display:flex;gap:8px}.ex-wardrobe-actions button{flex:1}
@media(max-width:470px){.ex-header{padding:12px 13px 10px}.ex-content{padding:12px 13px}.ex-dialog h2{font-size:23px}.ex-dialog .ex-task button{padding:8px 10px}.ex-sketch .ex-header p{display:none}.ex-sketch .ex-tools{gap:5px;padding:7px}.ex-sketch .ex-tools>button{min-height:40px;padding:6px 9px}.ex-sketch .ex-tools input[type=range]{width:61px}.ex-palette{justify-content:center;width:100%}.ex-sketch .ex-status{font-size:11px}.city-views{gap:5px;right:9px}.city-views button{padding:8px 10px}.city-views .ex-btn{min-height:40px}.ex-entry img{width:73px;height:63px}}
@media(max-height:500px) and (orientation:landscape){.ex-header{padding:6px 10px}.ex-header h2{font-size:18px}.ex-header p{display:none}.ex-sketch .ex-tools{padding:5px;gap:4px}.ex-sketch .ex-tools>button{min-height:35px}.ex-sketch .ex-status{padding-bottom:3px}}
`;
const el = (tag, cls, txt, root) => { const a = document.createElement(tag); if (cls) a.className = cls; if (txt) a.textContent = txt; if (root) root.append(a); return a; };
const btn = (root, text, fn, cls = '') => { const b = el('button', cls, text, root); b.type = 'button'; b.onclick = fn; return b; };
const download = (root, url, name) => { const a = el('a', 'ex-button', 'PNG', root); a.href = url; a.download = name; a.setAttribute('aria-label', 'Download ' + name); return a; };
const safeImage = v => typeof v === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 1400000;
const sketchTitle = (title) => typeof title === 'string' && title.trim() ? title.trim().slice(0,80) : 'Urban sketch';
const readBook = () => { try { const r = JSON.parse(localStorage.getItem(BOOK)); return Array.isArray(r) ? r.filter(x => x && typeof x.id === 'string' && safeImage(x.image) && Number.isFinite(x.date)).slice(0, MAX_ENTRIES) : []; } catch { return []; } };
function writeBook(a) { try { localStorage.setItem(BOOK, JSON.stringify(a)); return true; } catch { return false; } }
function snap(canvas) {
  if (!canvas.width || !canvas.height) throw Error('No city view');
  const s = Math.min(1, 1160 / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(canvas.width * s)); c.height = Math.max(1, Math.round(canvas.height * s));
  const g = c.getContext('2d'); g.fillStyle = '#efe8d6'; g.fillRect(0,0,c.width,c.height); g.drawImage(canvas,0,0,c.width,c.height); return c;
}
export function start(S) {
  const { ui, canvas, actions, toast } = S;
  el('style', '', CSS, document.head); let state = load(localStorage), tab = 'missions', dialog = null;
  const nav = ui.querySelector('.city-views');
  const passport = btn(nav, 'Passport', () => open('missions'), 'ex-btn'); passport.setAttribute('aria-label', 'Artist Passport');
  const sketch = btn(nav, 'Sketch', () => draw(), 'ex-btn'); sketch.setAttribute('aria-label', 'Sketch this view');
  // the switch only; the sound itself comes from surface-city-sound.mjs
  let listen = false; const ears = new Set(), HEAR = 'ps-city-sound', wanted = () => { try { return localStorage.getItem(HEAR) === 'on'; } catch { return false; } };
  const setSound = (v, keep = true) => { listen = !!v; if (keep) try { localStorage.setItem(HEAR, listen ? 'on' : 'off'); } catch { /* private window */ } for (const f of ears) f(listen); syncSound(); };
  const sound = btn(nav, '♪', () => setSound(!listen), 'ex-btn'); sound.setAttribute('aria-label','Enable city ambience');sound.setAttribute('aria-pressed','false');
  const syncSound = () => { sound.setAttribute('aria-pressed',String(listen));sound.setAttribute('aria-label',listen?'Mute city ambience':'Enable city ambience');sound.textContent=listen?'♫':'♪'; if(listen&&!ears.size)toast('The sound starts when the city is ready.'); };
  const notice=el('div','ex-city-notice','',ui);notice.hidden=true;notice.setAttribute('role','status');let noticeTimer;
  function showNotice(t){notice.textContent=t;notice.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.hidden=true,3600);}
  const update = () => { const v = stats(state); passport.textContent = 'Passport · ' + v.xp + ' XP'; passport.setAttribute('aria-label', 'Artist Passport, ' + v.xp + ' XP'); };
  function earn(type, id, silent = false) {
    state=load(localStorage);const old = stats(state), result = record(state,type,id); if (!result.changed) return;
    if (!save(localStorage,result.state)) { if (!silent) toast('Passport could not be saved on this device.'); return; }
    state = result.state; update(); const next = stats(state), gain = next.xp - old.xp;
    if (!silent && gain > 0) showNotice('Mission complete · +' + gain + ' XP');
  }
  function make(title, subtitle, cls = '') {
    if (dialog) dialog.close(); const d = el('dialog', 'ex-dialog ' + cls, '', ui); dialog = d; d.setAttribute('aria-label', title);
    const head = el('header','ex-header','',d), h = el('div','','',head); el('h2','',title,h); el('p','',subtitle,h); const x = btn(head,'×',() => d.close(),'ex-close'); x.setAttribute('aria-label','Close');
    d.addEventListener('close',() => { if (dialog === d) dialog = null; d.remove(); });
    d.addEventListener('keydown',e => { if (/^(Arrow|Key[WASD])/.test(e.code)) e.stopPropagation(); });
    d.showModal(); return d;
  }
  function available(m) { return m.action === 'Sketch' || !!actions[m.action]?.available(); }
  function go(action, d) { d.close(); if (action === 'Sketch') requestAnimationFrame(() => draw()); else actions[action]?.run(); }
  let identity = null;
  const artist = () => {try {if (localStorage.getItem('ps-city-me-v1')) return identity=loadPersona(localStorage);}catch{} return identity=window.__cityPeople?.appearance?.() || identity || loadPersona(localStorage);};
  function wardrobe() {
    const current = artist(), draft = {...current}, d = make('Customize artist', 'Your existing city character'), content = el('div','ex-content ex-wardrobe','',d);
    el('h3','',personaName(current),content);
    const palette = (title, key, colors, names) => {
      const field = el('fieldset','','',content); el('legend','',title,field);
      const row = el('div','ex-swatches','',field);
      colors.forEach((color,i) => {
        const b = btn(row,'',()=>{draft[key]=i;for(const c of row.children)c.setAttribute('aria-pressed',String(c===b));});
        b.style.backgroundColor = color; b.setAttribute('aria-label', title + ': ' + names[i]); b.setAttribute('aria-pressed',String(draft[key]===i));
      });
    };
    palette('Coat color','c',COATS,['Terracotta','Teal','Blue','Plum','Ochre','Green','Red','Indigo']);
    palette('Skin tone','s',SKIN,['Light peach','Warm beige','Tan','Brown','Deep brown']);
    palette('Hair color','k',HAIR,['Black','Dark brown','Chestnut','Blond','Gray','Copper']);
    const choose = (title,key,names) => {const row=el('div','ex-wardrobe-field','',content), label=el('label','',title,row), select=el('select','','',row);select.id='city-appearance-'+key;label.htmlFor=select.id;select.setAttribute('aria-label',title);names.forEach((name,i)=>{const option=el('option','',name,select);option.value=String(i);});select.value=String(draft[key]);select.onchange=()=>draft[key]=Number(select.value);};
    choose('Hairstyle','h',['Short','Long','Bun','Curly','Ponytail','Buzz cut']);
    choose('Hat','t',['None','Beret','Flat cap','Headband']);
    const status=el('p','ex-status','Your anonymous city name and studio stay unchanged.',content); status.setAttribute('role','status');
    const controls=el('div','ex-wardrobe-actions','',content);
    btn(controls,'Cancel',()=>open(tab));
    btn(controls,'Save appearance',()=>{
      const next=saveAppearance(localStorage,current,draft);
      if(!next){status.textContent='Could not save appearance. Please try again.';return;}
      identity=next; const applied=window.__cityPeople?.applyAppearance?.(next);
      open(tab); showNotice(applied?'Appearance saved':'Appearance saved for your next city visit');
    },'primary');
  }
  function open(t = tab) {
    tab = t; state=load(localStorage);update();const d = make('Artist Passport','Your creative journey · saved on this device'); const content = el('div','ex-content','',d), v = stats(state), summary = el('div','ex-progress','',content); el('strong','',v.xp + ' XP',summary); const progress = el('div','','',summary); el('b','',v.done === v.missions.length ? 'City artist' : 'Artist in training',progress); el('small','',v.done + ' / ' + v.missions.length + ' missions completed',progress); const meter=el('div','ex-meter','',progress); el('i','','',meter).style.width = (100*v.done/v.missions.length)+'%';
    const who = artist(), career = readCareer(localStorage), card = el('div','ex-identity','',content);
    const dot = el('span','ex-id-dot','',card); dot.style.backgroundColor=COATS[who.c];dot.setAttribute('aria-hidden','true');
    const details = el('div','','',card); el('h3','',personaName(who),details);
    el('small','',career.done.length+(career.done.length===1?' commission · ':' commissions · ')+coins(career)+' credits',details);
    const portfolio=el('small','','',details);
    S.profile?.().then(p=>{if(d.isConnected)portfolio.textContent=p? p.works.length+(p.works.length===1?' private studio work':' private studio works'):'No studio works yet';}).catch(()=>{});
    btn(card,'Customize artist',wardrobe);
    const tabs = el('div','ex-tabs','',content); for (const [id,label] of [['missions','Missions'],['book','Sketchbook']]) {const b=btn(tabs,label,()=>open(id));b.setAttribute('aria-pressed',String(t===id));} if(actions.Studio?.available()) btn(tabs,'My studio',()=>go('Studio',d),'ex-studio');
    if (t === 'book') { const book = el('div','ex-book','',content), all = readBook(); if (!all.length) { const empty = el('div','ex-empty','',book); el('p','','',empty).textContent='Draw a view of the city to start your sketchbook.'; btn(empty,'Sketch this view',()=>go('Sketch',d),'primary'); }
      for (const entry of all) { const row=el('article','ex-entry','',book), im=el('img','','',row); im.src=entry.image;im.alt='Your urban sketch'; const info=el('div','','',row);el('h3','',sketchTitle(entry.title),info);el('small','',new Date(entry.date).toLocaleDateString(),info);const a=el('div','ex-actions','',info);download(a,entry.image,'artist-city-'+entry.id+'.png');if(actions.Studio?.available())btn(a,'Add to studio',()=>{d.close();actions.Studio.run({...entry,title:sketchTitle(entry.title)});},'ex-studio');btn(a,'Remove',()=>{if(!confirm('Remove this sketch from this device? Download a copy first if you want to keep it.'))return;if(writeBook(readBook().filter(q=>q.id!==entry.id)))open('book');else toast('Could not remove sketch.');}); }
      el('p','ex-notice',all.length+' / '+MAX_ENTRIES+' local sketches. Download a PNG to keep a permanent copy.',content); return;
    }
    const stamps=el('div','ex-stamps','',content); for(const s of v.stamps){const a=el('div','ex-stamp'+(s.visited?' visited':''),'',stamps);el('b','',s.visited?'✓':'○',a);el('span','',s.name,a);a.setAttribute('aria-label',s.name+(s.visited?' visited':' not yet visited'));}
    const list=el('div','','',content); for(const m of v.missions){const row=el('article','ex-task','',list), tx=el('div','','',row);el('h3','',m.title,tx);el('p','',m.hint,tx);el('small','',m.count+' / '+m.target+' · '+m.xp+' XP',tx); if(m.done)el('span','ex-done','✓ Complete',row);else {const b=btn(row,m.action,()=>go(m.action,d));b.disabled=!available(m);if(b.disabled)b.title='Not available in this view or on this device';}}
    el('p','ex-notice','Personal progress only — not a real-money wallet or a public leaderboard.',content);
  }
  function draw(options = {}) {
    let ref, refImage; try { ref = snap(canvas); refImage = ref.toDataURL('image/jpeg',0.8); } catch { toast('The city view is not ready to sketch. Try again.'); return; }
    const d=make(options.title || 'Sketch this view',options.subtitle || 'Observe, then draw. Your export contains only your own strokes.','ex-sketch');const wrap=el('div','ex-sketch-wrap','',d), paper=el('div','ex-paper','',wrap), img=el('img','','',paper);img.alt='Current city view as drawing reference'; img.src=refImage;img.style.opacity='.38';
    const c=el('canvas','','',paper);c.width=ref.width;c.height=ref.height;c.setAttribute('aria-label','Drawing canvas');const g=c.getContext('2d'), tools=el('div','ex-tools','',d), palette=el('div','ex-palette','',tools); let color=COLORS[0], w=3, erase=false, active=null, strokes=[], points=0, saved=false;
    const message=el('p','ex-status','Draw with your finger, stylus or mouse. Reference is not saved in the artwork.',d); const say=t=>{message.textContent=t;};
    const size=()=>{const r=wrap.getBoundingClientRect(), k=Math.max(.001,Math.min((r.width-20)/c.width,(r.height-20)/c.height));paper.style.width=c.width*k+'px';paper.style.height=c.height*k+'px';};const ro=new ResizeObserver(size);ro.observe(wrap);requestAnimationFrame(size);d.addEventListener('close',()=>ro.disconnect());
    // The normal close control refuses to discard an unsaved drawing without the user's choice.
    const close=d.querySelector('.ex-close'), askClose=()=>{if(!strokes.length||saved||confirm('Close without saving your latest sketch?'))d.close();};close.onclick=askClose;d.addEventListener('cancel',e=>{e.preventDefault();askClose();});
    function line(s,a,b){g.globalCompositeOperation=s.erase?'destination-out':'source-over';g.strokeStyle=s.color;g.fillStyle=s.color;g.lineCap='round';g.lineJoin='round';g.lineWidth=s.w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();if(a===b){g.beginPath();g.arc(a[0],a[1],s.w/2,0,Math.PI*2);g.fill();}g.globalCompositeOperation='source-over';}
    function render(){g.clearRect(0,0,c.width,c.height);for(const s of strokes){line(s,s.p[0],s.p[0]);for(let i=1;i<s.p.length;i++)line(s,s.p[i-1],s.p[i]);}undo.disabled=!strokes.length;finish.disabled=!strokes.some(s=>!s.erase)||saved;}
    const setColor=x=>{color=x;erase=false;eraser.classList.remove('ex-tool-active');eraser.setAttribute('aria-pressed','false');for(const b of palette.children)b.setAttribute('aria-pressed',String(b.dataset.color===x));};
    for(const x of COLORS){const b=btn(palette,'',()=>setColor(x));b.style.background=x;b.dataset.color=x;b.setAttribute('aria-label','Ink '+x);b.setAttribute('aria-pressed',String(x===color));}
    const eraser=btn(tools,'Eraser',()=>{erase=!erase;eraser.classList.toggle('ex-tool-active',erase);eraser.setAttribute('aria-pressed',String(erase));});eraser.setAttribute('aria-pressed','false');const width=el('label','','Size',tools), range=el('input','','',width);range.type='range';range.min=1;range.max=28;range.value=w;range.oninput=()=>w=+range.value;
    const opacity=el('label','','Ref',tools), op=el('input','','',opacity);op.type='range';op.min=0;op.max=80;op.value=38;op.setAttribute('aria-label','Reference opacity');op.oninput=()=>img.style.opacity=String(+op.value/100);
    const undo=btn(tools,'Undo',()=>{const last=strokes.pop();if(last)points-=last.p.length;active=null;saved=false;render();});
    function hasInk(){const p=g.getImageData(0,0,c.width,c.height).data;for(let i=3;i<p.length;i+=4)if(p[i])return true;return false;}
    const finish=btn(tools,'Save sketch',()=>{if(!strokes.some(s=>!s.erase)||saved)return;if(!hasInk()){say('The page is empty. Draw something first.');return;}const all=readBook();if(all.length>=MAX_ENTRIES){say('Sketchbook is full. Download your sketch below or remove a saved entry first.');return;}let image;try{image=exportImage();}catch{say('Could not export this drawing. Keep this window open and retry.');return;}if(!safeImage(image)){say('Sketch is too large for local storage. Download a PNG instead.');return;}const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);if(!writeBook([{id,image,date:Date.now(),title:sketchTitle(options.title)},...all])){say('Device storage is full. Download your sketch before closing.');return;}saved=true;finish.disabled=true;earn('sketch',id);say('Sketch saved in your private sketchbook.');try{options.onSaved?.({points:strokes.filter(s=>!s.erase).reduce((n,s)=>n+s.p.length,0),strokes:strokes.filter(s=>!s.erase).length});}catch(e){}},'primary');
    function exportImage(){const out=document.createElement('canvas');out.width=c.width;out.height=c.height;const gg=out.getContext('2d');gg.fillStyle='#fffdf8';gg.fillRect(0,0,out.width,out.height);gg.drawImage(c,0,0);return out.toDataURL('image/png');}
    btn(tools,'Download PNG',()=>{if(!strokes.length){say('Draw something first.');return;}try{const a=document.createElement('a');a.href=exportImage();a.download='artist-city-sketch.png';a.click();say('PNG prepared for download.');}catch{say('Export failed. Please retry.');}});
    const at=e=>{const r=c.getBoundingClientRect();return [Math.max(0,Math.min(c.width,(e.clientX-r.left)*c.width/r.width)),Math.max(0,Math.min(c.height,(e.clientY-r.top)*c.height/r.height))];};
    c.addEventListener('pointerdown',e=>{if(active||e.button>0||strokes.length>=600||points>=30000)return;e.preventDefault();c.setPointerCapture(e.pointerId);const p=at(e),s={erase,color,w:erase?Math.max(w*2,8):w,p:[p]};strokes.push(s);active={id:e.pointerId,s};points++;saved=false;line(s,p,p);undo.disabled=false;finish.disabled=!strokes.some(q=>!q.erase);});
    c.addEventListener('pointermove',e=>{if(!active||active.id!==e.pointerId||points>=30000)return;const s=active.s;for(const q of e.getCoalescedEvents?.()||[e]){if(points>=30000)break;const p=at(q),prev=s.p[s.p.length-1];if(Math.hypot(p[0]-prev[0],p[1]-prev[1])<.45)continue;s.p.push(p);points++;line(s,prev,p);}});
    const stop=e=>{if(active&&active.id===e.pointerId)active=null;};for(const n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,stop);render();
  }
  update();return { sound: { on: () => listen, wanted, set: setSound, ready: () => ears.size > 0, listen(f) { ears.add(f); } }, earn, open, draw, state:()=>stats(state) };
}
