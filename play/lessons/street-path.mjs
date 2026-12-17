import {runLesson, THREE} from './kit.mjs?v=street2';
export {THREE};

export function start(cfg){
 if(new URLSearchParams(location.search).get('from')!=='street')return runLesson(cfg);
 let kid=true;
 try{kid=sessionStorage.getItem('ps.horizon.kids')==='1'||['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode)}catch{}
 const room=cfg.practice==='l5', city='../../preview/horizon/?from=home#city';
 cfg.key='ps.preview.'+(kid?'kd':'op')+(room?'.room':'.depth-steps');
 cfg.kicker=room?'2.2 · Your first room':'2.1 · Equal steps into depth';
 document.title=cfg.kicker+' — Perspective Sketch';
 cfg.prev={href:city,label:'My street'};
 cfg.next=room?{href:city,label:'See my street'}:{href:'../level-5/?from=street',label:'2.2 · Your first room'};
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
   if(!room||panel.id==='start'){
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
