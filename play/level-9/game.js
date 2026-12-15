import {runLesson,THREE} from '../lessons/kit.mjs';
const A=50*Math.PI/180,T=1/Math.tan(A),D=[Math.cos(A),-Math.sin(A),0];
const PX=-1,PZ=-12,PH=3,BX0=-2.4,BX1=-1,BH=1.4,BZ0=-7,BZ1=-8.6,VP={vp:[0,0,-1]};
const tipP=[PX+PH*T,0,PZ],tip1=[BX1+BH*T,0,BZ0],tip2=[BX1+BH*T,0,BZ1];
const S0=[-2.9,3.3,PZ],S1=[S0[0]+D[0]*1.3,S0[1]+D[1]*1.3,PZ];
runLesson({
 key:'ps-play-l9',voice:'./voice/',voiceV:1,practice:'l9',worksheet:'../../worksheets/play-level-9.pdf',kicker:'Level 9 · Shadows in the sun',title:'Sun Court',
 lead:'When the sun shines from the side, every shadow on the ground runs flat, and every sun ray has the same slant. Two lines find any shadow.',
 learn:['Flat shadow line','Parallel sun rays','Shadow edges to the VP'],
 resultTitle:'Light you can measure.',resultText:'Shadow line flat, sun ray at the same slant, and where they cross is the tip. The shadow of an edge that goes to the VP goes to the VP too.',
 prev:{href:'../level-8/',label:'Level 8'},next:{href:'../level-10/',label:'Level 10'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,seed:131,
 fit:[[PX,PH,PZ],tipP,[BX0,0,BZ0],[BX1,BH,BZ0],tip1,[2.1,0,PZ],S0],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The paving lines run back to one point on the horizon. Tap it.',hintSegs:[[[-.6,0,-4],[-.6,0,-14]],[[.6,0,-4],[.6,0,-14]]]},
  {type:'given',paper:true,title:'A pole and the sun',text:'The pole is drawn for you. The orange dashed line shows the slant of the sun’s rays, coming from the left.',lines:[{a:[PX,0,PZ],b:[PX,PH,PZ],kind:'vertical'},{a:S0,b:S1,kind:'Sun ray',style:'measure'}]},
  {type:'line',a:[PX,0,PZ],b:[2.1,0,PZ],kind:'horizontal',title:'Shadow line',text:'The sun is to the side, so the shadow runs flat on the ground. Draw a horizontal from the foot of the pole to the right.'},
  {type:'line',a:[PX,PH,PZ],b:tipP,kind:'Sun ray · same slant',style:'measure',hideEnd:true,title:'Sun ray',text:'From the top of the pole, with the same slant as the sample ray, down to the shadow line. Stop there: that is the shadow’s tip.',missEnd:'Keep the same slant as the sample ray and stop on the shadow line.'},
  {type:'given',title:'A box',text:'Now a box. Its front faces you, its other edges run to the VP.',lines:[
   {a:[BX0,0,BZ0],b:[BX1,0,BZ0],kind:'horizontal'},{a:[BX0,BH,BZ0],b:[BX1,BH,BZ0],kind:'horizontal'},{a:[BX0,0,BZ0],b:[BX0,BH,BZ0],kind:'vertical'},{a:[BX1,0,BZ0],b:[BX1,BH,BZ0],kind:'vertical'},
   {a:[BX1,0,BZ0],b:[BX1,0,BZ1],kind:'vp',style:'ink'},{a:[BX1,BH,BZ0],b:[BX1,BH,BZ1],kind:'vp',style:'ink'},{a:[BX0,BH,BZ0],b:[BX0,BH,BZ1],kind:'vp',style:'ink'},{a:[BX0,BH,BZ1],b:[BX1,BH,BZ1],kind:'horizontal'},{a:[BX1,0,BZ1],b:[BX1,BH,BZ1],kind:'vertical'}]},
  {type:'line',a:[BX1,0,BZ0],b:[.9,0,BZ0],kind:'horizontal',title:'Shadow line, front corner',text:'From the foot of the front-right edge, a horizontal to the right.'},
  {type:'line',a:[BX1,BH,BZ0],b:tip1,kind:'Sun ray · same slant',style:'measure',hideEnd:true,title:'Sun ray, front corner',text:'From the top of that edge, same slant, down to the shadow line.',missEnd:'Same slant as the sun ray, stop on the shadow line.'},
  {type:'line',a:[BX1,0,BZ1],b:[.9,0,BZ1],kind:'horizontal',title:'Shadow line, back corner',text:'From the foot of the back-right edge, another horizontal.'},
  {type:'line',a:[BX1,BH,BZ1],b:tip2,kind:'Sun ray · same slant',style:'measure',hideEnd:true,title:'Sun ray, back corner',text:'From the top of the back edge, same slant, down to its shadow line.',missEnd:'Same slant as the sun ray, stop on the shadow line.'},
  {type:'line',a:VP,b:tip1,kind:'vp',title:'Join the tips',text:'From the VP through the back tip to the front tip. The top edge goes to the VP, so its shadow does too.'}
 ],
 build({THREE,scene,tex,rand,mat}){
  const hemi=new THREE.HemisphereLight('#e6efff','#a39278',2.1);scene.add(hemi);
  const sun=new THREE.DirectionalLight('#fff0d6',0);sun.position.set(-D[0]*30,-D[1]*30,-10);sun.target.position.set(0,0,-10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:80});sun.shadow.bias=-.0004;scene.add(sun,sun.target);
  const pave=tex(256,256,(g)=>{g.fillStyle='#e6d8c0';g.fillRect(0,0,256,256);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=rand()*16;g.fillStyle=`rgb(${226+v|0},${212+v|0},${188+v|0})`;g.fillRect(x*64+2,y*64+2,60,60)}});pave.repeat.set(60,60);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.MeshStandardMaterial({map:pave,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.position.z=-40;ground.receiveShadow=true;scene.add(ground);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,PH,12),mat('#3b3a3f'));pole.position.set(PX,PH/2,PZ);pole.castShadow=true;scene.add(pole);
  const lampHead=new THREE.Mesh(new THREE.SphereGeometry(.16,16,12),mat('#f2ead8'));lampHead.position.set(PX,PH,PZ);lampHead.castShadow=true;scene.add(lampHead);
  const crate=tex(128,128,(g)=>{g.fillStyle='#b98a55';g.fillRect(0,0,128,128);g.strokeStyle='#8a6237';g.lineWidth=6;g.strokeRect(3,3,122,122);g.beginPath();g.moveTo(6,6);g.lineTo(122,122);g.stroke();for(let i=0;i<5;i++){g.fillStyle='rgba(90,60,30,.15)';g.fillRect(0,i*26,128,2)}},false);
  const box=new THREE.Mesh(new THREE.BoxGeometry(BX1-BX0,BH,BZ0-BZ1),new THREE.MeshStandardMaterial({map:crate,roughness:.85}));box.position.set((BX0+BX1)/2,BH/2,(BZ0+BZ1)/2);box.castShadow=box.receiveShadow=true;scene.add(box);
  for(let i=0;i<5;i++){const h=4+rand()*3,b=new THREE.Mesh(new THREE.BoxGeometry(6,h,4),mat('w'+i%3,{color:['#f0dcc0','#e7c9a8','#f5e6cf'][i%3],roughness:.95}));b.position.set(-14+i*7,h/2,-28);b.castShadow=b.receiveShadow=true;scene.add(b)}
  return{sun,hemi};
 },
 reveal:{duration:6,update(k,c){
  const cam=c.api.camera,a=Math.min(1,k/.35);c.sun.intensity=a*4.2;c.hemi.intensity=2.1-a*1.0;
  const m=Math.min(1,Math.max(0,(k-.35)/.65)),s=m*m*(3-2*m);cam.clearViewOffset();cam.updateProjectionMatrix();cam.position.set(-1.2*s,1.6+4.4*s,-1.5*s);cam.lookAt(new THREE.Vector3(0,1.6,-100).lerp(new THREE.Vector3(.2,-4.2,-9.5),s));cam.updateMatrixWorld(true)}}
});
