// Perspective Sketch lesson kit: one engine for levels 4+.
// A level gives a 3D scene, a camera and a list of steps. The kit handles the find / draw-on-paper / reveal loop,
// hints, sound, stars and progress. Every step names its line type (vertical, horizontal, to the VP, slanted).
import * as THREE from '../vendor/three.module.min.js';
export {THREE};

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const KIND_LABEL={vp:'To the VP',vertical:'Vertical',horizontal:'Horizontal',slanted:'Slanted · measuring',curve:'Curve · freehand'};

const Sound=(()=>{
 let ac,master,muted=false;
 function init(){if(muted)return;try{if(!ac){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();master=ac.createGain();master.gain.value=.2;master.connect(ac.destination);
  const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();src.buffer=b;src.loop=true;f.type='lowpass';f.frequency.value=320;g.gain.value=.045;src.connect(f).connect(g).connect(master);src.start()}
  if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(e){}}
 function note(fr,delay=0,dur=.22,vol=.15,type='sine'){if(!ac||muted)return;try{const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=fr;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur+.03)}catch(e){}}
 let pencil=null;
 function pencilOn(){if(!ac||muted||pencil)return;try{const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.6;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;s.loop=true;f.type='bandpass';f.frequency.value=2600;f.Q.value=.8;g.gain.value=.0001;g.gain.linearRampToValueAtTime(.09,ac.currentTime+.05);s.connect(f).connect(g).connect(master);s.start();pencil={s,g}}catch(e){}}
 function pencilOff(){if(!pencil)return;try{pencil.g.gain.setTargetAtTime(.0001,ac.currentTime,.03);pencil.s.stop(ac.currentTime+.15)}catch(e){}pencil=null}
 return{init,pencilOn,pencilOff,ok(){note(660);note(880,.07)},tick(){note(990,0,.08,.07,'triangle')},miss(){note(247,0,.23,.09)},
  reveal(){[261.63,329.63,392,523.25,659.25,783.99].forEach((f,i)=>note(f,i*.22,1.3,.11))},
  toggle(){muted=!muted;if(master)master.gain.setTargetAtTime(muted?0:.2,ac.currentTime,.04);if(!muted)init();else pencilOff();return muted}};
})();

const Voice=(()=>{let a=null,muted=false;return{play(url){if(!url)return;try{if(a){a.pause()}a=new Audio(url);a.volume=.95;if(!muted)a.play().catch(()=>{})}catch(e){}},stop(){if(a)a.pause()},mute(m){muted=m;if(m&&a)a.pause()}}})();
function el(html){const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild}

