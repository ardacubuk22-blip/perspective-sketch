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
      '<a class="v2-hero" href="first-stroke/" aria-label="Start First Stroke lesson">'+
        '<span class="v2-hero-art"><img src="free/img/kitchen-lines.jpg" alt="" decoding="async"></span>'+
        '<span class="v2-hero-top"><span class="v2-chip">World 01</span><span class="v2-chip v2-chip-dim">Preview</span></span>'+
        '<span class="v2-hero-cap"><small>START DRAWING</small><b>First Stroke</b></span>'+
        '<span class="v2-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>'+
      '</a>'+
      '<a class="v2-next v2-studio-preview" style="text-decoration:none;box-sizing:border-box;min-height:44px" href="https://ardacubuk22-blip.github.io/perspective-sketch-beta/v2/studio/" aria-label="Open the free experimental drawing Studio">'+
        '<small>NEW · FREE TEST PREVIEW</small><b>Perspective Studio</b><span>Try pencils, layers, perspective guides, zoom and rotation. Draw and tell us what you think. →</span>'+
      '</a>'+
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

  function apply(name,kid,app){
    document.body.classList.toggle('v2',!kid);
    if(kid){clearNext();nextKept=null;return;}
    if(!app)return;
    patch3d();
    if(name==='learn')home(app);
    if(name==='foundation')lesson(app);
  }

  window.PSV2={apply:apply,version:VERSION};
})();
