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
      '<a class="v2-hero" href="learn/horizon/" aria-label="My First Street lessons">'+
        '<span class="v2-hero-art"><img src="learn/horizon/istanbul.jpg" alt="" decoding="async"></span>'+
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

  // The home screen is an entry to four product areas, not a second lesson catalogue.
  // Keep the existing lesson routes and progress keys. No progress is modified here.
  function streetHome(app){
    const old=app.querySelector('.cu-world,.legacy-lessons');
    if(!old||app.querySelector('#street-home')||new URLSearchParams(location.search).has('universe'))return;
    const base='./learn/horizon/';
    try{ if(!navigator.webdriver&&!localStorage.getItem('ps.welcome.v1')&&!Object.keys(localStorage).some(k=>k.indexOf('ps.preview.')===0)&&!new URLSearchParams(location.search).has('nowelcome')){ location.replace('./welcome/'); return; } }catch{}
    let kids=false,premium=false;
    try{
      const state=JSON.parse(localStorage.getItem('ps-proto-v1'))||{};
      kids=sessionStorage.getItem('ps.horizon.kids')==='1'||['kid','kids'].includes(state.mode);
      premium=!!state.pro||Date.now()<state.trialEnd;
    }catch{}
    const prefix='ps.preview.'+(kids?'kd':'op')+'.';
    const read=k=>{try{return JSON.parse(localStorage.getItem(prefix+k))||{}}catch{return {}}};
    const chapters=[
      {name:'My first street',topic:'One-point foundations',lessons:[
        ['horizon','The Horizon','Find eye level',0],
        ['road','The Road','Draw the pavement',0],
        ['volume','The First Volume','Build a house frame',0],
        ['windows-doors','Windows & Doors','Add the details',0],
        ['first-house','My First House','Finish the roof',0]]},
      {name:'One-point spaces',topic:'One-point perspective',lessons:[
        ['depth-steps','Equal steps into depth','Space poles along your road',4],
        ['room','Your first room','Build the walls and place a window',5],
        ['street','City street','Draw receding shopfronts',0],
        ['stairs','Stairs in one-point','Build garden stairs',11],
        ['bedroom','Cozy bedroom','Measure a bed against the back wall',0],
        ['bookshelf','Bookshelf with books','Divide a cabinet into three shelves',0],
        ['window-rhythm','Window rhythm','Space windows in depth',13]]},
      {name:'Two-point perspective',topic:'Two-point perspective',lessons:[
        ['box','Box in two-point','Follow two vanishing points',0],
        ['atelier','The Corner Atelier','Draw a corner café',2],
        ['kiosk','The Corner Kiosk','Build a kiosk',14],
        ['house','A simple house','Find the centre and raise a roof',0,true],
        ['gables','Gable Lane','Study sloping roof edges',8],
        ['cafe','Corner café','Add an awning to your shopfront',0,true]]}
    ];
    let last='';try{last=localStorage.getItem(prefix+'last')||''}catch{}
    chapters.forEach((chapter,c)=>{
      chapter.lessons=chapter.lessons.map(([key,name,goal,level,paid],i)=>{
        const record=read(key),done=c===0?record.done===true:record.completed===true;
        const started=!done&&(c===0?(i===0?read('horizon.draft.v1').phase>0:record.n>0):read(key+'.draft').i>0);
        const href=c===0?(i===0?base:base+'chapter.html#'+key):
          level?'./play/level-'+level+'/?from=street':base+'spaces.html?lesson='+key;
        return {key,name,goal,href,done,started,locked:!!paid&&!premium,number:(c+1)+'.'+(i+1)};
      });
      chapter.available=chapter.lessons.filter(l=>!l.locked);
      chapter.count=chapter.available.filter(l=>l.done).length;
    });
    const activeChapter=chapters.find(c=>c.count<c.available.length)||chapters[2];
    const current=activeChapter.available.find(l=>l.key===last&&l.started)||
      activeChapter.available.find(l=>l.started)||activeChapter.available.find(l=>!l.done);
    const chapterNo=chapters.indexOf(activeChapter)+1;
    const target=current?current.href:'./city/';
    const action=current?(current.started?'Resume · ':'Start · ')+current.number:'Walk in the City';
    const totalDone=chapters.reduce((n,c)=>n+c.count,0);
    const totalAvailable=chapters.reduce((n,c)=>n+c.available.length,0);
    const h=document.createElement('section');h.id='street-home';h.dataset.chapter=String(chapterNo);
    if(current)h.dataset.current=current.key;

    h.innerHTML=`<style>
      #street-home{--ink:#153c35;--paper:#f7f3e9;--line:#d9d4c4;--green:#164e43;--gold:#f2cf8b;background:var(--paper);color:var(--ink);min-height:100svh;padding:0 clamp(14px,4vw,42px) 28px;font:15px/1.45 system-ui;text-align:left}
      #street-home *{box-sizing:border-box}
      #street-home>div{max-width:1120px;margin:auto}
      #street-home a,#street-home button{color:inherit;text-decoration:none;min-height:44px;font:600 14px system-ui;cursor:pointer}
      #street-home a:focus-visible,#street-home button:focus-visible,#street-home summary:focus-visible{outline:3px solid #aa642c;outline-offset:4px}
      #street-home header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0 16px}
      #street-home .ps-brand{font:bold clamp(18px,3vw,28px)/1.15 Georgia,'Times New Roman',serif;color:var(--ink);letter-spacing:-.03em}
      #street-home #my-path{display:flex;gap:7px;align-items:center;border:1px solid var(--line);background:transparent;border-radius:22px;padding:6px 13px;white-space:nowrap}
      #street-home #my-path b{color:#17604d;font-size:13px}
      #street-home main{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);grid-template-areas:'lesson course';gap:16px}
      #street-home article{grid-area:lesson;min-height:clamp(350px,45svh,440px);border-radius:22px;overflow:hidden;position:relative;background:linear-gradient(0deg,#092d29f5 2%,#092d299e 51%,#092d291f 100%),url(learn/horizon/istanbul.jpg) center/cover #16463f;padding:clamp(20px,3.6vw,42px);color:white;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;isolation:isolate}
      #street-home article h1{font:normal clamp(35px,5.5vw,60px)/1.03 Georgia,'Times New Roman',serif;color:white;letter-spacing:-.045em;margin:8px 0 10px;text-align:left;text-wrap:balance}
      #street-home .ps-chapter{font:600 13px/1.35 system-ui;color:#ffedcb;letter-spacing:.02em}
      #street-home article p{color:#fff9ed;font-size:15px;margin:0 0 20px;max-width:44ch}
      #street-home article a{display:inline-flex;align-items:center;justify-content:center;gap:18px;background:var(--gold);color:#153c35;border:1px solid transparent;border-radius:14px;padding:12px 22px;min-height:52px;font-size:15px;font-weight:800}
      #street-home article a:hover{background:#ffe6b4}
      #street-home .ps-city{grid-area:city;background:#fffaf0;border:1px solid var(--line);border-radius:22px;overflow:hidden;padding:15px;display:flex;flex-direction:column;gap:12px;min-width:0}
      #street-home .ps-city-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
      #street-home h2{font:normal 24px/1.1 Georgia,'Times New Roman',serif;color:var(--ink);margin:0}
      #street-home .ps-city-head span{font-size:12px;color:#5d685b}
      #street-home .ps-city-view{background:#e3e4cf;border-radius:13px;overflow:hidden;position:relative;aspect-ratio:2/1}
      #street-home .ps-city-view canvas{display:block;width:100%;height:100%;object-fit:cover}
      #street-home .ps-street-unavailable{display:grid;place-items:center;position:absolute;inset:0;font-size:13px;color:#3f5548;padding:12px;text-align:center}
      #street-home .ps-city-view canvas[data-ready="true"]+.ps-street-unavailable{display:none}
      #street-home .ps-lesson-count{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px}
      #street-home .ps-lesson-count b{font-size:14px}
      #street-home .ps-segments{display:flex;gap:5px;align-items:center}
      #street-home .ps-segments i{height:7px;flex:1;border-radius:8px;background:#e3ddd0}
      #street-home .ps-segments i.done{background:#17604d}
      #street-home .ps-segments i.current{background:#dca951}
      #street-home .ps-city p{font-size:13px;color:#526055;margin:0}
      #street-home nav{grid-area:doors;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;border:0;margin:0;padding:0}
      #street-home nav a{position:relative;background:#fffaf0;border:1px solid var(--line);border-radius:16px;min-width:0;min-height:100px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:15px 16px;gap:5px;color:var(--ink);font-weight:800;font-size:17px;line-height:1.2}
      #street-home nav a:hover{background:#e9eee0;border-color:#9aaa91}
      #street-home nav a:first-child{background:#e6eee2;border-color:#a8baa3}
      #street-home nav a::after{content:attr(data-purpose);font:500 12px/1.35 system-ui;color:#506458}
      #street-home nav a::before{content:attr(data-symbol);display:grid;place-items:center;font:normal 22px/1 Georgia;width:33px;height:29px;color:#17604d}
      #street-home dialog{border:1px solid var(--line);border-radius:18px;padding:20px;background:#fffaf0;color:var(--ink);width:min(430px,calc(100vw - 28px));max-height:88dvh;overflow:auto}
      #street-home dialog::backdrop{background:#092d29c0}
      #street-home dialog h2{margin:8px 0 18px}
      #street-home dialog p{margin:12px 0 5px}
      #street-home dialog a,#street-home dialog button{display:flex;align-items:center;justify-content:flex-start;border:0;border-bottom:1px solid var(--line);background:transparent;padding:10px 0}
      #street-home dialog button:first-child{float:right}
      #street-home dialog progress{width:100%;accent-color:#17604d}
      #street-home .ps-draw{grid-area:doors;display:flex;flex-direction:column;gap:10px}
      #street-home .ps-draw-head{display:flex;justify-content:space-between;align-items:baseline}
      #street-home .ps-draw-head span{font-size:12px;color:#5d685b}
      #street-home .ps-draw-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      #street-home .ps-draw-row a{background:#fffaf0;border:1px solid var(--line);border-radius:16px;padding:14px 16px;min-height:84px;display:flex;flex-direction:column;justify-content:center;gap:4px}
      #street-home .ps-draw-row a:hover{background:#e9eee0;border-color:#9aaa91}
      #street-home .ps-draw-row b{font:700 16px system-ui}#street-home .ps-draw-row small{font:500 12px/1.35 system-ui;color:#506458}
      #street-home .ps-mine{align-self:flex-start;color:#17604d;display:flex;align-items:center}
      #street-home{padding-bottom:92px}
      #app:has(>#street-home) .ps-world-entry{display:none!important}
      body[data-screen="learn"]:has(#street-home) #tabs{display:none!important}
      @media(max-width:850px){
        #street-home header{padding:8px 0 12px}
        #street-home main{grid-template-columns:minmax(0,1fr);grid-template-areas:'lesson' 'doors' 'city';gap:12px}
        #street-home article{min-height:clamp(238px,36svh,360px);padding:21px;border-radius:18px}
        #street-home article h1{font-size:clamp(33px,8.8vw,46px)}
        #street-home article p{font-size:14px;margin-bottom:14px}
        #street-home article a{min-height:48px}
        #street-home nav{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        #street-home nav a{min-height:74px;gap:4px;padding:11px 10px 11px 47px;font-size:16px;border-radius:13px}
        #street-home nav a::before{position:absolute;left:10px;top:calc(50% - 15px);width:28px}
        #street-home nav a::after{font-size:11px}
        #street-home .ps-city{border-radius:18px}
      }
      html:has(#street-home),body:has(#street-home){background:#f7f3e9!important}
      #street-home .ps-course{grid-area:course;min-width:0}
      #street-home .ps-course h2{margin:4px 0 12px}
      #street-home .ps-course details{background:#fffaf0;border:1px solid var(--line);border-radius:18px;margin:0 0 10px;overflow:hidden}
      #street-home .ps-course summary{display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 14px;cursor:pointer;list-style:none}
      #street-home .ps-course summary::-webkit-details-marker{display:none}
      #street-home .ps-course i{flex:0 0 36px;height:36px;display:grid;place-items:center;border-radius:50%;background:#e8ebdf;font:700 13px system-ui;color:var(--green)}
      #street-home .ps-course span{flex:1;min-width:0}#street-home .ps-course b{display:block;font:600 16px/1.25 system-ui}
      #street-home .ps-course small{display:block;font:400 13px/1.35 system-ui;color:#5d685b;margin-top:2px}
      #street-home .ps-course em{font:600 13px system-ui;color:#4b6559;white-space:nowrap}
      #street-home .ps-course ol{list-style:none;margin:0;padding:0 8px 8px}
      #street-home .ps-course li a,#street-home .ps-course li .later{display:flex;align-items:center;gap:12px;min-height:56px;padding:7px;border-radius:12px;border-top:1px solid #efe9da}
      #street-home .ps-course li a:hover,#street-home .ps-course a[aria-current]{background:#e6eee2}
      #street-home .ps-course li b{font-size:15px}#street-home .ps-course .done i{background:var(--green);color:#fff}#street-home .ps-course .later{opacity:.55}
      @media(max-width:760px){#street-home main{grid-template-columns:minmax(0,1fr)!important;grid-template-areas:'lesson' 'course'!important}}
      @media(max-width:355px){#street-home{padding-inline:10px}#street-home .ps-brand{font-size:17px}#street-home #my-path{padding:5px 9px}#street-home nav a{padding-left:40px}#street-home nav a::before{left:5px}}
    </style><div>
      <header><span class="ps-brand">Perspective Sketch</span><button id="my-path" aria-label="My progress" aria-haspopup="dialog">Progress <b>${totalDone}/${totalAvailable}</b></button></header>
      <main>
        <article>
          <span class="ps-chapter">Chapter ${chapterNo} · ${activeChapter.topic}${current?' · '+current.number:''}</span>
          <h1>${current?current.name:'Your course is complete'}</h1>
          <p>${current?current.goal+'.':'Review any lesson below, or visit the City.'}</p>
          <a href="${target}" aria-label="${current?action+' · '+current.name:action}">${action} <span aria-hidden="true">→</span></a>
        </article>
        <section class="ps-course" aria-labelledby="ps-course-title"><h2 id="ps-course-title">Your course</h2>${chapters.map((c,ci)=>{
          const open=ci===0||chapters.slice(0,ci).every(p=>p.count>=p.available.length);
          return '<details'+(c===activeChapter?' open':'')+'><summary><i>'+(ci+1)+'</i><span><b>'+c.name+'</b><small>'+(open?c.topic:'Opens after chapter '+ci)+'</small></span><em>'+(open?c.count+' / '+c.available.length:'')+'</em></summary><ol>'+c.lessons.map(l=>{
            const body='<i>'+(l.done?'✓':l.number)+'</i><span><b>'+l.name+'</b><small>'+l.goal+'</small></span><em>'+(l.locked?'Pro':!open?'':l.done?'Review':l.started?'Resume':'')+'</em>';
            return '<li>'+(open&&!l.locked?'<a href="'+l.href+'"'+(l===current?' aria-current="step"':'')+(l.done?' class="done"':'')+'>'+body+'</a>':'<span class="later">'+body+'</span>')+'</li>'}).join('')+'</ol></details>'}).join('')}
          ${kids?'':'<details class="ps-more"><summary><span><b>More practice</b><small>Extra lessons and levels</small></span></summary><ol><li><a href="./play/"><span><b>20 practice levels</b><small>Short drawing games</small></span></a></li><li><a href="./?legacy-home=1"><span><b>First guided lessons</b><small>19 step-by-step drawings</small></span></a></li></ol></details>'}
        </section>
      </main>
      <dialog aria-labelledby="my-path-title"><button type="button">Close</button><h2 id="my-path-title">My progress</h2>
        <p>${kids?'Kids':'Adult'} · <span id="artist-name"></span></p>
        ${chapters.map(c=>'<p>'+c.name+' · '+c.count+' of '+c.available.length+' lessons</p><progress value="'+c.count+'" max="'+c.available.length+'" aria-label="'+c.name+'"></progress>').join('')}
        ${kids?'':'<button data-act="cu-route" data-route="artist">Artist Evolution →</button><button data-act="cu-route" data-route="profile">Profile &amp; settings →</button>'}
      </dialog>
    </div>`;
    const panel=h.querySelector('dialog');
    if(!kids)try{h.querySelector('#artist-name').textContent=(localStorage.getItem(prefix+'artist')||'').slice(0,40)}catch{}
    h.querySelector('#my-path').onclick=()=>panel.showModal();
    panel.querySelector('button').onclick=()=>panel.close();
    panel.addEventListener('click',e=>{if(e.target.closest('a,[data-route]'))panel.close()});
    old.before(h);
    window.addEventListener('pageshow',function refresh(event){
      if(!event.persisted)return;
      window.removeEventListener('pageshow',refresh);
      if(h.isConnected){h.remove();streetHome(app)}
    });
    if(!document.getElementById('ps-nav-js')){const t=document.createElement('script');t.id='ps-nav-js';t.src='/ps-nav.js';t.dataset.active='learn';document.body.appendChild(t)}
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
      </style><div class="study-links" role="navigation" aria-label="My first street"><a href="./">← Home</a><a href="./studio-hub/">Studio</a><a href="./library/">Library</a><a href="./city/">City</a></div>`;
      if(['profile','pwgallery'].includes(name)&&!['legacy-home','classic','universe'].some(k=>new URLSearchParams(location.search).has(k))){
        const menu=document.getElementById('tabs');
        if(menu)menu.hidden=true;
        nav.querySelector('style').textContent+='body[data-screen="profile"] #tabs,body[data-screen="pwgallery"] #tabs{display:none!important}';
      }
      if(name==='pwgallery'){
        prepareExhibition(app);
        const origin=document.createElement('a');
        origin.href='./learn/horizon/?from=home#gallery';
        origin.textContent='← My street collection';
        origin.style.cssText='display:inline-flex;align-items:center;min-height:44px;color:#164d45;font-weight:700';
        nav.append(origin);
        const gallery=document.createElement('a');
        gallery.href='./city/';gallery.textContent='City Gallery →';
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
      if(title){entry.href='./learn/horizon/';title.textContent='My First Street · 5 lessons';}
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

