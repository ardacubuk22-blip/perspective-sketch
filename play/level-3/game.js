import * as THREE from '../vendor/three.module.min.js';
const $=id=>document.getElementById(id),canvas=$('ink'),g=canvas.getContext('2d');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const Sound=(()=>{
 let ac,master,muted=false;
 function init(){if(muted)return;try{if(!ac){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();master=ac.createGain();master.gain.value=.20;master.connect(ac.destination);const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();src.buffer=b;src.loop=true;filter.type='lowpass';filter.frequency.value=280;gain.gain.value=.06;src.connect(filter).connect(gain).connect(master);src.start()}if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(e){}}
 function note(f,delay=0,dur=.22,volume=.15){if(!ac||muted)return;try{const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur+.03)}catch(e){}}
 return {init,ok(){note(660);note(880,.07)},miss(){note(247,0,.23,.09)},reveal(){[261.63,329.63,392,523.25,659.25].forEach((f,i)=>note(f,i*.24,1.1,.12))},toggle(){muted=!muted;if(master)master.gain.setTargetAtTime(muted?0:.20,ac.currentTime,.04);if(!muted)init();return muted}};
})();

const state={stage:0,hints:0,misses:0,assisted:0,drag:null,showHint:false,done:false,grades:[],dims:[9,9,31],raw:[null,null,null]};
const yaw=44*Math.PI/180,pitch=42*Math.PI/180,eye=1.75,radius=19;
const dir=[Math.cos(pitch)*Math.sin(yaw),Math.cos(pitch)*Math.cos(yaw),Math.sin(pitch)];
const ranges=[[6,13],[6,13],[20,44]],defaults=[9,9,31];
let renderer,scene,camera,hero,W,H,DPR,F,CX,CY,depth,vps=[],anchor,noticeTimer,token=0,ready=false;
const instructions=[
 ['Find VP 1','Follow the left facade’s horizontal edges to the horizon.'],
 ['Find VP 2','Follow the other facade to a second point on the same horizon.'],
 ['Find VP 3','Look up. Vertical edges now converge toward a point in the sky.'],
 ['Draw the width','On paper, draw from the base corner toward VP 1. Stop near the ring.'],
 ['Draw the depth','Draw from the same corner toward VP 2 to shape the other wall.'],
 ['Draw the height','Draw upward toward VP 3. Your line sets the height of your tower.']
];
function tell(t){$('notice').textContent=t;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2100)}
function fail(){ready=false;token++;$('pt1').textContent='3D unavailable';$('pt2').textContent='Return to Level 2 or try a browser with WebGL.';$('hint').hidden=true;$('assist').hidden=true;$('skip-walk').hidden=true}
function build(){
 renderer=new THREE.WebGLRenderer({canvas:$('gl'),alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2('#b5a4ac',.0065);hero=new THREE.Group();scene.add(hero);
 camera=new THREE.PerspectiveCamera(60,1,.1,260);scene.add(new THREE.HemisphereLight('#c5d9ff','#8e7165',1.7));
 const sun=new THREE.DirectionalLight('#ffd1a4',3.2);sun.position.set(30,35,-10);sun.target.position.set(-4,12,-4);sun.castShadow=true;const res=innerWidth<768?1024:2048;sun.shadow.mapSize.set(res,res);Object.assign(sun.shadow.camera,{left:-32,right:32,top:42,bottom:-35,near:.5,far:110});sun.shadow.normalBias=.04;scene.add(sun,sun.target);
 let seed=8123;const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 const geo=new THREE.BoxGeometry(1,1,1),leaf=new THREE.IcosahedronGeometry(1,1),mats=new Map(),batches=new Map();
 function tex(paint){const c=document.createElement('canvas');c.width=c.height=256;paint(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t}
 const glass=tex(g=>{const a=g.createLinearGradient(0,0,256,256);a.addColorStop(0,'#b8cde1');a.addColorStop(.31,'#526d87');a.addColorStop(.58,'#38576e');a.addColorStop(1,'#718da3');g.fillStyle=a;g.fillRect(0,0,256,256);g.fillStyle='#f8e1c328';g.beginPath();g.moveTo(0,0);g.lineTo(50,0);g.lineTo(200,256);g.lineTo(150,256);g.fill();g.fillStyle='#152e4229';g.fillRect(0,184,256,72)});
 const stone=tex(g=>{g.fillStyle='#aaa199';g.fillRect(0,0,256,256);for(let y=0;y<8;y++)for(let x=-1;x<8;x++){const z=180+Math.floor(rand()*30);g.fillStyle='rgb('+z+','+(z-8)+','+(z-19)+')';g.fillRect(x*36+y%2*18+1,y*32+1,34,30)}});
 function mat(k,opt){if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial(opt||{color:k,roughness:.84}));return mats.get(k)}
 mat('glass',{map:glass,color:'#cbdce9',metalness:.22,roughness:.31});mat('stone',{map:stone,color:'#e4d7c4',roughness:.91});mat('lit',{color:'#f4c280',emissive:'#c68a42',emissiveIntensity:.43,roughness:.4});
 let isHero=false;
 function item(x,y,z,w,h,d,k,cast=false,shape=geo){const key=k+'|'+cast+'|'+isHero+'|'+shape.uuid;let b=batches.get(key);if(!b){b={material:mat(k),cast,hero:isHero,shape,items:[]};batches.set(key,b)}b.items.push([x,y,z,w,h,d])}
 const box=item;
 box(0,-.23,0,190,.42,190,'#62616a');box(-39,.02,-39,82,.16,82,'#b6a99b');
 for(let i=0;i<36;i++){const u=1-i*2.4;box(u,.14,1.55,2.38,.11,2.15,'#c9b9a8');box(1.55,.141,u,2.15,.11,2.38,'#c9b9a8');box(u,.18,2.65,2.37,.18,.16,'#ded0bd');box(2.65,.18,u,.16,.18,2.37,'#ded0bd');box(6,.005,-i*4,.11,.016,1.8,'#bfb6a2');box(-i*4,.006,6,1.8,.016,.11,'#bfb6a2')}
 for(let i=0;i<7;i++){box(3.3+i*.78,.014,3.3,.46,.015,2.0,'#e2d8c9');box(3.3,.015,3.3+i*.78,2,.015,.46,'#e2d8c9')}
 // The three base axes are orthogonal, and all upper floors share the same footprint.
 isHero=true;box(-4.5,15.5,-4.5,9,31,9,'#50677a',true);box(-4.5,1.55,-4.5,9,3.1,9,'stone',true);
 for(const side of [0,1]){
 const face=(u,y,p,w,h,d,k,c=false)=>side===0?box(u,y,p,w,h,d,k,c):box(p,y,u,d,h,w,k,c);
 for(let f=0;f<10;f++){const y=4.45+f*2.61;
  for(let j=0;j<5;j++){const u=-.9-j*1.8;face(u,y,.04,1.66,2.34,.09,rand()>.91?'lit':'glass');face(u,y,.112,.065,2.34,.05,'#b5c3cc');}
  face(-4.5,y+1.25,.095,9,.13,.17,'#c1c9ce',true);if(f%3===0)face(-4.5,y-1.25,.11,9,.20,.22,'#c6b9aa',true)
 }
 for(const u of [-.10,-1.8,-3.6,-5.4,-7.2,-8.9])face(u,17.05,.16,.105,27.8,.17,'#aabac6',true);
 for(let j=0;j<4;j++){const u=-1.15-j*2.2;face(u,1.5,.11,1.94,2.6,.18,'#465361');face(u,1.52,.23,1.69,2.28,.06,'lit');face(u,1.5,.27,.07,2.28,.06,'#616973')}
 }
 box(-4.5,30.95,-4.5,9,.10,9,'#b1bcc4',true);
 box(-4.5,31.1,-4.5,8.6,.20,8.6,'#647a8c',true);
 box(-4.5,31.28,-4.5,7,.30,7,'#8798a3',true);
 isHero=false;
 // Distant buildings are deliberately lower so the hero’s three edges remain readable.
 for(let i=0;i<7;i++)for(const side of [0,1]){const u=-14-i*10,ht=8+i%3*3,c=['#b0a59e','#929daa','#a8a7a1'][i%3];const face=(u,y,p,w,h,d,k,s=false)=>side===0?box(u,y,p,w,h,d,k,s):box(p,y,u,d,h,w,k,s);
 face(u,ht/2,-5,8.4,ht,8.4,c,true);face(u,ht+.09,-5,8.6,.18,8.6,'#7a8490',true);
 for(let f=0;f<Math.floor(ht/2.3);f++){for(let k=0;k<4;k++){face(u-3+k*2,1.5+f*2.3,-.76,1.25,1.45,.08,'glass');face(u-3+k*2,1.5+f*2.3,-.70,.06,1.45,.04,'#d1cbc1')}face(u,2.3+f*2.3,-.70,8.4,.12,.15,'#c6b9ae')}
 }
 function tree(x,z,s){box(x,1.15*s,z,.22*s,2.3*s,.22*s,'#665447',true);for(let i=0;i<8;i++){let a=i*2.4;item(x+Math.cos(a)*.65*s,(2.3+rand())*s,z+Math.sin(a)*.65*s,.68*s,.85*s,.68*s,['#52714f','#68895f','#819060'][i%3],true,leaf)}}
 for(let i=0;i<7;i++){let u=-11-i*8;tree(u,1.45,.85+rand()*.24);tree(1.45,u,.8+rand()*.25);for(const side of [0,1]){let x=side?2.2:u,z=side?u:2.2;box(x,1.8,z,.10,3.6,.10,'#434852',true);box(x,3.67,z,.28,.26,.28,'lit');box(x,3.83,z,.36,.07,.36,'#434852')}}
 const dummy=new THREE.Object3D();for(const b of batches.values()){const m=new THREE.InstancedMesh(b.shape,b.material,b.items.length);b.items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.scale.set(p[3],p[4],p[5]);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});m.instanceMatrix.needsUpdate=true;m.castShadow=b.cast;m.receiveShadow=true;m.computeBoundingSphere();(b.hero?hero:scene).add(m)}
}
function project(x,y,z){const q=new THREE.Vector3(x,y,z).project(camera);return{x:(q.x+1)*W/2,y:(1-q.y)*H/2}}
function setCamera(){
 const top=innerHeight<520?72:118,bottom=Math.max(top+80,$('prompt').getBoundingClientRect().top-22),usable=bottom-top;
 CX=W/2;F=Math.min(W*.35*Math.cos(pitch),usable/(Math.tan(pitch)+1/Math.tan(pitch)+.16));
 CY=top+F/Math.tan(pitch)+10;
 camera.position.set(radius*Math.sin(yaw),eye,radius*Math.cos(yaw));camera.lookAt(camera.position.clone().add(new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))));
 camera.aspect=W/H;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(H/(2*F)));camera.updateProjectionMatrix();camera.projectionMatrix.elements[9]=2*CY/H-1;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);
 depth=radius*Math.cos(pitch)-eye*Math.sin(pitch);
 const hy=CY+F*Math.tan(pitch);
 vps=[{x:CX-F/(Math.tan(yaw)*Math.cos(pitch)),y:hy},{x:CX+F*Math.tan(yaw)/Math.cos(pitch),y:hy},{x:CX,y:CY-F/Math.tan(pitch)}];anchor=project(0,0,0)
}
function layout(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,W<768?1.6:2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);renderer.setPixelRatio(DPR);renderer.setSize(W,H,false);setCamera();state.drag=null;renderer.render(scene,camera);draw()}
const colors=['#a45a28','#227987','#8b4ba4'],lightColors=['#ffd179','#9eeaf0','#e7b8ff'];
function line(a,b,c,w=2,d=[]){g.save();g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.setLineDash(d);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.restore()}
function dot(p,c,label){g.save();g.strokeStyle=c;g.fillStyle=c;g.lineWidth=2.5;g.beginPath();g.arc(p.x,p.y,9,0,Math.PI*2);g.stroke();g.beginPath();g.arc(p.x,p.y,3,0,Math.PI*2);g.fill();if(label){g.font='bold 12px system-ui';g.textAlign='center';g.fillText(label,p.x,p.y-14)}g.restore()}
function point(i,value=defaults[i]){const t=value*dir[i]/(depth+value*dir[i]),v=vps[i];return{x:anchor.x+(v.x-anchor.x)*t,y:anchor.y+(v.y-anchor.y)*t}}
function norm(p){return{x:(p.x-anchor.x)/W,y:(p.y-anchor.y)/H}}
function unnorm(p){return{x:anchor.x+p.x*W,y:anchor.y+p.y*H}}
function draw(){
 if(!anchor)return;g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);if(state.done)return;
 const paper=state.stage>=3,c=paper?colors:lightColors;
 if(paper){g.fillStyle='#f4ebd8';g.fillRect(0,0,W,H);for(let x=0;x<W;x+=24)line({x,y:0},{x,y:H},'#a88e6a18',1);for(let y=0;y<H;y+=24)line({x:0,y},{x:W,y},'#a88e6a18',1)}
 line({x:0,y:vps[0].y},{x:W,y:vps[0].y},paper?'#8d8778':'#fff1d4',1.5,[7,7]);
 for(let i=0;i<3;i++){
 if(state.stage>i||state.showHint&&state.stage===i)dot(vps[i],c[i],'VP '+(i+1));
 if(state.stage<=2&&state.showHint&&state.stage===i){
 const pairs=i===0?[[project(0,31,0),project(-9,31,0)],[project(0,12,0),project(-9,12,0)]]:i===1?[[project(0,31,0),project(0,31,-9)],[project(0,12,0),project(0,12,-9)]]:[[project(0,0,0),project(0,31,0)],[project(-9,0,0),project(-9,31,0)]];
 for(const pair of pairs){line(pair[0],pair[1],c[i],2.5);line(pair[1],vps[i],c[i],1.8,[6,5])}}
 if(paper){line(anchor,vps[i],c[i]+'75',1.5,[6,5]);if(state.raw[i]){const pts=state.raw[i].map(unnorm);for(let j=1;j<pts.length;j++)line(pts[j-1],pts[j],'#3c4147',3)}else if(state.stage===i+3){const q=point(i);g.save();g.strokeStyle=c[i];g.setLineDash([3,4]);g.beginPath();g.arc(q.x,q.y,17,0,Math.PI*2);g.stroke();g.restore()}}
 }
 if(paper){dot(anchor,'#42433d','Base');if(state.raw[0]&&state.raw[1]){const [w,d]=state.dims;line(point(0,w),project(-w,0,-d),'#77766c',1.5,[4,4]);line(point(1,d),project(-w,0,-d),'#77766c',1.5,[4,4])}}
 if(state.drag){const pts=state.drag.pts;for(let j=1;j<pts.length;j++)line(pts[j-1],pts[j],'#39424a',3)}
}
function ui(){ $('steps').innerHTML=Array.from({length:6},(_,i)=>'<i class="'+(i<state.stage?'done':i===state.stage?'on':'')+'"></i>').join('');if(state.stage<6){$('pnum').textContent=state.stage+1;$('pt1').textContent=instructions[state.stage][0];$('pt2').textContent=instructions[state.stage][1];$('assist').hidden=state.stage<3}draw()}
function next(grade){state.grades.push(grade);Sound.ok();state.stage++;state.showHint=false;state.drag=null;ui();if(state.stage===6)finish()}
function miss(t){state.misses++;Sound.miss();tell(t);if(state.misses%2===0)state.showHint=true;draw()}
function assess(pts,i){
 const v=vps[i],dx=v.x-anchor.x,dy=v.y-anchor.y,len=Math.hypot(dx,dy);if(pts.length<2||len<8||dist(pts[0],anchor)>clamp(W*.07,23,39))return null;
 let sum=0,last=0,back=0,travel=0,peak=0;
 for(let j=0;j<pts.length;j++){const p=pts[j],t=((p.x-anchor.x)*dx+(p.y-anchor.y)*dy)/(len*len),dev=Math.abs((p.x-anchor.x)*dy-(p.y-anchor.y)*dx)/len;sum+=dev;if(j){travel+=dist(p,pts[j-1]);back+=Math.max(0,last-t)}last=t;peak=Math.max(peak,t)}
 const [lo,hi]=ranges[i],loT=lo*dir[i]/(depth+lo*dir[i]),hiT=hi*dir[i]/(depth+hi*dir[i]),tol=clamp(len*.16,13,29),end=pts.at(-1),dev=Math.abs((end.x-anchor.x)*dy-(end.y-anchor.y)*dx)/len,mean=sum/pts.length;
 if(last<Math.max(.07,loT-.12)||last>hiT+.14||mean>tol*.85||dev>tol*1.25||back>.18||travel>len*Math.max(.15,peak)*1.8+tol)return null;
 const t=clamp(last,loT,hiT);return{value:clamp(depth*t/(dir[i]*(1-t)),lo,hi),grade:clamp(1-mean/tol*.6-dev/tol*.2-back*.4,0,1)}
}
const pos=e=>({x:e.clientX,y:e.clientY});
canvas.addEventListener('pointerdown',e=>{if(!ready||state.done||e.button!==0||state.drag)return;Sound.init();const p=pos(e);if(state.stage<3){const v=vps[state.stage],tol=clamp(W*.06,21,39),d=dist(p,v);if(d<=tol)next(clamp(1-d/(tol*2),0,1));else miss('Follow the matching edges toward their meeting point.');return}
 if(dist(p,anchor)>clamp(W*.07,23,39)){tell('Start from the marked base corner.');return}state.drag={id:e.pointerId,pts:[p]};canvas.setPointerCapture(e.pointerId);draw()});
