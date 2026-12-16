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

function streetHome(app,base,preview){
 const host=app.querySelector('.cu-world');if(!host)return;
 const keys=['horizon','road','volume','windows-doors','first-house'],titles=['The Horizon','The Road','The First Volume','Windows & Doors','My First House'];
 let child=true;
 try{const raw=localStorage.getItem('ps-proto-v1'),s=JSON.parse(raw);child=sessionStorage.getItem('ps.horizon.kids')==='1'||(raw!==null&&(!s||typeof s!=='object'||Array.isArray(s)||(s.mode!=null&&s.mode!=='adult')))}catch{}
 const prefix='ps.preview.'+(child?'kd':'op')+'.';
 function read(k){try{return JSON.parse(localStorage.getItem(prefix+k))||{}}catch{return {}}}
 const records=keys.map(read),done=records.map(r=>r.done===true),count=done.filter(Boolean).length;
 let i=done.indexOf(false);
 const started=j=>Number.isInteger(j?records[j].n:read('horizon.draft.v1').phase)&&(j?records[j].n:read('horizon.draft.v1').phase)>0;
 let last=-1;try{last=keys.indexOf(localStorage.getItem(prefix+'last'))}catch{}
 if(last>0&&!done[last]&&started(last))i=last;
 const url=i<0?base+'#street':i?base+'chapter.html#'+keys[i]:base+'#lesson';
 const items=[['Learn','learn','learn','Five guided lessons'],['Studio','studio','studio',child?'Free drawing':'Sketch & Surface'],['Library','gallery','library','Books & worksheets'],['City','city','street','Your street']];
 const page=document.createElement('main');page.className='ps-four';
 page.innerHTML=`<style>
.ps-four,.ps-four *{box-sizing:border-box}.ps-four{background:#10272d;color:#fff8df;min-height:100svh;font:15px/1.4 system-ui,sans-serif;padding:0 max(16px,calc((100% - 1060px)/2)) 24px}
.ps-four .ps-head{display:flex;align-items:center;justify-content:space-between;min-height:68px;gap:6px}
.ps-four .ps-head strong{font:bold 23px Georgia,serif;letter-spacing:-.7px}.ps-four .ps-head button{font:inherit;color:inherit;border:0;background:transparent;min-height:44px;cursor:pointer}
.ps-four a{color:inherit;text-decoration:none;display:block}.ps-four :focus-visible{outline:3px solid #ffc167;outline-offset:3px}
.ps-four .ps-scene{background:linear-gradient(90deg,rgba(12,35,40,.98),rgba(12,35,40,.8) 30%,transparent 79%),url("${base}istanbul.jpg") center 52% / cover;border-radius:21px;overflow:hidden;padding:clamp(22px,4vw,50px);border:1px solid #ffffff24}
.ps-four .ps-tag{color:#ffce88;font:bold 12px system-ui;letter-spacing:.14em}
.ps-four h1{font:normal clamp(42px,6vw,76px)/1 Georgia,serif;color:#fff9e9;margin:16px 0;letter-spacing:-.04em}
.ps-four p{margin:0 0 16px;color:#f2f1e7;font:16px/1.5 system-ui}
.ps-four .ps-cta{display:inline-flex;align-items:center;gap:20px;color:#132f32;background:#ffce88;font:700 16px system-ui;padding:14px 22px;border-radius:30px;min-height:50px}
.ps-four .ps-map{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;padding:20px 0 0}
.ps-four .ps-door{border:1px solid #ffffff22;border-radius:16px;background:#1b363b;padding:7px;overflow:hidden}
.ps-four .ps-door:hover{border-color:#ffd48c}.ps-four .ps-door svg{width:100%;height:auto;display:block;background:#2c5054;border-radius:10px}
.ps-four .ps-door b,.ps-four .ps-door small{display:block;margin:7px 5px;font:21px Georgia,serif;color:#fff8df}.ps-four .ps-door small{font:13px system-ui;color:#c0d4cc}
.ps-four .ps-door b:after{content:'→';float:right;font:16px system-ui;color:#ffce88}
.ps-four .ps-track{display:flex;gap:5px;align-items:center;margin-top:19px;font:13px system-ui}
.ps-four .ps-track i{width:24px;height:5px;background:#ffffff48;border-radius:8px}.ps-four .ps-track i.ok{background:#9bddbb}
@media(max-width:700px){.ps-four .ps-map{grid-template-columns:1fr 1fr;gap:10px;padding-top:12px}.ps-four .ps-head{min-height:56px}.ps-four .ps-head strong{font-size:19px}.ps-four .ps-head button{font-size:13px}.ps-four .ps-scene{background-image:linear-gradient(0deg,#10282e 0%,#10282ef2 39%,#10282e06 100%),url("${base}istanbul.jpg");padding:85px 17px 19px}.ps-four h1{font-size:clamp(31px,8.4vw,48px);margin:9px 0}.ps-four p{font-size:14px;margin-bottom:12px}.ps-four .ps-door b{font-size:18px;margin:6px 2px 3px}.ps-four .ps-door small{font-size:11px;margin:3px 2px}.ps-four .ps-track{margin-top:13px}.ps-four .ps-tag{text-shadow:0 1px 3px #000}}
</style><div class="ps-head"><strong>Perspective Sketch</strong>${preview?'': '<button type="button" data-act="cu-route" data-route="profile">Your space ↗</button>'}</div>
<section class="ps-scene"><div class="ps-tag">01 &nbsp; / &nbsp; ONE-POINT PERSPECTIVE</div><h1>My First Street</h1><p>${i<0?'Your first house is complete.':'1.'+(i+1)+' &nbsp; · &nbsp; '+titles[i]}</p>
<a class="ps-cta" href="${url}">${i<0?'View my street':started(i)||count?'Continue lesson':'Start lesson 1.1'} <span aria-hidden="true">→</span></a>
<div class="ps-track">${done.map(d=>'<i class="'+(d?'ok':'')+'"></i>').join('')} &nbsp; ${count} / 5 complete</div></section>
<nav class="ps-map" aria-label="Main">${items.map(([name,art,route,detail])=>'<a class="ps-door" href="'+base+'#'+route+'"><svg aria-hidden="true" viewBox="0 0 240 145"><use href="#cu-'+art+'-art"/></svg><b>'+name+'</b><small>'+detail+'</small></a>').join('')}</nav>`;
 host.replaceWith(page);
}

  function apply(name,kid,app){
    document.body.classList.toggle('v2',!kid);
    if(kid){clearNext();nextKept=null;return;}
    if(!app)return;
    if(name==='universe'&&!new URLSearchParams(location.search).has('classic'))streetHome(app,'./preview/horizon/',false);
    patch3d();
    if(name==='learn')home(app);
    if(name==='foundation')lesson(app);
  }

  window.PSV2={apply:apply,version:VERSION};
})();
