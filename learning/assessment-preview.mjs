import {TASKS,makeAssessmentSession} from './independent-assessment.mjs';
const $=id=>document.getElementById(id);
let mode=null;try{mode=JSON.parse(localStorage.getItem('ps-proto-v1')||'null')?.mode}catch{}
if(mode==='adult'){$('gate').hidden=true;$('consent').hidden=false;}
let session=null,taskId='room-a',strokes=[],active=null,pointer=null;
const svg=$('board'),ns='http://www.w3.org/2000/svg';
function node(tag,attrs,parent){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));parent.append(el);return el}
function redraw(){const g=$('ink');g.replaceChildren();for(const s of [...strokes,...(active?[active]:[])])if(s.length)node('polyline',{points:s.map(p=>p.join(',')).join(' ')},g);}
function renderDNA(){const list=$('dna-skills');list.replaceChildren();if(!session){$('dna-summary').textContent='Not measured yet';return;}const skills=session.profile().skills;$('dna-summary').textContent=skills[0].count?skills[0].count+' of 2 layouts checked':'Not measured yet';for(const skill of skills){const li=document.createElement('li'),label=document.createElement('strong'),status=document.createElement('small');label.textContent=skill.label;status.textContent=skill.count===0?'Not measured yet':skill.count+' of 2 layouts checked · weakest coverage '+Math.round(skill.coverage*100)+'% · highest off-target ink '+Math.round(skill.offTarget*100)+'%';li.append(label,status);list.append(li);}}
function setTask(){const t=TASKS[taskId],g=$('marks');g.replaceChildren();for(const p of t.starts)node('circle',{cx:p[0],cy:p[1],r:5,fill:'#fff',stroke:'#657b72','stroke-width':2},g);node('circle',{cx:t.vp[0],cy:t.vp[1],r:5,fill:'#bc7148'},g);const txt=node('text',{x:t.vp[0]+9,y:t.vp[1]-9,fill:'#835437','font-size':12},g);txt.textContent='VP';$('variant').textContent=taskId==='room-a'?'Layout 1 of 2':'Layout 2 of 2';strokes=[];active=null;pointer=null;redraw();$('feedback').textContent='';}
function point(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const matrix=svg.getScreenCTM();if(!matrix)return null;const q=p.matrixTransform(matrix.inverse());return [Math.max(0,Math.min(420,q.x)),Math.max(0,Math.min(260,q.y))]}
function add(e){const p=point(e);if(!p||!active)return;const prev=active.at(-1);if(active.length<2048&&strokes.reduce((a,s)=>a+s.length,0)+active.length<4096&&(!prev||Math.hypot(p[0]-prev[0],p[1]-prev[1])>=.2))active.push(p);}
svg.addEventListener('pointerdown',e=>{if(!session||pointer!==null||e.button!==0||strokes.length>=24||strokes.reduce((a,s)=>a+s.length,0)>=4094)return;e.preventDefault();pointer=e.pointerId;active=[];svg.setPointerCapture(pointer);add(e);redraw();});
svg.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;for(const p of (e.getCoalescedEvents?.()||[]))add(p);add(e);redraw();});
function finish(e,keep){if(e.pointerId!==pointer)return;if(keep){add(e);if(active.length>=2)strokes.push(active);}active=null;pointer=null;redraw();}
svg.addEventListener('pointerup',e=>finish(e,true));svg.addEventListener('pointercancel',e=>finish(e,false));svg.addEventListener('lostpointercapture',e=>finish(e,false));
$('start').onclick=()=>{if(mode!=='adult')return;session=makeAssessmentSession({mode,consent:true});renderDNA();$('consent').hidden=true;$('exercise').hidden=false;setTask();$('board').scrollIntoView({block:'nearest'});};
$('undo').onclick=()=>{if(pointer===null){strokes.pop();redraw();$('feedback').textContent='';}};
$('clear').onclick=()=>{if(pointer===null){strokes=[];redraw();$('feedback').textContent='';}};
$('other').onclick=()=>{if(pointer===null){taskId=taskId==='room-a'?'room-b':'room-a';setTask();}};
$('evaluate').onclick=()=>{if(!session||pointer!==null)return;const result=session.submit(taskId,strokes,{assisted:false});if(!result.valid){$('feedback').textContent='Draw longer lines before checking. You can try again or skip.';return;}const pct=v=>Math.round(v*100)+'%';renderDNA();const next=session.recommendation();const message=next.action==='studio'?'Try using this idea in your own Studio drawing.':session.count()<2?'Try the other layout for a second practice check.':'Try another pass at your own pace.';$('feedback').textContent='Line coverage (weakest ray): '+pct(result.coverage)+' · Off-target ink: '+pct(result.offTarget)+'. '+message;};
function resetSession(){$('dna-panel').open=false;session?.forget();session=null;strokes=[];active=null;pointer=null;taskId='room-a';redraw();renderDNA();$('feedback').textContent='';$('exercise').hidden=true;$('consent').hidden=mode!=='adult';}
$('forget').onclick=()=>{resetSession();$('start').focus();};
window.addEventListener('storage',e=>{if(e.key===null||e.key==='ps-proto-v1'){let next=null;try{next=JSON.parse(localStorage.getItem('ps-proto-v1')||'null')?.mode}catch{}if(next!==mode){mode=next;resetSession();$('gate').hidden=mode==='adult';}}});
window.addEventListener('pagehide',resetSession);
window.addEventListener('pageshow',e=>{if(e.persisted){try{mode=JSON.parse(localStorage.getItem('ps-proto-v1')||'null')?.mode}catch{mode=null}$('gate').hidden=mode==='adult';resetSession();}});
