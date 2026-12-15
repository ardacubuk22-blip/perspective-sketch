import {runLesson,THREE} from '../lessons/kit.mjs';
const X=-2.2,H=5,F=-9,B=-25,C=-17,Q1=-13,Q2=-21;
const top=z=>[X,H,z],foot=z=>[X,0,z],mid=z=>[X,H/2,z],VP={vp:[0,0,-1]};
runLesson({
 key:'ps-play-l6',voice:'./voice/',voiceV:1,practice:'l6',worksheet:'../../worksheets/play-level-6.pdf',kicker:'Level 6 · The true middle',title:'Lantern Street',
 lead:'A wall running away from you looks shorter at the back. Its real middle is not the middle on screen. Two diagonals find it, every time.',
 learn:['Diagonal X','True middle','Halving in depth'],
 resultTitle:'Four shops, four equal bays.',resultText:'The X of the diagonals found the true middle, and halving again gave you quarters. Use it for windows, doors and arches on any receding wall.',
 prev:{href:'../level-5/',label:'Level 5'},next:{href:'../level-7/',label:'Level 7'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,seed:73,exposure:1.0,
 fit:[top(F),foot(F),[2.6,0,-9]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The street edges and the tops of the houses all meet at one point. Tap it.',hintSegs:[[[-1.9,0,-5],[-1.9,0,-30]],[[2.4,0,-5],[2.4,0,-30]]]},
  {type:'given',paper:true,title:'The front edge',text:'This vertical is the near end of the left wall. It is drawn for you.',lines:[{a:foot(F),b:top(F),kind:'vertical'}]},
  {type:'line',a:VP,b:top(F),kind:'vp',title:'Top edge',text:'From the VP to the top of the front edge.'},
  {type:'line',a:VP,b:foot(F),kind:'vp',title:'Bottom edge',text:'From the VP to the foot of the front edge.'},
  {type:'given',title:'Where the wall ends',text:'The far end of the wall is another vertical. Now the whole wall is a rectangle seen in depth.',lines:[{a:foot(B),b:top(B),kind:'vertical'}]},
  {type:'line',a:top(F),b:foot(B),kind:'slanted',title:'Diagonal one',text:'Corner to corner: from the top of the front edge to the foot of the far edge.'},
  {type:'line',a:foot(F),b:top(B),kind:'slanted',title:'Diagonal two',text:'From the foot of the front edge to the top of the far edge.'},
  {type:'tap',at:mid(C),title:'The true middle',text:'Tap where the two diagonals cross. That is the real middle of the wall.',missText:'Exactly where the two diagonals cross.'},
  {type:'line',a:foot(C),b:top(C),kind:'vertical',title:'Middle vertical',text:'A vertical through the crossing. Look: it is much closer to the back than the middle of the screen.'},
  {type:'line',a:VP,b:mid(F),kind:'vp',title:'Middle line',text:'From the VP through the crossing to the front edge. It halves the wall’s height.'},
  {type:'line',a:top(F),b:foot(C),kind:'slanted',title:'Halve the front half',text:'A diagonal of the front half: top of the front edge to the foot of your middle vertical.'},
  {type:'tap',at:mid(Q1),title:'Quarter point',text:'Tap where this diagonal crosses the middle line.',missText:'Where the new diagonal crosses the middle line.'},
  {type:'line',a:foot(Q1),b:top(Q1),kind:'vertical',title:'First quarter',text:'A vertical through it. The front half is now split into two equal bays.'},
  {type:'given',title:'Same trick at the back',text:'The back half is split the same way: one diagonal, one crossing, one vertical. Four equal bays.',lines:[{a:top(C),b:foot(B),kind:'slanted'},{a:foot(Q2),b:top(Q2),kind:'vertical'}]}
 ],
 build({THREE,scene,tex,rand,mat}){
  scene.fog=new THREE.Fog('#59506a',28,95);
  scene.add(new THREE.HemisphereLight('#8ea2d6','#3b302c',1.15));
  const moon=new THREE.DirectionalLight('#ffd6ad',1.4);moon.position.set(10,14,-40);scene.add(moon);
  const cob=tex(256,256,(g)=>{g.fillStyle='#4d4846';g.fillRect(0,0,256,256);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=60+rand()*40;g.fillStyle=`rgb(${v+18|0},${v+12|0},${v+8|0})`;g.beginPath();g.ellipse(x*16+8+(y%2)*8,y*16+8,7,6.5,0,0,7);g.fill()}});cob.repeat.set(2,30);
  const street=new THREE.Mesh(new THREE.PlaneGeometry(4.3,240),new THREE.MeshStandardMaterial({map:cob,roughness:.9}));street.rotation.x=-Math.PI/2;street.position.set(.25,0,-120);street.receiveShadow=true;scene.add(street);
  const walk=new THREE.Mesh(new THREE.PlaneGeometry(80,240),mat('#6b625c'));walk.rotation.x=-Math.PI/2;walk.position.set(0,-.01,-120);scene.add(walk);
  const plaster=tex(256,256,(g)=>{g.fillStyle='#c9b49a';g.fillRect(0,0,256,256);for(let i=0;i<1800;i++){g.fillStyle=`rgba(${rand()<.5?240:110},${rand()<.5?220:90},${rand()<.5?190:80},.08)`;g.fillRect(rand()*256,rand()*256,3,3)}});plaster.repeat.set(4,1);
  // left wall (the lesson wall)
  const len=F-B,wall=new THREE.Mesh(new THREE.BoxGeometry(6,H,len),new THREE.MeshStandardMaterial({map:plaster,color:'#d9c4a6',roughness:.95}));wall.position.set(X-3,H/2,(F+B)/2);wall.receiveShadow=true;scene.add(wall);
  const cornice=new THREE.Mesh(new THREE.BoxGeometry(6.4,.35,len+.4),mat('#8f7a64'));cornice.position.set(X-3.1,H+.17,(F+B)/2);scene.add(cornice);
  for(let z=B-8;z>-120;z-=7+rand()*4){const h=4+rand()*3,w=new THREE.Mesh(new THREE.BoxGeometry(6,h,6.5),mat('lb'+(z|0)%3,{color:['#a58f7e','#8e7b72','#b49b84'][Math.abs(z|0)%3],roughness:.95}));w.position.set(X-3,h/2,z);scene.add(w)}
  // right side houses with lit windows
  const winLit=new THREE.MeshStandardMaterial({color:'#ffcf8a',emissive:'#ffb15a',emissiveIntensity:1.1});
  for(let z=-5,i=0;z>-130;z-=6.5,i++){const h=5+rand()*4,hc=['#7d6f8a','#8a6f63','#6f7c8a','#93806b'][i%4];const b=new THREE.Mesh(new THREE.BoxGeometry(6,h,6.3),mat('r'+i%4,{color:hc,roughness:.95}));b.position.set(5.6,h/2,z-3.15);scene.add(b);
   for(let fl=0;fl<2;fl++)for(let k=0;k<2;k++){if(rand()<.35)continue;const w=new THREE.Mesh(new THREE.PlaneGeometry(1,1.3),winLit);w.rotation.y=-Math.PI/2;w.position.set(2.59,1.6+fl*2.3,z-1.6-k*3);scene.add(w)}}
  // revealed: shopfronts per bay, lanterns at the dividers
  const bays=[[F,Q1],[Q1,C],[C,Q2],[Q2,B]],awn=['#b8473a','#2f6b62','#c9963a','#4b5f99'],shops=[],lanterns=[];
  bays.forEach(([z0,z1],i)=>{const g=new THREE.Group(),w=z0-z1,zc=(z0+z1)/2;
   const glow=new THREE.Mesh(new THREE.PlaneGeometry(w*.55,1.7),new THREE.MeshStandardMaterial({color:'#ffd9a0',emissive:'#ffad55',emissiveIntensity:1.4}));glow.rotation.y=Math.PI/2;glow.position.set(X+.02,1.25,zc+w*.14);g.add(glow);
   const door=new THREE.Mesh(new THREE.PlaneGeometry(w*.2,2.1),mat('#3b2a22'));door.rotation.y=Math.PI/2;door.position.set(X+.02,1.05,zc-w*.3);g.add(door);
   const a=new THREE.Mesh(new THREE.BoxGeometry(1.1,.08,w*.9),mat('awn'+i,{color:awn[i],roughness:.8}));a.position.set(X+.5,2.55,zc);a.rotation.z=-.28;a.castShadow=true;g.add(a);
   const sign=new THREE.Mesh(new THREE.BoxGeometry(.06,.45,w*.6),mat('#2a2321'));sign.position.set(X+.04,3.2,zc);g.add(sign);
   g.userData.zc=zc;g.scale.setScalar(.0001);g.position.set(0,0,0);scene.add(g);shops.push(g)});
  [F,Q1,C,Q2,B].forEach(z=>{const l=new THREE.Group();const arm=new THREE.Mesh(new THREE.BoxGeometry(.6,.05,.05),mat('#222'));arm.position.set(X+.3,3.9,z);const lamp=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),new THREE.MeshStandardMaterial({color:'#ffe2a8',emissive:'#ffb14d',emissiveIntensity:0}));lamp.position.set(X+.6,3.7,z);const pl=new THREE.PointLight('#ffb560',0,9,1.8);pl.position.copy(lamp.position);l.add(arm,lamp,pl);scene.add(l);lanterns.push({lamp,pl})});
  return{shops,lanterns};
 },
 reveal:{duration:7,update(k,c){
  const cam=c.api.camera;
  c.lanterns.forEach((l,i)=>{const t=Math.min(1,Math.max(0,(k-.05-i*.06)/.15));l.lamp.material.emissiveIntensity=t*2.2;l.pl.intensity=t*9});
  c.shops.forEach((s,i)=>{const t=Math.min(1,Math.max(0,(k-.25-i*.08)/.22)),e=1-Math.pow(1-t,3);const v=Math.max(.0001,e);s.scale.set(1,v,1);s.position.set(0,0,0)});
  const m=Math.min(1,Math.max(0,(k-.3)/.7)),sm=m*m*(3-2*m);cam.position.set(.3*sm,1.6,-7*sm);cam.lookAt(new THREE.Vector3(0,1.6,-100).lerp(new THREE.Vector3(-40,1.4,-60),sm*.28));cam.updateMatrixWorld(true)}}
});
