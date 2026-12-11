/* Visual V2 (Claude, beta only): art-first home, focused lesson stage, 3D stage.
   Additive layer: nothing is deleted. Existing buttons and data-act handlers are reused. */
(function(){
  'use strict';
  var VERSION='v2.0';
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

  function home(app){
    if(app.querySelector('.v2-home'))return;
    var head=app.querySelector('header.top');
    var done=0;try{var m=(app.querySelector('.fd-entry')||{}).innerText||'';var r=/(\d)\s*\/\s*5/.exec(m);if(r)done=+r[1]}catch(_){}
    var dots='';for(var i=0;i<5;i++)dots+='<i'+(i<done?' class="on"':'')+(i===done?' class="now"':'')+'></i>';
    var wrap=document.createElement('section');wrap.className='v2-home';wrap.setAttribute('aria-label','Start');
    wrap.innerHTML=
      '<a class="v2-hero" href="first-stroke/" aria-label="Start First Stroke lesson">'+
        '<span class="v2-hero-art"><img src="free/img/kitchen-lines.jpg" alt="" decoding="async"></span>'+
        '<span class="v2-hero-top"><span class="v2-chip">World 01</span><span class="v2-chip v2-chip-dim">5 min</span></span>'+
        '<span class="v2-hero-cap"><small>'+(done?'CONTINUE':'START HERE')+'</small><b>First Stroke</b><span class="v2-dots" aria-label="'+done+' of 5 complete">'+dots+'</span></span>'+
        '<span class="v2-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>'+
      '</a>'+
      '<div class="v2-grid">'+
        tile({title:'Draw along',sub:'Step by step',img:'free/img/kitchen-sketch.jpg',data:{act:'tab',tab:'draw'}})+
        tile({title:'Find the point',sub:'Game',svg:artPlay,data:{act:'vpstart'}})+
        tile({title:'Photo Guide',sub:'Your own photo',img:'free/img/kitchen-boxes.jpg',data:{act:'psphotostart'}})+
        tile({title:'3D Sketch',sub:'Build and spin',svg:art3d,data:{act:'s3open'}})+
      '</div>';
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
      /* v3 is a top-level `let` in index.html: shared global scope, not a window property. */
      try{ if(typeof v3!=='undefined'&&v3){ v3.zoom=1.25; if(typeof v3draw==='function')v3draw(); }
           var o=document.getElementById('v3'); if(o){ o.classList.add('v2-stage'); var hint=o.querySelector('.v3-hint'); if(hint)hint.textContent='Drag to spin · tap a side to paint'; } }catch(_){}
      return r;
    };
    wrapped.__v2=true;window.v3open=wrapped;
  }

  /* ---------- First Stroke S8 → existing lessons (ChatGPT resolver, read-only) ----------
     ?next= is read once, allowlisted, removed from the URL and kept locally only until the mode is known.
     Adult: resolved against the real PATH()/LIB and shown once as a recommendation that opens through openLesson
     (so the normal Pro/access check still applies). Kid: discarded. Never enrols, marks done, or changes progress. */
  var NEXT_KEY='psv2-next-pending',NEXT_OK={rooms:1,streets:1,vehicles:1},nextShown=null,nextMod=null;
  try{
    var q=new URLSearchParams(location.search),c=q.get('next');
    if(c!==null){ if(NEXT_OK[c])localStorage.setItem(NEXT_KEY,c); q.delete('next');
      history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash); }
  }catch(_){}
  function pendingNext(){try{var c=localStorage.getItem(NEXT_KEY);return NEXT_OK[c]?c:null}catch(_){return null}}
  function dropNext(){try{localStorage.removeItem(NEXT_KEY)}catch(_){}}
  if(pendingNext())nextMod=import('./first-stroke/first-stroke-next.mjs').catch(function(){return null});
  var NEXT_WHY={rooms:'You chose rooms.',streets:'You chose streets.',vehicles:'You chose vehicles. Every vehicle starts as a box.'};
  function nextCard(app,r){
    var home=app.querySelector('.v2-home');if(!home||home.querySelector('.v2-next'))return;
    var a=document.createElement('div');a.className='v2-next';a.setAttribute('role','region');a.setAttribute('aria-label','Recommended next lesson');
    a.innerHTML='<button class="v2-next-go" type="button"><small>YOUR NEXT DRAWING</small><b>'+esc(r.label)+'</b><span>'+esc(NEXT_WHY[r.choice]||'')+'</span></button>'+
      '<button class="v2-next-x" type="button" aria-label="Dismiss recommendation">×</button>';
    a.querySelector('.v2-next-go').onclick=function(){nextShown=null;openLesson(r.index,r.lib)};
    a.querySelector('.v2-next-x').onclick=function(){nextShown=null;a.remove()};
    home.insertBefore(a,home.firstChild);
  }
  function routeNext(name,kid,app){
    if(nextShown){ if(name==='learn'&&!kid)nextCard(app,nextShown); return; }
    var c=pendingNext();if(!c)return;
    if(!S.mode)return;                              // fresh user: keep it through the existing setup
    if(kid){dropNext();return}                      // children's path is unchanged
    if(name!=='learn'||!nextMod)return;
    nextMod.then(function(m){
      var cur=pendingNext();if(!m||!cur)return;
      var r=m.resolveFirstStrokeNext({choice:cur,mode:isKid()?'kid':'adult',lessons:PATH(),library:LIB});
      if(r.status==='defer')return;
      dropNext();                                   // consumed once, whatever the outcome
      if(r.status!=='ready')return;                 // locked, missing or unknown: standard Learn
      nextShown=r;
      if(view&&view.name==='learn'&&!isKid())nextCard(document.getElementById('app')||app,r);
    });
  }

  function apply(name,kid,app){
    document.body.classList.toggle('v2',!kid);
    if(!app)return;
    try{routeNext(name,kid,app)}catch(_){}
    if(kid)return;
    patch3d();
    if(name==='learn')home(app);
    if(name==='learn'&&nextShown)nextCard(app,nextShown);
    if(name==='foundation')lesson(app);
  }

  window.PSV2={apply:apply,version:VERSION,_next:function(){return {pending:pendingNext(),shown:nextShown}}};
})();
