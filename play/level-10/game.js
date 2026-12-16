import {runLesson,THREE} from '../lessons/kit.mjs';
const SX=-.15,SY=.3,U=[SX,SY,-1],SD=[SX,0,-1];
const tipOf=(x,z,h)=>[x-SX*h/SY,0,z+h/SY];
const PX=-2,PZ=-24,PH=3.2,WX0=.8,WX1=3.2,WZ=-26,WH=2.4;
const tipP=tipOf(PX,PZ,PH),tipL=tipOf(WX0,WZ,WH),tipR=tipOf(WX1,WZ,WH);
const past=(x,z,h)=>tipOf(x,z,h*1.18),SUN={vp:U},SVP={vp:SD};
runLesson({
 key:'ps-play-l10',practice:'l10',worksheet:'../../worksheets/play-level-10.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 10 · Sun in front',title:'Into the Sun',
 lead:'When you look toward the sun, shadows come toward you. They all start from one point on the horizon, straight below the sun.',
 learn:['The shadow VP','Rays from the sun','Shadows toward you'],
 resultTitle:'Shadows that come toward you.',resultText:'Shadow lines start at the shadow vanishing point below the sun. Sun rays start at the sun. Where they meet is the tip of the shadow.',
 prev:{href:'../level-9/',label:'Level 9'},next:{href:'../level-11/',label:'Level 11'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,horizonY:.46,seed:151,exposure:1.05,
 fit:[[PX,PH,PZ],tipP,tipL,tipR,[WX1,WH,WZ],past(PX,PZ,PH),past(WX1,WZ,WH)],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The road edges meet at one point on the horizon. Tap it.',hintSegs:[[[-.65,0,-6],[-.65,0,-30]],[[.65,0,-6],[.65,0,-30]]]},
  {type:'vp',dir:U,label:'Sun',title:'Find the sun',text:'We are looking toward the sun. Tap the sun.',missText:'The bright sun, above the horizon.'},
  {type:'vp',dir:SD,label:'Shadow VP',title:'The shadow point',text:'Go straight down from the sun to the horizon. Tap there. Every shadow on the ground starts at this point.',hintSegs:[[[SX*60,1.6+SY*60,-60],[SX*60,1.6+SY*20,-60]]],missText:'Straight below the sun, on the horizon line.'},
  {type:'given',paper:true,title:'A lamp post',text:'The lamp post is drawn for you. Now find its shadow.',lines:[{a:[PX,0,PZ],b:[PX,PH,PZ],kind:'vertical'}]},
  {type:'line',a:SVP,b:past(PX,PZ,PH),kind:'From the shadow VP',style:'guide',title:'Shadow line',text:'From the shadow point, through the foot of the post, toward you.'},
  {type:'line',a:SUN,b:tipP,kind:'Sun ray',style:'measure',hideEnd:true,title:'Sun ray',text:'From the sun, through the top of the post, down to the shadow line. Stop there. That is the tip of the shadow.',missEnd:'Through the top of the post, stop on the shadow line.'},
  {type:'given',title:'A wall',text:'A flat wall faces you. Its top edge is horizontal. Find the shadows of its two ends.',lines:[{a:[WX0,0,WZ],b:[WX1,0,WZ],kind:'horizontal'},{a:[WX0,WH,WZ],b:[WX1,WH,WZ],kind:'horizontal'},{a:[WX0,0,WZ],b:[WX0,WH,WZ],kind:'vertical'},{a:[WX1,0,WZ],b:[WX1,WH,WZ],kind:'vertical'}]},
  {type:'line',a:SVP,b:past(WX0,WZ,WH),kind:'From the shadow VP',style:'guide',title:'Shadow line, left end',text:'From the shadow point through the foot of the left end, toward you.'},
  {type:'line',a:SUN,b:tipL,kind:'Sun ray',style:'measure',hideEnd:true,title:'Sun ray, left end',text:'From the sun through the top of the left end, down to its shadow line.',missEnd:'Through the top of the left end, stop on the shadow line.'},
  {type:'line',a:SVP,b:past(WX1,WZ,WH),kind:'From the shadow VP',style:'guide',title:'Shadow line, right end',text:'From the shadow point through the foot of the right end.'},
  {type:'line',a:SUN,b:tipR,kind:'Sun ray',style:'measure',hideEnd:true,title:'Sun ray, right end',text:'From the sun through the top of the right end, down to its shadow line.',missEnd:'Through the top of the right end, stop on the shadow line.'},
  {type:'line',a:tipL,b:tipR,kind:'horizontal',title:'Join the tips',text:'The top of the wall is horizontal, so its shadow edge is horizontal too. Join the two tips.'}
 ],
 build({THREE,scene,tex,rand,mat}){
  scene.fog=new THREE.Fog('#e8c39a',35,140);
  const hemi=new THREE.HemisphereLight('#ffe2c0','#7a6550',1.9);scene.add(hemi);
  const n=Math.hypot(...U),u=U.map(v=>v/n);
  const sun=new THREE.DirectionalLight('#ffd7a0',0);sun.position.set(u[0]*50,u[1]*50,-20+u[2]*50);sun.target.position.set(0,0,-20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:120});sun.shadow.bias=-.0004;scene.add(sun,sun.target);
  const disk=new THREE.Mesh(new THREE.CircleGeometry(4,40),new THREE.MeshBasicMaterial({color:'#fff4d6',fog:false}));disk.position.set(u[0]*180,1.6+u[1]*180,u[2]*180);disk.lookAt(0,1.6,0);scene.add(disk);
  const halo=new THREE.Mesh(new THREE.CircleGeometry(11,40),new THREE.MeshBasicMaterial({color:'#ffdca0',transparent:true,opacity:.35,fog:false}));halo.position.copy(disk.position).multiplyScalar(1.01);halo.lookAt(0,1.6,0);scene.add(halo);
  const sand=tex(256,256,(g)=>{g.fillStyle='#d9c3a0';g.fillRect(0,0,256,256);for(let i=0;i<2500;i++){const v=rand();g.fillStyle=`rgba(${170+v*60|0},${150+v*50|0},${110+v*40|0},.3)`;g.fillRect(rand()*256,rand()*256,2,2)}});sand.repeat.set(40,40);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({map:sand,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.z=-60;ground.receiveShadow=true;scene.add(ground);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(1.3,200),mat('#a8916c'));road.rotation.x=-Math.PI/2;road.position.set(0,.01,-100);road.receiveShadow=true;scene.add(road);
  const post=new THREE.Group();const pc=new THREE.Mesh(new THREE.CylinderGeometry(.08,.11,PH,12),mat('#2f2b2a'));pc.position.y=PH/2;pc.castShadow=true;const head=new THREE.Mesh(new THREE.BoxGeometry(.35,.3,.35),mat('#2f2b2a'));head.position.y=PH;head.castShadow=true;post.add(pc,head);post.position.set(PX,0,PZ);scene.add(post);
  const wall=new THREE.Mesh(new THREE.BoxGeometry(WX1-WX0,WH,.3),mat('#e9d2b0'));wall.position.set((WX0+WX1)/2,WH/2,WZ-.15);wall.castShadow=wall.receiveShadow=true;scene.add(wall);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(WX1-WX0+.2,.15,.45),mat('#b98f68'));cap.position.set((WX0+WX1)/2,WH+.07,WZ-.15);cap.castShadow=true;scene.add(cap);
  for(let i=0;i<10;i++){const x=(rand()<.5?-1:1)*(5+rand()*14),z=-14-rand()*40,s=.8+rand()*.8;const c=new THREE.Mesh(new THREE.ConeGeometry(.8*s,2.6*s,7),mat('cy',{color:'#5e6e3c',roughness:.9,flatShading:true}));c.position.set(x,1.3*s,z);c.castShadow=true;scene.add(c)}
  return{sun,hemi};
 },
 reveal:{duration:6.5,update(k,c){
  const cam=c.api.camera,a=Math.min(1,k/.35);c.sun.intensity=a*4;c.hemi.intensity=1.9-a*.9;
  const m=Math.min(1,Math.max(0,(k-.35)/.65)),s=m*m*(3-2*m);cam.clearViewOffset();cam.updateProjectionMatrix();cam.position.set(.4*s,1.6+3.6*s,-6*s);cam.lookAt(new THREE.Vector3(0,1.6,-100).lerp(new THREE.Vector3(0,-4,-20),s));cam.updateMatrixWorld(true)}}
});
