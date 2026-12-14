import * as THREE from '../vendor/three.module.min.js';
const $=id=>document.getElementById(id), canvas=$('ink'), g=canvas.getContext('2d');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const S={stage:0,hints:0,assisted:0,errors:0,showHint:false,drag:null,done:false,cursor:null};
let W=1,H=1,DPR=1,F=1,CY=1,CX=1,corner,left,right,renderer,scene,camera,noticeTimer;
const eye=2.5, roof=10.2;
const copy=p=>({x:p.x,y:p.y});
function tell(t){$('notice').textContent=t;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2100)}
function failure(){ $('pt1').textContent='3D is unavailable on this device';$('pt2').textContent='Try another browser or return to Level 1.';$('hint').hidden=true;$('assist').hidden=true; }
function build(){
 renderer=new THREE.WebGLRenderer({canvas:$('gl'),alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.fog=new THREE.FogExp2('#c8bdad',.012);
 camera=new THREE.PerspectiveCamera(60,1,.1,250);
 scene.add(new THREE.HemisphereLight('#e0f2ff','#8a6552',2.0));
 const sun=new THREE.DirectionalLight('#ffdeb3',2.4);sun.position.set(12,18,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:.1,far:65});sun.shadow.normalBias=.035;scene.add(sun);
 const mats=new Map();
 function material(color){if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.86}));return mats.get(color)}
 function box(x,y,z,w,h,d,c,cast=false){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m}
 box(0,-.22,0,200,.40,200,'#63717a');
 box(-4,.02,-4,13,.14,13,'#d3bc9b',true);
 // Curbs and paving make the two independent horizontal directions legible.
 for(let i=0;i<18;i++){box(-12+i*.8,.105,2.52,.77,.10,.20,'#e5d4b7');box(2.52,.105,-12+i*.8,.20,.10,.77,'#e5d4b7')}
 for(let i=0;i<16;i++){box(-12+i*1.6,.006,6,.80,.014,.10,'#e9d5a0');box(6,.006,-12+i*1.6,.10,.014,.80,'#e9d5a0')}
 // The atelier's front vertical corner is exactly (0, y, 0).
 box(-4,5,-4,8,10,8,'#d8a580',true);
 box(-4,10.1,-4,8,.2,8,'#405e65',true);
 box(-4,.3,-4,8,.55,8,'#796c64');
 for(const y of [3,5.7,8.4]){box(-4,y,.025,8,.12,.10,'#e5c8a0');box(.025,y,-4,.10,.12,8,'#e5c8a0')}
 // Real recessed-looking window frames on each perpendicular facade.
 for(let floor=0;floor<3;floor++)for(let i=0;i<3;i++){
   const u=-1.25-i*2.4,y=4.15+floor*2.2;
   for(const side of [0,1]){
     const face=(u,y,depth,w,h,d,c)=>side===0?box(u,y,depth,w,h,d,c):box(depth,y,u,d,h,w,c);
     face(u,y,.045,1.32,1.52,.10,'#f4d9ad');face(u,y,.105,1.08,1.27,.045,'#315367');
     face(u,y,.136,.045,1.27,.035,'#b7c9b8');face(u,y+.18,.137,1.08,.045,.035,'#b7c9b8');
     face(u,y-.79,.16,1.48,.12,.30,'#e8c79c');
   }
 }
 // Street-level studio storefronts; warm glass and awnings.
 for(const side of [0,1]){
  const face=(u,y,p,w,h,d,c)=>side===0?box(u,y,p,w,h,d,c):box(p,y,u,d,h,w,c);
  for(const u of [-1.65,-4.15,-6.45]){
   face(u,1.33,.06,1.85,2.14,.12,'#435a5c');face(u,1.42,.135,1.60,1.68,.03,'#e8c78e');face(u,1.42,.165,.08,1.68,.03,'#5a7774');
   for(let k=0;k<6;k++)face(u-.75+k*.30,2.65,.40,.29,.16,.85,k%2?'#f1d3a0':'#437b78');
  }
 }
 // Background blocks are set back, leaving clear sightlines to both vanishing points.
 const palette=['#8499a2','#bda58f','#b9a9a6','#82968d','#c2b598'];
 for(let i=0;i<12;i++){const z=-20-i*7,ht=5+(i*13%10);box(-16,ht/2,z,7,ht,6,palette[i%5],true);box(z,ht/2,-16,6,ht,7,palette[(i+2)%5],true)}
 function tree(x,z,size){
  box(x,.85*size,z,.22*size,1.7*size,.22*size,'#756252',true);
  const m=new THREE.Mesh(new THREE.IcosahedronGeometry(1.05*size,1),material('#6f9179'));m.position.set(x,2.1*size,z);m.castShadow=true;scene.add(m);
 }
 for(const p of [[-10,3.5,1],[-18,3.5,.8],[3.5,-10,.9],[3.5,-20,1.1],[-12,-15,1.2]])tree(...p);
 // Benches and planters along the pedestrian edge.
 for(const [x,z] of [[-4,1.7],[1.7,-4]]){box(x,.35,z,.75,.6,.75,'#ac886f',true);const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.46,1),material('#719b7c'));m.position.set(x,.9,z);scene.add(m)}
}
function project(x,y,z){const v=new THREE.Vector3(x,y,z).project(camera);return{x:(v.x+1)*W/2,y:(1-v.y)*H/2}}
function layout(){
 W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1, W<768?1.6:2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
 CX=W/2;CY=H*.53;F=Math.min(.41*W,.72*H);
 const d=Math.max(4.6,F*(roof-eye)/(.30*H));
 camera.position.set(d/Math.SQRT2,eye,d/Math.SQRT2);camera.lookAt(0,eye,0);camera.aspect=W/H;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(H/(2*F)));camera.updateProjectionMatrix();
 const e=camera.projectionMatrix.elements;e[9]=2*CY/H-1;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);
 left={x:CX-F,y:CY};right={x:CX+F,y:CY};corner=project(0,roof,0);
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
function finish(){S.done=true;$('prompt').hidden=true;$('summary').textContent='Two horizontal directions. Two vanishing points. One shared horizon. '+(S.assisted?'You completed this lesson with guided drawing.':'You completed both directions yourself.');$('result').classList.remove('hide');
 try{localStorage.setItem('ps-play-l2',JSON.stringify({completed:true,assisted:S.assisted,hints:S.hints,errors:S.errors,at:Date.now()}))}catch(e){$('summary').textContent+=' Progress could not be saved on this device.'}}
$('again').onclick=()=>{Object.assign(S,{stage:0,hints:0,assisted:0,errors:0,showHint:false,drag:null,done:false,cursor:null});$('prompt').hidden=false;$('result').classList.add('hide');ui()};
try{build();layout();ui();addEventListener('resize',layout);$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();S.done=true;failure()})}catch(e){console.error(e);failure();S.done=true}
