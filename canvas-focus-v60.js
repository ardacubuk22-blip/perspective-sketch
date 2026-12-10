/* V60: layout only, retain original controls and action handlers. */
(function(g){
'use strict';
const svg=(body)=>'<svg viewBox="0 0 240 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="100" fill="#f4f4f0"/><g fill="none" stroke="#343a35" stroke-width="1.6" stroke-linejoin="round">'+body+'</g></svg>';
const art={
pstudio:svg('<path d="M5 49H235" stroke="#9caa9e"/><path d="M10 49L120 87L230 49M10 49L120 16L230 49" stroke="#b2bcb1"/><path d="M120 16V87L61 67V34L120 16L179 34V67L120 87M61 45L120 62L179 45M61 55L120 74L179 55" /><circle cx="10" cy="49" r="3" fill="#c5ee55"/><circle cx="230" cy="49" r="3" fill="#c5ee55"/>'),
s3open:svg('<path d="M120 12L168 39L120 67L72 39Z" fill="#dfe8ca"/><path d="M72 39V66L120 94V67M168 39V66L120 94M120 12V40L72 66M120 40L168 66" /><path d="M40 82L200 82M120 6V98" stroke="#9ca79b" stroke-dasharray="3 4"/>'),
psphotostart:svg('<rect x="32" y="12" width="176" height="76" rx="4" fill="#e5e5df"/><path d="M36 66L105 30L156 42L202 65M105 30V77L156 61V42M56 57V78M184 57V78"/><path d="M12 52H228M12 52L105 30L228 52M12 52L105 77L228 52" stroke="#789269"/><circle cx="12" cy="52" r="3" fill="#c5ee55"/><circle cx="228" cy="52" r="3" fill="#c5ee55"/>'),
psprojects:svg('<rect x="78" y="13" width="70" height="75" rx="3" fill="#e2e4da" transform="rotate(-10 113 50)"/><rect x="94" y="15" width="72" height="75" rx="3" fill="white"/><path d="M105 75L130 32L155 75Z M109 78H151M130 32V75" />'),
pwworld:svg('<path d="M48 62L120 20L192 62L120 96Z" fill="#dfe8ca"/><path d="M78 59V34L104 20L130 34V59L104 74Z M78 34L104 49L130 34M104 49V74M127 69V46L149 33L171 46V69L149 82Z M127 46L149 59L171 46M149 59V82"/>'),
artistshop:svg('<path d="M82 74L139 16L149 26L92 84L77 88Z" fill="#dfe8ca"/><path d="M154 77L100 23L90 33L144 87Z M100 43L107 36M109 52L116 45M118 61L125 54"/>')
};
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function wrapDetails(parent,nodes,label,cls){if(!nodes.length)return null;const d=el('details',cls),sm=el('summary','',label);d.append(sm);parent.insertBefore(d,nodes[0]);if(cls==='v60-menu'){const p=el('div','v60-pop');d.append(p);p.append(...nodes)}else d.append(...nodes);return d}
function compact(root,name){const studio=root.querySelector(name==='pstudio'?'#ps':'#s3');if(!studio||studio.dataset.v60)return;studio.dataset.v60='true';
 const top=studio.querySelector('.tr-top');if(!top)return;
 const advanced=[...top.children].filter(e=>e.matches('.ps-path,.ps-ex')||(name==='s3d'&&e.matches('.ps-chips')));
 const title=el('span','v60-title',name==='pstudio'?'Perspective Studio':'3D Sketch');top.insertBefore(title,advanced[0]||null);
 wrapDetails(top,advanced,name==='pstudio'?'Tools ▾':'Planes & tools ▾','v60-menu');
 const hint=studio.querySelector('.ps-hint');if(hint)wrapDetails(hint.parentNode,[hint],'Drawing help','v60-help');
 if(name==='s3d'){const btn=el('button','v60-focus','⛶ Focus');btn.type='button';btn.setAttribute('aria-pressed','false');btn.setAttribute('aria-label','Toggle full canvas focus');btn.onclick=()=>{const on=studio.dataset.v60Focus!=='true';studio.dataset.v60Focus=String(on);btn.textContent=on?'☰ Tools':'⛶ Focus';btn.setAttribute('aria-pressed',String(on));if(typeof s3Paint==='function')requestAnimationFrame(()=>{if(studio.isConnected)s3Paint()})};studio.querySelector('.tr-main')?.append(btn)}
}
function create(root){const grid=root.querySelector('.v53-grid');if(!grid)return;grid.classList.add('v60-tools');for(const t of grid.querySelectorAll('.v53-tile')){const a=art[t.dataset.act],slot=t.querySelector('.v53-tile-art');if(a&&slot)slot.innerHTML=a}}
const foldTitles=new Set(['Artist supplies','This week','Progress','My drawing journey','Reviewed by Arda','Badges','Invite a friend','Paper styles','Settings','Reset']);
function profile(root){for(const p of [...root.querySelectorAll(':scope > .panel')]){const title=p.querySelector('h3')?.textContent.trim();if(foldTitles.has(title))wrapDetails(root,[p],title,'v60-fold')}}
/* DNA-02: concise presentation only; original choice IDs and setup state remain authoritative. */
const setupText=Object.freeze({
  kid:['Kids','Ages 7–12'],general:['Learn','Perspective drawing'],adventure:['Explore','Art games'],
  architecture:['Architecture','Rooms & buildings'],vehicle:['Vehicles','Spatial forms'],play:['Games','Visual puzzles'],
  beginner:['Beginner','From scratch'],regular:['Intermediate','Know the basics'],advanced:['Advanced','More challenge']
});
function refineSetup(root){
 const flow=root.querySelector('.setup-flow');if(!flow)return;
 const step=Number(flow.querySelector('.setup-progress')?.getAttribute('aria-valuenow'))-1;
 if(![0,1,2].includes(step))return;
 const brand=flow.querySelector('.setup-brand b');if(brand)brand.textContent='Perspective Sketch';
 const title=flow.querySelector('#setup-title');if(title)title.textContent=['Learn perspective','What will you draw?','Your experience'][step];
 for(const choice of flow.querySelectorAll('.setup-choice')){
  const id=choice.dataset.value,label=choice.querySelector('.setup-copy strong'),sub=choice.querySelector('.setup-copy small');let pair=setupText[id];
  if(step===1&&id==='general')pair=label?.textContent==='Everyday drawing'?['Everyday drawing','Objects & places']:['Perspective','Objects & spaces'];
  if(step===1&&id==='architecture'&&label?.textContent==='Build a world')pair=['Build a world','Houses & rooms'];
  if(pair&&label&&sub){label.textContent=pair[0];sub.textContent=pair[1]}
 }
 const number=flow.querySelector('.setup-heading > span');if(number)number.hidden=true;
 for(const note of flow.querySelectorAll('.setup-note'))if(note.textContent.trim()==='Your journey. Your pace.')note.hidden=true;
}
/* DNA-03: isolated, opt-in beta navigation comparison. Never activates on production. */
function navTrialEnabled(kid){
 if(kid||typeof location==='undefined')return false;
 const h=location.hostname, beta=(h==='ardacubuk22-blip.github.io'&&location.pathname.startsWith('/perspective-sketch-beta/'))||h==='127.0.0.1'||h==='localhost';
 return beta&&new URLSearchParams(location.search).get('dnaNav')==='4';
}
function refineNavigation(name,kid,root){
 if(typeof document==='undefined'||!document.body)return;
 const on=navTrialEnabled(kid);document.body.dataset.dnaNav=on?'4':'5';
 if(!on)return;
 const row=document.querySelector('#adult-paths .route-main');if(!row)return;
 const play=row.querySelector('[data-tab=games]'),learn=row.querySelector('[data-tab=learn]'),create=row.querySelector('[data-tab=draw]'),world=row.querySelector('[data-tab=world]');
 if(!play||!learn||!create||!world)return;
 const playCurrent=play.getAttribute('aria-current')==='page';
 if(playCurrent)learn.setAttribute('aria-current','page');
 play.remove();row.insertBefore(create,world);
 if(name==='learn'){
  const roadmap=root.querySelector('.r-roadmap');if(!roadmap||root.querySelector('.dna03-play'))return;
  const button=el('button','dna03-play');
  button.type='button';button.dataset.act='tab';button.dataset.tab='games';
  button.innerHTML=routeIcon('play')+'<span>Play</span>';
  button.setAttribute('aria-label','Play perspective games');roadmap.before(button);
 }
}
function apply(name,kid,root){refineNavigation(name,kid,root);if(name==='onboard')refineSetup(root);if(name==='pstudio'||name==='s3d')compact(root,name);if(name==='draw'&&!kid)create(root);if(name==='profile'&&!kid)profile(root)}
g.PS60={apply,art,foldTitles,version:60};
})(window);