export function runLesson(cfg){
 const $=id=>document.getElementById(id);
 document.body.insertAdjacentHTML('beforeend',`
<canvas id="gl" aria-hidden="true"></canvas><canvas id="ink" tabindex="0" aria-label="${cfg.title}: drawing area"></canvas>
<div id="hud"><div class="top">${cfg.prev?`<a class="chip" href="${cfg.prev.href}">← ${cfg.prev.label}</a>`:''}<div class="spacer"></div><button id="mute" type="button" class="chip" aria-pressed="false">Sound on</button><a class="chip" href="../../" aria-label="Home">⌂</a></div>
<div id="steps" class="steps" aria-hidden="true"></div><div id="notice" role="status" aria-live="polite"></div>
<div class="prompt" id="prompt" hidden><button class="num" id="pnum" type="button" aria-label="Play the step again" style="border:0;cursor:pointer">1</button><div class="txt" aria-live="polite"><p class="t1" id="pt1"></p><p class="t2" id="pt2"></p><div class="kind" id="kind"></div></div>
<div class="actions"><button id="hint" class="btn ghost" type="button">Hint</button><button id="assist" class="btn ghost" type="button" hidden>Show me</button><button id="cont" class="btn" type="button" hidden>Continue</button></div></div></div>
<div id="start" class="overlay"><div class="panel"><div class="kicker">${cfg.kicker}</div><h1>${cfg.title}</h1><p class="lead">${cfg.lead}</p><div class="learn">${(cfg.learn||[]).map(x=>`<span>${x}</span>`).join('')}</div><button id="go" class="btn big" type="button">Start</button>${cfg.worksheet?`<div><a class="link" href="${cfg.worksheet}" download>⬇ Printable worksheet (PDF)</a></div>`:''}</div></div>
<button id="skip" class="btn" type="button" hidden>Skip →</button>
<div id="result" class="overlay hide" inert><div class="panel"><div class="kicker">${cfg.kicker}</div><h1>${cfg.resultTitle}</h1><div id="rating" role="img" aria-label="Stars"></div>
<div class="stats"><div class="stat"><b id="sAcc">–</b><span>Accuracy</span></div><div class="stat"><b id="sHint">0</b><span>Hints</span></div><div class="stat"><b id="sSteps">${cfg.steps.length}</b><span>Steps</span></div></div>
<p class="lead" id="summary">${cfg.resultText||''}</p><div class="row"><button id="again" class="btn ghost" type="button">Play again</button>${cfg.next?`<a class="btn" href="${cfg.next.href}">${cfg.next.label} →</a>`:`<span class="btn ghost" aria-disabled="true">More levels soon</span>`}</div><a class="btn ghost" style="margin-top:10px" href="../../studio/?practice=${cfg.practice||''}">✎ Practice in the Studio</a>${cfg.worksheet?`<div><a class="link" href="${cfg.worksheet}" download>⬇ Printable worksheet (PDF)</a></div>`:''}</div></div>`);

 const canvas=$('ink'),g=canvas.getContext('2d'),steps=cfg.steps;
 const st={i:0,misses:0,hints:0,assisted:0,grades:[],drag:null,showHint:false,hinted:false,paper:0,done:false,stepT:0,started:false};
 let renderer,scene,camera,W=1,H=1,DPR=1,fov=60,ctx={},noticeT,grain=null,dirty3d=true,revealing=null;

 // ---------- 3D ----------
 try{
  renderer=new THREE.WebGLRenderer({canvas:$('gl'),alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=cfg.exposure||1.1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 }catch(e){renderer=null;$('gl').style.display='none';$('start').querySelector('.lead').append(' · 2D practice mode')}
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(60,1,.1,400);
 const api={THREE,scene,camera,renderer,tex,rand:mkRand(cfg.seed||7),mat:mkMat()};
 ctx=(renderer && cfg.build(api))||{};ctx.api=api;

 function tex(w,h,paint,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
 function mkRand(s){let seed=s;return()=>(seed=seed*16807%2147483647)/2147483647}
 function mkMat(){const m=new Map();return(k,opt)=>{if(!m.has(k))m.set(k,new THREE.MeshStandardMaterial(opt||{color:k,roughness:.85}));return m.get(k)}}

 function setCam(){const c=cfg.cam;camera.position.set(...c.pos);camera.lookAt(new THREE.Vector3(...c.look));camera.updateMatrixWorld(true)}
 let offY=0;
 const side=()=>!window.__PRINT&&matchMedia('(orientation: landscape) and (max-height:560px)').matches;
 function fitFov(){
  setCam();camera.aspect=W/H;camera.clearViewOffset();const inv=camera.matrixWorldInverse,hy=side()?clamp(cfg.horizonY||.5,100/H,1-54/H):cfg.horizonY||.5;
  const pr=$('prompt'),PRINT=window.__PRINT,bottom=PRINT?46:side()?22:Math.max(170,(pr&&!pr.hidden?pr.offsetHeight:150)+34),topM=PRINT?46:side()?78:118;
  let f=(H/2)/(cfg.minTan||.32);const lim=(tx,ty)=>{if(Math.abs(tx)>1e-4)f=Math.min(f,(W/2*.9)/Math.abs(tx));if(ty>1e-4)f=Math.min(f,(hy*H-topM)/ty);if(ty<-1e-4)f=Math.min(f,(H*(1-hy)-bottom)/-ty)};
  for(const p of cfg.fit||[]){const v=new THREE.Vector3(...p).applyMatrix4(inv);if(v.z<-.01)lim(v.x/-v.z,v.y/-v.z)}
  for(const s of steps)if(s.type==='vp'){const v=new THREE.Vector3(...s.dir).transformDirection(inv);if(v.z<0)lim(v.x/-v.z,v.y/-v.z)}
  f=Math.max(f,40);fov=2*Math.atan((H/2)/f)*180/Math.PI;camera.fov=fov;offY=H*(.5-hy);if(offY)camera.setViewOffset(W,H,0,offY,W,H);camera.updateProjectionMatrix()}
 function proj(p){const v=new THREE.Vector3(...p).project(camera);return{x:(v.x+1)*W/2,y:(1-v.y)*H/2}}
 function vpScreen(d){const v=new THREE.Vector3(...d).transformDirection(camera.matrixWorldInverse),f=(H/2)/Math.tan(fov*Math.PI/360);return{x:W/2+f*v.x/-v.z,y:H/2-offY-f*v.y/-v.z}}
 const S=p=>p&&p.vp?vpScreen(p.vp):proj(p);
 api.S=S;api.proj=proj;

 function layout(){W=innerWidth-(side()?Math.ceil(Math.min(300,Math.max(190,innerWidth*.34)))+20:0);
  canvas.style.width=$('gl').style.width=W+'px';H=innerHeight;DPR=Math.min(devicePixelRatio||1,W<768?2:2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);renderer?.setPixelRatio(Math.min(devicePixelRatio||1,W<768?1.6:2));renderer?.setSize(W,H,false);if(!revealing)fitFov();dirty3d=true;makeGrain()}
 function makeGrain(){const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),d=x.createImageData(160,160);for(let i=0;i<d.data.length;i+=4){const v=200+Math.random()*55;d.data[i]=v;d.data[i+1]=v-6;d.data[i+2]=v-18;d.data[i+3]=Math.random()*26}x.putImageData(d,0,0);grain=g.createPattern(c,'repeat')}

 // ---------- drawing helpers ----------
 const tol=()=>Math.max(18,.042*Math.min(W,H));
 function seg(a,b,style,alpha=1,prog=1){
  const onPaper=st.paper>.5;g.save();g.globalAlpha=alpha;g.lineCap='round';
  const B={x:a.x+(b.x-a.x)*prog,y:a.y+(b.y-a.y)*prog};
  if(style==='measure'){g.strokeStyle='#d0662f';g.lineWidth=1.7;g.setLineDash([7,5])}
  else if(style==='guide'){g.strokeStyle=onPaper?'rgba(70,74,88,.55)':'rgba(255,255,255,.75)';g.lineWidth=1.3}
  else if(style==='hint'){g.strokeStyle='#ff8a4c';g.lineWidth=2;g.setLineDash([9,7])}
  else {g.strokeStyle=onPaper?'#24262d':'#fff';g.lineWidth=2.3}
  g.beginPath();g.moveTo(a.x,a.y);g.lineTo(B.x,B.y);g.stroke();
  if(style==='ink'||!style){g.globalAlpha=alpha*.35;g.lineWidth=1;g.beginPath();g.moveTo(a.x+.8,a.y-.6);g.lineTo(B.x+.6,B.y+.7);g.stroke()}
  g.restore();return B}
 function ring(p,c,r=13,pulse=false){g.save();const k=pulse?1+.18*Math.sin(performance.now()/180):1;g.strokeStyle=c;g.lineWidth=2.5;g.beginPath();g.arc(p.x,p.y,r*k,0,7);g.stroke();g.restore()}
 function dot(p,label,c){g.save();g.fillStyle=c;g.strokeStyle=c;g.lineWidth=2.4;g.beginPath();g.arc(p.x,p.y,10,0,7);g.stroke();g.beginPath();g.arc(p.x,p.y,4,0,7);g.fill();if(label){g.font='800 12px system-ui';g.textAlign='center';g.fillText(label,p.x,p.y-17)}g.restore()}
 function cross(p,c='#d0662f'){g.save();g.strokeStyle=c;g.lineWidth=2.2;g.beginPath();g.moveTo(p.x-6,p.y-6);g.lineTo(p.x+6,p.y+6);g.moveTo(p.x+6,p.y-6);g.lineTo(p.x-6,p.y+6);g.stroke();g.restore()}
 function bracket(a,b,label){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l*14,ny=dx/l*14;const A={x:a.x+nx,y:a.y+ny},B={x:b.x+nx,y:b.y+ny};g.save();g.strokeStyle='#d0662f';g.fillStyle='#b4531f';g.lineWidth=1.6;g.setLineDash([5,4]);g.beginPath();g.moveTo(A.x,A.y);g.lineTo(B.x,B.y);g.stroke();g.setLineDash([]);g.beginPath();g.moveTo(A.x-nx*.4,A.y-ny*.4);g.lineTo(A.x+nx*.4,A.y+ny*.4);g.moveTo(B.x-nx*.4,B.y-ny*.4);g.lineTo(B.x+nx*.4,B.y+ny*.4);g.stroke();if(label){g.font='800 12px system-ui';g.textAlign='center';g.textBaseline='middle';const m={x:(A.x+B.x)/2+nx*1.1,y:(A.y+B.y)/2+ny*1.1};g.fillStyle='#fffaf0e6';g.fillRect(m.x-g.measureText(label).width/2-4,m.y-9,g.measureText(label).width+8,18);g.fillStyle='#b4531f';g.fillText(label,m.x,m.y)}g.restore()}
 function curvePts(s){if(!s._pts){const c=s.circle,out=[];for(let k=0;k<=72;k++){const t=k/72*Math.PI*2;out.push([c.c[0]+Math.cos(t)*c.r*(c.ax||[1,0,0])[0]+Math.sin(t)*c.r*(c.ay||[0,0,1])[0],c.c[1]+Math.cos(t)*c.r*(c.ax||[1,0,0])[1]+Math.sin(t)*c.r*(c.ay||[0,0,1])[1],c.c[2]+Math.cos(t)*c.r*(c.ax||[1,0,0])[2]+Math.sin(t)*c.r*(c.ay||[0,0,1])[2]])}s._pts=out}return s._pts.map(p=>S(p))}
 function poly(P,style){g.save();g.lineCap=g.lineJoin='round';if(style==='hint'){g.strokeStyle='#ff8a4c';g.lineWidth=2;g.setLineDash([9,7])}else{g.strokeStyle=st.paper>.5?'#24262d':'#fff';g.lineWidth=2.3}g.beginPath();P.forEach((p,j)=>j?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.restore()}
 function lineStyle(L){return L.style||(L.kind==='vp'?'guide':L.kind==='slanted'?'measure':'ink')}
 function extendTo(a,b,edge){// extend segment a->b across the whole screen (for hints of the horizon)
  const d={x:b.x-a.x,y:b.y-a.y};return{x:a.x+d.x*edge,y:a.y+d.y*edge}}

 function draw(now){
  g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
  const target=(!renderer||steps.slice(0,st.done?steps.length:st.i+1).some(s=>s.paper))?1:0;st.paper+=(target-st.paper)*.12;if(Math.abs(target-st.paper)<.01)st.paper=target;
  document.body.classList.toggle('paperui',st.paper>.5);
  if(st.paper>0){g.globalAlpha=st.paper*(cfg.paperAlpha||.9);g.fillStyle='#f4efe3';g.fillRect(0,0,W,H);g.globalAlpha=st.paper;if(grain){g.fillStyle=grain;g.fillRect(0,0,W,H)}g.globalAlpha=1}
  const upto=st.done?steps.length:st.i;
  // horizon
  const firstVp=steps.findIndex(s=>s.type==='vp');
  if(cfg.horizon&&st.paper>.3&&firstVp>=0&&firstVp<upto){const v=S({vp:steps[firstVp].dir});g.save();g.globalAlpha=st.paper;g.strokeStyle='#3b4a62';g.lineWidth=1.4;g.beginPath();g.moveTo(0,v.y);g.lineTo(W,v.y);g.stroke();g.font='700 11px system-ui';g.fillStyle='#3b4a62';g.textAlign='left';g.fillText('HORIZON',12,v.y-7);g.restore()}
  // committed steps
  for(let k=0;k<upto;k++){const s=steps[k];
   if(s.type==='given')for(const L of s.lines)seg(S(L.a),S(L.b),lineStyle(L));
   else if(s.type==='line')seg(S(s.a),S(s.b),lineStyle(s));
   else if(s.type==='tap')cross(S(s.at));
   else if(s.type==='curve')poly(curvePts(s),'ink');
   if(s.dots)for(const d of s.dots)cross(S(d),'#2f6fd0');
  }
  for(let k=0;k<upto;k++){const s=steps[k];if(s.type==='vp')dot(S({vp:s.dir}),s.label||'VP',st.paper>.5?'#d24f2a':'#ffd36b')}
  // measuring marks show in their own step and the next one
  for(let k=Math.max(0,st.i-1);k<=Math.min(steps.length-1,st.i);k++){const s=steps[k];if(s.measure&&!st.done&&(k<st.i||s.type!=='tap'))for(const m of s.measure)bracket(S(m.a),S(m.b),m.label)}
  if(!st.started||st.done)return;
  const s=steps[st.i],t=(now-st.stepT)/1000;
  if(s.type==='given'){s.lines.forEach((L,j)=>{const p=clamp((t-j*.55)/.5,0,1);if(p<=0)return;const A=S(L.a),B=seg(A,S(L.b),lineStyle(L),1,p);if(p<1){g.save();g.fillStyle='#d24f2a';g.beginPath();g.arc(B.x,B.y,4,0,7);g.fill();g.restore()}})}
  if(s.type==='vp'){
   if(!renderer)for(const [a,b] of s.hintSegs||[])seg(S(a),S(b),'ink',.8);
   if(!renderer&&s.label==='Sun')dot(S({vp:s.dir}),'Sun','#b8540c');
   if(!s.hintSegs&&st.showHint)ring(S({vp:s.dir}),'#d24f2a',16,true);
  }
  if(s.type==='vp'&&st.showHint&&s.hintSegs){const v=S({vp:s.dir});for(const [a,b] of s.hintSegs){const A=S(a),B=S(b);seg(A,B,'hint');seg(B,v,'hint',.6)}ring(v,'#ff8a4c',16,true)}
  if(s.type==='vp'&&!st.showHint&&s.hintSegs&&t<2.4){for(const [a,b] of s.hintSegs){seg(S(a),S(b),'hint',clamp(1-Math.abs(t-1.2)/1.2,0,1)*.9)}}
  if(s.type==='line'){const A=S(s.a),B=S(s.b);ring(A,st.paper>.5?'#d24f2a':'#ffd36b',13,!st.drag);if(!s.hideEnd)ring(B,st.paper>.5?'#2f6fd0':'#9fd0ff',13);
   if(s.through)for(const p of s.through)ring(S(p),'#2f6fd0',8);
   if(st.showHint)seg(A,B,'hint')}
  if(s.type==='tap'&&st.showHint)ring(S(s.at),'#ff8a4c',14,true);
  if(s.dots&&s.type!=='curve'&&!(upto>st.i))for(const d of s.dots)cross(S(d),'#2f6fd0');
  if(s.type==='curve'){for(const d of s.touch||[])ring(S(d),st.paper>.5?'#2f6fd0':'#9fd0ff',10,!st.drag);if(st.showHint)poly(curvePts(s),'hint')}
  if(st.drag&&st.drag.pts.length>1){g.save();g.strokeStyle=st.paper>.5?'#24262d':'#fff';g.lineWidth=2.4;g.lineCap=g.lineJoin='round';g.beginPath();st.drag.pts.forEach((p,j)=>j?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.restore()}
 }

 function loop(now){
  if(renderer&&dirty3d&&!revealing){renderer.render(scene,camera);dirty3d=false}
  draw(now);requestAnimationFrame(loop)}

 // ---------- UI ----------
 function tell(t){$('notice').textContent=t;$('notice').classList.add('show');clearTimeout(noticeT);noticeT=setTimeout(()=>$('notice').classList.remove('show'),2400)}
 function ui(){
  $('steps').innerHTML=steps.map((_,k)=>`<i class="${k<st.i?'done':k===st.i?'on':''}"></i>`).join('');
  const s=steps[st.i];if(!s)return;$('prompt').hidden=false;$('pnum').textContent=st.i+1;$('pt1').textContent=s.title;$('pt2').textContent=s.text;
  const kinds=s.type==='given'?[...new Set(s.lines.map(L=>L.kind))]:s.kind?[s.kind]:[];
  $('kind').innerHTML=kinds.filter(Boolean).map(k=>`<span>${KIND_LABEL[k]||k}</span>`).join('');
  $('hint').hidden=s.type==='given';$('cont').hidden=s.type!=='given';$('assist').hidden=st.misses<3||s.type==='given';
 }
 function speak(){if(cfg.voice&&st.started&&!st.done&&steps[st.i])Voice.play(cfg.voice+'s'+st.i+'.mp3?v='+(cfg.voiceV||1))}
 function next(grade){if(grade!=null)st.grades.push(grade);Sound.ok();st.i++;st.misses=0;st.showHint=false;st.hinted=false;st.drag=null;st.stepT=performance.now();if(st.i>=steps.length){finish();return}ui();speak()}
 function miss(msg){st.misses++;Sound.miss();tell(msg);if(st.misses>=2){st.showHint=true;countHint()};ui()}
 function countHint(){if(!st.hinted){st.hints++;st.hinted=true}}
 $('hint').onclick=()=>{Sound.init();countHint();st.showHint=!st.showHint};
 $('pnum').onclick=()=>{Sound.init();speak()};
 $('cont').onclick=()=>{Sound.init();next(null)};
 $('assist').onclick=()=>{st.assisted++;Sound.tick();next(.35)};
 $('mute').onclick=()=>{const m=Sound.toggle();Voice.mute(m);$('mute').textContent=m?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',String(m))};
 $('go').onclick=()=>{Sound.init();$('start').classList.add('hide');$('start').inert=true;st.started=true;st.stepT=performance.now();ui();layout();speak()};
 $('again').onclick=()=>location.reload();

 function pos(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 canvas.addEventListener('pointerdown',e=>{
  if(!st.started||st.done||e.button>0||st.drag)return;Sound.init();const s=steps[st.i],p=pos(e);
  if(s.type==='line'||s.type==='curve'){st.drag={id:e.pointerId,pts:[p]};canvas.setPointerCapture(e.pointerId);Sound.pencilOn();return}
  if(s.type==='vp'||s.type==='tap'){const target=s.type==='vp'?S({vp:s.dir}):S(s.at),d=dist(p,target),T=tol()*(s.type==='vp'?1.5:1.1)*(s.tol||1);
   if(d<T)next(clamp(1-d/(T*1.4),0,1));else miss(s.missText||(s.type==='vp'?'Not quite. Follow the edges until they meet.':'Look again: measure it, don’t guess.'))}
 });
 canvas.addEventListener('pointermove',e=>{if(st.drag?.id!==e.pointerId)return;const p=pos(e),l=st.drag.pts.at(-1);if(dist(p,l)>2)st.drag.pts.push(p)});
 const endDrag=e=>{if(st.drag?.id!==e.pointerId)return;Sound.pencilOff();const pts=st.drag.pts;pts.push(pos(e));st.drag=null;const cs=steps[st.i];if(cs.type==='curve')assessCurve(cs,pts);else assessLine(cs,pts)};
 canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',e=>{if(st.drag?.id===e.pointerId){st.drag=null;Sound.pencilOff()}});

 function assessLine(s,pts){
  const A=S(s.a),B=S(s.b),length=dist(A,B),T=Math.min(tol()*(s.tol||1),Math.max(5,length*.45));if(pts.length<2||dist(pts[0],pts.at(-1))<Math.min(T,length*.5)){miss('Draw a longer line, like with a ruler.');return}
  const s0=pts[0],e0=pts.at(-1);const fwd=dist(s0,A)<T&&dist(e0,B)<T*1.35,back=dist(s0,B)<T*1.35&&dist(e0,A)<T;
  if(!fwd&&!back){
   if(Math.min(dist(s0,A),dist(e0,A))>T)miss(s.kind==='vp'?'Start on the vanishing point, then go through the corner.':'Start on the orange ring.');
   else miss(s.missEnd||(s.hideEnd?'Keep the same direction until you reach the right place.':'Carry the line all the way to the blue ring.'));return}
  const dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1;let sum=0;for(const p of pts)sum+=Math.abs((p.x-A.x)*dy-(p.y-A.y)*dx)/L;const mean=sum/pts.length;
  if(mean>T*.55){miss('Keep it straight. Imagine a ruler from end to end.');return}
  const endErr=fwd?(dist(s0,A)+dist(e0,B))/2:(dist(s0,B)+dist(e0,A))/2,err=(mean*1.4+endErr*.6)/Math.min(W,H);
  next(clamp(1-err/.03,0,1))}

 function assessCurve(s,pts){
  const P=curvePts(s),T=tol()*(s.tol||1);let minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;for(const p of P){minx=Math.min(minx,p.x);maxx=Math.max(maxx,p.x);miny=Math.min(miny,p.y);maxy=Math.max(maxy,p.y)}
  const size=Math.max(maxx-minx,maxy-miny);if(pts.length<8){miss('Draw the whole circle in one stroke.');return}
  const dSeg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/l,0,1);return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)};
  const toIdeal=p=>{let m=1e9;for(let k=1;k<P.length;k++)m=Math.min(m,dSeg(p,P[k-1],P[k]));return m};
  const toStroke=q=>{let m=1e9;for(let k=1;k<pts.length;k++)m=Math.min(m,dSeg(q,pts[k-1],pts[k]));return m};
  let sum=0;for(const p of pts)sum+=toIdeal(p);const mean=sum/pts.length;let cov=0;for(const q of P)if(toStroke(q)<T*1.1)cov++;cov/=P.length;
  if(dist(pts[0],pts.at(-1))>Math.min(T*1.2,size*.1)){miss('Go all the way round and close the circle.');return}
  const reach=Math.min(T*1.1,Math.min(maxx-minx,maxy-miny)*.35);
  if(cov<.9||(s.touch||[]).some(p=>toStroke(S(p))>reach)){miss('Touch all four blue points on the way round.');return}
  if(mean>T*.6){miss('Make it rounder. Pass through each blue point, smooth like an egg on its side.');return}
  next(clamp(1-mean/Math.min(W,H)/.025,0,1))}
 function finish(){
  st.done=true;$('prompt').hidden=true;Sound.reveal();if(cfg.voice)Voice.play(cfg.voice+'result.mp3?v='+(cfg.voiceV||1));
  const avg=st.grades.length?st.grades.reduce((a,b)=>a+b,0)/st.grades.length:1;
  const stars=st.assisted?1:avg>=.78&&st.hints<=1?3:avg>=.5?2:1;
  $('rating').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);$('rating').setAttribute('aria-label',stars+' of 3 stars');
  $('sAcc').textContent=Math.round(avg*100)+'%';$('sHint').textContent=st.hints;
  try{const prev=JSON.parse(localStorage.getItem(cfg.key)||'null');localStorage.setItem(cfg.key,JSON.stringify({completed:true,stars,bestStars:Math.max(stars,prev?.bestStars||0),accuracy:Math.round(avg*100),assisted:st.assisted,at:Date.now()}))}catch(e){}
  const show=()=>{revealing=null;$('skip').hidden=true;document.body.classList.remove('revealing');$('result').classList.remove('hide');$('result').inert=false;if(renderer&&cfg.reveal?.update){cfg.reveal.update(1,ctx);renderer.render(scene,camera)}};
  if(!renderer){show();return}
  canvas.style.transition='opacity 1.4s ease';canvas.style.opacity='0';
  if(!cfg.reveal||matchMedia('(prefers-reduced-motion: reduce)').matches){show();return}
  document.body.classList.add('revealing');$('skip').hidden=false;cfg.reveal.start?.(ctx);
  const t0=performance.now(),dur=(cfg.reveal.duration||6)*1000,id={};revealing=id;
  const tick=t=>{if(revealing!==id)return;const k=clamp((t-t0)/dur,0,1);cfg.reveal.update(k,ctx);renderer.render(scene,camera);if(k<1)requestAnimationFrame(tick);else show()};requestAnimationFrame(tick);
  $('skip').onclick=show;
 }

 // ---------- print mode (worksheets) ----------
 function printPage(o){
  g.setTransform(DPR,0,0,DPR,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);g.strokeStyle='#dbe6f3';g.lineWidth=1;for(let x=0;x<W;x+=20){g.beginPath();g.moveTo(x+.5,0);g.lineTo(x+.5,H);g.stroke()}for(let y=0;y<H;y+=20){g.beginPath();g.moveTo(0,y+.5);g.lineTo(W,y+.5);g.stroke()}
  st.paper=1;const vpS=steps.filter(s=>s.type==='vp'),firstGiven=steps.findIndex(s=>s.type==='given');
  const P=(a,b,c,w,d=[])=>{g.save();g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.setLineDash(d);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.restore()};
  const col=(kind,cur)=>cur?['#f26a1b',3.2,[]]:o.mode==='trace'?['#8a8f99',1.6,[7,6]]:kind==='vp'?['#7fa6d6',1.4,[]]:kind==='slanted'?['#7fa6d6',1.5,[6,5]]:['#20232a',2.2,[]];
  if(vpS.length){const v=S({vp:vpS[0].dir});P({x:0,y:v.y},{x:W,y:v.y},'#3d7be0',1.6,o.mode==='trace'?[3,4]:[])}
  const upto=o.mode==='turn'?firstGiven+1:o.mode==='trace'?steps.length:o.upto+1;
  for(let k=0;k<upto;k++){const s=steps[k],cur=o.mode==='step'&&k===o.upto;
   const L=(a,b,kind)=>{const [c,w,d]=col(kind,cur);P(S(a),S(b),c,w,d)};
   if(s.type==='given')for(const l of s.lines)L(l.a,l.b,l.kind);
   else if(s.type==='line')L(s.a,s.b,s.kind);
   else if(s.type==='curve'){const [c,w,d]=col('ink',cur);g.save();g.strokeStyle=c;g.lineWidth=w;g.setLineDash(d);g.beginPath();curvePts(s).forEach((p,j)=>j?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.restore()}
   else if(s.type==='tap')cross(S(s.at),cur?'#f26a1b':'#d0662f');
   if(s.dots)for(const d of s.dots)cross(S(d),'#2f6fd0');
   if(s.measure&&o.mode==='step'&&(k===o.upto||k===o.upto-1))for(const m of s.measure)bracket(S(m.a),S(m.b),m.label)}
  for(const s of vpS){const v=S({vp:s.dir});g.save();g.fillStyle='#e0362c';g.beginPath();g.arc(v.x,v.y,5,0,7);g.fill();g.font='700 13px system-ui';g.textAlign='center';g.fillText(s.label||'VP',v.x,v.y-10);g.restore()}
  return canvas.toDataURL('image/png')}
 if(window.__PRINT){document.getElementById('hud').style.display='none';$('start').style.display='none';W=innerWidth;H=innerHeight;DPR=2;canvas.width=W*2;canvas.height=H*2;fitFov();
  window.__printPage=printPage;window.__printBox=()=>{const P=[];for(const s of steps){for(const k of['a','b','at'])if(s[k])P.push(S(s[k]));if(s.type==='vp')P.push(S({vp:s.dir}));if(s.lines)for(const l of s.lines)P.push(S(l.a),S(l.b));if(s.type==='curve')P.push(...curvePts(s))}const xs=P.map(p=>p.x),ys=P.map(p=>p.y);return{x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),W,H}};window.__printInfo=()=>({resultText:cfg.resultText,title:cfg.title,kicker:cfg.kicker,lead:cfg.lead,learn:cfg.learn,practice:cfg.practice,steps:steps.map(s=>({type:s.type,title:s.title,text:s.text,kind:s.type==='given'?[...new Set(s.lines.map(l=>l.kind))].filter(Boolean):s.kind?[s.kind]:[]}))});return}
 if(window.ResizeObserver)new ResizeObserver(()=>{if(st.started&&!st.done&&!side()&&!st.drag){fitFov();dirty3d=true}}).observe($('prompt'));
 addEventListener('resize',layout);layout();requestAnimationFrame(loop);
 window.__lesson={st,steps,S,cfg,W:()=>W,H:()=>H};
}

