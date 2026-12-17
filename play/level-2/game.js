import * as THREE from '../vendor/three.module.min.js';
import {judgeLine,judgeHorizon,judgeLoop,dimensionFromT,endpointT} from './lesson-geometry.mjs';
import {presets,hsvHex,hexHsv,contains,snapStroke,ink} from './atelier-art.mjs';
const $=id=>document.getElementById(id),canvas=$('ink'),g=canvas.getContext('2d');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const eye=2.5,roof=10.2,angle=41*Math.PI/180,COUNT=14;
let W,H,DPR,F,CY,CX,corner,left,right,renderer,scene,camera,hero,viewDistance,noticeTimer,walkToken=0,ready=false;
let S,undo=[],redo=[],drag=null,cursor=null,tool='pencil',weight=2,guides=true,reference=false,showHint=false,done=false,free=[],freeUndo=[],freeRedo=[];
const initial=()=>({stage:0,widths:[8,8],grades:[],assisted:0,hints:0,errors:0,strokes:[]});
S=initial();
let color='#343943',opacity=1,smoothing=.35,gridOn=false,snap=false,freeMode=false,panel='',artLayer=null,dirty=true,hsv=hexHsv(color),recent=['#343943','#8c5e43','#c0a17e','#637d86','#557154','#b75b46'];
const isFree=()=>freeMode||S.stage===COUNT;
const LAYERS=['Color washes','Ink & shading','Details'];
let activeLayer=1,layerSettings=LAYERS.map(()=>({visible:true,opacity:1})),view={scale:1,x:0,y:0},panMode=false,panDrag=null,artScratch=null,saveTimer=null;
const course=new URLSearchParams(location.search).get('from')==='street';
let young=true;
try{young=sessionStorage.getItem('ps.horizon.kids')==='1'||['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode)}catch{}
const progressKey=course?'ps.preview.'+(young?'kd':'op')+'.atelier':'ps-play-l2';
const DRAFT=course?progressKey+'.draft':'ps-atelier-draft-v6';
if(course){
 document.title='3.2 · The Corner Atelier — Perspective Sketch';
 document.querySelector('#result .kicker').textContent='3.2 · Two-point perspective';
 for(const link of document.querySelectorAll('a[href="../"]')){
  link.href='../../preview/horizon/?from=home#city';link.textContent='← My street';
 }
 const next=document.querySelector('#result a.btn');
 next.href='../level-14/?from=street';next.textContent='3.3 · The Corner Kiosk →';
 const studio=document.querySelector('#result a[href*="studio"]');
 if(young)studio.remove();else studio.href='../../preview/horizon/?from=home#studio';
 addEventListener('pagehide',()=>{if(ready&&!done&&S.stage>0)persistDraft()});
}
function storeDraft(){clearTimeout(saveTimer);if(!ready||done)return;saveTimer=setTimeout(persistDraft,350)}
function persistDraft(){try{localStorage.setItem(DRAFT,JSON.stringify({i:S.stage,S,free,layerSettings,activeLayer}));$('save-status').textContent='Saved on device'}catch(e){$('save-status').textContent='Save failed · export a backup'}}
function restoreDraft(){try{const d=JSON.parse(localStorage.getItem(DRAFT)||'null');if(!d||!Number.isInteger(d.S?.stage)||d.S.stage<0||d.S.stage>COUNT||!Array.isArray(d.free)||d.free.length>240||!Array.isArray(d.S.strokes)||d.S.strokes.length>COUNT||!Array.isArray(d.S.widths)||d.S.widths.length!==2||d.S.widths.some(x=>!Number.isFinite(x)||x<5.2||x>9.3)||!Array.isArray(d.S.grades)||d.S.grades.length!==d.S.stage)return;S=d.S;free=d.free;if(Array.isArray(d.layerSettings)&&d.layerSettings.length===3)layerSettings=d.layerSettings.map(l=>({visible:l.visible!==false,opacity:clamp(Number(l.opacity)||0,0,1)}));activeLayer=clamp(Math.floor(Number(d.activeLayer)||0),0,2);dirty=true;$('save-status').textContent='Draft restored'}catch(e){}}
const styling=()=>({tool,color,opacity,smoothing,weight});
function tell(t){$('notice').textContent=t;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2400)}
function failure(){ready=false;walkToken++;$('pt1').textContent='3D unavailable';$('pt2').textContent='Try another browser with WebGL or return home.';$('hint').disabled=true;$('assist').disabled=true;$('skip-walk').hidden=true;}
const Sound=(()=>{
 let ac,master,muted=false;
 function init(){if(muted)return;try{if(!ac){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();master=ac.createGain();master.gain.value=.20;master.connect(ac.destination);const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();src.buffer=b;src.loop=true;filter.type='lowpass';filter.frequency.value=280;gain.gain.value=.06;src.connect(filter).connect(gain).connect(master);src.start()}if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(e){}}
 function note(f,delay=0,dur=.22,volume=.15){if(!ac||muted)return;try{const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur+.03)}catch(e){}}
 return {init,ok(){note(660);note(880,.07)},miss(){note(247,0,.23,.09)},reveal(){[261.63,329.63,392,523.25,659.25].forEach((f,i)=>note(f,i*.24,1.1,.12))},toggle(){muted=!muted;if(master)master.gain.setTargetAtTime(muted?0:.20,ac.currentTime,.04);if(!muted)init();return muted}};
})();
function build(){
 renderer=new THREE.WebGLRenderer({canvas:$('gl'),alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();hero=new THREE.Group();scene.add(hero);scene.fog=new THREE.FogExp2('#d9b2a1',.010);
 camera=new THREE.PerspectiveCamera(60,1,.1,220);
 scene.add(new THREE.HemisphereLight('#a9c8ef','#88705f',1.18));
 const sun=new THREE.DirectionalLight('#ffc38a',3.4);sun.position.set(26,16,-9);sun.target.position.set(-3,0,-3);sun.castShadow=true;const sh=innerWidth<768?1024:2048;sun.shadow.mapSize.set(sh,sh);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:90});sun.shadow.bias=-.00018;sun.shadow.normalBias=.028;scene.add(sun,sun.target);
 let seed=48317;const rand=()=> (seed=(seed*16807)%2147483647)/2147483647;
 let heroPart=false;const mats=new Map(), batches=new Map(), unit=new THREE.BoxGeometry(1,1,1), round=new THREE.IcosahedronGeometry(1,1);
 function mat(key,opt){if(!mats.has(key))mats.set(key,new THREE.MeshStandardMaterial(opt||{color:key,roughness:.85}));return mats.get(key)}
 function texture(size,paint,rep=1){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');paint(g,size);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t}
 function noise(g,n,amount){const im=g.getImageData(0,0,n,n);for(let i=0;i<im.data.length;i+=4){const v=(rand()-.5)*amount;im.data[i]+=v;im.data[i+1]+=v;im.data[i+2]+=v}g.putImageData(im,0,0)}
 const stone=texture(512,(g,n)=>{g.fillStyle='#a49786';g.fillRect(0,0,n,n);const w=64,h=32;for(let row=0;row<16;row++)for(let col=-1;col<9;col++){const x=col*w+(row%2)*32,y=row*h,t=rand();g.fillStyle='hsl(33, '+(18+t*10)+'%, '+(65+t*15)+'%)';g.fillRect(x+1,y+1,w-2,h-2);g.fillStyle='#ffffff24';g.fillRect(x+2,y+2,w-4,2);g.fillStyle='#382d221b';g.fillRect(x+2,y+h-3,w-4,2)}noise(g,n,18)});
 const cobble=texture(512,(g,n)=>{g.fillStyle='#514f4e';g.fillRect(0,0,n,n);for(let row=0;row<16;row++)for(let col=-1;col<17;col++){const x=col*32+(row%2)*16,y=row*32,v=28+rand()*17;g.fillStyle='hsl('+(22+rand()*18)+', 10%, '+v+'%)';g.fillRect(x+1,y+1,30,30);g.fillStyle='#d9c3a625';g.fillRect(x+2,y+2,28,2)}noise(g,n,28)},36);
 const paving=texture(512,(g,n)=>{g.fillStyle='#807c74';g.fillRect(0,0,n,n);for(let row=0;row<8;row++)for(let col=0;col<8;col++){g.fillStyle='hsl(35, '+(12+rand()*8)+'%, '+(54+rand()*13)+'%)';g.fillRect(col*64+1,row*64+1,62,62)}noise(g,n,13)},2);
 const asphalt=texture(256,(g,n)=>{g.fillStyle='#494950';g.fillRect(0,0,n,n);noise(g,n,46)},42);
 const glass=texture(128,(g,n)=>{const a=g.createLinearGradient(0,0,n,n);a.addColorStop(0,'#738b9a');a.addColorStop(.38,'#304d62');a.addColorStop(.62,'#536779');a.addColorStop(1,'#242f3f');g.fillStyle=a;g.fillRect(0,0,n,n);g.fillStyle='#c6d3ce25';g.beginPath();g.moveTo(0,0);g.lineTo(35,0);g.lineTo(110,n);g.lineTo(75,n);g.fill()},1);
 mat('stone',{map:stone,color:'#eddbc4',roughness:.90});mat('paving',{map:paving,color:'#bba58f',roughness:.87});mat('road',{map:cobble,color:'#b0a7a3',roughness:.62});mat('asphalt',{map:asphalt,roughness:.9});
 mat('glass',{map:glass,color:'#c7d6df',roughness:.23,metalness:.16});mat('warmglass',{color:'#c89453',emissive:'#d08a36',emissiveIntensity:.48,roughness:.38});mat('lamp',{color:'#fff0bd',emissive:'#ffc76f',emissiveIntensity:1.5,roughness:.5});
 function item(geo,x,y,z,w,h,d,key,cast=false,rx=0,ry=0,rz=0){const material=mat(key);const k=geo.uuid+'|'+key+'|'+cast+'|'+heroPart;let a=batches.get(k);if(!a){a={geo,material,cast,heroPart,items:[]};batches.set(k,a)}a.items.push([x,y,z,w,h,d,rx,ry,rz])}
 function box(x,y,z,w,h,d,key,cast=false,rx=0,ry=0,rz=0){item(unit,x,y,z,w,h,d,key,cast,rx,ry,rz)}
 function ball(x,y,z,w,h,d,key,cast=false){item(round,x,y,z,w,h,d,key,cast)}
 // A full ground plane and two perpendicular, continuous cobblestone streets.
 box(0,-.24,0,200,.40,200,'asphalt');
 box(6,-.025,-35,7.5,.08,135,'road');box(-35,-.020,6,135,.08,7.5,'road');
 // Continuous corner block and sidewalks; no floating triangular island.
 box(-39,.02,-39,82,.18,82,'#c7b39a');
 for(let i=0;i<39;i++){const u=1.5-i*2;
   box(u,.13,1.40,1.98,.05,2.3,'paving');box(1.40,.133,u,2.3,.05,1.98,'paving');
   box(u,.17,2.53,1.96,.20,.22,'#bcb0a1');box(2.53,.17,u,.22,.20,1.96,'#bcb0a1');
   box(u,.15,10.0,1.98,.12,1.7,'paving');box(10.0,.15,u,1.7,.12,1.98,'paving');
 }
 // Crosswalk and road markings follow actual world axes.
 for(let i=0;i<7;i++){const p=3.1+i*.85;box(p,.04,3.35,.49,.012,2.0,'#d6cdbb');box(3.35,.041,p,2.0,.012,.49,'#d6cdbb')}
 for(let i=0;i<15;i++){box(6,.033,-5-i*5,.10,.01,2.4,'#b8ad93');box(-5-i*5,.033,6,2.4,.01,.10,'#b8ad93')}
 // Hero: limestone cafe. Outer roof edges meet at (0,10.2,0).
 heroPart=true;box(-4,5,-4,8,10,8,'stone',true);box(-4,.26,-4,8,.48,8,'#6a5f58');
 box(-4,10.10,-4,8,.20,8,'#6d655a',true);
 for(const y of [3.02,5.78,8.36,9.78,10.0]){box(-4,y,.035,8,.12,.11,'#c3a98a',true);box(.035,y,-4,.11,.12,8,'#c3a98a',true)}
 for(const side of [0,1]){
   const face=(u,y,p,w,h,d,c,cast=false,tilt=0)=>side===0?box(u,y,p,w,h,d,c,cast,tilt,0,0):box(p,y,u,d,h,w,c,cast,0,0,-tilt);
   for(const u of [-.32,-7.68])for(let k=0;k<12;k++)face(u,.52+k*.79,.075,.57,.72,.15,k%2?'#c7af91':'#d6c0a3',true);
   for(let floor=0;floor<3;floor++)for(let i=0;i<3;i++){
     const u=-1.36-i*2.55,y=4.26+floor*2.18;
     face(u,y,.055,1.43,1.61,.10,'#74675d');face(u,y,.11,1.19,1.39,.055,'glass');
     for(const v of [-.66,.66])face(u+v,y,.17,.13,1.62,.15,'#dac2a5',true);
     for(const v of [-.79,.79])face(u,y+v,.16,1.43,.13,.17,'#e2cbb0',true);
     face(u,y,.165,.055,1.39,.05,'#c5b69e');face(u,y+.12,.166,1.19,.06,.05,'#c5b69e');
     face(u,y-.84,.23,1.55,.13,.43,'#c5ab8a',true);
     if(floor===0||floor===2){face(u,y-.69,.36,.87,.22,.27,'#986950',true);for(let j=0;j<5;j++){const dx=u-.34+j*.16;const c=j%2?'#a34c59':'#597b48';if(side===0)ball(dx,y-.49,.42,.13,.17,.13,c);else ball(.42,y-.49,dx,.13,.17,.13,c)}}
   }
   for(const u of [-1.48,-4.0,-6.52]){
     face(u,1.45,.06,2.08,2.48,.13,'#514137',true);face(u,1.43,.138,1.84,2.18,.035,'warmglass');
     for(const q of [-.92,0,.92])face(u+q,1.43,.19,.07,2.20,.07,'#514137');
     face(u,2.04,.19,1.85,.08,.075,'#514137');face(u,.48,.19,1.84,.24,.08,'#68564b');
     for(let k=0;k<7;k++)face(u-.91+k*.30,2.83,.53,.296,.085,1.04,k%2?'#a65343':'#763d35',true,.35);
     face(u,2.64,1.01,2.10,.18,.055,'#8e463a',true);
   }
   for(const u of [-.52,-2.75,-5.23,-7.5]){
      face(u,2.21,.19,.09,.09,.33,'#343735',true);
      face(u,2.25,.38,.19,.32,.19,'lamp');face(u,2.44,.38,.25,.065,.25,'#343735');face(u,2.06,.38,.24,.055,.24,'#343735');
   }
 }
 // Legible signage is a real procedural texture, not an external image.
 const signTex=texture(256,(g,n)=>{g.fillStyle='#57382e';g.fillRect(0,0,n,n);g.strokeStyle='#e6be80';g.lineWidth=4;g.strokeRect(7,7,n-14,n-14);g.fillStyle='#f5d6a0';g.textAlign='center';g.font='italic bold 58px Georgia';g.fillText('Café',128,120);g.font='15px Georgia';g.fillText('ATELIER',128,152)});
 mat('sign',{map:signTex,roughness:.85});box(-4,3.28,.105,1.55,.72,.06,'sign');box(.105,3.28,-4,.06,.72,1.55,'sign');heroPart=false;
 // Surrounding blocks have recognizable windows, roofs and varied depth.
 const palette=['#baaa96','#b6a1a0','#9bada9','#c6b6a0','#9b9894'];
 for(let i=0;i<8;i++){const u=-12-i*9,ht=7+(i*13%6),c=palette[i%5];for(const side of [0,1]){
   const face=(u,y,p,w,h,d,k,cast=false)=>side===0?box(u,y,p,w,h,d,k,cast):box(p,y,u,d,h,w,k,cast);
   face(u,ht/2,-4.6,8.2,ht,8,c,true);face(u,ht+.06,-4.6,8.45,.19,8.2,'#706960',true);
   for(let f=0;f<Math.floor((ht-1)/2.2);f++)for(let k=0;k<3;k++){face(u-2.65+k*2.65,1.8+f*2.2,-.54,1.04,1.32,.09,'#dfc8ac');face(u-2.65+k*2.65,1.8+f*2.2,-.477,.81,1.12,.04,'glass')}
   face(u,ht-.6,-.51,8.2,.12,.18,'#c6b29a',true);
   if(i>=1){face(u,4.1,15,8,8.2,7.5,palette[(i+2)%5],true);face(u,8.25,15,8.3,.16,7.7,'#706960',true);
 for(let f=0;f<3;f++)for(let k=0;k<3;k++){face(u-2.6+k*2.6,1.7+f*2.1,11.22,1.2,1.38,.12,'#dfc8ac');face(u-2.6+k*2.6,1.7+f*2.1,11.14,.94,1.13,.08,'glass')}
 for(const y of [2.8,5.0,7.4])face(u,y,11.18,8,.12,.18,'#c6b29a',true)}
 }}
 function tree(x,z,s){box(x,1.28*s,z,.25*s,2.56*s,.26*s,'#645044',true);for(let i=0;i<12;i++){const a=i*2.4,r=(.35+rand()*.6)*s;ball(x+Math.cos(a)*r,(2.15+rand()*1.5)*s,z+Math.sin(a)*r,(.66+rand()*.35)*s,(.66+rand()*.42)*s,(.65+rand()*.35)*s,['#52764a','#6b8750','#84934f','#426447'][i%4],true)}}
 for(let i=0;i<9;i++){const u=-10-i*8;tree(u,1.52,.78+rand()*.25);tree(1.52,u,.80+rand()*.24)}
 // Street furniture and café seating give scale without obstructing roof lines.
 for(const side of [0,1])for(const u of [-2.6,-5.55]){
   const f=(u,y,p,w,h,d,k,cast=false)=>side===0?box(u,y,p,w,h,d,k,cast):box(p,y,u,d,h,w,k,cast);
   f(u,.77,1.36,.79,.075,.70,'#866341',true);f(u,.40,1.36,.12,.76,.12,'#4c4844');
   for(const q of [-.63,.63]){f(u+q,.45,1.36,.41,.07,.42,'#a37f55',true);f(u+q,.65,1.59,.40,.42,.06,'#a37f55',true);for(const a of [-.15,.15])f(u+q+a,.22,1.36,.055,.44,.055,'#49413a')}
 }
 for(let i=0;i<10;i++){const u=-3-i*6;for(const side of [0,1]){const x=side===0?u:2.08,z=side===0?2.08:u;box(x,1.73,z,.095,3.45,.095,'#3c4140',true);box(x,3.55,z,.26,.36,.26,'lamp');box(x,3.78,z,.33,.08,.33,'#3c4140',true)}}
 for(const [x,z] of [[-.65,1.2],[1.2,-.65]]){box(x,.28,z,.55,.51,.55,'#a47b60',true);for(let i=0;i<7;i++)ball(x+(rand()-.5)*.45,.57+rand()*.32,z+(rand()-.5)*.45,.20,.22,.20,i%2?'#68854c':'#a04b60')}
 for(let i=0;i<14;i++){const u=-1-i*4;box(u,.40,2.14,.13,.60,.13,'#484a46',true);box(2.14,.40,u,.13,.60,.13,'#484a46',true)}
 // Batched render: one instanced draw per material/shape/shadow class.
 const dummy=new THREE.Object3D();
 for(const a of batches.values()){const mesh=new THREE.InstancedMesh(a.geo,a.material,a.items.length);a.items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.scale.set(p[3],p[4],p[5]);dummy.rotation.set(p[6],p[7],p[8]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=a.cast;mesh.receiveShadow=true;mesh.computeBoundingSphere();(a.heroPart?hero:scene).add(mesh)}
}

const steps=[
 ['Discover','Find the horizon','Draw a long horizontal line at eye level. Follow the distant streets.'],
 ['Discover','Find VP 1','Tap where the left roof edges would meet your horizon.'],
 ['Discover','Find VP 2','Find the right vanishing point on that same horizon.'],
 ['Construction','Left construction line','Draw from the marked roof corner toward VP 1.'],
 ['Construction','Right construction line','Draw from the same corner toward VP 2.'],
 ['Form','Draw the corner','On paper, draw the front vertical edge from roof to ground.'],
 ['Form','Draw the left roof edge','Draw toward VP 1. Stop near the ring to set the width.'],
 ['Form','Draw the right roof edge','Draw toward VP 2. Stop near the ring to set the depth.'],
 ['Form','Draw the left vertical','Connect the left roof corner to the ground.'],
 ['Form','Draw the right vertical','Connect the right roof corner to the ground.'],
 ['Form','Close the left wall','Draw the ground edge toward the front corner.'],
 ['Form','Close the right wall','Complete the other ground edge.'],
 ['Details','Draw a left window','Trace all four sides of the window in one stroke. The view is enlarged.'],
 ['Details','Draw a right window','Trace the four sides. Notice how both horizontal edges converge.'],
 ['Finish','Make it yours','Add your own details in pencil or pen, then select Build my café.']
];
function project(x,y,z){const v=new THREE.Vector3(x,y,z).project(camera);return{x:(v.x+1)*W/2,y:(1-v.y)*H/2}}
function layout(){
 W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,W<768?1.6:2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
 const top=H<520?62:100,bottom=Math.max(top+88,$('lesson-controls').getBoundingClientRect().top-12),usable=bottom-top;
 CX=W/2;F=Math.min(.35*W,.72*H);viewDistance=Math.max(4.6,F*roof/(.82*usable));
 CY=top+.09*usable+F*(roof-eye)/viewDistance;
 camera.position.set(viewDistance*Math.sin(angle),eye,viewDistance*Math.cos(angle));camera.lookAt(0,eye,0);camera.aspect=W/H;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(H/(2*F)));camera.updateProjectionMatrix();
 camera.projectionMatrix.elements[9]=2*CY/H-1;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);
 left={x:CX-F/Math.tan(angle),y:CY};right={x:CX+F*Math.tan(angle),y:CY};corner=project(0,roof,0);
 renderer.setPixelRatio(DPR);renderer.setSize(W,H,false);renderer.render(scene,camera);drag=null;cursor=null;draw();
}
const vp=i=>i===0?left:right, axis=i=>i===0?Math.sin(angle):Math.cos(angle);
function roofPoint(i,w=S.widths[i]){const t=endpointT(w,axis(i),viewDistance),v=vp(i);return{x:corner.x+(v.x-corner.x)*t,y:corner.y+(v.y-corner.y)*t}}
function basePoint(i){return project(i===0?-S.widths[0]:0,0,i===1?-S.widths[1]:0)}
function foot(){return project(0,0,0)}
function windowPoly(i){const w=S.widths[i],u=-w*.47,v=-w*.69,y1=4.95,y0=3.55;const p=(x,y)=>i===0?project(x,y,.13):project(.13,y,x);return[p(u,y1),p(v,y1),p(v,y0),p(u,y0)]}
function zoom(){
 if(isFree()&&!reference)return view;if(S.stage!==12&&S.stage!==13||reference)return{scale:1,x:0,y:0};
 const poly=windowPoly(S.stage-12),xs=poly.map(p=>p.x),ys=poly.map(p=>p.y),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
 const top=H<520?65:105,bottom=$('lesson-controls').getBoundingClientRect().top-12,area=Math.max(80,bottom-top);
 const scale=clamp(Math.min(W*.56/Math.max(w,1),area*.58/Math.max(h,1)),1,9);
 return{scale,x:W/2-(Math.max(...xs)+Math.min(...xs))/2*scale,y:top+area*.5-(Math.max(...ys)+Math.min(...ys))/2*scale}
}
function map(p,z=zoom()){return{x:p.x*z.scale+z.x,y:p.y*z.scale+z.y,pressure:p.pressure}}
function unmap(p,z=zoom()){return{x:(p.x-z.x)/z.scale,y:(p.y-z.y)/z.scale,pressure:p.pressure}}
function task(stage=S.stage){
 if(stage===3||stage===4)return{a:corner,b:vp(stage-3),type:'guide'};
 if(stage===5)return{a:corner,b:foot(),type:'edge'};
 if(stage===6||stage===7){const i=stage-6;return{a:corner,b:roofPoint(i,8),v:vp(i),i,type:'width'}}
 if(stage===8||stage===9){const i=stage-8;return{a:roofPoint(i),b:basePoint(i),type:'edge'}}
 if(stage===10||stage===11){const i=stage-10;return{a:basePoint(i),b:foot(),type:'edge'}}
 if(stage===12||stage===13)return{poly:windowPoly(stage-12),type:'loop'};
 return null
}
function line(a,b,color,w=2,dash=[]){g.save();g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.setLineDash(dash);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.restore()}
function dot(p,color,label,r=8){g.save();g.strokeStyle=color;g.fillStyle=color;g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2);g.stroke();g.beginPath();g.arc(p.x,p.y,2.5,0,Math.PI*2);g.fill();if(label){g.font='600 12px system-ui';g.textAlign='center';g.fillText(label,p.x,p.y-14)}g.restore()}
function path(pts,c,w=2){if(!pts||pts.length<2)return;g.save();g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.restore()}
function closed(poly){return [...poly,poly[0]]}
function inkColor(paper,kind){return kind==='construction'?(paper?'#a08c71':'#ffe3b0'):kind==='pen'?'#263442':'#4b4944'}
function encode(points,t){
 if(t?.type==='loop'){const p=t.poly[0],q=t.poly[2];return{kind:'loop',pts:points.map(v=>({x:(v.x-p.x)/(q.x-p.x||1),y:(v.y-p.y)/(q.y-p.y||1),pressure:v.pressure}))}}
 if(t?.a&&t?.b){const a=t.a,b=t.type==='width'?t.v:t.b,dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy||1;return{kind:'line',pts:points.map(p=>({t:((p.x-a.x)*dx+(p.y-a.y)*dy)/l2,n:((p.x-a.x)*-dy+(p.y-a.y)*dx)/l2,pressure:p.pressure}))}}
 return{kind:'screen',pts:points.map(p=>({x:p.x/W,y:p.y/H}))}
}
function decode(s,t){
 if(s.kind==='loop'){const p=t.poly[0],q=t.poly[2];return s.pts.map(v=>({x:p.x+v.x*(q.x-p.x),y:p.y+v.y*(q.y-p.y),pressure:v.pressure}))}
 if(s.kind==='line'){const a=t.a,b=t.type==='width'?t.v:t.b,dx=b.x-a.x,dy=b.y-a.y;return s.pts.map(v=>({x:a.x+v.t*dx-v.n*dy,y:a.y+v.t*dy+v.n*dx,pressure:v.pressure}))}
 return s.pts.map(p=>({x:p.x*W,y:p.y*H}))
}
function paperBg(){g.fillStyle='#f8f6ef';g.fillRect(0,0,W,H);if(!gridOn)return;for(let x=0;x<W;x+=24)line({x,y:0},{x,y:H},'#a88e6a18',1);for(let y=0;y<H;y+=24)line({x:0,y},{x:W,y},'#a88e6a18',1)}
function drawArtwork(P,z){
 if(!artLayer||artLayer.width!==canvas.width||artLayer.height!==canvas.height){artLayer=document.createElement('canvas');artLayer.width=canvas.width;artLayer.height=canvas.height;dirty=true}
 const c=artLayer.getContext('2d'),key=[z.scale,z.x,z.y,W,H].join(',');
 if(dirty||artLayer.dataset.key!==key){
 if(!artScratch||artScratch.width!==canvas.width||artScratch.height!==canvas.height){artScratch=document.createElement('canvas');artScratch.width=canvas.width;artScratch.height=canvas.height}
 const sc=artScratch.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,artLayer.width,artLayer.height);
 for(let li=0;li<3;li++){if(!layerSettings[li].visible)continue;sc.setTransform(1,0,0,1,0,0);sc.clearRect(0,0,artScratch.width,artScratch.height);
 for(const s of free){if((s.layer??1)!==li)continue;ink(sc,s.pts.map(p=>({...P({x:p.x*W,y:p.y*H}),pressure:p.pressure})),{...s,weight:s.weight*z.scale},DPR)}
 c.globalAlpha=layerSettings[li].opacity;c.drawImage(artScratch,0,0);c.globalAlpha=1}
 dirty=false;artLayer.dataset.key=key}

 g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(artLayer,0,0);g.restore()
}
function addArtwork(s){if(free.length>=240){tell('Artwork limit reached. Undo a stroke or export.');return}freeUndo.push(free.slice());if(freeUndo.length>18)freeUndo.shift();freeRedo=[];free=[...free,{...s,layer:activeLayer}];dirty=true;updateTools();draw();storeDraft()}
function fillFace(p){p=unmap(p);const polys=[];if(S.stage>=14)for(let i=0;i<2;i++)polys.push(windowPoly(i));for(let i=0;i<2;i++)polys.push([corner,roofPoint(i),basePoint(i),foot()]);const poly=polys.find(q=>contains(q,p));if(!poly){tell('Tap inside a café wall or window.');return}addArtwork({...styling(),tool:'fill',pts:poly.map(q=>({x:q.x/W,y:q.y/H,pressure:.5}))})}
function draw(){
 if(!corner)return;g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);if(done)return;
 const stage=S.stage,paper=stage>=5&&!reference,z=zoom(),P=p=>map(p,z),c=paper?['#a25f2d','#267a85']:['#ffd17a','#a1edf2'];
 if(paper){paperBg();drawArtwork(P,z)}
 if((!isFree()||guides)&&(stage>0||showHint)){line(P({x:-W,y:CY}),P({x:W*2,y:CY}),paper?'#888779':'#fff1db',1.6,[6,6]);if(stage===0)dot({x:CX,y:CY},'#ffd17a','Eye level')}
 if(!isFree()||guides){if(stage>=2)dot(P(left),c[0],'VP 1');if(stage>=3)dot(P(right),c[1],'VP 2');}
 if(stage===1||stage===2){if(showHint){const i=stage-1;line(corner,vp(i),c[i],2,[6,5]);line(roofPoint(i),vp(i),c[i],2,[6,5]);dot(vp(i),c[i],'VP '+(i+1))}}
 if(stage>=3&&(guides||showHint)&&!reference){for(let i=0;i<2;i++){if(stage>=i+4||paper||showHint){line(P(corner),P(vp(i)),c[i]+'99',1.5,[6,5]);if(paper)line(P(foot()),P(vp(i)),c[i]+'70',1.2,[5,6])}}}
 if(stage>=3&&!reference){
  for(let j=3;j<Math.min(stage,COUNT);j++){
   if(j<5&&paper)continue;
   const s=S.strokes.find(x=>x.stage===j);if(!s)continue;const t=task(j);
   const pts=decode(s.data,t).map(P);
   if(j<5)path(pts,c[j-3],1.7);else ink(g,pts,{...s,color:s.color||inkColor(paper,s.tool)},DPR);
  }
 }
 
 const t=task();
 if(t&&!reference&&!freeMode){
  if(t.type==='loop'){const p=t.poly.map(P);if(guides||showHint)path(closed(p),'#8f9291',1.7);dot(p[0],c[stage-12],'Start',5);for(let i=1;i<4;i++)dot(p[i],c[stage-12],'',4)}
  else{const a=P(t.a),b=P(t.b);if(guides||showHint)line(a,b,paper?'#a69b8b':'#ffe2a6',showHint?2.3:1.4,[5,6]);dot(a,paper?'#444b4b':'#fff2db','Start',6);dot(b,paper?'#a35e29':'#ffd17a','',10)}
 }
 if(cursor)dot(cursor,paper?'#303b42':'#ffffff','',6);
 if(drag&&drag.pts.length){let p=drag.pts;if(tool==='ruler'&&p.length>1&&t?.type!=='loop')p=[p[0],p.at(-1)];if(stage<5)path(p,'#f6d281',2.5);else if(tool==='eraser')dot(p.at(-1),'#64748b','',weight/2);else ink(g,p,{...styling(),weight:weight*z.scale},DPR)}
}
function updateTools(){
 const active=S.stage>=3&&!done;$('tools').style.visibility=active?'visible':'hidden';$('tools').inert=!active;
 for(const b of document.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===tool));
 $('undo').disabled=S.stage===COUNT?freeUndo.length===0&&undo.length===0:undo.length===0;
 $('redo').disabled=S.stage===COUNT?freeRedo.length===0&&redo.length===0:redo.length===0;
 $('guides').setAttribute('aria-pressed',String(guides));$('reference').setAttribute('aria-pressed',String(reference));$('reference').disabled=S.stage<5;
 $('eraser').disabled=!isFree();$('fill').disabled=!isFree()||S.stage<12;$('free-mode').disabled=S.stage<5||S.stage===COUNT;$('free-mode').textContent=freeMode?'Resume':'Free sketch';$('brush-label').textContent=presets.find(p=>p[0]===tool)?.[1]||'Brush';$('color-dot').style.background=color;$('size-range').value=weight;$('size-value').textContent=weight+' px';$('opacity-range').value=Math.round(opacity*100);$('opacity-value').textContent=Math.round(opacity*100)+'%';$('smooth-range').value=Math.round(smoothing*100);$('grid-toggle').checked=gridOn;$('snap-toggle').checked=snap;$('undo').disabled=isFree()?freeUndo.length===0:undo.length===0;$('redo').disabled=isFree()?freeRedo.length===0:redo.length===0;if(panel==='brush')previewBrush();
}
function ui(){
 const s=steps[S.stage];$('phase').textContent=(course?'3.2 · ':'')+s[0]+' · '+Math.min(S.stage+1,COUNT+1)+' / '+(COUNT+1);$('progress-fill').style.width=(S.stage/COUNT*100)+'%';$('pnum').textContent=String(S.stage+1);
 $('pt1').textContent=s[1];$('pt2').textContent=s[2];$('assist').hidden=isFree();$('hint').hidden=isFree();if(freeMode){$('pt1').textContent='Your sketchbook';$('pt2').textContent='Draw freely, then Resume to continue the lesson.'}$('build-cafe').hidden=S.stage!==COUNT;$('prompt').hidden=false;
 if(!isFree()&&['eraser','fill','marker','soft','watercolor','pastel','foliage'].includes(tool))tool='pencil';updateTools();draw()
}
function clone(v){return JSON.parse(JSON.stringify(v))}
function advance(grade,stroke=null,dim=null,assisted=false){
 undo.push(clone(S));redo=[];if(assisted)S.assisted++;S.grades.push(grade);if(dim)S.widths[dim.i]=dim.value;if(stroke)S.strokes.push(stroke);
 const before=S.stage;S.stage++;showHint=false;reference=false;drag=null;cursor=null;Sound.ok();ui();
 const messages={0:'Correct — that is your eye level.',1:'VP 1 locked.',2:'Both points share your horizon.',4:'Now build the café on paper.',7:'Your roof edges define the footprint.',11:'The full building form is complete.',13:'Your windows follow the perspective.'};
 tell(messages[before]||'Nice work — keep going.');storeDraft()
}
function miss(t){S.errors++;showHint=S.errors%2===0||showHint;Sound.miss();tell(t);draw()}
function select(p){const i=S.stage-1,v=vp(i),tol=clamp(W*.06,22,42),d=distance(p,v);if(d<=tol)advance(clamp(1-d/(2*tol),0,1));else miss('Follow the roof edge until it meets the horizon.')}
function commit(points){
 const s=S.stage,z=zoom(),t=task(),style=tool==='ruler'?'pen':tool;
 if(tool==='ruler'&&points.length>=2&&(isFree()||t?.type!=='loop'))points=[points[0],points.at(-1)];
 const basePts=points.map(p=>unmap(p,z));
 if(s===0){const r=judgeHorizon(points,W,CY,clamp(H*.04,19,31));if(r)advance(r.grade,null,null,tool==='ruler');else miss('Draw a long, level line through the distant streets.');return}
 if(isFree()){if(points.length<2)return;const p=snap&&['pencil','pen','construction','ruler'].includes(tool)?snapStroke(basePts,[left,right]):basePts;addArtwork({...styling(),pts:p.map(p=>({x:p.x/W,y:p.y/H,pressure:p.pressure}))});return}
 if(!t)return;
 let r,dim=null;
 if(t.type==='loop'){r=judgeLoop(points,t.poly.map(p=>map(p,z)),clamp(Math.min(W,H)*.035,11,19))}
 else if(t.type==='width'){const i=t.i,lo=endpointT(5.2,axis(i),viewDistance),hi=endpointT(9.3,axis(i),viewDistance);r=judgeLine(basePts,t.a,t.v,{minT:lo,maxT:hi,tol:clamp(W*.049,16,29),startTol:clamp(W*.07,22,38),variable:true});if(r)dim={i,value:clamp(dimensionFromT(clamp(r.t,lo,hi),axis(i),viewDistance),5.2,9.3)}}
 else{r=judgeLine(points,map(t.a,z),map(t.b,z),{tol:clamp(W*.043,13,27),startTol:clamp(W*.065,20,36),variable:false})}
 if(!r){miss(t.type==='loop'?'Trace all four sides and return to the start.':'Start at the marker and follow the line toward its target.');return}
 advance(r.grade,{stage:s,data:encode(basePts,t),tool:style,color,opacity,smoothing,weight:s<5?1.6:weight},dim,tool==='ruler'&&t.type!=='loop')
}
const pos=e=>({x:e.clientX,y:e.clientY,pressure:e.pointerType==='pen'&&e.pressure>0?e.pressure:.5});
canvas.addEventListener('pointerdown',e=>{if(!ready||done||drag||panDrag||e.button!==0||reference)return;if(panel){openPanel('');return}Sound.init();const p=pos(e);if(isFree()&&panMode){panDrag={id:e.pointerId,x:p.x,y:p.y,view:{...view}};canvas.setPointerCapture(e.pointerId);return}if(isFree()&&!layerSettings[activeLayer].visible){tell('Show your active layer first.');return}if(isFree()&&tool==='fill'){fillFace(p);return}if(S.stage===1||S.stage===2){select(p);return}
 drag={id:e.pointerId,pts:[p]};canvas.setPointerCapture(e.pointerId);draw()});
