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
    const old=app.querySelector('.cu-world');
    if(!old||app.querySelector('#street-home')||new URLSearchParams(location.search).has('universe'))return;
    const base='./preview/horizon/';
    const steps=['horizon','road','volume','windows-doors','first-house'];
    const names=['The Horizon','The Road','The First Volume','Windows & Doors','My First House'];
    const rewards=['Find eye level','Draw the pavement','Build a house frame','Add the details','Finish the roof'];
    let kids=false;
    try{kids=sessionStorage.getItem('ps.horizon.kids')==='1'}catch{}
    const read=k=>{try{return JSON.parse(localStorage.getItem('ps.preview.'+(kids?'kd':'op')+'.'+k))||{}}catch{return {}}};
    const records=steps.map(read),count=records.filter(r=>r.done===true).length;
    const next=records.findIndex(r=>r.done!==true);
    const link=i=>base+(i?'chapter.html#'+steps[i]:'');
    const started=count||read('horizon.draft.v1').phase||records.some(r=>r.n);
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
    </style><div><header>Perspective Sketch<button data-act="cu-route" data-route="profile">Your space ↗︎</button></header>
    <nav aria-label="Explore Perspective Sketch">${['Learn','Studio','Library','City'].map(n=>'<a href="'+base+'#'+n.toLowerCase()+'">'+n+'</a>').join('')}</nav>
    <main><article><small>01 &nbsp; / &nbsp; ONE-POINT PERSPECTIVE</small><h1>My first street</h1>
    <a href="${next<0?base+'#city':link(next)}">${next<0?'View my street':(started?'Continue':'Start')+' · '+names[next]} →</a></article>
    <section><div class="ps-line">Your lessons<span>${count} of 5 complete</span></div>
    ${names.map((name,i)=>'<a class="ps-row '+(i===next?'current':'')+'" href="'+link(i)+'"><i>'+(records[i].done===true?'✓':'1.'+(i+1))+'</i><span>'+name+'<em>'+rewards[i]+'</em></span>→</a>').join('')}</section></main>
    <footer><a href="${base}#learn">All chapters →</a><a href="?universe=1">Creative Universe ↗</a></footer></div>`;
    old.before(h);
    // Restore the current chapter state on a back/forward cache visit.
    window.addEventListener('pageshow',function refresh(event){
      if(!event.persisted)return;
      window.removeEventListener('pageshow',refresh);
      if(h.isConnected){h.remove();streetHome(app)}
    });
    old.style.setProperty('display','none','important');
  }

  function apply(name,kid,app){
    document.body.classList.toggle('v2',!kid);
    if(kid){clearNext();nextKept=null;return;}
    if(!app)return;
    if(name==='universe'){
      streetHome(app);
      var entry=app.querySelector('a.cu-play'), title=entry&&entry.querySelector('.cu-play-txt');
      if(title){entry.href='./preview/horizon/#learn';title.textContent='My First Street · 5 lessons';}
    }
    patch3d();
    if(name==='learn')home(app);
    if(name==='foundation')lesson(app);
  }

  window.PSV2={apply:apply,version:VERSION};
})();
