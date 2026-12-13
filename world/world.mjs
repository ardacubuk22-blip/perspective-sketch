import {readModels} from './perspective-city/model-placement.mjs';
import {cityPlan,cityLot,cityDistrict} from './city-plan.mjs';
import {cameraBox,wireCamera} from './city-camera.mjs';
import {streetView} from './street-view.mjs';
import {artistProfile,artistFigure,readExhibition,saveExhibition,exhibitionDrawings,drawingPreview} from './artist-life.mjs';
import {pose,POSE,objectTransform,cutLegacyImages,localBuildingImage} from './city-object.mjs';
import {openCityStorage} from './city-storage.mjs?v=city-object-1';
import {DESIGN_TOOLS,toolPoints,eraseStroke,newHistory,editHistory,stepHistory} from './workshop-tools.mjs';
import {STUDIES,guide} from './workshop.mjs';
import {WELCOME,wireWelcome,delaraAvatar} from './welcome.mjs';
import {bindPlotDrag} from './placement.mjs';
import {TRANSFER,transfer,validProject,studioAvailable} from './studio-bridge.mjs?v=city-object-1';
import * as B from './builder.mjs?v=city-object-1';
import {cityArt,cityViewport} from './city.mjs';
import {briefing} from './briefing.mjs';
import {KEY,MISSIONS,TARGETS,PALETTE,fresh,validate,dropped,current,completed,trace,importCar,addArt,undoArt,finishArt,exhibit,path,beginPractice,practiceTrace} from './engine.mjs';
import {readStored,protect} from './recovery.mjs';
const $=id=>document.getElementById(id),app=$('app');let s=fresh(),screen='map',reward='',active=null,color=PALETTE[0],width=5,practice=null;
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const chapterStore=readStored(localStorage,KEY);s=validate(chapterStore.parsed);const chapterGuard=protect(localStorage,KEY,chapterStore,chapterStore.raw!==null&&dropped(chapterStore.parsed,s));
const cityStore=openCityStorage(localStorage);let growth=cityStore.state;
let district=0,editing=null,draft=[],draftName='',draftImage=null,draftProject=null,buildColor=B.COLORS[0],buildWidth=7,moving=null,buildNotice=cityStore.recovered?'Your saved city needed repair. The original snapshot is still on this device.':'';
const repairNote=chapterGuard.backupKey?' A copy of the damaged save is kept on this device.':'';
function save(){if(!chapterGuard.ok){$('storage').textContent='Saved progress could not be protected, so it was not overwritten. Export artwork before leaving.';return}try{localStorage.setItem(KEY,JSON.stringify(s));$('storage').textContent='Progress saved on this device.'+repairNote}catch{$('storage').textContent='Storage unavailable. Export artwork before leaving.'}}
function sync(){const n=importCar(s,read('ps-car-mission-v1'));if(n!==s){s=n;reward='Concept car unlocked!';save();}}
sync();window.addEventListener('pageshow',()=>{sync();if(screen==='map')renderMap()});
const safe=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stroke=(p,c,w=3,d='')=>'<path d="'+path(p)+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round" '+(d?'stroke-dasharray="'+d+'"':'')+'/>';
const paper='<rect width="640" height="380" fill="#f4f4f0"/><path d="M0 125H640" stroke="#b6bfb7" stroke-dasharray="6 6"/>';
let mood='day',stopWelcome=null,selectedCityPlot=null;
const camera={x:1180,y:673,zoom:1};
const resetCamera=()=>Object.assign(camera,{x:1180,y:673,zoom:1});
window.addEventListener('pagehide',()=>stopWelcome?.());
function frame(body,side){stopWelcome?.();stopWelcome=null;document.body.classList.remove('map-mode');delete app.dataset.cityMode;app.onkeydown=null;app.dataset.screen=screen;app.innerHTML='<div class="layout"><section class="scene">'+body+'</section><aside class="panel">'+side+'</aside></div>';$('home').hidden=screen==='map';fitBoard();}
function missionBrief(id){const b=briefing(id);return b?'<div class="brief"><span class="brief-mentor">Delara · Studio mentor</span><p>'+safe(b.line)+'</p><dl><div><dt>Draw</dt><dd>'+safe(b.goal)+'</dd></div><div><dt>Unlock</dt><dd>'+safe(b.reward)+'</dd></div></dl></div>':'<p>Your five missions are complete. Keep expanding your city with your own art.</p>';}
function fitCityScene(){
 if(screen==='street'){paintStreet();return;}
 if(screen!=='map'&&screen!=='expansion')return;
 const stage=app.querySelector('.world-stage'),svg=stage?.querySelector('.city-map');
 if(!svg)return;
 const fit=cityViewport(stage.clientWidth,stage.clientHeight);
 if(screen==='map'){svg.setAttribute('viewBox',fit.join(' '));return;}
 svg.setAttribute('viewBox',cameraBox(camera,stage.clientWidth,stage.clientHeight).join(' '));
 svg.toggleAttribute('data-close',camera.zoom>=2.2);
}
new ResizeObserver(fitCityScene).observe(app);
function renderMap(){
  stopWelcome?.();stopWelcome=null;
  screen='map';delete app.dataset.cityMode;active=null;practice=null;
  const id=current(s), m=MISSIONS.find(x=>x.id===id), n=MISSIONS.filter(x=>completed(s,x.id)).length;
  document.body.classList.add('map-mode');app.dataset.screen='map';app.dataset.mood=mood;$('home').hidden=true;
  app.innerHTML='<div class="world-stage">'+cityArt(s,mood)+'</div>'+
    '<div class="map-progress label" aria-label="Chapter progress"><b>'+n+' / 5</b></div>'+
    (reward?'<p class="map-toast notice" role="status">✓ '+safe(reward)+'</p>':'')+
    '<nav class="map-rail" aria-label="World tools">'+
      '<button id="world-welcome" class="world-guide-button" aria-haspopup="dialog" aria-controls="welcome-dialog" aria-label="Delara, World guide">'+delaraAvatar()+'<span>Delara</span></button>'+
      '<button id="world-missions" aria-expanded="false" aria-controls="world-drawer">Missions</button><button id="world-life">Artist Life</button>'+
      (!m?'<button id="world-gallery">Gallery</button>':'')+
      '<div class="map-light" role="group" aria-label="City lighting"><button id="city-day" aria-pressed="'+(mood==='day')+'" aria-label="Day">☀</button><button id="city-night" aria-pressed="'+(mood==='night')+'" aria-label="Night">☾</button></div></nav>'+
    '<section class="map-drawer panel" id="world-drawer" aria-labelledby="world-drawer-title" hidden>'+
      '<div class="map-drawer-head"><h2 id="world-drawer-title">Missions</h2><button id="world-close" aria-label="Close missions">×</button></div>'+
      missionBrief(id)+'<button class="world-learn" id="play">'+(m?'Learn · '+m.name:'Visit your gallery')+' →</button>'+
      '<div class="chain" aria-label="Chapter mission path">'+MISSIONS.map((q,i)=>{
        const done=completed(s,q.id);
        return '<div class="mission '+(done?'done':id===q.id?'active':'')+'"><i>'+(done?'✓':i+1)+'</i><div><b>'+q.name+'</b>'+
        (done?'':'<small>'+(q.id===id?q.skill:'Locked')+'</small>')+'</div>'+
        (done&&(q.id==='road'||q.id==='house')?'<button class="practice" data-practice="'+q.id+'" aria-label="Practice '+q.name+' again">Practice</button>':'')+'</div>';
      }).join('')+'</div></section>'+
    '<button class="cta map-build" id="expand">Build your city →</button>'+
    '<dialog class="welcome-story" id="welcome-dialog" aria-labelledby="welcome-title"><div class="welcome-character">'+delaraAvatar()+'<p class="kicker">DELARA · WORLD GUIDE</p></div>'+
    '<h2 id="welcome-title">A world made by artists</h2><p>'+safe(WELCOME)+'</p>'+
    '<p id="welcome-status" role="status"></p><div class="welcome-actions"><button id="welcome-play">Play voice</button>'+
    '<button class="cta" id="welcome-close">Back to the map</button></div></dialog>';
  fitCityScene();
  const toggle=$('world-missions'), drawer=$('world-drawer');
  function setDrawer(open){drawer.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open)$('world-close').focus();else toggle.focus();}
  stopWelcome=wireWelcome({opener:$('world-welcome'),dialog:$('welcome-dialog'),play:$('welcome-play'),
    close:$('welcome-close'),status:$('welcome-status'),stopOther:()=>{drawer.hidden=true;toggle.setAttribute('aria-expanded','false');}});

  toggle.onclick=()=>setDrawer(drawer.hidden);$('world-close').onclick=()=>setDrawer(false);
  app.onkeydown=e=>{if(e.key==='Escape'&&!drawer.hidden){e.preventDefault();setDrawer(false);}};
  $('expand').onclick=()=>{moving=null;renderExpansion();};$('world-life').onclick=renderArtistLife;
  if($('world-gallery'))$('world-gallery').onclick=()=>{reward='';renderGallery();};
  for(const mode of ['day','night'])$('city-'+mode).onclick=()=>{
    mood=mode;app.dataset.mood=mode;app.querySelector('.world-stage').innerHTML=cityArt(s,mode);fitCityScene();
    for(const key of ['day','night'])$('city-'+key).setAttribute('aria-pressed',String(key===mode));
  };
  $('play').onclick=()=>{reward='';if(id==='car'){location.href='../car-mission/?world=1';return;}if(id==='road'||id==='house')renderTrace(id);else if(id==='atelier')renderArt();else renderGallery();};
  for(const b of app.querySelectorAll('[data-practice]'))b.onclick=()=>{practice=beginPractice(s,b.dataset.practice);if(practice){reward='';renderTrace(practice.id);}};
}
const portrait=window.matchMedia('(max-width: 740px) and (orientation: portrait)');
function fitBoard(){const b=$('board');if(!b)return;const box=(screen==='builder'||screen==='interior')?'0 0 640 640':portrait.matches?(screen==='house'?'90 -65 440 550':screen==='road'?'65 -85 510 640':'0 0 640 380'):'0 0 640 380';b.setAttribute('viewBox',box);b.style.aspectRatio=box.split(' ').slice(2).join(' / ');}
portrait.addEventListener('change',()=>{if(!active)fitBoard();});
function board(inner){return '<svg class="board" id="board" viewBox="0 0 640 380" tabindex="0" aria-label="Drawing canvas">'+paper+inner+'<path id="live" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
function bindBoard(f,c,w,maxY=380,preview=a=>a){const b=$('board');function point(e){const p=b.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=b.getScreenCTM();if(!m)return null;const q=p.matrixTransform(m.inverse());return [Math.max(0,Math.min(640,q.x)),Math.max(0,Math.min(maxY,q.y))];}b.onpointerdown=e=>{if(active||e.button!==0)return;const p=point(e);if(!p)return;e.preventDefault();active={id:e.pointerId,points:[p]};b.setPointerCapture(e.pointerId);};b.onpointermove=e=>{if(active?.id!==e.pointerId)return;const p=point(e),a=active.points;if(!p)return;if(a.length<((screen==='builder'||screen==='interior')?127:255)&&Math.hypot(p[0]-a.at(-1)[0],p[1]-a.at(-1)[1])>.5)a.push(p);const live=preview(a);if(live.length)$('live').setAttribute('d',path(live));else $('live').removeAttribute('d');$('live').setAttribute('stroke',c());$('live').setAttribute('stroke-width',w());};b.onpointerup=e=>{if(active?.id!==e.pointerId)return;const a=active.points,p=point(e);active=null;if(p)a.push(p);$('live').removeAttribute('d');f(a);fitBoard();};b.onpointercancel=b.onlostpointercapture=e=>{if(active?.id===e.pointerId){active=null;$('live').removeAttribute('d');}};}
function renderTrace(id){screen=id;const replay=practice?.id===id,lines=replay?practice.lines:s[id],n=lines.length,targets=TARGETS[id],m=MISSIONS.find(q=>q.id===id),target=targets[n];frame(board((id==='house'?'<path d="M265 185L500 125M265 320L500 125M125 185L500 125" stroke="#9caea5" stroke-dasharray="5 7" fill="none"/><circle cx="500" cy="125" r="4" fill="#bb8640"/>':'<circle cx="320" cy="125" r="4" fill="#bb8640"/>')+'<g opacity=".28">'+targets.map(t=>stroke(t,'#879d92',2)).join('')+'</g>'+lines.map(p=>stroke(p,'#31474c',3)).join('')+stroke(target,'#bb8640',4,'7 6')+'<circle cx="'+target[0][0]+'" cy="'+target[0][1]+'" r="5" fill="#bb8640"/>'),'<span class="kicker">'+(replay?'PRACTICE · PROGRESS PROTECTED':'MISSION '+(id==='road'?'01':'02'))+'</span><h1>'+m.name+'</h1><p>'+ (id==='road'?'All receding lines meet at one vanishing point. Follow the gold line.':'Connect edges toward the same vanishing point to create depth. Follow the gold line.')+'</p><div class="label"><span>Lines drawn</span><b>'+n+' / '+targets.length+'</b></div><div class="progress"><i style="width:'+n/targets.length*100+'%"></i></div><p class="notice" id="feedback" role="status">Trace the gold line.</p><button id="hint">Show reference</button>');$('hint').onclick=()=>{$('feedback').textContent='Start at the gold dot and follow the whole dashed line. Either direction is accepted.';};bindBoard(p=>{const before=replay?practice:s,next=replay?practiceTrace(practice,p):trace(s,id,p);if(next===before){$('feedback').textContent='Try again. Follow the full gold line, at your own pace.';return;}if(replay){practice=next;if(practice.lines.length===targets.length){reward='Practice complete! Your city and saved progress are unchanged.';renderMap();return;}}else{s=next;save();}if(!replay&&current(s)!==id){reward=m.reward+' unlocked!';renderMap();return;}renderTrace(id);$('feedback').textContent='Nice work! Next line.';},()=> '#31474c',()=>3);}
function artSvg(){return s.art.map(a=>stroke(a.points,a.color,a.width)).join('')}
function renderArt(){screen='atelier';frame(board(artSvg())+'<div class="tools" id="colors"></div><div class="tools" id="brushes"></div><button id="undo-art">↶ Undo stroke</button>','<span class="kicker">MISSION 04 · FREE CREATION</span><h1>Make it yours.</h1><p>Create a small original artwork. Any style is welcome. No automatic artistic grading.</p><p class="notice" id="feedback" role="status">'+s.art.length+' strokes saved. Add at least three meaningful strokes to unlock your studio.</p><button class="cta" id="finish" '+(s.art.length<3?'disabled':'')+'>Open your studio →</button>');for(const c of PALETTE){const b=document.createElement('button');b.className='swatch';b.style.background=c;b.setAttribute('aria-label','Colour '+c);b.setAttribute('aria-pressed',String(c===color));b.onclick=()=>{color=c;renderArt()};$('colors').append(b);}for(const [w,t] of [[2,'Pencil'],[5,'Ink'],[12,'Marker']]){const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',String(w===width));b.onclick=()=>{width=w;renderArt()};$('brushes').append(b);} $('undo-art').disabled=!s.art.length;$('undo-art').onclick=()=>{s=undoArt(s);save();renderArt();};$('finish').onclick=()=>{const n=finishArt(s);if(n!==s){s=n;reward='Your personal studio unlocked!';save();renderMap();}};bindBoard(p=>{const n=addArt(s,{color,width,points:p});if(n===s){$('feedback').textContent='Draw a longer line, or save your finished work.';return;}s=n;save();renderArt();},()=>color,()=>width);}
function renderGallery(){screen='gallery';frame('<svg viewBox="0 0 640 380" class="artframe" role="img" aria-label="Your actual drawing"><rect width="640" height="380" fill="#f4f4f0"/>'+artSvg()+'</svg>','<span class="kicker">MISSION 05 · EXHIBITION</span><h1>'+(s.exhibit?safe(s.exhibit):'Exhibit your work')+'</h1><p>Your actual drawing, not an automatically generated replacement.</p>'+(s.exhibit?'<button id="export" class="cta">Save original artwork ↓</button>':'<label for="name">Artwork title</label><input id="name" type="text" maxlength="64" placeholder="My first artwork"><button id="publish" class="cta" style="margin-top:10px">Open my gallery →</button><p id="feedback" class="notice" role="status"></p>'));if(s.exhibit){$('export').onclick=()=>{const url=URL.createObjectURL(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380"><rect width="640" height="380" fill="#f4f4f0"/>'+artSvg()+'</svg>'],{type:'image/svg+xml'})),a=document.createElement('a');a.href=url;a.download='my-artist-world.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};}else $('publish').onclick=()=>{const n=exhibit(s,$('name').value);if(n===s){$('feedback').textContent='Give your artwork a title first.';return;}s=n;reward='Your gallery is open!';save();renderMap();};}

function saveGrowth(n){
 const result=cityStore.write(n);
 if(result==='saved'){growth=n;return true}
 buildNotice=result==='changed'?'This city was changed in another tab. Nothing was overwritten.':'Storage is unavailable. Your saved city is unchanged.';
 return false;
}
function selectPlot(id){if(!allowedPlot(id))return;if(moving!==null){const n=B.move(growth,moving,id);if(n===growth)return;if(saveGrowth(n)){moving=null;buildNotice='Artwork moved to its new plot.';}renderExpansion();return;}editing=id;study='blank';designTool='free';buildHistory=newHistory();insideHistory=newHistory();draftImage=growth.plots[id]?.image||null;draftProject=growth.plots[id]?.project||null;draft=growth.plots[id]?.ink?.map(a=>({...a,points:a.points.map(p=>[...p])}))||[];draftName=growth.plots[id]?.name||'';renderBuilder();}
function allowedPlot(id){return Number.isInteger(id)&&id>=district*6&&id<district*6+6&&B.unlocked(growth,district);}
let streetStop=0,streetFrog=false,streetPortrait=null;
function paintStreet(force=false){
 const stage=app.querySelector('.street-stage');if(!stage)return;
 const portrait=stage.clientWidth<stage.clientHeight;
 if(!force&&portrait===streetPortrait)return;streetPortrait=portrait;
 stage.innerHTML=streetView(growth,district,streetStop,streetFrog,portrait).replace('</svg>',artistFigure(artistProfile(localStorage),portrait?300:480,portrait?650:430,portrait?.83:.75)+'</svg>');
 cutLegacyImages(stage);
}
function renderStreet(){
 screen='street';active=null;editing=null;selectedCityPlot=null;app.onkeydown=null;
 document.body.classList.add('map-mode');app.dataset.screen='street';delete app.dataset.cityMode;app.dataset.mood=mood;$('home').hidden=true;
 app.innerHTML='<div class="world-stage street-stage"></div><div class="map-progress label">Street '+(streetStop+1)+' / 3</div>'+
 '<nav class="map-rail" aria-label="Street camera"><button id="street-back">City map</button><button id="street-eye" aria-pressed="'+!streetFrog+'">Eye level</button><button id="street-frog" aria-pressed="'+streetFrog+'">Low view</button><button id="street-life">Artist Life</button></nav>'+
 '<section class="street-controls" aria-label="Walk along your street"><h2>'+safe(B.DISTRICTS[district])+'</h2><p id="street-status" aria-live="polite">Explore your own artwork from '+(streetFrog?'a low viewpoint':'eye level')+'.</p><div><button id="street-prev" aria-label="Previous street position" '+(streetStop===0?'disabled':'')+'>←</button><button id="street-next" aria-label="Next street position" '+(streetStop===2?'disabled':'')+'>Walk forward →</button></div></section>';
 paintStreet(true);
 $('street-back').onclick=()=>{renderExpansion();$('city-street').focus()};$('street-life').onclick=renderArtistLife;
 const change=(id,fn)=>$(id).onclick=()=>{fn();renderStreet();const b=$(id);if(b.disabled)$(id==='street-next'?'street-prev':'street-next').focus();else b.focus()};
 change('street-eye',()=>streetFrog=false);change('street-frog',()=>streetFrog=true);
 change('street-prev',()=>streetStop=Math.max(0,streetStop-1));change('street-next',()=>streetStop=Math.min(2,streetStop+1));
 app.onkeydown=e=>{if(e.key==='Escape')$('street-back').click()};
}
function lifeStudio(id){
 if(!Number.isInteger(id)||!growth.plots[id])return;
 district=Math.floor(id/6);if(!allowedPlot(id))return;
 const p=growth.plots[id];if(validProject(p.project)&&canOpenStudio()){editing=id;draftProject=p.project;openStudio()}else{selectPlot(id)}
}
function renderArtistLife(){
 screen='life';active=null;moving=null;editing=null;
 const profile=artistProfile(localStorage),places=Object.keys(growth.plots).map(Number).filter(id=>Number.isInteger(id)&&B.unlocked(growth,Math.floor(id/6)));
 const scene='<svg class="life-scene" viewBox="0 0 720 450" role="img" aria-label="Your artist in your city">'+
 '<rect width="720" height="450" fill="#e9dfc5"/><path d="M0 260H720V450H0Z" fill="#a6b69c"/><path d="M260 450L340 260H380L460 450Z" fill="#d6c9a5"/>'+
 '<g transform="translate(185 260) scale(1.2)">'+(places.length?B.cityObject(growth.plots[places[0]],0,0):'<path d="M-75 0L0 -35 75 0 0 35Z" fill="#d8d8b2" stroke="#789078" stroke-dasharray="5 4"/>')+'</g>'+
 '<g transform="translate(540 285) scale(1.05)">'+(places.length>1?B.cityObject(growth.plots[places[1]],0,0):'<path d="M-75 0L0 -35 75 0 0 35Z" fill="#d8d8b2" stroke="#789078" stroke-dasharray="5 4"/>')+'</g>'+
 artistFigure(profile,360,380,1.35)+'</svg>';
 frame(scene,'<span class="kicker">ARTIST LIFE</span><h1>Your creative life.</h1><p>Live among the things you made.</p><div class="life-actions"><button class="cta" id="life-walk">Walk through my city</button><button id="life-build">Create a place</button>'+
 (profile.adult?'<button id="life-studio">My Studio</button><button id="life-exhibition">My private exhibition</button>':'')+
 (s.exhibit?'<button id="life-chapter-gallery">Chapter gallery</button>':'')+'</div><h2>My places · '+places.length+'</h2><div class="life-places">'+
 (places.length?places.map(id=>'<button data-life-place="'+id+'">'+safe(growth.plots[id].name)+' <span>Enter →</span></button>').join(''):'<p>Draw and place your first creation to make this city yours.</p>')+'</div><button id="life-back">Back to world</button>');
 cutLegacyImages(app);
 $('life-walk').onclick=()=>{streetStop=0;streetFrog=false;renderStreet()};$('life-build').onclick=()=>renderExpansion();$('life-back').onclick=renderMap;
 if($('life-studio'))$('life-studio').onclick=()=>{location.href='../studio/'};
 if($('life-exhibition'))$('life-exhibition').onclick=renderLifeExhibition;
 if($('life-chapter-gallery'))$('life-chapter-gallery').onclick=renderGallery;
 for(const el of app.querySelectorAll('[data-life-place]'))el.onclick=()=>renderLifePlace(Number(el.dataset.lifePlace));
}
function renderLifePlace(id){
 const p=growth.plots[id];if(!p||!B.unlocked(growth,Math.floor(id/6))){renderArtistLife();return}
 screen='life-place';district=Math.floor(id/6);
 const interior=Array.isArray(p.inside)&&p.inside.length;
 frame('<svg class="life-scene" viewBox="0 0 640 640" role="img" aria-label="'+safe(p.name)+'">'+
 '<rect width="640" height="640" fill="#f4f4f0"/>'+(interior?B.inkSVG(p.inside):'<g transform="translate(320 390) scale(3.6)">'+B.cityObject(p,0,0)+'</g>')+
 '</svg>','<span class="kicker">MY PLACE</span><h1>'+safe(p.name)+'</h1><p>'+(interior?'Your saved interior.':'Your actual city artwork. Create an interior to make this a place to live.')+'</p><button class="cta" id="life-place-edit">'+(validProject(p.project)&&canOpenStudio()?'Open original Studio drawing':'Open creation')+'</button><button id="life-place-interior">Design interior</button><button id="life-place-back">Back to Artist Life</button>');
 cutLegacyImages(app);
 $('life-place-edit').onclick=()=>lifeStudio(id);
 $('life-place-interior').onclick=()=>{selectPlot(id);openInterior()};
 $('life-place-back').onclick=renderArtistLife;
}
async function renderLifeExhibition(){
 if(!artistProfile(localStorage).adult){renderArtistLife();return}
 screen='life-exhibition';
 const prior=readExhibition(localStorage);
 frame('<section class="life-gallery" id="life-gallery" aria-label="My private gallery"><h2 id="life-gallery-title">'+safe(prior.title)+'</h2><p id="life-gallery-status" role="status">Reading your local artwork…</p><div id="life-wall" class="life-wall"></div></section>',
 '<span class="kicker">PRIVATE EXHIBITION</span><h1>Curate your art.</h1><p>Choose up to six of your Studio drawings. Your exhibition stays on this device.</p><label for="life-ex-title">Exhibition name</label><input id="life-ex-title" maxlength="64" value="'+safe(prior.title)+'"><div id="life-ex-choices" class="life-choices"></div><button class="cta" id="life-ex-save" disabled>Save my exhibition</button><p id="life-ex-feedback" role="status"></p><button id="life-ex-back">Back to Artist Life</button>');
 $('life-ex-back').onclick=renderArtistLife;
 const root=$('life-gallery'),status=$('life-gallery-status'),wall=$('life-wall'),choices=$('life-ex-choices'),save=$('life-ex-save'),feedback=$('life-ex-feedback'),title=$('life-ex-title');
 const alive=()=>root.isConnected&&screen==='life-exhibition'&&artistProfile(localStorage).adult;
 const rows=await exhibitionDrawings(localStorage,globalThis.indexedDB,prior.ids);
 if(!alive())return;
 const available=new Map(),chosen=new Set(prior.ids);
 let snapshot=prior;
 const renderWall=()=>{wall.replaceChildren();for(const id of chosen){const r=available.get(id);if(!r)continue;const card=document.createElement('figure');if(r.src){const image=document.createElement('img');image.src=r.src;image.alt='';card.append(image)}else{const blank=document.createElement('div');blank.className='life-preview-missing';blank.textContent='Preview unavailable';card.append(blank)}const caption=document.createElement('figcaption');caption.textContent=r.title;card.append(caption);wall.append(card)}$('life-gallery-title').textContent=title.value.trim()||'My exhibition';status.textContent=chosen.size+' / 6 artworks selected';save.disabled=!snapshot.ok||chosen.size<1||chosen.size>6||!title.value.trim()||[...chosen].some(id=>!available.has(id));};
 for(const row of rows){if(!alive())return;const src=await drawingPreview(row.raw);if(!alive())return;available.set(row.id,{...row,src});}
 for(const id of [...chosen])if(!available.has(id))chosen.delete(id);
 for(const row of available.values()){const label=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span');input.type='checkbox';input.checked=chosen.has(row.id);name.textContent=row.title;label.append(input,name);choices.append(label);input.onchange=()=>{if(input.checked&&chosen.size===6){input.checked=false;feedback.textContent='Choose at most six artworks.';return}if(input.checked)chosen.add(row.id);else chosen.delete(row.id);feedback.textContent='';renderWall()}}
 title.oninput=renderWall;save.onclick=()=>{if(!alive())return;if(saveExhibition(localStorage,snapshot,title.value,[...chosen],available)){snapshot=readExhibition(localStorage);feedback.textContent='Your private exhibition is saved.'}else feedback.textContent='Could not save. Your previous exhibition is unchanged.';renderWall()};
 renderWall();
 if(!rows.length){status.textContent='No saved Studio drawings yet. Create and save one in Studio.';const b=document.createElement('button');b.textContent='Open Studio';b.onclick=()=>location.assign('../studio/');choices.append(b)}
 if(!prior.ok)feedback.textContent='The previous exhibition could not be read. It has not been overwritten.';
}
function renderExpansion(remembered=null,focusDistrict=false){
 stopWelcome?.();stopWelcome=null;
 screen='expansion';active=null;editing=null;selectedCityPlot=null;resetCamera();
 document.body.classList.add('map-mode');app.dataset.screen='map';app.dataset.cityMode='plots';app.dataset.mood=mood;$('home').hidden=true;
 let models={};try{models=readModels(localStorage).plots}catch{}
 app.innerHTML='<div class="world-stage metro-stage">'+cityPlan(growth,null,models)+'</div>'+
  '<div class="map-progress label" aria-label="District creations"><b>'+B.built(growth,district)+' / 6</b></div>'+
  (buildNotice?'<p class="map-toast notice" role="status">'+safe(buildNotice)+'</p>':'')+
  '<nav class="map-rail" aria-label="City map tools"><button type="button" id="back-city">World</button>'+
  '<button type="button" id="city-zoom-in" aria-label="Zoom in">+</button><button type="button" id="city-zoom-out" aria-label="Zoom out">−</button>'+
  '<button type="button" id="city-fit">Overview</button><button type="button" id="city-street">Street view</button>'+
  '<details id="city-plot-menu"><summary>Plots</summary><div class="city-menu-actions">'+
  Array.from({length:6},(_,i)=>'<button data-plot-choice="'+(district*6+i)+'">Plot '+(i+1)+'</button>').join('')+'</div></details></nav>'+
  '<div class="city-district-tools" role="group" aria-label="Districts">'+B.DISTRICTS.map((name,i)=>'<button data-district="'+i+'" aria-label="'+name+'" aria-pressed="'+(i===district)+'" '+(B.unlocked(growth,i)?'':'disabled')+'>District '+(i+1)+'</button>').join('')+
  '</div><section class="city-plot-drawer" id="city-plot-drawer" aria-labelledby="city-plot-heading"><h2 id="city-plot-heading">'+B.DISTRICTS[district]+'</h2><p id="city-plot-copy">Pinch or drag to explore. Choose a plot to build.</p>'+
  '<div id="city-plot-tools" hidden><button id="city-plot-studio" class="cta">Open Studio</button><button id="city-plot-edit">Quick Sketch</button><button id="city-study-plot" hidden>Study my artwork</button><button id="city-model-plot">Build 3D model</button><button id="city-fit-object" hidden>Adjust placement</button><button id="city-import" hidden>Import image</button></div><div id="city-pose" hidden></div></section>';
 const map=app.querySelector('.city-map');map.setAttribute('aria-label','Artist City and available plots');
 const stage=map.parentElement;wireCamera(stage,camera,fitCityScene);cutLegacyImages(map);
 const zoom=amount=>{camera.zoom=Math.max(.8,Math.min(8,camera.zoom*amount));fitCityScene()};
 function choose(id){
  if(!Number.isInteger(id)||id<0||id>=18||!B.unlocked(growth,Math.floor(id/6)))return;
  const nextDistrict=Math.floor(id/6);
  if(nextDistrict!==district){district=nextDistrict;renderExpansion(id);return;}
  $('city-plot-menu').open=false;selectedCityPlot=id;
  const [x,y]=cityLot(id);Object.assign(camera,{x,y:y-58,zoom:3.1});fitCityScene();
  $('city-pose').hidden=true;stage.classList.remove('fitting-object');
  app.querySelectorAll('[data-plot]').forEach(el=>el.toggleAttribute('data-drop-target',Number(el.dataset.plot)===id));
  const saved=growth.plots[id];
  $('city-plot-heading').textContent=saved?saved.name:'Plot '+(id%6+1);
  $('city-plot-copy').textContent=saved?.project?'Reopen the original drawing with its layers.':saved?.image?'This earlier artwork has a preview only.':saved?'View or edit the artwork on this plot.':'Draw on this plot or open the full Studio.';
  $('city-plot-tools').hidden=false;$('city-plot-studio').hidden=!canOpenStudio()||!!(saved&&!saved.project);
  $('city-plot-studio').textContent=saved?.project?'Edit in Studio':'Open Studio';
  $('city-plot-edit').textContent=saved?.image?'View or move artwork':saved?'Edit artwork':'Quick Sketch';
  $('city-fit-object').hidden=!saved;$('city-study-plot').hidden=!saved;$('city-model-plot').textContent=models[id]?'View 3D model':'Build 3D model';
  $('city-import').hidden=!!saved||!canOpenStudio();
 }
 for(const el of app.querySelectorAll('[data-plot],[data-plot-choice]')){
  const id=Number(el.dataset.plot??el.dataset.plotChoice);el.onclick=()=>choose(id);
  if(el.dataset.plot!==undefined)el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(id);}};
 }
 for(const el of app.querySelectorAll('[data-district]'))el.onclick=()=>{const id=Number(el.dataset.district);if(B.unlocked(growth,id)){district=id;buildNotice='';renderExpansion(null,true);}};
 $('city-plot-edit').onclick=()=>{if(allowedPlot(selectedCityPlot))selectPlot(selectedCityPlot);};
 $('city-plot-studio').onclick=()=>{if(canOpenStudio()&&allowedPlot(selectedCityPlot)&&(!growth.plots[selectedCityPlot]||growth.plots[selectedCityPlot].project)){editing=selectedCityPlot;draftProject=growth.plots[editing]?.project||null;openStudio();}};
 $('city-zoom-in').onclick=()=>zoom(1.38);$('city-zoom-out').onclick=()=>zoom(1/1.38);
 $('city-fit-object').onclick=()=>adjustObject(selectedCityPlot,map);
 $('city-study-plot').onclick=()=>{if(allowedPlot(selectedCityPlot)&&growth.plots[selectedCityPlot])location.href='perspective-city/?plot='+selectedCityPlot;};
 $('city-model-plot').onclick=()=>{if(allowedPlot(selectedCityPlot))location.href='perspective-city/?plot='+selectedCityPlot+'&model=1';};
 $('city-import').onclick=()=>openBuildingImport(selectedCityPlot);
 $('city-fit').onclick=()=>renderExpansion();$('city-street').onclick=()=>{streetStop=0;streetFrog=false;renderStreet()};
 $('back-city').onclick=renderMap;app.onkeydown=e=>{if(e.key==='Escape'&&selectedCityPlot!==null){if(!$('city-pose').hidden)$('pose-cancel').click();else $('city-fit').click();}};
 if(Number.isInteger(remembered)&&allowedPlot(remembered))choose(remembered);
 else if(focusDistrict){const [x,y]=cityDistrict(district);Object.assign(camera,{x,y,zoom:2.6});fitCityScene();}
 else fitCityScene();
}
function openBuildingImport(id){
 if(!allowedPlot(id)||growth.plots[id]||!canOpenStudio())return;
 const card=$('city-pose');$('city-plot-tools').hidden=true;
 card.innerHTML='<label for="plot-file">Building image (PNG, JPEG, WebP)</label><input type="file" id="plot-file" accept="image/png,image/jpeg,image/webp"><label class="remove-paper"><input type="checkbox" id="plot-paper"> Remove plain light paper</label><p id="pose-status" role="status"></p><div class="pose-actions"><button id="pose-cancel">Cancel</button><button class="cta" id="plot-use-file">Use image</button></div>';
 card.hidden=false;
 $('pose-cancel').onclick=()=>{card.hidden=true;$('city-plot-tools').hidden=false;$('city-import').focus();};
 $('plot-use-file').onclick=async()=>{
  const button=$('plot-use-file'),input=$('plot-file'),file=input.files[0];
  button.disabled=true;
  try{
   const result=await localBuildingImage(file,$('plot-paper').checked);
   if(!button.isConnected||card.hidden||selectedCityPlot!==id||!allowedPlot(id)||growth.plots[id])return;
   editing=id;draft=[];draftName=file.name.replace(/\.[^.]+$/,'').trim().slice(0,48)||'My building';draftProject=null;draftImage=result;screen='builder';renderStudioPreview();
  }catch(err){if(button.isConnected)$('pose-status').textContent=err.message||'This image could not be opened.';}
  finally{button.disabled=false;}
 };
 $('plot-file').focus();
}
function adjustObject(id,map){
 if(!allowedPlot(id)||!growth.plots[id])return;
 const card=$('city-pose'),stage=map.parentElement,[x,y]=cityLot(id);
 const lot=map.querySelector('[data-plot="'+id+'"]'),group=lot?.querySelector('[data-city-art]');
 if(!group)return;
 const prior=pose(growth.plots[id].pose);let next={...prior},dragging=null;
 Object.assign(camera,{x,y:y-70,zoom:4.5});fitCityScene();
 stage.classList.add('fitting-object');$('city-plot-tools').hidden=true;app.querySelector('.map-toast')?.setAttribute('hidden','');
 const copy=$('city-plot-copy').textContent;
 $('city-plot-copy').textContent='Drag the artwork. Use the handles or sliders. Shift + arrow keys nudge when a slider is focused.';
 card.innerHTML='<div class="pose-controls">'+
 [['scale','Size',35,230],['angle','Rotate',-45,45],['lean','Perspective tilt',-32,32],['depth','Height',55,145]].map(([k,label,min,max])=>'<label>'+label+'<input type="range" data-pose="'+k+'" min="'+min+'" max="'+max+'" value="'+next[k]+'"></label>').join('')+
 '</div><p id="pose-status" role="status"></p><div class="pose-actions"><button id="pose-cancel">Cancel</button><button id="pose-reset">Reset</button><button class="cta" id="pose-save">Save placement</button></div>';
 card.hidden=false;
 const NS='http://www.w3.org/2000/svg',handles=document.createElementNS(NS,'g');handles.setAttribute('class','pose-handles');map.append(handles);
 const show=placement=>{
  group.setAttribute('transform',objectTransform(x,y,placement));
  const shadow=lot.querySelector('.object-contact');
  if(shadow){shadow.setAttribute('cx',x+placement.x);shadow.setAttribute('cy',y+placement.y+2);shadow.setAttribute('rx',24*placement.scale/100);}
 };
 const update=()=>{
  show(next);
  const r=Math.max(70,72*next.scale/100),ny=Math.min(-68,-96*next.scale*next.depth/10000);
  handles.setAttribute('transform','translate('+(x+next.x)+' '+(y+next.y)+') rotate('+next.angle+')');
  handles.innerHTML='<path d="M'+(-r)+' '+ny+'H'+r+'V10H'+(-r)+'Z" fill="transparent" class="move-area" data-grip="move"/><g data-grip="scale"><circle cx="'+r+'" cy="'+ny+'" r="33" class="grip-hit"/><circle cx="'+r+'" cy="'+ny+'" r="11"/><path d="m'+(r-4)+' '+(ny+4)+' 8 -8m-5 0h5v5"/></g><g data-grip="angle"><circle cx="'+(-r)+'" cy="'+ny+'" r="33" class="grip-hit"/><circle cx="'+(-r)+'" cy="'+ny+'" r="11"/><path d="M'+(-r-4)+' '+ny+'a4 4 0 1 1 3 4m-3 -4v-5m0 5h5"/></g>';
  for(const e of card.querySelectorAll('[data-pose]'))e.value=next[e.dataset.pose];
 };
 const point=(e)=>new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse());
 handles.onpointerdown=e=>{
  const type=e.target.closest('[data-grip]')?.getAttribute('data-grip');
  if(e.button!==0||dragging||!type)return;
  const p=point(e),cx=x+next.x,cy=y+next.y;
  dragging={id:e.pointerId,type,p,before:{...next},cx,cy};e.stopPropagation();e.preventDefault();handles.setPointerCapture(e.pointerId);
 };
 handles.onpointermove=e=>{
  if(dragging?.id!==e.pointerId)return;
  const p=point(e),{type,p:start,before,cx,cy}=dragging;
  if(type==='move')next=pose({...next,x:before.x+p.x-start.x,y:before.y+p.y-start.y});
  if(type==='scale')next=pose({...next,scale:before.scale*Math.hypot(p.x-cx,p.y-cy)/Math.max(1,Math.hypot(start.x-cx,start.y-cy))});
  if(type==='angle'){
   const a=Math.atan2(p.y-cy,p.x-cx)-Math.atan2(start.y-cy,start.x-cx);
   next=pose({...next,angle:before.angle+Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI});
  }
  update();
 };
 handles.onpointerup=handles.onpointercancel=handles.onlostpointercapture=e=>{if(dragging?.id===e.pointerId)dragging=null;};
 handles.onclick=e=>e.stopPropagation();
 for(const el of card.querySelectorAll('[data-pose]')){
  el.oninput=()=>{next=pose({...next,[el.dataset.pose]:Number(el.value)});update();};
  el.onkeydown=e=>{const d={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[e.key];if(d&&e.shiftKey){e.preventDefault();next=pose({...next,x:next.x+d[0],y:next.y+d[1]});update();}};
 }
 $('pose-reset').onclick=()=>{next={...POSE};update();};
 $('pose-cancel').onclick=()=>{handles.remove();card.hidden=true;stage.classList.remove('fitting-object');$('city-plot-tools').hidden=false;$('city-plot-copy').textContent=copy;show(prior);$('city-fit-object').focus();};
 $('pose-save').onclick=()=>{const state=B.setPose(growth,id,next);if(state===growth||!saveGrowth(state)){$('pose-status').textContent=buildNotice||'This plot cannot be edited.';return;}buildNotice='Placement saved.';renderExpansion(id);$('city-fit-object').focus();};
 update();$('pose-save').focus({preventScroll:true});
}
const canOpenStudio=()=>studioAvailable(localStorage);
function renderBuilder(){screen='builder';if(draftImage){renderStudioPreview();return;}frame('<div class="study-picker"><label for="study-mode">Guide</label><select id="study-mode">'+STUDIES.map(([id,label])=>'<option value="'+id+'" '+(study===id?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+structureTools(buildHistory)+'<div class="build-dock" aria-label="Drawing tools"><div class="tools" role="group" aria-label="Brushes" id="build-brushes"></div><div class="tools" role="group" aria-label="Colors" id="build-colors"></div><button id="build-undo" aria-label="Undo stroke">↶</button></div><svg class="board build-board" id="board" viewBox="0 0 640 640" tabindex="0" aria-label="Free city design canvas"><rect width="640" height="640" fill="#f4f4f0"/>'+guide(study)+B.inkSVG(draft)+'<path id="live" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>','<span class="kicker">DESIGN YOUR CITY · PLOT '+(editing%6+1)+'</span><h1>Draw your creation.</h1><p>Draw a house, sculpture, tree or anything you imagine. Your actual lines will appear on this plot as a 2D city illustration.</p><label for="build-name">Name your creation</label><input id="build-name" maxlength="48" type="text" value="'+safe(draftName)+'" placeholder="My design"><p class="notice" id="build-feedback" role="status">'+draft.length+' / 40 strokes</p><button class="cta" id="build-place" '+(!draft.length?'disabled':'')+' >Choose a plot →</button>'+(growth.plots[editing]?'<button id="build-interior">Design interior</button><button id="build-move">Move saved creation</button>':'')+(canOpenStudio()&&!growth.plots[editing]?'<button id="build-studio">Open professional studio ↗</button>':'')+'<button id="build-cancel">Back without saving</button>');
 $('study-mode').onchange=e=>{study=e.target.value;renderBuilder();$('study-mode').focus();};if($('build-interior'))$('build-interior').onclick=openInterior;
 if($('build-studio'))$('build-studio').onclick=()=>{const old=growth.plots[editing];if(JSON.stringify(draft)!==JSON.stringify(old?.ink||[])||draftName!==(old?.name||'')){ $('build-feedback').textContent='Save your quick drawing first, or return without saving before opening Studio.';return;}openStudio();};$('build-name').oninput=e=>draftName=e.target.value;for(const c of B.COLORS){const b=document.createElement('button');b.className='swatch';b.style.background=c;b.setAttribute('aria-label','Colour '+c);b.setAttribute('aria-pressed',String(c===buildColor));b.onclick=()=>{buildColor=c;renderBuilder();};$('build-colors').append(b);}for(const [w,n] of [[3,'Pencil'],[7,'Ink'],[16,'Marker']]){const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',String(buildWidth===w));b.onclick=()=>{buildWidth=w;renderBuilder();};$('build-brushes').append(b);} $('build-undo').disabled=!draft.length;$('build-undo').onclick=()=>{draft=draft.slice(0,-1);renderBuilder();};$('build-cancel').onclick=()=>{buildNotice='';renderExpansion();};if($('build-move'))$('build-move').onclick=()=>renderPlacement('move');$('build-place').onclick=()=>renderPlacement();
 wireDesign(buildHistory,()=>draft,v=>draft=v,renderBuilder,'build');}
function openStudio(){
 if(!canOpenStudio()||!allowedPlot(editing))return;
 try{sessionStorage.removeItem(TRANSFER);}catch{}
 location.href='../studio/?cityPlot='+editing+(validProject(draftProject)?'&cityProject='+encodeURIComponent(draftProject):'')+(growth.plots[editing]?.project===draftProject&&validProject(draftProject)?'&update=1':'');
}
function renderStudioPreview(){frame('<svg viewBox="0 0 640 640" role="img" aria-label="Studio artwork preview"><rect width="640" height="640" fill="#f4f4f0"/><image href="'+draftImage+'" width="640" height="640" preserveAspectRatio="xMidYMid meet"/></svg>','<span class="kicker">STUDIO · CITY PLOT '+(editing%6+1)+'</span><h1>Place your artwork.</h1><p>'+ (draftProject?'The city shows a preview. The layered original stays in Studio.':'The city uses a small local image. Your original file is unchanged.') +'</p><label for="build-name">Name your creation</label><input id="build-name" type="text" maxlength="48" value="'+safe(draftName)+'" placeholder="My design"><p id="build-feedback" class="notice" role="status"></p><button id="build-place" class="cta" >Choose a plot →</button>'+(draftProject&&canOpenStudio()?'<button id="build-studio">Edit original in Studio ↗</button>':'')+(growth.plots[editing]?'<button id="build-interior">Design interior</button><button id="build-move">Move saved creation</button>':'')+'<button id="build-cancel">Back without saving</button>');$('build-name').oninput=e=>draftName=e.target.value;if($('build-studio'))$('build-studio').onclick=openStudio;$('build-place').onclick=()=>renderPlacement();if($('build-move'))$('build-move').onclick=()=>renderPlacement('move');if($('build-interior'))$('build-interior').onclick=openInterior;$('build-cancel').onclick=renderExpansion;}
let designTool='free',buildHistory=newHistory(),insideHistory=newHistory();
function structureTools(h){
 return '<div class="study-picker"><label for="design-tool">Tool</label><select id="design-tool">'+DESIGN_TOOLS.map(([id,label])=>'<option value="'+id+'" '+(id===designTool?'selected':'')+'>'+label+'</option>').join('')+'</select><button id="design-redo" aria-label="Redo" '+(h.redo.length?'':'disabled')+'>↪</button></div>';
}
function wireDesign(h,current,set,render,prefix){
 $('design-tool').onchange=e=>{designTool=e.target.value;render();$('design-tool').focus()};
 function travel(dir){
  const old=current(),next=stepHistory(h,dir,old);
  if(next!==old){set(next);render();const btn=$(dir==='undo'?prefix+'-undo':'design-redo');if(!btn.disabled)btn.focus({preventScroll:true})}
 }
 const undo=$(prefix+'-undo');undo.disabled=!h.undo.length;undo.onclick=()=>travel('undo');
 $('design-redo').onclick=()=>travel('redo');
 bindBoard(points=>{
  const old=current(),proposed=toolPoints(designTool,points);
  const next=designTool==='erase'?eraseStroke(old,points):B.add(old,{color:buildColor,width:buildWidth,points:proposed});
  if(next===old){$(prefix+'-feedback').textContent=designTool==='erase'?'Touch an existing stroke to remove it.':'Draw a larger shape or line.';return}
  editHistory(h,old,next);set(next);render();
 },()=>buildColor,()=>buildWidth,640,p=>toolPoints(designTool,p));
}
let interiorDraft=[],interiorGuide=true,study='blank';
function paintControls(prefix,items,onColor,onBrush,onUndo){
 for(const c of B.COLORS){
   const b=document.createElement('button');b.className='swatch';b.style.background=c;b.setAttribute('aria-label','Colour '+c);b.setAttribute('aria-pressed',String(c===buildColor));b.onclick=()=>onColor(c);$(prefix+'-colors').append(b);
 }
 for(const [w,label] of [[3,'Pencil'],[7,'Ink'],[16,'Marker']]){
   const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',String(w===buildWidth));b.onclick=()=>onBrush(w);$(prefix+'-brushes').append(b);
 }
 const undo=$(prefix+'-undo');undo.disabled=!items.length;undo.onclick=onUndo;
}
function openInterior(){
 const p=growth.plots[editing];if(!p)return;
 interiorDraft=p.inside?.map(a=>({...a,points:a.points.map(q=>[...q])}))||[];interiorGuide=true;designTool='free';insideHistory=newHistory();renderInterior();
}
function renderInterior(){
 screen='interior';const p=growth.plots[editing];if(!p){renderExpansion();return}
 frame(structureTools(insideHistory)+'<div class="build-dock" aria-label="Drawing tools"><div class="tools" role="group" aria-label="Brushes" id="inside-brushes"></div><div class="tools" role="group" aria-label="Colors" id="inside-colors"></div><button id="inside-undo" aria-label="Undo interior stroke">↶</button></div>'+
   '<svg class="board build-board" id="board" viewBox="0 0 640 640" tabindex="0" aria-label="Interior floor-plan canvas"><rect width="640" height="640" fill="#f4f4f0"/>'+(interiorGuide?guide('shop'):'')+B.inkSVG(interiorDraft)+'<path id="live" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
   '<span class="kicker">ARTIST WORKSHOP · INTERIOR</span><h1>Design the inside.</h1><p>Draw rooms, shelves, stalls or a shop. This plan stays separate from the outside of <b>'+safe(p.name)+'</b>.</p>'+
   '<button id="inside-guide" aria-pressed="'+interiorGuide+'">Floor-plan guide</button><p class="notice" role="status" id="inside-feedback">'+interiorDraft.length+' / 40 strokes</p>'+
   '<button class="cta" id="inside-save" '+(interiorDraft.length?'':'disabled')+'>Save interior</button><button id="inside-export" '+(interiorDraft.length?'':'disabled')+'>Download drawing ↓</button><button id="inside-back">← Back to exterior without saving</button>');
 $('inside-guide').onclick=()=>{interiorGuide=!interiorGuide;renderInterior();$('inside-guide').focus();};
 $('inside-back').onclick=renderBuilder;
 $('inside-export').onclick=()=>{
   const file='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><rect width="640" height="640" fill="#f4f4f0"/>'+B.inkSVG(interiorDraft)+'</svg>';
   const url=URL.createObjectURL(new Blob([file],{type:'image/svg+xml'})),a=document.createElement('a');
   a.href=url;a.download='city-interior.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 $('inside-save').onclick=()=>{
   const n=B.placeInterior(growth,editing,interiorDraft);
   if(n===growth){$('inside-feedback').textContent='Draw at least one stroke first.';return}
   if(!saveGrowth(n)){$('inside-feedback').textContent=buildNotice+' Your draft is still here; download it before reloading.';return}
   renderBuilder();$('build-feedback').textContent='Interior saved. The exterior is unchanged.';$('build-interior').focus();
 };
 paintControls('inside',interiorDraft,c=>{buildColor=c;renderInterior()},w=>{buildWidth=w;renderInterior()},()=>{interiorDraft=interiorDraft.slice(0,-1);renderInterior()});
 wireDesign(insideHistory,()=>interiorDraft,v=>interiorDraft=v,renderInterior,'inside');
}
function renderPlacement(mode='new'){
 const origin=editing,original=growth.plots[origin],move=mode==='move';
 if(move&&!original)return;
 const image=move?original.image:draftImage,ink=move?original.ink:draft;
 const name=move?original.name:draftName.trim();
 if(!name||(!image&&!ink?.length)){
  $('build-feedback').textContent='Add a name and at least one drawing stroke.';return;
 }
 screen='placement';
 const isAvailable=id=>Number.isInteger(id)&&id>=district*6&&id<district*6+6&&B.unlocked(growth,district)&&
   (move?id!==origin&&!Object.hasOwn(growth.plots,id):original?id===origin:!Object.hasOwn(growth.plots,id));
 const preview='<svg viewBox="0 0 640 640" aria-hidden="true">'+(image?'<image href="'+image+'" width="640" height="640" preserveAspectRatio="xMidYMid meet"/>':B.inkSVG(ink))+'</svg>';
 const choices=Array.from({length:6},(_,i)=>district*6+i).filter(isAvailable);
 frame('<div class="placement-stage" id="placement-map">'+cityPlan(growth,district)+'</div>'+
   '<div class="placement-tray"><button id="placement-card" aria-label="Drag '+safe(name)+' onto the map">'+preview+'</button><p>Drag your artwork onto a plot, or tap an available plot.</p></div>'+
   '<div class="placement-ghost" id="placement-ghost" aria-hidden="true" hidden>'+preview+'</div>',
   '<span class="kicker">CITY BUILDER · DISTRICT '+(district+1)+'</span><h1>'+ (move?'Move your artwork.':'Place your artwork.')+'</h1>'+
   '<p>'+safe(name)+'</p><p class="notice" id="placement-feedback" role="status"></p>'+
   (choices.length?'<div class="plot-buttons">'+choices.map(id=>'<button data-place-on="'+id+'">Plot '+(id%6+1)+'</button>').join('')+'</div>':'<p>There are no available plots in this district.</p>')+
   '<button id="placement-cancel">← Back to your artwork</button>');
 const hint=msg=>{$('placement-feedback').textContent=msg};
 function place(id){
   if(!isAvailable(id))return;
   const n=move?B.move(growth,origin,id):image?B.placeImage(growth,id,name,image,draftProject):B.place(growth,id,name,ink);
   if(n===growth){hint('That plot is not available.');return}
   if(!saveGrowth(n)){hint(buildNotice);return}
   buildNotice=move?'Artwork moved.':'Artwork placed. Tap Adjust placement to fit it.';
   renderExpansion(id);
 }
 $('placement-cancel').onclick=renderBuilder;
 const map=$('placement-map');cutLegacyImages(map);
 for(const el of map.querySelectorAll('[data-plot]')){
   const id=Number(el.dataset.plot),enabled=isAvailable(id);
   el.setAttribute('aria-disabled',String(!enabled));el.setAttribute('tabindex',enabled?'0':'-1');
   el.setAttribute('aria-label',(enabled?'Place on plot ':'Unavailable plot ')+(id%6+1));
   el.classList.toggle('unavailable',!enabled);
   if(enabled){el.onclick=()=>place(id);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();place(id);}}}
 }
 for(const el of app.querySelectorAll('[data-place-on]'))el.onclick=()=>place(Number(el.dataset.placeOn));
 bindPlotDrag({handle:$('placement-card'),ghost:$('placement-ghost'),map,accept:isAvailable,onDrop:place,hint});
 $('placement-card').focus({preventScroll:true});
}
$('home').onclick=()=>{if(screen==='placement'||screen==='interior'){renderBuilder();}else if(screen==='builder'){buildNotice='';renderExpansion();}else renderMap();};renderMap();
const returnPlot=new URLSearchParams(location.search).get('studioPlot');if(returnPlot!==null&&/^([0-9]|1[0-7])$/.test(returnPlot)){const id=Number(returnPlot),d=Math.floor(id/6);let incoming=null;try{incoming=transfer(JSON.parse(sessionStorage.getItem(TRANSFER)),id);sessionStorage.removeItem(TRANSFER);}catch{}history.replaceState(null,'',location.pathname);if(B.unlocked(growth,d)){district=d;if(incoming&&canOpenStudio()&&(incoming.update?growth.plots[id]?.project===incoming.project:!growth.plots[id])){
 editing=id;draft=[];draftName=growth.plots[id]?.name||'';draftImage=incoming.image;draftProject=incoming.project;renderBuilder();
 }else{
  if(incoming)buildNotice='That plot changed. Your original is still saved in Studio.';
  renderExpansion(id);
 }}}


const studyPlot=new URLSearchParams(location.search).get('studyPlot');if(returnPlot===null&&studyPlot!==null&&/^([0-9]|1[0-7])$/.test(studyPlot)){const id=Number(studyPlot),d=Math.floor(id/6);if(B.unlocked(growth,d)){district=d;renderExpansion(id);}}
