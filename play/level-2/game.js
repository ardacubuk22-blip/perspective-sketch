import * as THREE from '../vendor/three.module.min.js';
const $=id=>document.getElementById(id), canvas=$('ink'), g=canvas.getContext('2d');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const S={stage:0,hints:0,assisted:0,errors:0,showHint:false,drag:null,done:false,cursor:null};
let W=1,H=1,DPR=1,F=1,CY=1,CX=1,corner,left,right,renderer,scene,camera,noticeTimer;
const eye=2.5, roof=10.2, angle=41*Math.PI/180;
let walkToken=0;
const copy=p=>({x:p.x,y:p.y});
function tell(t){$('notice').textContent=t;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2100)}
function failure(){ $('pt1').textContent='3D is unavailable on this device';$('pt2').textContent='Try another browser or return to Level 1.';$('hint').hidden=true;$('assist').hidden=true; }
// Corner Atelier: procedural materials, batched architecture and a continuous street.
function build(){
 renderer=new THREE.WebGLRenderer({canvas:$('gl'),alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2('#d9b2a1',.010);
 camera=new THREE.PerspectiveCamera(60,1,.1,220);
 scene.add(new THREE.HemisphereLight('#a9c8ef','#88705f',1.18));
 const sun=new THREE.DirectionalLight('#ffc38a',3.4);sun.position.set(26,16,-9);sun.target.position.set(-3,0,-3);sun.castShadow=true;const sh=innerWidth<768?1024:2048;sun.shadow.mapSize.set(sh,sh);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:90});sun.shadow.bias=-.00018;sun.shadow.normalBias=.028;scene.add(sun,sun.target);
 let seed=48317;const rand=()=> (seed=(seed*16807)%2147483647)/2147483647;
 const mats=new Map(), batches=new Map(), unit=new THREE.BoxGeometry(1,1,1), round=new THREE.IcosahedronGeometry(1,1);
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
 function item(geo,x,y,z,w,h,d,key,cast=false,rx=0,ry=0,rz=0){const material=mat(key);const k=geo.uuid+'|'+key+'|'+cast;let a=batches.get(k);if(!a){a={geo,material,cast,items:[]};batches.set(k,a)}a.items.push([x,y,z,w,h,d,rx,ry,rz])}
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
 box(-4,5,-4,8,10,8,'stone',true);box(-4,.26,-4,8,.48,8,'#6a5f58');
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
 mat('sign',{map:signTex,roughness:.85});box(-4,3.28,.105,1.55,.72,.06,'sign');box(.105,3.28,-4,.06,.72,1.55,'sign');
 // Surrounding blocks have recognizable windows, roofs and varied depth.
 const palette=['#baaa96','#b6a1a0','#9bada9','#c6b6a0','#9b9894'];
 for(let i=0;i<8;i++){const u=-12-i*9,ht=7+(i*13%6),c=palette[i%5];for(const side of [0,1]){
   const face=(u,y,p,w,h,d,k,cast=false)=>side===0?box(u,y,p,w,h,d,k,cast):box(p,y,u,d,h,w,k,cast);
   face(u,ht/2,-4.6,8.2,ht,8,c,true);face(u,ht+.06,-4.6,8.45,.19,8.2,'#706960',true);
   for(let f=0;f<Math.floor((ht-1)/2.2);f++)for(let k=0;k<3;k++){face(u-2.65+k*2.65,1.8+f*2.2,-.54,1.04,1.32,.09,'#dfc8ac');face(u-2.65+k*2.65,1.8+f*2.2,-.477,.81,1.12,.04,'glass')}
   face(u,ht-.6,-.51,8.2,.12,.18,'#c6b29a',true);
   face(u,4.1,14,8,8.2,7.5,palette[(i+2)%5],true);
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
 for(const a of batches.values()){const mesh=new THREE.InstancedMesh(a.geo,a.material,a.items.length);a.items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.scale.set(p[3],p[4],p[5]);dummy.rotation.set(p[6],p[7],p[8]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=a.cast;mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh)}
}
function project(x,y,z){const v=new THREE.Vector3(x,y,z).project(camera);return{x:(v.x+1)*W/2,y:(1-v.y)*H/2}}
function layout(){
 W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1, W<768?1.6:2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
 CX=W/2;CY=H*.53;F=Math.min(.35*W,.72*H);
 const d=Math.max(4.6,F*(roof-eye)/(.30*H));
 camera.position.set(d*Math.sin(angle),eye,d*Math.cos(angle));camera.lookAt(0,eye,0);camera.aspect=W/H;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(H/(2*F)));camera.updateProjectionMatrix();
 const e=camera.projectionMatrix.elements;e[9]=2*CY/H-1;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);
 left={x:CX-F/Math.tan(angle),y:CY};right={x:CX+F*Math.tan(angle),y:CY};corner=project(0,roof,0);
 renderer.setPixelRatio(DPR);renderer.setSize(W,H,false);renderer.render(scene,camera);S.drag=null;S.cursor=null;draw();
}
function line(a,b,color,w=2,dash=[]){g.save();g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.setLineDash(dash);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.restore()}
function dot(p,color,label){g.save();g.shadowColor='#102236';g.shadowBlur=6;g.strokeStyle=color;g.lineWidth=2.5;g.beginPath();g.arc(p.x,p.y,10,0,2*Math.PI);g.stroke();g.fillStyle=color;g.beginPath();g.arc(p.x,p.y,3,0,2*Math.PI);g.fill();if(label){g.font='bold 12px system-ui';g.textAlign='center';g.fillText(label,p.x,p.y-17)}g.restore()}
function current(){return S.stage===0||S.stage===2?left:right}
function draw(){
 if(!g||!corner)return;g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
 line({x:0,y:CY},{x:W,y:CY},'#fff8e5',1.8,[7,7]);
 if(S.stage>=1)dot(left,'#ffd17a','VP 1');if(S.stage>=2)dot(right,'#91e9ef','VP 2');
 if(S.stage>=2){dot(corner,'#ffffff','Corner');}
 if(S.stage>=3)line(corner,left,'#ffd17a',3.2);
 if(S.stage>=4)line(corner,right,'#91e9ef',3.2);
 if(S.showHint&&S.stage<4){line(corner,current(),S.stage%2?'#91e9ef':'#ffd17a',2.4,[6,6]);dot(current(),S.stage%2?'#91e9ef':'#ffd17a',S.stage%2?'VP 2':'VP 1')}
 if(S.cursor&&S.stage<2)dot(S.cursor,'#ffffff','');
 if(S.drag?.pts.length){g.save();g.strokeStyle=S.stage===2?'#ffd17a':'#91e9ef';g.lineWidth=3.5;g.lineCap='round';g.lineJoin='round';g.beginPath();S.drag.pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.restore()}
}
const instructions=[
 ['Find the left vanishing point','Tap where the left roof edge would meet eye level.'],
 ['Find the right vanishing point','The other roof edge leads to a different point on the same horizon.'],
 ['Draw the left direction','Start at the roof corner and draw toward VP 1.'],
 ['Draw the right direction','Start at the same corner and draw toward VP 2.']
];
function ui(){ $('steps').innerHTML=Array.from({length:4},(_,i)=>'<i class="'+(i<S.stage?'done':i===S.stage?'on':'')+'"></i>').join('');
 if(S.stage<4){$('pnum').textContent=S.stage+1;$('pt1').textContent=instructions[S.stage][0];$('pt2').textContent=instructions[S.stage][1];$('assist').hidden=S.stage<2;$('hint').hidden=false}
 draw();
}
function advance(assisted=false){if(S.stage>=4)return;if(assisted)S.assisted++;S.stage++;S.showHint=false;S.drag=null;S.cursor=null;ui();if(S.stage===4)finish();else tell('Good! Keep going.')}
function selectPoint(p){if(S.stage>=2)return;const target=current(),tol=clamp(W*.055,22,42);if(distance(p,target)<=tol){advance()}else{S.errors++;tell('Follow the roof edge to the dashed horizon.');if(S.errors%2===0){S.showHint=true;draw()}}}
function assess(pts,a,b){
 const len=distance(a,b),tol=clamp(len*.13,18,32);if(pts.length<3||distance(pts[0],a)>tol||distance(pts.at(-1),b)>tol)return false;
 const dx=b.x-a.x,dy=b.y-a.y;let maxDev=0,travel=0,last=0,back=0;
 for(let i=0;i<pts.length;i++){const p=pts[i],t=((p.x-a.x)*dx+(p.y-a.y)*dy)/(len*len);const dev=Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)/len;maxDev=Math.max(maxDev,dev);if(i){travel+=distance(p,pts[i-1]);back+=Math.max(0,last-t)}last=t}
 return maxDev<=tol&&travel<=len*1.65&&back<.20;
}
const pos=e=>({x:e.clientX,y:e.clientY});
canvas.addEventListener('pointerdown',e=>{if(S.done||e.button!==0||S.drag)return;const p=pos(e);if(S.stage<2){selectPoint(p);return}if(distance(p,corner)>clamp(W*.07,22,38)){tell('Begin at the marked roof corner.');return}S.drag={id:e.pointerId,pts:[p]};canvas.setPointerCapture(e.pointerId);draw()});
canvas.addEventListener('pointermove',e=>{if(S.drag?.id===e.pointerId){S.drag.pts.push(pos(e));draw()}});
canvas.addEventListener('pointerup',e=>{if(S.drag?.id!==e.pointerId)return;const pts=S.drag.pts;pts.push(pos(e));S.drag=null;if(assess(pts,corner,current()))advance();else{S.errors++;tell('Try a direct line from the corner to the point.');S.showHint=true;draw()}});
canvas.addEventListener('pointercancel',()=>{S.drag=null;draw()});
canvas.addEventListener('keydown',e=>{if(S.done||S.stage>=2)return;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;e.preventDefault();S.cursor??={x:CX,y:CY};const step=e.shiftKey?20:6;if(e.key==='ArrowLeft')S.cursor.x-=step;if(e.key==='ArrowRight')S.cursor.x+=step;if(e.key==='ArrowUp')S.cursor.y-=step;if(e.key==='ArrowDown')S.cursor.y+=step;S.cursor.x=clamp(S.cursor.x,0,W);S.cursor.y=clamp(S.cursor.y,0,H);if(e.key==='Enter'||e.key===' ')selectPoint(copy(S.cursor));draw()});
$('hint').onclick=()=>{if(S.stage>=4)return;S.showHint=true;S.hints++;draw();tell('Follow the highlighted direction.')};
$('assist').onclick=()=>{if(S.stage===2||S.stage===3)advance(true)};
function finish(){S.done=true;$('prompt').hidden=true;$('summary').textContent='Two horizontal directions. Two vanishing points. One shared horizon. '+(S.assisted?'You completed this lesson with guided drawing.':'You completed both directions yourself.');playStreet();
 try{localStorage.setItem('ps-play-l2',JSON.stringify({completed:true,assisted:S.assisted,hints:S.hints,errors:S.errors,at:Date.now()}))}catch(e){$('summary').textContent+=' Progress could not be saved on this device.'}}
