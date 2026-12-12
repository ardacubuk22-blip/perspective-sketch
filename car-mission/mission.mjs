import {COLORS,KEY,STEPS,targets,project,path2,path3,carArt,assess,fresh,validate,advance,next} from './engine.mjs';
const $=id=>document.getElementById(id),svg=$('board');let s=fresh(),hint=false,yaw=.64,active=null;
try{s=validate(JSON.parse(localStorage.getItem(KEY)))}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(s));$('save-status').textContent='Progress saved on this device.'}catch{$('save-status').textContent='Progress is not saved · storage unavailable.'}}
const say=t=>$('feedback').textContent=t;
const stroke=(d,c,w,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
function render(){
 const finished=s.step===4,ready=!finished&&s.part===targets[s.step].length;
 $('title').textContent=finished?(s.done?'Your car is ready.':'Make it yours.'):STEPS[s.step].title;
 $('count').textContent=String(s.step+1).padStart(2,'0')+' / 05';
 $('goal').innerHTML=carArt(s.color);
 $('reference').innerHTML=finished?carArt(s.color,yaw):'<g opacity="'+(hint?.45:.15)+'">'+carArt(s.color)+'</g>';
 $('ink').innerHTML=finished?'':s.strokes.map(p=>stroke(path2(p),'#30494c',3.3)).join('');
 const t=finished||ready?null:targets[s.step][s.part];
 $('guides').innerHTML=t?stroke(path3(t),'#b77c2b',hint?5:3.2,'7 6')+'<circle cx="'+project(t[0])[0]+'" cy="'+project(t[0])[1]+'" r="6" fill="#c78c3b" stroke="#fff" stroke-width="2"/>':'';
 $('steps').innerHTML=[...STEPS.map(x=>x.title),'Colour & reveal'].map((x,i)=>'<div class="step '+(i<s.step||s.done?'done':i===s.step?'current':'')+'"><i>'+(i<s.step||s.done?'✓':i+1)+'</i><span>'+x+'</span></div>').join('');
 $('hint').textContent=finished?'Choose a body colour and turn the reference model. Your traced lines remain saved.':ready?'Good work. Continue to the next part.':STEPS[s.step].hint;
 $('next').disabled=finished?s.done:!ready;$('next').textContent=finished?(s.done?'Mission complete ✓':'Finish design'):ready?'Next step →':'Complete highlighted line';
 $('palette').hidden=!finished;$('rotate').hidden=!finished;$('pen').disabled=finished;$('help').disabled=finished;$('erase').disabled=finished;$('undo').disabled=finished||s.strokes.length===0;
 $('continue').hidden=!s.done;$('help').setAttribute('aria-pressed',String(hint));
 $('swatches').replaceChildren();for(const color of COLORS){const b=document.createElement('button');b.style.background=color;b.setAttribute('aria-label','Body colour '+color);b.setAttribute('aria-pressed',String(color===s.color));b.onclick=()=>{s={...s,color};save();render()};$('swatches').append(b);}
}
function pos(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=svg.getScreenCTM();if(!m)return null;const a=p.matrixTransform(m.inverse());return [Math.max(0,Math.min(760,a.x)),Math.max(0,Math.min(450,a.y))];}
svg.onpointerdown=e=>{if(active||e.button!==0||s.step===4||s.part===targets[s.step].length)return;const p=pos(e);if(!p)return;e.preventDefault();active={id:e.pointerId,points:[p]};svg.setPointerCapture(e.pointerId);};
svg.onpointermove=e=>{if(active?.id!==e.pointerId)return;const p=pos(e);if(!p)return;const a=active.points;if(a.length<512&&Math.hypot(p[0]-a.at(-1)[0],p[1]-a.at(-1)[1])>.8)a.push(p);$('live').setAttribute('d',path2(a));};
function cancel(){active=null;$('live').removeAttribute('d');}
svg.onpointercancel=svg.onlostpointercapture=e=>{if(active?.id===e.pointerId)cancel();};
svg.onpointerup=e=>{if(active?.id!==e.pointerId)return;const points=active.points,p=pos(e);if(p&&points.length<512)points.push(p);cancel();const result=assess(points,targets[s.step][s.part].map(q=>project(q).slice(0,2))),n=advance(s,points);
 if(n===s){say('Try again · '+Math.round(result.coverage*100)+'% of guide covered. Follow the gold path.');return;}s=n;save();render();say(s.part===targets[s.step].length?'Nice work! Step complete.':'Great line! Trace the next gold guide.');};
$('help').onclick=()=>{hint=!hint;render();say(hint?'Hint on: the full design is more visible.':'Hint off.');};
$('pen').onclick=()=>say('Pen ready. Trace the gold guide.');
$('erase').onclick=()=>{cancel();say('Current attempt cleared.');};
$('undo').onclick=()=>{if(!s.strokes.length||s.step===4)return;cancel();if(s.part>0)s={...s,part:s.part-1,strokes:s.strokes.slice(0,-1)};else s={...s,step:s.step-1,part:targets[s.step-1].length-1,strokes:s.strokes.slice(0,-1)};save();render();say('Last line undone.');};
$('next').onclick=()=>{if(s.step===4){s={...s,done:true};say('Mission complete! Your next adventure is ready.');}else{s=next(s);say(s.step===4?'Choose your own colour concept.':'Follow the new gold guide.');}save();render();};
$('rotate').onclick=()=>{yaw=yaw>=2.4?.64:yaw+.36;render();};
$('restart').onclick=()=>{if(confirm('Restart this car mission? Your other drawings will not change.')){cancel();s=fresh();yaw=.64;save();render();say('Follow the gold guide.');}};
window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()});render();
