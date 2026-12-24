import {JOBS,coins,accept,complete,read,inspect,write,phaseAt} from './surface-city-living-core.mjs?v=2';
import {judge} from './surface-city-rubric.mjs?v=1';
import {wallet as walletState} from './surface-city-room-core.mjs?v=2';
// One projection of existing local commission state; no new storage or reward engine.
export function missionBoard(state, blocked=false) {
  const completed=JOBS.filter(j=>state.done.includes(j.id));
  const current=blocked?null:JOBS.find(j=>j.id===state.active&&!state.done.includes(j.id))||null;
  const available=JOBS.filter(j=>!state.done.includes(j.id)&&j.id!==current?.id);
  return {completed,current,available,total:JOBS.length,earned:blocked?null:coins(state),suggested:blocked||current?null:available[0]||null};
}
const CSS=`
.city-views .living-btn{background:#c76a3d;color:white;border-color:#c76a3d}.living-atmos{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0;transition:opacity 1.2s;background:linear-gradient(170deg,#ffae503d,#dc76532c 45%,transparent 82%)}.living-atmos.sunset{opacity:1}.living-atmos.night{opacity:1;background:linear-gradient(#182b588f,#122c4c7f 65%,#0a183e62)}.living-weather{position:fixed;inset:0;z-index:-1;pointer-events:none;width:100%;height:100%;opacity:.76}.city-ui>.living-atmos,.city-ui>.living-weather{pointer-events:none}.living-weather[hidden]{display:none}.living-rain{background:linear-gradient(#395c7642,#6d879329)}.living-fog{opacity:.52;background:linear-gradient(#c5dbe6b0,#d8e0db44 60%,transparent)}body.in-museum .living-game-status{display:none!important}body.in-gallery .living-atmos,body.in-gallery .living-weather,body.in-museum .living-atmos,body.in-museum .living-weather,body.city-painting .living-weather,body.riding .living-btn{display:none!important}
.living-dialog{width:min(550px,calc(100% - 22px));max-height:calc(100dvh - 24px);padding:0;border:1px solid #d5d2c4;border-radius:20px;color:#173e35;background:#fbf8ef;box-shadow:0 16px 64px #142a2d66;overflow:auto;font:15px/1.45 system-ui;pointer-events:auto}.living-dialog::backdrop{background:#193b3b9c;backdrop-filter:blur(3px)}.living-dialog *{box-sizing:border-box}.living-dialog header{position:sticky;top:0;z-index:2;background:#fbf8ef;display:flex;align-items:center;justify-content:space-between;padding:17px 20px;border-bottom:1px solid #ddd7c9}.living-dialog h2{font:600 25px Georgia;margin:0}.living-dialog p{margin:5px 0;color:#4f665d}.living-dialog button{min-height:42px;min-width:42px;cursor:pointer;border:1px solid #cfc9b8;border-radius:22px;padding:9px 14px;font:600 14px system-ui;background:#fffdf7;color:#17483e}.living-dialog button[aria-pressed=true],.living-dialog button.primary{background:#17483e;color:#fff;border-color:#17483e}.living-dialog button[disabled]{opacity:.5;cursor:default}.living-dialog button:focus-visible{outline:2px solid #ce773f;outline-offset:3px}.living-body{padding:14px 20px 20px;display:grid;gap:13px}.living-wallet{display:flex;align-items:center;justify-content:space-between;background:#e6ece0;padding:12px 15px;border-radius:14px}.living-wallet strong{font:600 25px Georgia;color:#17483e}.living-options{display:flex;gap:5px;flex-wrap:wrap}.living-options button{flex:1}.living-job{display:grid;grid-template-columns:46px 1fr;gap:12px;padding:12px 0;border-bottom:1px solid #ddd7c9}.living-avatar{display:grid;place-items:center;border-radius:14px;width:46px;height:46px;font:600 22px Georgia;color:white}.living-job h3{font:600 19px Georgia;margin:0}.living-job small{color:#667c70}.living-job .actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.living-active{border:1px solid #a9c4a9;background:#edf2e8;border-radius:14px;padding:12px}.living-active h3{margin:0;font:600 19px Georgia}.living-active button{margin-top:8px}.living-mini{font-size:13px!important}.living-heading{font:600 19px Georgia;margin:0}.living-game-status{position:absolute;pointer-events:none;left:14px;bottom:calc(env(safe-area-inset-bottom) + 280px);max-width:calc(100vw - 100px);color:#fff;background:#17483edc;padding:7px 13px;border-radius:20px;font:600 13px system-ui;display:none}.living-game-status.active{display:block}
.living-progress{display:grid;gap:7px;padding:14px;border:1px solid #d4ddcc;border-radius:14px;background:#f1f4e9}.living-progress .progress-row{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 10px}.living-progress strong{font:600 20px Georgia}.living-progress progress{width:100%;height:10px;accent-color:#376b58;appearance:none;border:0;border-radius:999px;overflow:hidden;background:#d7dfd2}.living-progress progress::-webkit-progress-bar{background:#d7dfd2;border-radius:999px}.living-progress progress::-webkit-progress-value{background:#376b58;border-radius:999px}.living-progress progress::-moz-progress-bar{background:#376b58;border-radius:999px}.living-progress small{color:#4f665d}.living-active .mission-kicker{font:700 12px system-ui;color:#426d58;margin:0 0 6px}.living-active .primary{width:100%;justify-content:center}.living-job .mission-site{display:block;margin:5px 0 0;color:#365b50;font:600 13px system-ui}.living-job .mission-next{display:inline-block;border:1px solid #beccb8;padding:2px 7px;border-radius:10px;font-size:12px;color:#375e4c;margin-bottom:5px}.living-heading{padding-top:4px}.living-completed{display:grid;gap:5px}.living-completed article{display:flex;align-items:baseline;justify-content:space-between;gap:6px;background:#edf2e8;padding:10px 12px;border-radius:10px}.living-completed article strong{color:#315f4a;font-size:14px}.living-completed article span{color:#4f665d;font-size:13px;white-space:nowrap}.living-switch{border:1px solid #be9d70;background:#fff1d8;padding:12px;border-radius:14px}.living-switch h3{margin:0;font:600 19px Georgia}.living-switch .actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.living-atmos-settings{border-top:1px solid #ddd7c9;padding-top:10px}.living-atmos-settings summary{cursor:pointer;font:600 16px Georgia;padding:8px 0}.living-atmos-settings .living-options{margin:8px 0}.living-atmos-settings summary:focus-visible{outline:2px solid #ce773f;outline-offset:3px}.living-dialog .living-close{font:23px system-ui;padding:0}.living-waypoint{border:1px solid #b5c8b1;background:#e8f0e4;padding:10px;border-radius:12px}.living-waypoint button{margin-top:8px}.living-waypoint p{margin:0}
@media(max-width:470px){.living-dialog header{padding:12px 14px}.living-body{padding:12px 14px}.living-dialog h2{font-size:23px}}
`;
const el=(tag,cls,t,parent)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t)e.textContent=t;if(parent)parent.append(e);return e};
const b=(p,t,fn,cl='')=>{const x=el('button',cl,t,p);x.type='button';x.onclick=fn;return x};
export function startLiving({ui,canvas,cam,scenes,fly,expedition,toast,nightBtn,preview=false}){
 let state=read(localStorage),blocked=false,weather='clear',period=nightBtn?.getAttribute('aria-pressed')==='true'?'night':'day',automatic=false,changing=false,origin=performance.now(),dialog=null,raf=0,arrived=null,flight=0,switchIntent=null,settingsOpen=false;
 el('style','',CSS,document.head);
 const atmosphere=el('div','living-atmos','',ui), rain=el('canvas','living-weather','',ui);rain.hidden=true;rain.setAttribute('aria-hidden','true');const g=rain.getContext('2d');
 const nav=ui.querySelector('.city-views'),btn=b(nav,'City life',()=>open(),'living-btn');btn.setAttribute('aria-label','City life and commissions · Missions');
 const status=el('div','living-game-status','',ui), colors=['#a66242','#426e6c','#74638c','#507c60'];
 function sync(){const current=inspect(localStorage),funds=walletState(localStorage);state=current.state;blocked=current.status==='blocked';const job=!blocked&&JOBS.find(x=>x.id===state.active);status.textContent=job?'Commission · '+job.name:'';status.classList.toggle('active',!!job);btn.textContent=blocked?'Missions · recovery needed':'Missions · '+state.done.length+'/'+JOBS.length;}
 function outside(){return !document.hidden&&!document.body.classList.contains('in-gallery')&&!document.body.classList.contains('in-museum')&&!document.body.classList.contains('city-painting')&&!document.body.classList.contains('riding');}
 function setPeriod(v){period=v;changing=true;atmosphere.classList.toggle('sunset',v==='sunset');atmosphere.classList.toggle('night',!nightBtn&&v==='night');if(nightBtn&&((nightBtn.getAttribute('aria-pressed')==='true')!==(v==='night')))nightBtn.click();changing=false;}
 nightBtn?.addEventListener('click',()=>{if(!changing){automatic=false;period=nightBtn.getAttribute('aria-pressed')==='true'?'night':'day';atmosphere.classList.remove('sunset');}});
 function renderRain(now){raf=0;if(weather!=='rain'||!outside())return;const w=rain.width,h=rain.height;g.clearRect(0,0,w,h);g.strokeStyle='rgba(211,236,247,.62)';g.lineWidth=1;g.beginPath();const dt=now*.32;for(let i=0;i<86;i++){const x=((i*197.3+dt*.18)%w+w)%w,y=((i*83.1+dt)%h+h)%h;g.moveTo(x,y);g.lineTo(x-9,y+20);}g.stroke();raf=requestAnimationFrame(renderRain);}
 function syncWeather(){rain.hidden=weather==='clear'||!outside();rain.classList.toggle('living-rain',weather==='rain');rain.classList.toggle('living-fog',weather==='fog');cancelAnimationFrame(raf);raf=0;g.clearRect(0,0,rain.width,rain.height);if(weather==='rain'&&outside()&&!matchMedia('(prefers-reduced-motion: reduce)').matches)raf=requestAnimationFrame(renderRain);}
 function resize(){rain.width=Math.max(1,Math.min(innerWidth,1000));rain.height=Math.max(1,Math.min(innerHeight,1000));syncWeather();}
 window.addEventListener('resize',resize);document.addEventListener('visibilitychange',syncWeather);new MutationObserver(syncWeather).observe(document.body,{attributes:true,attributeFilter:['class']});resize();
 setInterval(()=>{if(automatic&&outside()){const v=phaseAt((performance.now()-origin)/1000);if(v!==period)setPeriod(v);}},1500);
 function make(){if(dialog?.open)dialog.close();const d=el('dialog','living-dialog','',ui);dialog=d;d.setAttribute('aria-label','City life');const h=el('header','','',d);el('h2','','Mission board',h);b(h,'×',()=>{switchIntent=null;d.close();},'living-close').setAttribute('aria-label','Close city life');d.addEventListener('cancel',()=>{switchIntent=null;});d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null;});d.addEventListener('keydown',e=>{if(/^(Arrow|Key[WASD])/.test(e.code))e.stopPropagation();});d.showModal();return d;}
 function selectJob(j,allowSwitch=false){const before=inspect(localStorage);if(before.status==='blocked'){toast('Commission progress needs recovery. Your existing record was kept.');open();return;}if(before.state.active&&before.state.active!==j.id&&!allowSwitch){requestJob(j,'accept');return;}const next=accept(before.state,j.id);if(!write(localStorage,next,before.raw)){toast('Could not save commission. Existing progress was kept.');sync();return;}arrived=null;++flight;open();}
 function goJob(j,then){if(!outside())return;dialog?.close();arrived=null;const token=++flight;fly(scenes[j.view][2],1100);status.textContent='Traveling to '+j.site+'…';setTimeout(()=>{if(token!==flight||read(localStorage).active!==j.id)return;if(cam.target&&Math.hypot(cam.target.x-scenes[j.view][2].t[0],cam.target.z-scenes[j.view][2].t[2])>4){toast('Travel interrupted. Try again.');return;}arrived=j.id;status.textContent='Arrived · '+j.site;if(then)then();else toast('Arrived at '+j.site+'. Open City life to sketch.');},1200);}
 // one tap: accept, travel and open the page
 function startJob(id,allowSwitch=false){const j=JOBS.find(x=>x.id===id),before=inspect(localStorage);if(before.status==='blocked'){toast('Commission progress needs recovery. Your existing record was kept.');return false;}if(!j||before.state.done.includes(id))return false;if(before.state.active&&before.state.active!==id&&!allowSwitch){requestJob(j,'sketch');return false;}const next=accept(before.state,id);if(!write(localStorage,next,before.raw)){toast('Could not save commission. Existing progress was kept.');return false;}arrived=null;sync();goJob(j,()=>drawJob(j));return true;}
 // Switching a live commission is a deliberate choice. The snapshot guards against stale tabs.
 function requestJob(j,mode){
   const before=inspect(localStorage);
   if(before.status==='blocked'||before.state.done.includes(j.id)){toast('This commission is not available right now.');open();return;}
   if(before.state.active&&before.state.active!==j.id){
     switchIntent={id:j.id,mode,raw:before.raw,from:before.state.active};open();return;
   }
   switchIntent=null;
   if(mode==='sketch')startJob(j.id);else selectJob(j);
 }
 function confirmSwitch(){
   const intent=switchIntent;switchIntent=null;
   if(!intent)return;
   const before=inspect(localStorage),j=JOBS.find(x=>x.id===intent.id);
   if(before.status==='blocked'||before.raw!==intent.raw||!j||before.state.done.includes(j.id)){
     toast('Commission progress changed. Choose again.');open();return;
   }
   if(intent.mode==='sketch')startJob(j.id,true);else selectJob(j,true);
 }
 // a passed drawing whose reward could not be written is paid the next time, never twice
 async function recover(){const passed=(await expedition.book.list()).map(x=>x.passed).filter(id=>JOBS.some(j=>j.id===id));const before=inspect(localStorage);if(before.status==='blocked')return;let s=before.state;for(const id of passed)if(!s.done.includes(id)){const was=s.active;s=complete({...s,active:id},id,true);s.active=was===id?null:was;}if(s.done.length!==before.state.done.length&&write(localStorage,s,before.raw))sync();}
 function drawJob(j){dialog?.close();if(arrived!==j.id||(cam.target&&Math.hypot(cam.target.x-scenes[j.view][2].t[0],cam.target.z-scenes[j.view][2].t[2])>8)){arrived=null;toast('Travel to the commission location first.');return;}expedition.draw({title:j.name,subtitle:j.brief+' '+j.tip,job:j.id,check:(lines,w,h)=>judge(j.id,lines,w,h),onSaved:(verdict)=>{if(!verdict.ok)return 'Sketch saved. '+verdict.hint+' Add to your drawing and save again.';const before=inspect(localStorage),old=before.state;if(before.status==='blocked'){sync();return 'Sketch saved. Commission progress needs recovery; the existing record was kept.';}if(old.done.includes(j.id))return 'Sketch saved. This commission is already credited.';const next=complete(old,j.id,true);if(next.done.length===old.done.length||!write(localStorage,next,before.raw))return 'Sketch saved. Your credits will be added next time you open the city if progress can be recovered.';arrived=null;sync();toast('Commission complete · +'+j.coins+' artist credits');return j.artist+' loves it. +'+j.coins+' artist credits. Hang it in My atelier.';}});}
 function open(){
   sync();
   const d=make(),body=el('div','living-body','',d),board=missionBoard(state,blocked),funds=walletState(localStorage);
   const wallet=el('div','living-wallet','',body);
   el('div','','Artist credits',wallet);
   el('strong','',funds.blocked?'—':funds.credits+' C',wallet);
   if(funds.blocked){
     const warning=el('p','living-mini',blocked?'Commission progress could not be read safely. Existing data has been kept. You can still explore and draw freely.':'Atelier credits need recovery. Existing purchases have been kept. You can still complete commissions.',body);
     warning.setAttribute('role','status');
   }
   const progress=el('section','living-progress','',body);
   progress.setAttribute('aria-label','Commission progress');
   const row=el('div','progress-row','',progress);
   el('strong','',blocked?'Progress unavailable':board.completed.length+' of '+board.total+' commissions complete',row);
   if(!blocked){
     const bar=el('progress','','',progress);bar.max=board.total;bar.value=board.completed.length;bar.setAttribute('aria-label','Completed commissions');
     el('small','',board.earned+' C earned from commissions · '+(board.total-board.completed.length)+' remaining',progress);
   }
   if(switchIntent){
     const target=JOBS.find(j=>j.id===switchIntent.id),prior=JOBS.find(j=>j.id===switchIntent.from);
     if(target&&prior){
       const box=el('section','living-switch','',body);box.setAttribute('aria-label','Confirm commission switch');
       el('h3','','Switch to '+target.name+'?',box);
       el('p','','Your completed work and saved sketches stay safe. '+prior.name+' will become available again.',box);
       const actions=el('div','actions','',box);
       b(actions,'Keep current',()=>{switchIntent=null;open();}).focus();
       b(actions,'Switch commission',confirmSwitch,'primary');
     }
   }
   const active=board.current;
   if(active){
     const a=el('section','living-active','',body);a.setAttribute('aria-label','Current commission');
     el('p','mission-kicker','IN PROGRESS · '+active.coins+' C reward',a);
     el('h3','','Current commission: '+active.name,a);
     el('small','',active.artist+' · '+active.site,a);
     el('p','',active.brief,a);el('p','living-mini',active.tip,a);
     b(a,arrived===active.id?'Start commissioned sketch':'Travel to '+active.site,()=>{switchIntent=null;arrived===active.id?drawJob(active):goJob(active);},'primary');
   }
   if(board.available.length){
     el('h3','living-heading','Available commissions',body);
     board.available.forEach(j=>{
       const card=el('article','living-job','',body);card.setAttribute('aria-label',j.name);
       const av=el('div','living-avatar',j.artist[0],card);av.style.background=colors[JOBS.indexOf(j)];
       const c=el('div','','',card);
       if(board.suggested===j)el('span','mission-next','Suggested next',c);
       el('h3','',j.name,c);el('small','',j.artist+' · '+j.role+' · '+j.coins+' C',c);
       el('span','mission-site',j.site,c);el('p','',j.brief,c);
       const actions=el('div','actions','',c);
       b(actions,'Go & sketch',()=>requestJob(j,'sketch'),'primary').disabled=blocked;
       b(actions,'Accept commission',()=>requestJob(j,'accept')).disabled=blocked;
     });
   }else if(!blocked&&!active){
     const a=el('section','living-active','',body);
     el('h3','','All city commissions complete!',a);
     el('p','','Visit your atelier, explore a new view, or keep sketching freely.',a);
   }
   if(board.completed.length){
     el('h3','living-heading','Completed commissions',body);
     const archive=el('div','living-completed','',body);
     board.completed.forEach(j=>{
       const card=el('article','','',archive);
       el('strong','','✓ '+j.name,card);el('span','',j.coins+' C earned',card);
     });
   }
   const settings=el('details','living-atmos-settings','',body);settings.open=settingsOpen;
   el('summary','','City atmosphere',settings);settings.addEventListener('toggle',()=>{settingsOpen=settings.open;});
   const times=el('div','living-options','',settings);
   for(const [id,label] of [['day','Day'],['sunset','Sunset'],['night','Night'],['auto','Auto']]){
     const x=b(times,label,()=>{settingsOpen=true;automatic=id==='auto';if(automatic){origin=performance.now();setPeriod('day');}else setPeriod(id);open();});
     x.setAttribute('aria-pressed',String(automatic?id==='auto':id===period));
   }
   const weathers=el('div','living-options','',settings);
   for(const [id,label] of [['clear','Clear'],['rain','Rain'],['fog','Mist']]){
     const x=b(weathers,label,()=>{settingsOpen=true;weather=id;syncWeather();open();});
     x.setAttribute('aria-pressed',String(weather===id));
   }
   el('p','living-mini','Fictional clients and local credits. No real money or online purchases.',body);
 }
 sync();recover().catch(()=>{});addEventListener('ps-city-wallet',sync);addEventListener('storage',sync);return {open,startJob};
}