canvas.addEventListener('pointermove',e=>{if(state.drag?.id===e.pointerId){const p=pos(e),pts=state.drag.pts;if(dist(p,pts.at(-1))>1.5&&pts.length<1200)pts.push(p);draw()}});
canvas.addEventListener('pointerup',e=>{if(state.drag?.id!==e.pointerId)return;const pts=state.drag.pts;pts.push(pos(e));state.drag=null;const i=state.stage-3,r=assess(pts,i);if(!r){miss('Draw toward the ring. Keep the line moving in one direction.');return}state.dims[i]=r.value;state.raw[i]=pts.map(norm);next(r.grade)});
canvas.addEventListener('pointercancel',()=>{state.drag=null;draw()});
$('hint').onclick=()=>{if(!ready||state.done)return;Sound.init();state.hints++;state.showHint=true;draw()};
$('assist').onclick=()=>{if(!ready||state.done||state.stage<3)return;Sound.init();const i=state.stage-3;state.assisted++;state.raw[i]=[norm(anchor),norm(point(i))];state.dims[i]=defaults[i];next(0)};
$('mute').onclick=()=>{const m=Sound.toggle();$('mute').textContent=m?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',String(!m))};
function apply(){hero.scale.set(state.dims[0]/9,state.dims[2]/31,state.dims[1]/9);hero.updateMatrixWorld(true)}
function revealResult(){$('skip-walk').hidden=true;$('result').classList.remove('hide');$('result').inert=false;document.body.classList.remove('revealing')}
function finish(){
 // Keep the actual raw strokes visible during the cross-fade.
 state.stage=5;draw();state.stage=6;state.done=true;$('prompt').hidden=true;apply();renderer.render(scene,camera);Sound.reveal();
 const grade=state.grades.reduce((a,b)=>a+b,0)/6,stars=state.assisted?1:grade>=.87&&state.hints===0&&state.misses<=1?3:grade>=.58?2:1;
 $('rating').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);$('rating').setAttribute('aria-label',stars+' of 3 stars');const [w,d,h]=state.dims;
 $('summary').textContent=(state.assisted?'Guided creation. ':'Built from your sketch. ')+w.toFixed(1)+' × '+d.toFixed(1)+' m · '+h.toFixed(1)+' m tall.';
 try{const prev=JSON.parse(localStorage.getItem('ps-play-l3')||'null');localStorage.setItem('ps-play-l3',JSON.stringify({completed:true,stars,bestStars:Math.max(stars,prev?.bestStars||0),width:w,depth:d,height:h,assisted:state.assisted,at:Date.now()}))}catch(e){$('summary').textContent+=' Progress could not be saved.'}
 const id=++token;canvas.style.transition='opacity 1.2s ease';canvas.style.opacity='0';if(matchMedia('(prefers-reduced-motion: reduce)').matches){revealResult();return}
 $('skip-walk').hidden=false;document.body.classList.add('revealing');const t0=performance.now(),p0=camera.position.clone();
 function tick(t){if(id!==token)return;const k=clamp((t-t0)/6800,0,1),p=clamp((k-.16)/.84,0,1),a=p*p*(3-2*p),theta=yaw+.25*a,r=radius+8*a;
 camera.position.set(p0.x*(1-a)+Math.sin(theta)*r*a,eye+4*a,p0.z*(1-a)+Math.cos(theta)*r*a);
 const startTarget=p0.clone().add(new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(35));
 camera.lookAt(startTarget.lerp(new THREE.Vector3(-w*.22,h*.43,-d*.22),a));camera.updateMatrixWorld(true);renderer.render(scene,camera);if(k<1)requestAnimationFrame(tick);else revealResult()}
 requestAnimationFrame(tick)
}
$('skip-walk').onclick=()=>{token++;revealResult()};
$('again').onclick=()=>{if(!ready)return;token++;Object.assign(state,{stage:0,hints:0,misses:0,assisted:0,drag:null,showHint:false,done:false,grades:[],dims:defaults.slice(),raw:[null,null,null]});apply();canvas.style.transition='none';canvas.style.opacity='1';$('prompt').hidden=false;$('result').classList.add('hide');$('result').inert=true;document.body.classList.remove('revealing');layout();ui()};
try{build();ready=true;ui();layout();addEventListener('resize',()=>{if(state.done){token++;revealResult();return}layout()});$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();fail()})}catch(e){console.error(e);fail()}