canvas.addEventListener('pointermove',e=>{if(panDrag?.id===e.pointerId){view.x=panDrag.view.x+e.clientX-panDrag.x;view.y=panDrag.view.y+e.clientY-panDrag.y;draw();return}if(drag?.id!==e.pointerId)return;const p=pos(e),a=drag.pts;if(a.length<600&&(distance(a.at(-1),p)>=1.5||Math.abs(p.pressure-a.at(-1).pressure)>.06))a.push(p);draw()});
canvas.addEventListener('pointerup',e=>{if(panDrag?.id===e.pointerId){panDrag=null;return}if(drag?.id!==e.pointerId)return;const points=drag.pts;points.push(pos(e));drag=null;commit(points)});
canvas.addEventListener('pointercancel',()=>{drag=null;panDrag=null;draw()});
canvas.addEventListener('keydown',e=>{if(!ready||done||reference||![1,2].includes(S.stage))return;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;e.preventDefault();Sound.init();cursor??={x:CX,y:CY};const n=e.shiftKey?20:5;if(e.key==='ArrowLeft')cursor.x-=n;if(e.key==='ArrowRight')cursor.x+=n;if(e.key==='ArrowUp')cursor.y-=n;if(e.key==='ArrowDown')cursor.y+=n;cursor.x=clamp(cursor.x,0,W);cursor.y=clamp(cursor.y,0,H);if(e.key==='Enter'||e.key===' ')select(cursor);draw()});
$('hint').onclick=()=>{if(!ready||done||freeMode)return;Sound.init();S.hints++;showHint=true;draw();tell(S.stage===0?'Eye level is marked in gold.':'Follow the highlighted geometry.')};
$('assist').onclick=()=>{if(!ready||done||isFree())return;Sound.init();const s=S.stage,t=task();if(s<3){advance(0,null,null,true);return}const pts=t.type==='loop'?closed(t.poly):[t.a,t.b];advance(0,{stage:s,data:encode(pts,t),tool:'pencil',weight:2},t.type==='width'?{i:t.i,value:8}:null,true)};
function openPanel(name){panel=panel===name?'':name;for(const p of document.querySelectorAll('[data-panel]'))p.hidden=p.dataset.panel!==panel;for(const b of document.querySelectorAll('[data-open]'))b.setAttribute('aria-expanded',String(b.dataset.open===panel));if(panel==='brush')previewBrush();if(panel==='color')colorUI();if(panel==='layers')renderLayers()}
for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>openPanel(b.dataset.open);
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>openPanel('');
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>{if(!ready||done)return;const p=presets.find(x=>x[0]===b.dataset.tool);if(!p)return;if(['marker','soft','watercolor','pastel','foliage','eraser','fill'].includes(p[0])&&!isFree()){tell('Open Free sketch to paint without grading.');return}if(p[0]==='fill'&&S.stage<12){tell('Complete the building outline before filling.');return}tool=p[0];weight=p[2];opacity=p[3]/100;updateTools();draw();openPanel('')};
$('free-mode').onclick=()=>{if(!ready||done||S.stage<5||S.stage===COUNT)return;freeMode=!freeMode;view={scale:1,x:0,y:0};panMode=false;reference=false;showHint=false;drag=null;dirty=true;openPanel('');if(!freeMode&&['marker','soft','watercolor','pastel','foliage','eraser','fill'].includes(tool)){tool='pencil';weight=3;opacity=1}ui();tell(freeMode?'Free sketch — draw without grading.':'Back to your lesson.')};
$('size-range').oninput=e=>{weight=+e.target.value;updateTools()};$('opacity-range').oninput=e=>{opacity=+e.target.value/100;updateTools()};$('smooth-range').oninput=e=>{smoothing=+e.target.value/100;previewBrush()};
$('grid-toggle').onchange=e=>{gridOn=e.target.checked;draw()};$('snap-toggle').onchange=e=>{snap=e.target.checked};
function renderLayers(){
 $('layer-list').replaceChildren(...LAYERS.map((name,i)=>{const row=document.createElement('div');row.className='layer-row';const select=document.createElement('button');select.textContent=name;select.setAttribute('aria-pressed',String(activeLayer===i));select.onclick=()=>{activeLayer=i;renderLayers();storeDraft()};const show=document.createElement('button');show.textContent=layerSettings[i].visible?'Visible':'Hidden';show.setAttribute('aria-label',name+' visibility');show.onclick=()=>{layerSettings[i].visible=!layerSettings[i].visible;dirty=true;draw();renderLayers();storeDraft()};row.append(select,show);return row}));$('layer-opacity').value=layerSettings[activeLayer].opacity*100;
}
$('layer-opacity').oninput=e=>{layerSettings[activeLayer].opacity=+e.target.value/100;dirty=true;draw();storeDraft()};
function changeZoom(scale){const s=clamp(scale,1,4),x=W/2,y=H*.42;view={scale:s,x:x-(x-view.x)*s/view.scale,y:y-(y-view.y)*s/view.scale};draw();$('zoom-label').textContent=Math.round(s*100)+'%'}
$('zoom-in').onclick=()=>{if(isFree())changeZoom(view.scale*1.25);else tell('Open Free sketch to zoom.')};$('zoom-out').onclick=()=>{if(isFree())changeZoom(view.scale/1.25)};
$('zoom-reset').onclick=()=>{view={scale:1,x:0,y:0};panMode=false;$('zoom-label').textContent='100%';$('pan-tool').setAttribute('aria-pressed','false');draw()};
$('pan-tool').onclick=()=>{if(!isFree()){tell('Open Free sketch to pan.');return}panMode=!panMode;$('pan-tool').setAttribute('aria-pressed',String(panMode));openPanel('');tell(panMode?'Drag to move the canvas.':'Drawing mode.')};
function previewBrush(){
 if(panel!=='brush')return;const c=$('brush-preview'),x=c.getContext('2d'),w=c.width,h=c.height;x.fillStyle='#f8f6ef';x.fillRect(0,0,w,h);
 const pts=Array.from({length:45},(_,i)=>({x:18+(w-36)*i/44,y:h/2+Math.sin(i/44*Math.PI*2)*h*.20,pressure:.15+.8*Math.sin(i/44*Math.PI)}));
 if(tool==='eraser'||tool==='fill'){x.fillStyle=color;x.fillRect(w*.22,h*.26,w*.56,h*.48)}else ink(x,pts,styling(),1)
}
function colorUI(remember=false){color=hsvHex(hsv.h,hsv.s,hsv.v);$('hex-color').value=color;$('native-color').value=color;$('value-range').value=Math.round(hsv.v*100);const a=(hsv.h-90)*Math.PI/180;$('wheel-marker').style.left=(50+47*hsv.s*Math.cos(a))+'%';$('wheel-marker').style.top=(50+47*hsv.s*Math.sin(a))+'%';$('wheel').style.setProperty('--shade',(1-hsv.v).toFixed(2));if(remember){recent=[color,...recent.filter(c=>c!==color)].slice(0,8);swatches()}updateTools()}
function swatches(){$('recent-colors').replaceChildren(...recent.map(v=>{const b=document.createElement('button');b.type='button';b.className='swatch';b.style.background=v;b.setAttribute('aria-label',v);b.onclick=()=>{hsv=hexHsv(v);colorUI(true)};return b}))}
function wheelPick(e){const b=$('wheel').getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/(b.width/2),y=(e.clientY-b.top-b.height/2)/(b.height/2);hsv.h=(Math.atan2(y,x)*180/Math.PI+90+360)%360;hsv.s=clamp(Math.hypot(x,y),0,1);colorUI()}
$('wheel').addEventListener('pointerdown',e=>{$('wheel').setPointerCapture(e.pointerId);wheelPick(e)});$('wheel').addEventListener('pointermove',e=>{if($('wheel').hasPointerCapture(e.pointerId))wheelPick(e)});$('wheel').addEventListener('pointerup',()=>colorUI(true));
$('value-range').oninput=e=>{hsv.v=+e.target.value/100;colorUI()};$('value-range').onchange=()=>colorUI(true);
for(const id of ['hex-color','native-color'])$(id).onchange=e=>{const h=hexHsv(e.target.value);if(h){hsv=h;colorUI(true)}else e.target.value=color};
$('export-sketch').onclick=()=>{if(!ready||S.stage<5||reference)return;const v=view,oldGuides=guides,oldHint=showHint,oldFree=freeMode;view={scale:1,x:0,y:0};guides=false;showHint=false;freeMode=true;draw();const a=document.createElement('a');a.download='corner-atelier-sketch.png';a.href=canvas.toDataURL('image/png');view=v;guides=oldGuides;showHint=oldHint;freeMode=oldFree;draw();a.click()};
swatches();colorUI();
$('guides').onclick=()=>{guides=!guides;showHint=false;updateTools();draw()};
$('reference').onclick=()=>{reference=!reference;drag=null;updateTools();draw();tell(reference?'Reference view. Tap Reference again to draw.':'Back to your sketch.')};
$('undo').onclick=()=>{if(!ready||done)return;if(isFree()){if(freeUndo.length){freeRedo.push(free.slice());free=freeUndo.pop();dirty=true;storeDraft()}}else if(undo.length){redo.push(clone(S));S=undo.pop();dirty=true;reference=false;drag=null;cursor=null;showHint=false}ui();storeDraft()};
$('redo').onclick=()=>{if(!ready||done)return;if(isFree()){if(freeRedo.length){freeUndo.push(free.slice());free=freeRedo.pop();dirty=true;storeDraft()}}else if(redo.length){undo.push(clone(S));S=redo.pop();dirty=true;reference=false;drag=null;showHint=false}ui();storeDraft()};
$('mute').onclick=()=>{const m=Sound.toggle();$('mute').textContent=m?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',String(!m))};
function applyBuilding(){hero.scale.set(S.widths[0]/8,1,S.widths[1]/8);hero.updateMatrixWorld(true)}
function revealResult(){ $('skip-walk').hidden=true;document.body.classList.remove('revealing');$('result').classList.remove('hide');$('result').inert=false; }
function finish(){
 if(!ready||done||S.stage!==COUNT)return;openPanel('');freeMode=false;view={scale:1,x:0,y:0};panMode=false;reference=false;showHint=false;draw();done=true;clearTimeout(saveTimer);$('prompt').hidden=true;$('tools').inert=true;$('tools').style.visibility='hidden';$('phasebar').hidden=true;applyBuilding();renderer.render(scene,camera);Sound.init();Sound.reveal();
 const score=S.grades.reduce((a,b)=>a+b,0)/COUNT,stars=S.assisted?1:score>=.85&&S.hints===0?3:score>=.58?2:1;
 $('rating').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);$('rating').setAttribute('aria-label',stars+' of 3 stars');$('summary').textContent=(S.assisted?'Guided creation. ':'Your sketch became a café. ')+S.widths[0].toFixed(1)+' × '+S.widths[1].toFixed(1)+' m · '+Math.round(score*100)+'% lesson accuracy.';
 try{const prev=JSON.parse(localStorage.getItem(progressKey)||'null');localStorage.setItem(progressKey,JSON.stringify({version:4,completed:true,assisted:S.assisted,hints:S.hints,errors:S.errors,stars,bestStars:Math.max(stars,prev?.bestStars||prev?.stars||0),widths:S.widths,strokes:S.strokes,details:free,layers:layerSettings,at:Date.now()}));localStorage.removeItem(DRAFT)}catch(e){$('summary').textContent+=' Progress could not be saved.'}
 const token=++walkToken;canvas.style.transition='opacity 1.3s ease';canvas.style.opacity='0';if(matchMedia('(prefers-reduced-motion: reduce)').matches){revealResult();return}
 document.body.classList.add('revealing');$('skip-walk').hidden=false;
 const from=camera.position.clone(),d=Math.max(11,viewDistance),t0=performance.now(),target=new THREE.Vector3(-S.widths[0]*.18,4,-S.widths[1]*.18);
 function tick(t){if(token!==walkToken)return;const k=clamp((t-t0)/6500,0,1),p=clamp((k-.19)/.81,0,1),a=p*p*(3-2*p),theta=angle+(Math.PI/180*18)*Math.sin(a*Math.PI/2);
 camera.position.set(from.x*(1-a)+Math.sin(theta)*d*a,eye+1*a,from.z*(1-a)+Math.cos(theta)*d*a);camera.lookAt(target.clone().multiplyScalar(a).add(new THREE.Vector3(0,eye*(1-a),0)));camera.updateMatrixWorld(true);renderer.render(scene,camera);if(k<1)requestAnimationFrame(tick);else revealResult()}
 requestAnimationFrame(tick)
}
$('build-cafe').onclick=finish;$('skip-walk').onclick=()=>{walkToken++;canvas.style.opacity='0';revealResult()};
$('again').onclick=()=>{if(!ready)return;walkToken++;clearTimeout(saveTimer);try{localStorage.removeItem(DRAFT)}catch(e){}S=initial();view={scale:1,x:0,y:0};panMode=false;layerSettings=LAYERS.map(()=>({visible:true,opacity:1}));activeLayer=1;undo=[];redo=[];free=[];freeUndo=[];freeRedo=[];freeMode=false;dirty=true;openPanel('');done=false;reference=false;showHint=false;guides=true;tool='pencil';drag=null;cursor=null;applyBuilding();canvas.style.transition='none';canvas.style.opacity='1';$('result').classList.add('hide');$('result').inert=true;$('phasebar').hidden=false;document.body.classList.remove('revealing');ui();layout()};
try{build();ready=true;restoreDraft();ui();layout();addEventListener('resize',()=>{if(done){walkToken++;revealResult();return}layout()});$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();failure()})}catch(e){console.error(e);failure()}
