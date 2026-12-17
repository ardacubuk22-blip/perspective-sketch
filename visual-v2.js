/* Visual V2 (Claude, reviewed production release): art-first home, focused lesson stage, 3D stage.
   Additive layer: nothing is deleted. Existing buttons and data-act handlers are reused. */
(function(){
  'use strict';
  var VERSION='v2.0-release';
  var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};

  /* Original illustrations, drawn in code. */
  var artPlay='<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="v2g1" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#2E4A3A"/><stop offset="1" stop-color="#0E1411"/></radialGradient><filter id="v2glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="200" height="150" fill="url(#v2g1)"/><g stroke="#7FE7FF" stroke-width="1" opacity=".55" filter="url(#v2glow)">'+
    [-140,-90,-50,-20,0,20,50,90,140].map(function(x){return '<line x1="100" y1="58" x2="'+(100+x*1.6)+'" y2="150"/>'}).join('')+
    [70,82,98,120,148].map(function(y){return '<line x1="0" y1="'+y+'" x2="200" y2="'+y+'" opacity=".5"/>'}).join('')+
    '</g><line x1="0" y1="58" x2="200" y2="58" stroke="#FFD34D" stroke-width="1.4" filter="url(#v2glow)"/><g filter="url(#v2glow)"><circle cx="100" cy="58" r="11" fill="none" stroke="#C5EE55" stroke-width="2.4"/><circle cx="100" cy="58" r="3.4" fill="#C5EE55"/></g><g fill="#F4F4F0" opacity=".9"><rect x="34" y="96" width="16" height="22" rx="2"/><rect x="150" y="90" width="14" height="28" rx="2"/></g></svg>';
  var art3d='<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="v2g2" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#3B3554"/><stop offset="1" stop-color="#121018"/></radialGradient></defs><rect width="200" height="150" fill="url(#v2g2)"/><ellipse cx="100" cy="122" rx="58" ry="9" fill="#000" opacity=".35"/><g stroke="#151318" stroke-width="2" stroke-linejoin="round"><path d="M100 36 L148 60 L100 84 L52 60Z" fill="#FFC84A"/><path d="M52 60 L100 84 L100 120 L52 96Z" fill="#E8962E"/><path d="M148 60 L100 84 L100 120 L148 96Z" fill="#C5EE55"/></g><g stroke="#FFFFFF" stroke-width="1" opacity=".5" stroke-dasharray="3 4" fill="none"><path d="M100 36 L100 12"/><path d="M148 60 L190 40"/><path d="M52 60 L10 40"/></g><path d="M162 104 a22 10 0 1 1 -10 -16" fill="none" stroke="#7FE7FF" stroke-width="2.4" stroke-linecap="round"/><path d="M147 84 l6 4 l-7 3" fill="none" stroke="#7FE7FF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function tile(o){
    var attrs=Object.keys(o.data).map(function(k){return ' data-'+k+'="'+esc(o.data[k])+'"'}).join('');
    var bg=o.img?'<img src="'+o.img+'" alt="" loading="lazy" decoding="async">':o.svg;
    return '<button class="v2-tile"'+attrs+'><span class="v2-tile-art">'+bg+'</span><span class="v2-tile-cap"><b>'+esc(o.title)+'</b><small>'+esc(o.sub)+'</small></span></button>';
  }

  // Resolve only known free lessons. Use the normal lesson-open action and access checks.
  function nextPlan(choice,lessons,library){
    var plans={rooms:['room',false,'Your first room'],streets:['street',true,'City street'],vehicles:['box2',false,'Vehicle foundation: a two-point box']};
    if(!Object.prototype.hasOwnProperty.call(plans,choice))return null;
    var p=plans[choice],list=p[1]?library:lessons;
    var i=Array.isArray(list)?list.findIndex(function(l){return l&&l.id===p[0]&&!l.pro;}):-1;
    return i<0?null:{i:i,act:p[1]?'lib':'open',title:p[2]};
  }
  function clearNext(){try{var u=new URL(location.href);u.searchParams.delete('next');history.replaceState(null,'',u.pathname+u.search+u.hash);}catch(_){}}
  /* Shown for this visit only: ?next= is removed from the address as soon as the card appears, so a reload,
     bookmark or shared link never repeats it. The card stays while the learner moves around until it is used. */
  var nextKept=null;
  var NEXT_WHY={rooms:'You chose rooms.',streets:'You chose streets.',vehicles:'Every vehicle starts as a box.'};
  function nextCard(app,wrap){
    try{
      var choice=new URLSearchParams(location.search).get('next'),p=null;
      if(choice){p=nextPlan(choice,PATH(),LIB);clearNext();if(p){p.why=NEXT_WHY[choice];nextKept=p;}}
      p=nextKept;if(!p)return;
      var b=document.createElement('button');b.type='button';b.className='v2-next';b.dataset.act=p.act;b.dataset.i=String(p.i);
      b.innerHTML='<small>YOUR NEXT LESSON</small><b>'+esc(p.title)+'</b><span>'+esc(p.why)+' Start drawing →</span>';
      b.addEventListener('click',function(){nextKept=null;},{once:true});wrap.prepend(b);
    }catch(_){}
  }

  function home(app){
    if(app.querySelector('.v2-home'))return;
    var head=app.querySelector('header.top');
    var wrap=document.createElement('section');wrap.className='v2-home';wrap.setAttribute('aria-label','Start');
    wrap.innerHTML=
      '<a class="v2-hero" href="preview/horizon/#learn" aria-label="My First Street lessons">'+
        '<span class="v2-hero-art"><img src="preview/horizon/istanbul.jpg" alt="" decoding="async"></span>'+
        '<span class="v2-hero-top"><span class="v2-chip">World 01</span><span class="v2-chip v2-chip-dim">5 lessons</span></span>'+
        '<span class="v2-hero-cap"><small>START DRAWING</small><b>My First Street</b></span>'+
        '<span class="v2-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>'+
      '</a>'+
      '<a class="v2-studio-preview" style="display:inline-flex;align-items:center;justify-self:start;min-height:44px;font:inherit;color:inherit;text-decoration:underline;text-underline-offset:3px" href="/studio/">Perspective Studio (Beta)</a>'+
      '<div class="v2-grid">'+
        tile({title:'Draw along',sub:'Step by step',img:'free/img/kitchen-sketch.jpg',data:{act:'tab',tab:'draw'}})+
        tile({title:'Find the point',sub:'Game',svg:artPlay,data:{act:'vpstart'}})+
        tile({title:'Photo Guide',sub:'Your own photo',img:'free/img/kitchen-boxes.jpg',data:{act:'psphotostart'}})+
        tile({title:'3D Sketch',sub:'Build and spin',svg:art3d,data:{act:'s3open'}})+
      '</div>';
    nextCard(app,wrap);
    if(head&&head.nextSibling)app.insertBefore(wrap,head.nextSibling);else app.prepend(wrap);
  }

  function lesson(app){
    var art=app.querySelector('.fd-art');if(art)art.classList.add('v2-paper');
  }

  /* 3D: start bigger and slowly turning so the model fills the stage. */
  function patch3d(){
    if(typeof window.v3open!=='function'||window.v3open.__v2)return;
    var orig=window.v3open;
    var wrapped=function(id,opt){
      var r=orig.apply(this,arguments);
      if(typeof isKid==='function'&&isKid())return r;
      /* v3 is a top-level `let` in index.html: shared global scope, not a window property. */
      try{ if(typeof v3!=='undefined'&&v3){ v3.zoom=1.25; if(typeof v3draw==='function')v3draw(); }
           var o=document.getElementById('v3'); if(o){ o.classList.add('v2-stage'); var hint=o.querySelector('.v3-hint'); if(hint)hint.textContent='Drag to spin · tap a side to paint'; } }catch(_){}
      return r;
    };
    wrapped.__v2=true;window.v3open=wrapped;
  }

  function streetHome(app){
    const old=app.querySelector('.cu-world,.legacy-lessons');
    if(!old||app.querySelector('#street-home')||new URLSearchParams(location.search).has('universe'))return;
    const base='./preview/horizon/';
    const doors=base+'?from=home';
    const steps=['horizon','road','volume','windows-doors','first-house'];
    const names=['The Horizon','The Road','The First Volume','Windows & Doors','My First House'];
    const rewards=['Find eye level','Draw the pavement','Build a house frame','Add the details','Finish the roof'];
    let kids=false;
    try{kids=sessionStorage.getItem('ps.horizon.kids')==='1'||['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode)}catch{}
    const read=k=>{try{return JSON.parse(localStorage.getItem('ps.preview.'+(kids?'kd':'op')+'.'+k))||{}}catch{return {}}};
    const records=steps.map(read),count=records.filter(r=>r.done===true).length;
    const unfinished=records.findIndex(r=>r.done!==true);
    let last=-1;
    try{last=steps.indexOf(localStorage.getItem('ps.preview.'+(kids?'kd':'op')+'.last'))}catch{}
    const draft=read('horizon.draft.v1').phase;
    const next=last>=0&&records[last].done!==true&&(last?records[last].n:draft)?last:unfinished;
    const link=i=>base+(i?'chapter.html#'+steps[i]:'');
    const started=next>=0&&(next?records[next].n:draft);
    const spaces=[["depth-steps", "Equal steps into depth", 4, "Space the poles along your road with one diagonal."],
      ["room", "Your first room", 5, "Build the walls and place a window."],
      ["street", "City street", 0, "Draw a street with receding shopfronts."],
      ["stairs", "Stairs in one-point", 11, "Use equal rises to build garden stairs."],
      ["bedroom", "Cozy bedroom", 0, "Measure a bed against the back wall."],
      ["bookshelf", "Bookshelf with books", 0, "Divide a cabinet into three shelves."],
      ["window-rhythm", "Window rhythm", 13, "Space a row of windows in depth."]].map(([key,name,level,goal],i)=>({
      done:read(key).completed===true,resume:read(key+'.draft').i>0,title:'2.'+(i+1)+' · '+name,goal,
      href:level?'play/level-'+level+'/?from=street':base+'spaces.html?lesson='+key}));
    const total2=spaces.filter(s=>s.done).length;
    let premium=false;
    try{const state=JSON.parse(localStorage.getItem('ps-proto-v1'));premium=!!state?.pro||Date.now()<state?.trialEnd}catch{}
    const third=[["box","Box in two-point",0,"Draw one corner and follow two vanishing points."],
 ["atelier","The Corner Atelier",2,"Turn your box into a corner café."],
 ["kiosk","The Corner Kiosk",14,"Build a kiosk from two sets of receding edges."],
 ["house","A simple house",0,"Find a wall’s centre and raise a roof.",true],
 ["gables","Gable Lane",8,"Study sloping roof edges and their elevated vanishing point."],
 ["cafe","Corner café",0,"Add a projecting awning to your shopfront.",true]].map(([key,name,level,goal,paid],i)=>({locked:paid&&!premium,
      done:read(key).completed===true,resume:read(key+'.draft').i>0,title:'3.'+(i+1)+' · '+name,goal,
      href:level?'play/level-'+level+'/?from=street':base+'spaces.html?lesson='+key}));
    const chapter3=next<0&&total2===7;
    const group=chapter3?third.filter(s=>!s.locked):spaces;
    const more=next<0&&(group.find(s=>s.resume)||group.find(s=>!s.done));
    const target=more?more.href:next<0?doors+'#city':link(next);
    const action=more?(more.resume?'Resume · ':'Start · ')+more.title:next<0?'View my street':(started?'Resume':count?'Next':'Start')+' · '+names[next];
    const position=chapter3?(more?'Chapter 3 · '+more.title.slice(0,3):'Chapter 3 · '+group.length+' / '+group.length):more?'Chapter 2 · '+total2+' / 7':next<0?'Chapters 1 and 2 complete':'Lesson '+(next+1)+' of 5';
    const outcome=more?more.goal:next<0?'Visit your house and collect your free sketches in your gallery.':'Draw your first house. Watch your street grow with each lesson.';
    const h=document.createElement('section');
    h.id='street-home';
    h.innerHTML=`<style>
    #street-home{background:#faf7ee;color:#193f39;min-height:100svh;font:16px/1.45 system-ui;text-align:left;padding:0 5vw 36px}
    #street-home *{box-sizing:border-box}
    #street-home>div{max-width:980px;margin:auto}
    #street-home a,#street-home button{color:inherit;text-decoration:none;min-height:44px;display:flex;align-items:center;justify-content:center;font:600 14px system-ui;background:none;border:0;padding:0;cursor:pointer}
    #street-home header,#street-home nav,#street-home footer,.ps-line{display:flex;align-items:center;justify-content:space-between;gap:8px}
    #street-home header{padding:10px 0;font:bold clamp(18px,4vw,25px) Georgia}
    #street-home nav{border-block:1px solid #dad9c9;margin-bottom:18px}
    #street-home nav a{flex:1;min-height:48px}
    #street-home nav a:first-child{box-shadow:inset 0 -3px #156259}
    #street-home a:hover,#street-home button:hover{text-decoration:underline}
    #street-home article{padding:clamp(20px,4vw,46px);background:linear-gradient(0deg,#062b29f5,transparent 95%),url(preview/horizon/istanbul.jpg) center 57%/cover #18463f;border-radius:21px;color:white;min-height:clamp(280px,42svh,435px);display:flex;flex-direction:column;justify-content:end;align-items:start}
    #street-home h1{color:white;letter-spacing:-.04em;font:normal clamp(34px,7vw,72px)/1 Georgia;margin:8px 0 18px;text-align:left}
    #street-home small{font:700 11px system-ui;letter-spacing:.12em}
    #street-home article a{padding:13px 20px;background:#ffdda2;color:#153932;border-radius:28px;min-height:48px}
    #street-home .ps-line{margin:24px 0 10px;font:24px Georgia}
    #street-home .ps-line span{font:600 13px system-ui}
    #street-home .ps-row{display:grid;grid-template-columns:44px 1fr 24px;padding:10px 8px;gap:10px;border-bottom:1px solid #e4e1d5;min-height:68px}
    #street-home .ps-row i{font:700 14px system-ui;background:#f2e4ce;color:#78462f;border-radius:50%;display:grid;place-items:center;height:42px}
    #street-home .ps-row em{display:block;font:13px system-ui;color:#51655e;margin-top:3px}
    #street-home .ps-row.current{background:#e0ede5;border-radius:14px}
    #street-home footer{flex-wrap:wrap;margin-top:14px}
    @media(min-width:850px){#street-home main{display:grid;grid-template-columns:1.2fr 1fr;gap:35px}#street-home .ps-line{margin-top:5px}#street-home h1{font-size:56px}}
    #app:has(>#street-home) .ps-world-entry{display:none!important}
    body[data-screen="learn"]:has(#street-home) #tabs{display:none!important}
    #street-home nav a{flex-direction:column;gap:2px;min-height:58px}
    #street-home nav a::after{content:attr(data-purpose);font:12px system-ui;color:#52665e}
    #street-home article p{font:15px/1.35 system-ui;margin:0 0 16px;color:white;text-shadow:0 1px 4px #123}
    #street-home article h1{margin-bottom:7px}
    #street-home dialog{border:0;border-radius:18px;padding:20px;background:#fcfaf1;color:#193f39;width:min(420px,93vw)}
    #street-home dialog::backdrop{background:#0b2b2acd}
    #street-home dialog a{justify-content:flex-start;border-top:1px solid #dbdbcd;padding:12px 0}
    #street-home dialog h2{font:27px Georgia;margin:8px 0}
    #street-home dialog p{margin:12px 0}
    #street-home dialog button:first-child{float:right}
    #street-home dialog progress{width:100%;accent-color:#1b6357}
    #street-home .ps-row.current i{background:#136254;color:white}
    </style><div><header>Perspective Sketch<button id="my-path" aria-haspopup="dialog">My progress</button></header>
    <dialog aria-labelledby="my-path-title"><button type="button">Close</button><h2 id="my-path-title">My first street</h2>
    <p>${count} of 5 complete · ${kids?'Kids':'Adult'}</p><progress value="${count}" max="5" aria-label="Chapter progress"></progress>
    ${next<0?'<p>One-point spaces · '+total2+' of 7 complete</p><progress value="'+total2+'" max="7" aria-label="Chapter 2"></progress>':''}
     ${chapter3?'<p>Two-point perspective · '+group.filter(s=>s.done).length+' of '+group.length+' available lessons complete</p>':''}
    <p id="artist-name"></p><p>Each lesson adds to your street. Show your free sketches in a private exhibition on this device.</p>
    <a href="${target}">${action} →</a>
    ${next<0&&!more?'':'<a href="'+doors+'#city">See my street →</a>'}
    <a href="${base}?from=home#gallery">My gallery &amp; exhibition →</a>
    ${kids?'':'<a href="./community/">Artist Network · Follow artists →</a>'}
    ${kids?'':'<button data-act="cu-route" data-route="profile">Profile &amp; settings →</button>'}
    </dialog>
    <nav aria-label="Explore Perspective Sketch">${['Learn','Studio','Library','City'].map((n,i)=>'<a data-purpose="'+['Lessons','Draw','PDFs','My street'][i]+'" href="'+doors+'#'+n.toLowerCase()+'">'+n+'</a>').join('')}</nav>
    <main><article><small>${chapter3?'TWO-POINT':'ONE-POINT'} &nbsp; / &nbsp; ${position.toUpperCase()}</small><h1>${chapter3?'Two-point perspective':more?'One-point spaces':'My first street'}</h1><p>${outcome}</p>
    <a href="${target}">${action} →</a></article>
    <section><div class="ps-line">Chapter 1<span>${count} of 5 complete</span></div>
    ${names.map((name,i)=>'<a class="ps-row '+(i===next?'current':'')+'" href="'+link(i)+'"><i>'+(records[i].done===true?'✓':'1.'+(i+1))+'</i><span>'+name+'<em>'+(i===next?(started?'Resume · ':'Next · '):'')+rewards[i]+'</em></span>→</a>').join('')}</section></main>
    <footer><a href="${doors}#gallery">My gallery &amp; exhibition →</a>${kids?'':'<a href="./community/">Artist Network →</a>'}<a href="?universe=1">Creative Universe ↗</a></footer></div>`;
    h.querySelector('.ps-row.current')?.setAttribute('aria-current','step');
    const panel=h.querySelector('dialog');
    if(!kids)try{h.querySelector('#artist-name').textContent=(localStorage.getItem('ps.preview.op.artist')||'').slice(0,40)}catch{}
    h.querySelector('#my-path').onclick=()=>panel.showModal();
    panel.querySelector('button').onclick=()=>panel.close();
    panel.addEventListener('click',e=>{if(e.target.closest('a,[data-route]'))panel.close()});
    old.before(h);
    // Restore the current chapter state on a back/forward cache visit.
    window.addEventListener('pageshow',function refresh(event){
      if(!event.persisted)return;
      window.removeEventListener('pageshow',refresh);
      if(h.isConnected){h.remove();streetHome(app)}
    });
    old.style.setProperty('display','none','important');
  }

  // Hand off only a learner-selected free sketch. Guided templates are never imported.
  function prepareExhibition(app){
    const editor=app.querySelector('#ag-shell'),portfolio=app.querySelector('.pf-panel');
    if(!editor||!portfolio||isKid()||S.mode!=='adult')return;
    const heading=portfolio.querySelector('h2');
    if(heading)heading.textContent='Original artwork';
    const intro=portfolio.querySelector('p');
    if(intro)intro.textContent='Add an original sketch or photo, then select the works to include in your exhibition.';
    const top=portfolio.querySelector('small');
    if(top)top.textContent='PRIVATE COLLECTION';
    const pick=document.createElement('details');
    pick.className='pf-form';
    pick.innerHTML='<summary>Add my street sketch</summary><p>Choose a free drawing to copy into this private collection.</p><select aria-label="Free drawing"></select><canvas width="1040" height="780" style="display:block;width:100%;max-width:340px;margin:10px auto"></canvas><label><input type="checkbox"> This drawing is my own work.</label><button class="btn primary wide" disabled>Add to collection</button><p role="status"></p>';
    const select=pick.querySelector('select'),paper=pick.querySelector('canvas'),check=pick.querySelector('input'),add=pick.querySelector('button'),status=pick.querySelector('[role=status]');
    const works=[];
    let alias='';
    try{
      if(sessionStorage.getItem('ps.horizon.kids')==='1')return;
      alias=(localStorage.getItem('ps.preview.op.artist')||'').slice(0,40);
      for(const [slug,label] of [['road','The Road'],['volume','The First Volume'],['windows-doors','Windows & Doors'],['first-house','My First House']]){
        let item;
        try{item=JSON.parse(localStorage.getItem('ps.preview.op.'+slug))}catch{continue}
        if(!item?.done||!Array.isArray(item.art))continue;
        const lines=item.art.filter(line=>Array.isArray(line)&&line.length>1&&line.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)));
        if(!lines.some(s=>s.some(p=>Math.hypot(p[0]-s[0][0],p[1]-s[0][1])>1)))continue;
        works.push({slug,label,lines});
        select.add(new Option(label,slug));
      }
    }catch{return}
    if(alias){
      const observer=new MutationObserver(()=>{
        const name=editor.querySelector('#ag-name');
        if(name&&!name.value)name.value=alias;
        if(name)observer.disconnect()
      });
      observer.observe(editor.querySelector('#ag-content'),{childList:true});
    }
    if(!works.length)return;
    portfolio.querySelector('#pf-form').before(pick);
    pick.open=true;
    select.onchange=()=>{
      check.checked=false;add.disabled=true;status.textContent='';
      const g=paper.getContext('2d');g.setTransform(2,0,0,2,0,0);
      g.fillStyle='#fbf5e7';g.fillRect(0,0,520,390);g.strokeStyle='#314d48';g.lineWidth=1.8;g.lineCap='round';g.lineJoin='round';
      for(const line of works[select.selectedIndex].lines){g.beginPath();for(const pt of line)g.lineTo(...pt);g.stroke()}
    };
    check.onchange=()=>add.disabled=!check.checked;
    select.onchange();
    add.onclick=async()=>{
      if(!check.checked||add.disabled||isKid()||S.mode!=='adult')return;
      add.disabled=select.disabled=check.disabled=true;
      try{
        const chosen=works[select.selectedIndex];
        const id='adult-art-study-'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([chosen.slug,chosen.lines])))),v=>v.toString(16).padStart(2,'0')).join('');
        const all=await pfList();
        if(all.some(r=>r.id===id)){status.textContent='Already saved. Choose Design my exhibition below.';return}
        if(all.filter(r=>r.scope==='adult'&&r.kind==='art').length>=PF_MAX){status.textContent='Collection full. Your original sketch is safe.';return}
        const blob=await new Promise(resolve=>paper.toBlob(resolve,'image/png'));
        if(!blob||!pick.isConnected||isKid()||S.mode!=='adult'||sessionStorage.getItem('ps.horizon.kids')==='1')return;
        await pfTxn('readwrite',store=>store.add({id,scope:'adult',kind:'art',created:Date.now(),title:chosen.label,medium:'Graphite',year:'',price:null,currency:'USD',blob,w:1040,h:780}));
        status.textContent='Saved privately. Choose Design my exhibition below.';
        if(pick.isConnected)await pfMount();
      }catch{status.textContent='Could not add this copy. Your drawing is still in My street.'}
      finally{select.disabled=check.disabled=false;check.checked=false}
    };
  }

  function apply(name,kid,app){
    document.body.classList.toggle('v2',!kid);
    if(kid){clearNext();nextKept=null;return;}
    if(!app)return;
    if(['learn','profile','draw','games','world','psprojects','pwgallery'].includes(name)){
      const nav=document.createElement('div');
      nav.innerHTML=`<style>
      #app #cr58-panel .cr58-grid{display:none}
      #app #cr58-panel:has(.cr58-status:not(#cr58-message)):not(:has(form)){display:none}
      #app .study-links{display:flex;align-items:center;gap:8px;background:#f6f5e9;color:#164d45;padding:4px 10px;border-radius:14px;justify-content:space-between}
      #app .study-links a{display:grid;place-items:center;color:inherit;text-decoration:none;font:600 clamp(11px,3.4vw,14px) system-ui;min-height:44px}
      #app .study-links a:first-child{font-weight:800}
      </style><div class="study-links" role="navigation" aria-label="My first street"><a href="./">← Home</a><a href="./preview/horizon/#learn">Learn</a><a href="./preview/horizon/#studio">Studio</a><a href="./preview/horizon/#library">Library</a><a href="./preview/horizon/#city">City</a></div>`;
      if(['profile','pwgallery'].includes(name)&&!['legacy-home','classic','universe'].some(k=>new URLSearchParams(location.search).has(k))){
        const menu=document.getElementById('tabs');
        if(menu)menu.hidden=true;
        nav.querySelector('style').textContent+='body[data-screen="profile"] #tabs,body[data-screen="pwgallery"] #tabs{display:none!important}';
      }
      if(name==='pwgallery'){
        prepareExhibition(app);
        const origin=document.createElement('a');
        origin.href='./preview/horizon/?from=home#gallery';
        origin.textContent='← My street collection';
        origin.style.cssText='display:inline-flex;align-items:center;min-height:44px;color:#164d45;font-weight:700';
        nav.append(origin);
        const gallery=document.createElement('a');
        gallery.href='./world/?view=city#gallery';gallery.textContent='City Gallery →';
        gallery.style.cssText=origin.style.cssText+';margin-left:16px';
        nav.append(gallery);
        const kicker=app.querySelector('.ag-kicker');
        if(kicker)kicker.textContent='PRIVATE EXHIBITION';
      }
      if(name==='profile'){
        const stats=app.querySelector('.grid4');
        if(stats)stats.insertAdjacentHTML('beforebegin','<h3>Classic lessons &amp; challenges</h3>');
        const completed=app.querySelector('.pbars')?.previousElementSibling;
        if(completed)completed.textContent='Classic progress';
      }
      app.prepend(nav);
    }
    if(name==='universe'){
      streetHome(app);
      if(new URLSearchParams(location.search).get('artist')==='gallery' && !kid &&
         app.querySelector('#street-home [data-route=profile]') && S.mode==='adult'){
        history.replaceState(null,'',location.pathname);
        Promise.resolve().then(()=>{if(app.querySelector('#street-home'))cuRoute('gallery')});
      }
      var entry=app.querySelector('a.cu-play'), title=entry&&entry.querySelector('.cu-play-txt');
      if(title){entry.href='./preview/horizon/#learn';title.textContent='My First Street · 5 lessons';}
    }
    if(name==='profile'||name==='pwgallery'||name==='learn'||name==='universe'){
      Promise.resolve().then(()=>{
        if(document.body.dataset.screen!==name)return;
        if(name==='pwgallery'){
          const audio=app.querySelector('#ws-bar');
          if(audio)app.append(audio)
        }
        const choices=app.querySelector('[aria-label="Optional analytics"]');
        if(choices&&app.querySelector('#street-home,.study-links'))app.append(choices);
      });
    }
    patch3d();
    if(name==='learn'){
      const params=new URLSearchParams(location.search);
      if(!['legacy-home','classic','universe','next','pilot'].some(k=>params.has(k))){
        const legacy=document.createElement('div');
        legacy.className='legacy-lessons';
        while(app.firstChild)legacy.append(app.firstChild);
        app.append(legacy);
        streetHome(app);
        const tabs=document.getElementById('tabs');
        if(tabs)tabs.hidden=true;
      }else home(app);
    }
    if(name==='foundation')lesson(app);
  }

  window.PSV2={apply:apply,version:VERSION};
})();
