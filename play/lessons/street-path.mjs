import {runLesson, THREE} from './kit.mjs?v=street2';
export {THREE};

export function start(cfg){
 if(new URLSearchParams(location.search).get('from')!=='street')return runLesson(cfg);
 let kid=true;
 try{kid=sessionStorage.getItem('ps.horizon.kids')==='1'||['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode)}catch{}
 const city='../../preview/horizon/?from=home#city';
 let premium=false;
 try{const state=JSON.parse(localStorage.getItem('ps-proto-v1'));premium=!!state?.pro||Date.now()<state?.trialEnd}catch{}
 const [key,title,next,label]={
  l4:['depth-steps','2.1 · Equal steps into depth','../level-5/?from=street','2.2 · Your first room'],
  l5:['room','2.2 · Your first room','../../preview/horizon/spaces.html?lesson=street','2.3 · City street'],
  l11:['stairs','2.4 · Stairs in one-point','../../preview/horizon/spaces.html?lesson=bedroom','2.5 · Cozy bedroom'],
  l14:['kiosk','3.3 · The Corner Kiosk',premium?'../../preview/horizon/spaces.html?lesson=house':'../level-8/?from=street',premium?'3.4 · A simple house':'3.5 · Gable Lane'],
  l8:['gables','3.5 · Gable Lane · Roof study',premium?'../../preview/horizon/spaces.html?lesson=cafe':city,premium?'3.6 · Corner café':'See my street'],
  l13:['window-rhythm','2.7 · Window rhythm',city,'See my street']
 }[cfg.practice];
 cfg.key='ps.preview.'+(kid?'kd':'op')+'.'+key;
 cfg.kicker=title;
 document.title=title+' — Perspective Sketch';
 cfg.prev={href:city,label:'My street'};
 cfg.next={href:next,label};
 const draft=cfg.key+'.draft';
 cfg.checkpoint=({i,grades,hints,assisted})=>{
  try{
   if(i>=cfg.steps.length)localStorage.removeItem(draft);
   else localStorage.setItem(draft,JSON.stringify({i,grades,hints,assisted}));
  }catch{}
 };
 cfg.prepare=state=>{
  try{
   const d=JSON.parse(localStorage.getItem(draft));
   if(Number.isInteger(d?.i)&&d.i>0&&d.i<cfg.steps.length&&Array.isArray(d.grades)&&
      d.grades.length===cfg.steps.slice(0,d.i).filter(s=>s.type!=='given').length&&
      d.grades.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&
      [d.hints,d.assisted].every(v=>Number.isInteger(v)&&v>=0&&v<=d.i)){
    Object.assign(state,{i:d.i,grades:d.grades,hints:d.hints,assisted:d.assisted});
    document.getElementById('go').textContent='Resume · '+(d.i+1)+' / '+cfg.steps.length;
   }
  }catch{}
  for(const panel of document.querySelectorAll('.overlay')){
   Object.assign(panel.style,{overflowY:'auto',touchAction:'pan-y',alignItems:'safe center',padding:'16px'});
   const card=panel.querySelector('.panel');
   Object.assign(card.style,{background:'#14243beb',borderRadius:'22px',padding:'18px 15px'});
   if(next!==city||panel.id==='start'){
    const back=document.createElement('a');
    back.className='link';back.href=city;back.textContent='← My street';
    back.style.cssText='display:block;padding:10px;opacity:1';
    card.append(back);
   }
  }
  const studio=document.querySelector('#result a[href*="/studio/"]');
  if(kid)studio.remove();
  else {studio.href='../../preview/horizon/?from=home#studio';studio.textContent='Open Studio';}
 };
 runLesson(cfg);
}