function playStreet(){
 const token=++walkToken;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const show=()=>{if(token!==walkToken)return;$('skip-walk').hidden=true;$('result').classList.remove('hide')};
 if(reduced){show();return}const start=camera.position.clone(),t0=performance.now();$('skip-walk').hidden=false;g.clearRect(0,0,W,H);
 function tick(t){if(token!==walkToken)return;const k=Math.min(1,(t-t0)/5700),a=k*k*(3-2*k);camera.position.set(start.x+(5.85-start.x)*a,eye,start.z+(-13-start.z)*a);const target=new THREE.Vector3(0,eye,0).lerp(new THREE.Vector3(5.85,eye,-38),a);camera.lookAt(target);camera.updateMatrixWorld(true);renderer.render(scene,camera);if(k<1)requestAnimationFrame(tick);else show()}
 requestAnimationFrame(tick);
}
$('skip-walk').onclick=()=>{walkToken++;$('skip-walk').hidden=true;$('result').classList.remove('hide')};
$('again').onclick=()=>{walkToken++;Object.assign(S,{stage:0,hints:0,assisted:0,errors:0,showHint:false,drag:null,done:false,cursor:null});$('prompt').hidden=false;$('result').classList.add('hide');layout();ui()};
try{build();layout();ui();addEventListener('resize',()=>{if(S.done){walkToken++;$('skip-walk').hidden=true;$('result').classList.remove('hide')}layout()});$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();S.done=true;failure()})}catch(e){console.error(e);failure();S.done=true}
