import {start,THREE} from '../lessons/street-path.mjs?v=corner2';
const X=-2.2,H=3,F=-9,B=-17,C=-13,AP=4.5;
const top=z=>[X,H,z],foot=z=>[X,0,z],VP={vp:[0,0,-1]},apex=[X,AP,C],roofDir=[0,AP-H,C-F];
start({
 key:'ps-play-l8',voice:'./voice/',voiceV:1,practice:'l8',worksheet:'../../worksheets/play-level-8.pdf',kicker:'Level 8 · Roofs in perspective',title:'Gable Lane',
 lead:'A roof slope that runs away from you has its own vanishing point, straight above the first one. Build a gable roof and find it.',
 learn:['True middle','Carry the roof height','Roof VP above the VP'],
 resultTitle:'Your roof, on its own point.',resultText:'Rising slopes meet straight above the vanishing point, falling slopes straight below it. Stairs, ramps and roofs all follow this rule.',
 prev:{href:'../level-7/',label:'Level 7'},next:{href:'../level-9/',label:'Level 9'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,seed:113,
 fit:[top(F),foot(F),[X,AP,F],apex],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The street edges and the bottoms of the houses meet at one point. Tap it.',hintSegs:[[[-1.9,0,-5],[-1.9,0,-30]],[[2.4,0,-5],[2.4,0,-30]]]},
  {type:'given',paper:true,title:'Front edge of the house',text:'This vertical is the near corner of the house. It is drawn for you.',lines:[{a:foot(F),b:top(F),kind:'vertical'}]},
  {type:'line',a:VP,b:top(F),kind:'vp',title:'Top of the wall',text:'From the VP to the top of the front edge.'},
  {type:'line',a:VP,b:foot(F),kind:'vp',title:'Bottom of the wall',text:'From the VP to the foot of the front edge.'},
  {type:'given',title:'Back edge',text:'The far corner of the house is another vertical.',lines:[{a:foot(B),b:top(B),kind:'vertical'}]},
  {type:'line',a:top(F),b:foot(B),kind:'slanted',title:'Diagonal one',text:'Corner to corner, to find the true middle of the wall.'},
  {type:'line',a:foot(F),b:top(B),kind:'slanted',title:'Diagonal two',text:'The other corner to corner.'},
  {type:'tap',at:[X,H/2,C],title:'True middle',text:'Tap where the diagonals cross. The ridge of the roof sits above this point.',missText:'Exactly where the two diagonals cross.'},
  {type:'line',a:foot(C),b:top(C),kind:'vertical',title:'Middle vertical',text:'A vertical through the crossing, up to the top of the wall.'},
  {type:'given',title:'Measure the roof',text:'Measure on the front edge, where sizes are true: the roof is half as tall as the wall.',lines:[{a:top(F),b:[X,AP,F],kind:'vertical'}],measure:[{a:foot(F),b:top(F),label:'wall'},{a:top(F),b:[X,AP,F],label:'½ wall'}]},
  {type:'line',a:VP,b:[X,AP,F],kind:'vp',title:'Carry the roof height',text:'From the VP to the top of your measure. The height travels back along this line.'},
  {type:'line',a:top(C),b:apex,kind:'vertical',title:'Top of the roof',text:'Extend the middle vertical up to that line. Where they meet is the top of the roof.'},
  {type:'line',a:top(F),b:apex,kind:'To the roof VP',title:'Front slope',text:'From the top of the front edge to the top of the roof.'},
  {type:'vp',dir:roofDir,label:'Roof VP',title:'The roof’s own point',text:'Imagine the front slope going on and on. It meets a point straight above the VP. Tap it.',hintSegs:[[top(F),apex]],missText:'Follow the front slope upward. It crosses the vertical line through the VP.'},
  {type:'line',a:apex,b:top(B),kind:'To the low roof VP',title:'Back slope',text:'From the top of the roof down to the back corner. This slope falls, so its point is straight below the VP.'}
 ],
 build({THREE,scene,tex,rand,mat}){
  scene.fog=new THREE.Fog('#d9cbbf',30,110);
  scene.add(new THREE.HemisphereLight('#dfe8ff','#7d6e5c',1.35));
  const sun=new THREE.DirectionalLight('#ffe2bf',3);sun.position.set(14,18,-4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:90});sun.target.position.set(-3,0,-18);scene.add(sun,sun.target);
  const cob=tex(256,256,(g)=>{g.fillStyle='#8c8174';g.fillRect(0,0,256,256);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=rand()*30;g.fillStyle=`rgb(${150+v|0},${140+v|0},${126+v|0})`;g.beginPath();g.ellipse(x*16+8+(y%2)*8,y*16+8,7,6.5,0,0,7);g.fill()}});cob.repeat.set(3,40);
  const street=new THREE.Mesh(new THREE.PlaneGeometry(4.3,240),new THREE.MeshStandardMaterial({map:cob,roughness:.9}));street.rotation.x=-Math.PI/2;street.position.set(.25,0,-120);street.receiveShadow=true;scene.add(street);
  const grass=new THREE.Mesh(new THREE.PlaneGeometry(200,240),mat('#9a9a72'));grass.rotation.x=-Math.PI/2;grass.position.set(0,-.01,-120);scene.add(grass);
  const tiles=tex(256,256,(g)=>{g.fillStyle='#8f3f2c';g.fillRect(0,0,256,256);for(let y=0;y<16;y++)for(let x=0;x<8;x++){const v=rand()*30;g.fillStyle=`rgb(${150+v|0},${70+v*.6|0},${50+v*.4|0})`;g.fillRect(x*32+(y%2)*16,y*16,30,14)}});tiles.repeat.set(.6,.6);
  const plaster=tex(256,256,(g)=>{g.fillStyle='#e8dcc8';g.fillRect(0,0,256,256);for(let i=0;i<1500;i++){g.fillStyle=`rgba(${rand()<.5?255:150},${rand()<.5?240:130},${rand()<.5?220:110},.08)`;g.fillRect(rand()*256,rand()*256,3,3)}});plaster.repeat.set(.25,.25);
  const wallM=c=>new THREE.MeshStandardMaterial({map:plaster,color:c,roughness:.95}),roofM=new THREE.MeshStandardMaterial({map:tiles,roughness:.85});
  function house(xFace,f,b,h,ap,color,withRoof=true){const g=new THREE.Group(),c=(f+b)/2,depth=6;
   const box=new THREE.Mesh(new THREE.BoxGeometry(depth,h,f-b),wallM(color));box.position.set(xFace-depth/2,h/2,c);box.castShadow=box.receiveShadow=true;g.add(box);
   const sh=new THREE.Shape();sh.moveTo(f+.25,h-.12);sh.lineTo(b-.25,h-.12);sh.lineTo(c,ap+.1);sh.closePath();
   const gable=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:depth+.4,bevelEnabled:false}),[wallM(color),roofM]);gable.rotation.y=-Math.PI/2;gable.position.set(xFace+.2,0,0);gable.castShadow=true;
   const roof=new THREE.Group();roof.add(gable);g.add(roof);if(!withRoof)roof.scale.y=.0001;
   const door=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.9),mat('#4a3426'));door.rotation.y=Math.PI/2;door.position.set(xFace+.01,.95,c+.8);g.add(door);
   for(const dz of[-1.6,2.4]){const w=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),mat('#6f8fa8'));w.rotation.y=Math.PI/2;w.position.set(xFace+.01,1.8,c+dz);g.add(w)}
   scene.add(g);return roof}
  const hero=house(X,F,B,H,AP,'#efe2cc',false);
  const cols=['#e3cfb2','#d9c0a8','#ece0c9','#cfb79c'];let z=B-1.2;for(let i=0;i<6;i++){const w=6+rand()*3,h=2.6+rand()*1;house(X,z,z-w,h,h+w*.3,cols[i%4]);z-=w+1}
  const leaf=new THREE.IcosahedronGeometry(1,1);for(let i=0;i<16;i++){const zz=-5-i*5.5,x=4.2+rand()*1.5,t=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,2,6),mat('#5d4632'));t.position.set(x,1,zz);t.castShadow=true;scene.add(t);const l=new THREE.Mesh(leaf,mat('lf8',{color:'#6b8746',roughness:.9,flatShading:true}));l.scale.set(1.4,1.6,1.4);l.position.set(x,2.8,zz);l.castShadow=true;scene.add(l)}
  return{hero};
 },
 reveal:{duration:6.5,update(k,c){
  const cam=c.api.camera,a=Math.min(1,Math.max(0,(k-.05)/.3)),e=a<1?1-Math.pow(1-a,3):1;c.hero.scale.y=Math.max(.0001,e);
  const m=Math.min(1,Math.max(0,(k-.3)/.7)),s=m*m*(3-2*m);cam.clearViewOffset();cam.updateProjectionMatrix();cam.position.set(.6*s,1.6+.6*s,-3*s);cam.lookAt(new THREE.Vector3(0,1.6,-100).lerp(new THREE.Vector3(-30,4,-40),s*.3));cam.updateMatrixWorld(true)}}
});
