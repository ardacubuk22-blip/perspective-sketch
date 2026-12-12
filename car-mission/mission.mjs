import {COLORS,KEY,STEPS,targets,project,path2,path3,carArt,assess,fresh,validate,advance,next,design,DESIGN_KEY} from './engine.mjs';
import {createCinema,shapeSettings,SHAPE_KEY} from './cinema.mjs';
import {readStored,protect} from '../world/recovery.mjs';
// True when validate() would discard stored car strokes (it resets the whole mission on any defect).
const carDropped=(raw,st)=>!raw||typeof raw!=='object'||(Array.isArray(raw.strokes)?raw.strokes.length:0)>st.strokes.length||(raw.done===true&&st.done!==true);
const $=id=>document.getElementById(id),svg=$('board');let s=fresh(),hint=false,yaw=.64,active=null,sketch=false,options=design(null);try{options=design(JSON.parse(localStorage.getItem(DESIGN_KEY)))}catch{}
const carStore=readStored(localStorage,KEY);s=validate(carStore.parsed);const carGuard=protect(localStorage,KEY,carStore,carStore.raw!==null&&carDropped(carStore.parsed,s));
const carRepair=carGuard.backupKey?' A copy of the damaged save is kept on this device.':'';
let cinema=null,loading=false,unavailable=false,wantCinema=true,form=shapeSettings(null);try{form=shapeSettings(JSON.parse(localStorage.getItem(SHAPE_KEY)))}catch{}
function cinemaSync(){const show=s.step===4&&!sketch&&wantCinema&&!unavailable;$('cinema-mode').hidden=s.step!==4||sketch;$('cinema-mode').setAttribute('aria-pressed',String(show));$('fit-car').hidden=!show||!cinema;$('form-controls').hidden=!show||!cinema;for(const k of ['length','roof','width'])$('shape-'+k).value=form[k];if(!show){$('cinema').hidden=true;svg.removeAttribute('hidden');return;}if(cinema){svg.setAttribute('hidden','');$('cinema').hidden=false;cinema.update(s.color,options,form);return;}$('cinema').hidden=true;svg.removeAttribute('hidden');if(loading)return;loading=true;createCinema($('cinema'),()=>{unavailable=true;cinema?.dispose();cinema=null;cinemaSync();say('3D unavailable. Your illustrated model is still available.');}).then(c=>{cinema=c;loading=false;cinemaSync();}).catch(()=>{unavailable=true;loading=false;cinemaSync();say('3D unavailable. Using illustrated model.');});}
const FREE_KEY='ps-car-free-details-v1',WIDTHS={pencil:1.2,ink:3.2,marker:9};const detailStore=readStored(localStorage,FREE_KEY);let details=[];try{const raw=detailStore.parsed;if(Array.isArray(raw)&&raw.length<=60)details=raw.filter(d=>d&&Object.hasOwn(WIDTHS,d.brush)&&/^#[0-9a-f]{6}$/i.test(d.color)&&Array.isArray(d.points)&&d.points.length>=2&&d.points.length<=512&&d.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=760&&p[1]>=0&&p[1]<=450));}catch{}
// Invalid detail strokes are filtered on load; keep the original text before any write replaces it.
const detailGuard=protect(localStorage,FREE_KEY,detailStore,detailStore.raw!==null&&(!Array.isArray(detailStore.parsed)||detailStore.parsed.length>details.length));
const detailRepair=detailGuard.backupKey?' A copy of the damaged detail strokes is kept on this device.':'';
function saveDetails(){if(!detailGuard.ok){say('Detail strokes could not be protected, so they were not overwritten.');return}try{localStorage.setItem(FREE_KEY,JSON.stringify(details));if(detailRepair)say(detailRepair.trim())}catch{say('Detail strokes could not be saved. Export your sketch.');}}
function detailPaths(){return details.map(d=>'<g opacity="'+(d.brush==='marker'?.45:1)+'">'+stroke(path2(d.points),d.color,WIDTHS[d.brush])+'</g>').join('');}
function save(){if(!carGuard.ok){$('save-status').textContent='Saved progress could not be protected, so it was not overwritten.';return}try{localStorage.setItem(KEY,JSON.stringify(s));$('save-status').textContent='Progress saved on this device.'+carRepair}catch{$('save-status').textContent='Progress is not saved · storage unavailable.'}}
const say=t=>$('feedback').textContent=t;
const stroke=(d,c,w,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
const worldReturn=new URLSearchParams(location.search).get('world')==='1';
if(worldReturn){$('continue').href='../world/';$('continue').textContent='Return to your world →';document.querySelector('header>a').href='../world/';}
let focusGuide=true;
const mobile=matchMedia('(max-width:740px) and (orientation:portrait)');
function fitGuide(t,finished){const zoom=mobile.matches&&!finished&&!!t;const b=$('zoom-guide');b.hidden=!zoom;b.textContent=focusGuide?'Full car':'Zoom guide';b.setAttribute('aria-pressed',String(focusGuide));if(zoom&&focusGuide){const pts=t.map(p=>project(p)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),w=Math.max(245,x1-x0+72),h=Math.max(280,y1-y0+72,w*.8);svg.setAttribute('viewBox',[(x0+x1-w)/2,(y0+y1-h)/2,w,h].join(' '));}else svg.setAttribute('viewBox',innerWidth<=740&&!finished?'70 85 620 280':'0 0 760 450');}
function render(){
 const finished=s.step===4,ready=!finished&&s.part===targets[s.step].length;
 document.querySelector('.eyebrow').textContent=finished?(sketch?'YOUR ORIGINAL DRAWING':'3D DESIGN REFERENCE'):'YOUR DRAWING';
 $('title').textContent=finished?(sketch?'Your original sketch':s.done?'Your concept is ready.':'Customize your concept'):STEPS[s.step].title;
 $('count').textContent=String(s.step+1).padStart(2,'0')+' / 05';
 $('goal').innerHTML=carArt(s.color,.64,options,'goal');
 $('reference').innerHTML=finished?(sketch?'':carArt(s.color,yaw,options,'board-car')):'<g opacity="'+(hint?.45:.18)+'">'+carArt(s.color,.64,options,'board-car')+'</g>';
 document.body.dataset.drawing=String(!finished);
 $('ink').innerHTML=finished&&!sketch?'':s.strokes.map(p=>stroke(path2(p),'#30494c',3.3)).join('')+(finished&&sketch?detailPaths():'');
 const t=finished||ready?null:targets[s.step][s.part];fitGuide(t,finished);$('guide-progress').hidden=finished;$('guide-progress').textContent=finished?'':ready?'All lines in this step complete ✓':s.step===0?'Wheel '+(s.part+1)+' of 2 · '+(s.part===0?'rear wheel':'front wheel'):'Line '+(s.part+1)+' of '+targets[s.step].length;
 $('guides').innerHTML=t?stroke(path3(t),'#b77c2b',hint?5:3.2,'7 6')+'<circle cx="'+project(t[0])[0]+'" cy="'+project(t[0])[1]+'" r="6" fill="#c78c3b" stroke="#fff" stroke-width="2"/>':'';
 $('steps').innerHTML=[...STEPS.map(x=>x.title),'Colour & reveal'].map((x,i)=>'<div class="step '+(i<s.step||s.done?'done':i===s.step?'current':'')+'"><i>'+(i<s.step||s.done?'✓':i+1)+'</i><span>'+x+'</span></div>').join('');
 $('hint').textContent=finished?'Personalize the reference model, or view and save your own original traced lines.':ready?'Good work. Continue to the next part.':STEPS[s.step].hint;
 $('next').disabled=finished?s.done:!ready;$('next').textContent=finished?(s.done?'Mission complete ✓':'Finish design'):ready?'Next step →':'Complete highlighted line';
 $('palette').hidden=!finished;$('rotate').hidden=!finished||sketch;$('view-sketch').hidden=!finished;$('export').hidden=!finished;$('view-sketch').setAttribute('aria-pressed',String(sketch));$('view-sketch').querySelector('span').textContent=sketch?'3D reference':'My sketch';for(const k of ['finish','rims','light'])$(k).value=options[k];$('pen').hidden=finished;$('help').hidden=finished;$('erase').hidden=finished;$('undo').hidden=finished;$('undo').disabled=finished||s.strokes.length===0;
 $('free-tools').hidden=!(finished&&sketch);$('free-undo').disabled=!details.length;$('continue').hidden=!s.done;$('help').setAttribute('aria-pressed',String(hint));
 $('swatches').replaceChildren();for(const color of COLORS){const b=document.createElement('button');b.style.background=color;b.setAttribute('aria-label','Body colour '+color);b.setAttribute('aria-pressed',String(color===s.color));b.onclick=()=>{s={...s,color};save();render()};$('swatches').append(b);}cinemaSync();
}
function pos(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=svg.getScreenCTM();if(!m)return null;const a=p.matrixTransform(m.inverse());return [Math.max(0,Math.min(760,a.x)),Math.max(0,Math.min(450,a.y))];}
svg.onpointerdown=e=>{if(active||e.button!==0||(s.step===4?!sketch||details.length>=60:s.part===targets[s.step].length))return;const p=pos(e);if(!p)return;e.preventDefault();active={id:e.pointerId,points:[p],free:s.step===4,brush:$('free-brush').value,color:$('free-color').value};$('live').setAttribute('stroke',active.free?active.color:'#324b4e');$('live').setAttribute('stroke-width',active.free?WIDTHS[active.brush]:3);$('live').setAttribute('opacity',active.free&&active.brush==='marker'?.45:1);svg.setPointerCapture(e.pointerId);};
svg.onpointermove=e=>{if(active?.id!==e.pointerId)return;const p=pos(e);if(!p)return;const a=active.points;if(a.length<512&&Math.hypot(p[0]-a.at(-1)[0],p[1]-a.at(-1)[1])>.8)a.push(p);$('live').setAttribute('d',path2(a));};
function cancel(){active=null;$('live').removeAttribute('d');}
svg.onpointercancel=svg.onlostpointercapture=e=>{if(active?.id===e.pointerId)cancel();};
svg.onpointerup=e=>{if(active?.id!==e.pointerId)return;const a=active,points=a.points,p=pos(e);if(p&&points.length<512)points.push(p);cancel();if(a.free){if(points.length>=2){details.push({brush:a.brush,color:a.color,points:points.map(p=>p.map(v=>Math.round(v*10)/10))});saveDetails();render();say('Your own detail added.');}return;}const result=assess(points,targets[s.step][s.part].map(q=>project(q).slice(0,2))),n=advance(s,points);
 if(n===s){say(s.step===0&&result.coverage<.1?'Trace the highlighted '+(s.part===0?'rear':'front')+' wheel. The other wheel is not active.':'Try again · '+Math.round(result.coverage*100)+'% of active guide covered. Follow the gold path.');return;}s=n;save();render();say(s.part===targets[s.step].length?'Nice work! Step complete.':'Great line! Trace the next gold guide.');};
$('zoom-guide').onclick=()=>{focusGuide=!focusGuide;render();say(focusGuide?'Zoomed to the active guide.':'Full car view.');};
$('help').onclick=()=>{hint=!hint;render();say(hint?'Hint on: the full design is more visible.':'Hint off.');};
$('pen').onclick=()=>say('Pen ready. Trace the gold guide.');
$('erase').onclick=()=>{cancel();say('Current attempt cleared.');};
$('undo').onclick=()=>{if(!s.strokes.length||s.step===4)return;cancel();if(s.part>0)s={...s,part:s.part-1,strokes:s.strokes.slice(0,-1)};else s={...s,step:s.step-1,part:targets[s.step-1].length-1,strokes:s.strokes.slice(0,-1)};save();render();say('Last line undone.');};
$('next').onclick=()=>{if(s.step===4){s={...s,done:true};say('Mission complete! Your next adventure is ready.');}else{s=next(s);say(s.step===4?'Choose your own colour concept.':'Follow the new gold guide.');}save();render();};
$('rotate').onclick=()=>{if(cinema&&!$('cinema').hidden){cinema.turn();return;}yaw=yaw>=2.4?.64:yaw+.36;render();};
$('cinema-mode').onclick=()=>{if(unavailable){say('This browser is using the illustrated fallback.');return;}wantCinema=!wantCinema;cinemaSync();};$('fit-car').onclick=()=>cinema?.reset();for(const k of ['length','roof','width'])$('shape-'+k).oninput=()=>{form=shapeSettings({...form,[k]:Number($('shape-'+k).value)});try{localStorage.setItem(SHAPE_KEY,JSON.stringify(form))}catch{say('Shape settings not saved.');}cinemaSync();};
$('free-undo').onclick=()=>{if(details.length){details.pop();saveDetails();render();say('Last free detail undone.');}};
$('view-sketch').onclick=()=>{cancel();sketch=!sketch;render();say(sketch?'Your real sketch. Add your own lines, colour and details freely.':'Customizable reference model.');};
for(const k of ['finish','rims','light'])$(k).onchange=()=>{options=design({...options,[k]:$(k).value});try{localStorage.setItem(DESIGN_KEY,JSON.stringify(options))}catch{say('Design settings are not saved.')}sketch=false;render();};
$('export').onclick=()=>{const paths=s.strokes.map(p=>stroke(path2(p),'#30494c',3.3)).join('')+detailPaths(),data='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 450"><rect width="760" height="450" fill="#f8f5ec"/>'+paths+'</svg>',url=URL.createObjectURL(new Blob([data],{type:'image/svg+xml'})),a=document.createElement('a');a.href=url;a.download='my-car-sketch.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Your original sketch download requested.');};
window.addEventListener('resize',()=>{if(!active)render();});
$('restart').onclick=()=>{if(confirm('Restart this car mission? Your other drawings will not change.')){cancel();s=fresh();details=[];saveDetails();yaw=.64;sketch=false;save();render();say('Follow the gold guide.');}};
window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()});window.addEventListener('pagehide',e=>{if(!e.persisted)cinema?.dispose();});render();
