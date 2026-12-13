import {openCityStorage} from './city-storage.mjs';
import {DESIGN_TOOLS,toolPoints,eraseStroke,newHistory,editHistory,stepHistory} from './workshop-tools.mjs';
import {STUDIES,guide} from './workshop.mjs';
import {WELCOME,wireWelcome,delaraAvatar} from './welcome.mjs';
import {bindPlotDrag} from './placement.mjs';
import {TRANSFER,transfer,validProject,studioAvailable} from './studio-bridge.mjs';
import * as B from './builder.mjs';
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
let mood='day',stopWelcome=null,selectedCityPlot=null,cityZoom=1;
window.addEventListener('pagehide',()=>stopWelcome?.());
function frame(body,side){stopWelcome?.();stopWelcome=null;document.body.classList.remove('map-mode');delete app.dataset.cityMode;app.onkeydown=null;app.dataset.screen=screen;app.innerHTML='<div class="layout"><section class="scene">'+body+'</section><aside class="panel">'+side+'</aside></div>';$('home').hidden=screen==='map';fitBoard();}
function missionBrief(id){const b=briefing(id);return b?'<div class="brief"><span class="brief-mentor">Delara · Studio mentor</span><p>'+safe(b.line)+'</p><dl><div><dt>Draw</dt><dd>'+safe(b.goal)+'</dd></div><div><dt>Unlock</dt><dd>'+safe(b.reward)+'</dd></div></dl></div>':'<p>Your five missions are complete. Keep expanding your city with your own art.</p>';}
function fitCityScene(){
 if(screen!=='map'&&screen!=='expansion')return;
 const stage=app.querySelector('.world-stage'),svg=stage?.querySelector('.city-map');
 if(!svg)return;
 const fit=cityViewport(stage.clientWidth,stage.clientHeight);
 if(screen==='map'){svg.setAttribute('viewBox',fit.join(' '));return;}
 const [, , w,h]=fit,[cx,cy]=selectedCityPlot===null?[330,252]:B.plotCenter(selectedCityPlot);
 const zw=w/cityZoom,zh=h/cityZoom;
 svg.setAttribute('viewBox',[DISTRICT_ORIGIN[0]+cx-zw*.5,DISTRICT_ORIGIN[1]+cy-zh*.49,zw,zh].join(' '));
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
      '<button id="world-missions" aria-expanded="false" aria-controls="world-drawer">Missions</button>'+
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
  $('expand').onclick=()=>{moving=null;renderExpansion();};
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
function selectPlot(id){if(!B.unlocked(growth,district))return;if(moving!==null){const n=B.move(growth,moving,id);if(n===growth)return;if(saveGrowth(n)){moving=null;buildNotice='Artwork moved to its new plot.';}renderExpansion();return;}editing=id;study='blank';designTool='free';buildHistory=newHistory();insideHistory=newHistory();draftImage=growth.plots[id]?.image||null;draftProject=growth.plots[id]?.project||null;draft=growth.plots[id]?.ink?.map(a=>({...a,points:a.points.map(p=>[...p])}))||[];draftName=growth.plots[id]?.name||'';renderBuilder();}
const DISTRICT_ORIGIN=[755,20];
function allowedPlot(id){return Number.isInteger(id)&&id>=district*6&&id<district*6+6&&B.unlocked(growth,district);}
function renderExpansion(remembered=null){
 stopWelcome?.();stopWelcome=null;
 screen='expansion';active=null;editing=null;selectedCityPlot=null;cityZoom=1;
 document.body.classList.add('map-mode');app.dataset.screen='map';app.dataset.cityMode='plots';app.dataset.mood=mood;$('home').hidden=true;
 const scene=B.mapSVG(growth,district,null,true).replace('<svg ','<svg x="'+DISTRICT_ORIGIN[0]+'" y="'+DISTRICT_ORIGIN[1]+'" width="660" height="510" ');
 app.innerHTML='<div class="world-stage">'+cityArt(s,mood,scene)+'</div>'+
  '<div class="map-progress label" aria-label="District creations"><b>'+B.built(growth,district)+' / 6</b></div>'+
  (buildNotice?'<p class="map-toast notice" role="status">'+safe(buildNotice)+'</p>':'')+
  '<nav class="map-rail" aria-label="City map tools"><button type="button" id="back-city">World</button>'+
  '<button type="button" id="city-zoom-in" aria-label="Zoom in">+</button><button type="button" id="city-zoom-out" aria-label="Zoom out">−</button>'+
  '<button type="button" id="city-fit">Fit</button>'+
  '<details id="city-plot-menu"><summary>Plots</summary><div class="city-menu-actions">'+
  Array.from({length:6},(_,i)=>'<button data-plot-choice="'+(district*6+i)+'">Plot '+(i+1)+'</button>').join('')+'</div></details></nav>'+
  '<div class="city-district-tools" role="group" aria-label="Districts">'+B.DISTRICTS.map((name,i)=>'<button data-district="'+i+'" aria-label="'+name+'" aria-pressed="'+(i===district)+'" '+(B.unlocked(growth,i)?'':'disabled')+'>District '+(i+1)+'</button>').join('')+
  '</div><section class="city-plot-drawer" id="city-plot-drawer" aria-labelledby="city-plot-heading"><h2 id="city-plot-heading">'+B.DISTRICTS[district]+'</h2><p id="city-plot-copy">Tap one of your available plots to zoom in.</p>'+
  '<div id="city-plot-tools" hidden><button id="city-plot-studio" class="cta">Open Studio</button><button id="city-plot-edit">Quick Sketch</button></div></section>';
 const map=app.querySelector('.city-map');map.setAttribute('role','group');map.setAttribute('aria-label','City map and available plots');
 const zoom=amount=>{cityZoom=Math.max(1,Math.min(2.4,Number((cityZoom+amount).toFixed(2))));fitCityScene()};
 function choose(id){
  if(!allowedPlot(id))return;
  $('city-plot-menu').open=false;selectedCityPlot=id;cityZoom=1.75;fitCityScene();
  app.querySelectorAll('[data-plot]').forEach(el=>el.toggleAttribute('data-drop-target',Number(el.dataset.plot)===id));
  const saved=growth.plots[id];
  $('city-plot-heading').textContent=saved?saved.name:'Plot '+(id%6+1);
  $('city-plot-copy').textContent=saved?.project?'Reopen the original drawing with its layers.':saved?.image?'This earlier artwork has a preview only.':saved?'View or edit the artwork on this plot.':'Draw on this plot or open the full Studio.';
  $('city-plot-tools').hidden=false;$('city-plot-studio').hidden=!canOpenStudio()||!!(saved&&!saved.project);
  $('city-plot-studio').textContent=saved?.project?'Edit in Studio':'Open Studio';
  $('city-plot-edit').textContent=saved?.image?'View or move artwork':saved?'Edit artwork':'Quick Sketch';
 }
 for(const el of app.querySelectorAll('[data-plot],[data-plot-choice]')){
  const id=Number(el.dataset.plot??el.dataset.plotChoice);el.onclick=()=>choose(id);
  if(el.dataset.plot!==undefined)el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(id);}};
 }
 for(const el of app.querySelectorAll('[data-district]'))el.onclick=()=>{const id=Number(el.dataset.district);if(B.unlocked(growth,id)){district=id;buildNotice='';renderExpansion();}};
 $('city-plot-edit').onclick=()=>{if(allowedPlot(selectedCityPlot))selectPlot(selectedCityPlot);};
 $('city-plot-studio').onclick=()=>{if(canOpenStudio()&&allowedPlot(selectedCityPlot)&&(!growth.plots[selectedCityPlot]||growth.plots[selectedCityPlot].project)){editing=selectedCityPlot;draftProject=growth.plots[editing]?.project||null;openStudio();}};
 $('city-zoom-in').onclick=()=>zoom(.25);$('city-zoom-out').onclick=()=>zoom(-.25);
 $('city-fit').onclick=()=>{selectedCityPlot=null;cityZoom=1;$('city-plot-tools').hidden=true;$('city-plot-heading').textContent=B.DISTRICTS[district];$('city-plot-copy').textContent='Tap one of your available plots to zoom in.';app.querySelectorAll('[data-drop-target]').forEach(el=>el.removeAttribute('data-drop-target'));fitCityScene();};
 $('back-city').onclick=renderMap;app.onkeydown=e=>{if(e.key==='Escape'&&selectedCityPlot!==null)$('city-fit').click()};
 if(Number.isInteger(remembered)&&allowedPlot(remembered))choose(remembered);else fitCityScene();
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
function renderStudioPreview(){frame('<svg viewBox="0 0 640 640" role="img" aria-label="Studio artwork preview"><rect width="640" height="640" fill="#f4f4f0"/><image href="'+draftImage+'" width="640" height="640" preserveAspectRatio="xMidYMid meet"/></svg>','<span class="kicker">STUDIO · CITY PLOT '+(editing%6+1)+'</span><h1>Place your artwork.</h1><p>'+ (draftProject?'The city shows a preview. The layered original stays in Studio.':'Preview only. No linked Studio original on this device.') +'</p><label for="build-name">Name your creation</label><input id="build-name" type="text" maxlength="48" value="'+safe(draftName)+'" placeholder="My design"><p id="build-feedback" class="notice" role="status"></p><button id="build-place" class="cta" >Choose a plot →</button>'+(draftProject&&canOpenStudio()?'<button id="build-studio">Edit original in Studio ↗</button>':'')+(growth.plots[editing]?'<button id="build-interior">Design interior</button><button id="build-move">Move saved creation</button>':'')+'<button id="build-cancel">Back without saving</button>');$('build-name').oninput=e=>draftName=e.target.value;if($('build-studio'))$('build-studio').onclick=openStudio;$('build-place').onclick=()=>renderPlacement();if($('build-move'))$('build-move').onclick=()=>renderPlacement('move');if($('build-interior'))$('build-interior').onclick=openInterior;$('build-cancel').onclick=renderExpansion;}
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
 frame('<div class="placement-stage" id="placement-map">'+B.mapSVG(growth,district)+'</div>'+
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
   buildNotice=move?'Artwork moved to its new plot.':'Your original artwork is now in your city.';
   renderExpansion();app.querySelector('[data-plot-choice="'+id+'"]')?.focus();
 }
 $('placement-cancel').onclick=renderBuilder;
 const map=$('placement-map');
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

