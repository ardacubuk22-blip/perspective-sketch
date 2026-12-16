import {runLesson,THREE} from '../lessons/kit.mjs';
import {lights,ground,strip,tree,box,windowPane,pop,dolly} from '../lessons/scene.mjs';
const X=-2.4,F=-8,B=-20,EYE=1.6,HH=2*EYE,C=(F+B)/2,VP={vp:[0,0,-1]},PF=[X+.7,0,F+.3];
const top=z=>[X,HH,z],foot=z=>[X,0,z];
runLesson({
 key:'ps-play-l20',practice:'l20',worksheet:'../../worksheets/play-level-20.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 20 · Final level',title:'Your Street',
 lead:'The last level puts it all together: find the VP, measure a house with a person, draw it in depth, split it with the X, and light up your street.',
 learn:['Measure with a person','Building in depth','True middle'],
 resultTitle:'You finished the path.',resultText:'Vanishing point, true sizes in front, measuring instead of guessing. You can now draw any street. Open the Studio and draw your own.',
 prev:{href:'../level-19/',label:'Level 19'},
 cam:{pos:[0,EYE,0],look:[0,EYE,-100]},horizon:true,seed:353,exposure:1.05,
 fit:[top(F),foot(F),PF,[PF[0],EYE,PF[2]]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'Your last street. The kerbs meet at one point on the horizon. Tap it.',hintSegs:[[[-2,0,-4],[-2,0,-30]],[[2,0,-4],[2,0,-30]]]},
  {type:'given',paper:true,title:'A person for scale',text:'A person stands at the corner of the house. Their head is on the horizon, like yours.',lines:[{a:PF,b:[PF[0],EYE,PF[2]],kind:'vertical'}],measure:[{a:PF,b:[PF[0],EYE,PF[2]],label:'1 person'}]},
  {type:'line',a:foot(F),b:top(F),kind:'vertical',hideEnd:true,title:'Two people tall',text:'The house corner is exactly two people tall. Draw it straight up and stop at twice the person.',measure:[{a:foot(F),b:[X,EYE,F],label:'1'},{a:[X,EYE,F],b:top(F),label:'2'}],missEnd:'Twice the person: once up to the horizon, and the same again.'},
  {type:'line',a:VP,b:top(F),kind:'vp',title:'Roof line',text:'From the VP to the top of the corner.'},
  {type:'line',a:VP,b:foot(F),kind:'vp',title:'Ground line',text:'From the VP to the foot of the corner.'},
  {type:'given',title:'The far end',text:'The house ends at this vertical.',lines:[{a:foot(B),b:top(B),kind:'vertical'}]},
  {type:'line',a:top(F),b:foot(B),kind:'slanted',title:'Diagonal one',text:'Corner to corner across the wall.'},
  {type:'line',a:foot(F),b:top(B),kind:'slanted',title:'Diagonal two',text:'The other corner to corner.'},
  {type:'tap',at:[X,HH/2,C],title:'The true middle',text:'Tap where the diagonals cross.',missText:'Where the two diagonals cross.'},
  {type:'line',a:foot(C),b:top(C),kind:'vertical',title:'Two houses',text:'A vertical through the crossing. Now there are two equal houses side by side.'},
  {type:'given',title:'Doors and windows',text:'Each house gets a door and a window, sized from the person. Then the lights come on.',lines:[...[F,C].map(z0=>{const z=z0-(z0-(z0===F?C:B))*.3;return[{a:[X,0,z],b:[X,2,z],kind:'vertical'},{a:[X,0,z-1.1],b:[X,2,z-1.1],kind:'vertical'},{a:[X,2,z],b:[X,2,z-1.1],kind:'vp',style:'ink'}]}).flat()]}
 ],
 build(api){
  const {scene,mat,rand}=api;scene.fog=new THREE.Fog('#c99a7c',30,120);const L=lights(api,{sky:'#ffd2a8',ground:'#4a3a33',hemi:1.2,sun:2.2,color:'#ffb27a',sunPos:[14,6,-6],target:[-2,0,-14],size:24});
  ground(api,{base:'#7d7066',cells:8,repeat:60});strip(api,{w:4,color:'#5e5752'});
  const hs=[];const cols=['#d8b08c','#c99b7a'];[[F,C],[C,B]].forEach(([z0,z1],i)=>{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(6,HH,z0-z1),mat('h20'+i,{color:cols[i],roughness:.95}));b.position.set(X-3,HH/2,(z0+z1)/2);g.add(b);
   const r=new THREE.Mesh(new THREE.BoxGeometry(6.4,.3,z0-z1+.2),mat('#7a3d2c'));r.position.set(X-3.1,HH+.15,(z0+z1)/2);g.add(r);
   const z=z0-(z0-z1)*.3;const d=new THREE.Mesh(new THREE.PlaneGeometry(1.1,2),mat('#3b2a22'));d.rotation.y=Math.PI/2;d.position.set(X+.01,1,z-.55);g.add(d);
   const w=new THREE.Mesh(new THREE.PlaneGeometry(1.4,.9),new THREE.MeshStandardMaterial({color:'#ffd9a0',emissive:'#ffad55',emissiveIntensity:0}));w.rotation.y=Math.PI/2;w.position.set(X+.01,1.5,z-(z0-z1)*.4-.8);g.add(w);g.userData.w=w;
   g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});g.scale.y=.0001;g.visible=false;scene.add(g);hs.push(g)});
  for(let z=B-1;z>-90;z-=8)box(api,{x0:X-6,x1:X,y1:3+rand()*3,z0:z,z1:z-7.4,color:['#caa284','#b98f74','#d6b394'][(-z|0)%3]});
  for(let z=-6;z>-90;z-=7.5)box(api,{x0:2.4,x1:8,y1:3+rand()*3.5,z0:z,z1:z-7,color:['#b88f78','#c9a084','#a88068'][(-z|0)%3]});
  const lamps=[];for(let i=0;i<6;i++){const z=-6-i*6,p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,3,8),mat('#2b2725'));p.position.set(1.9,1.5,z);scene.add(p);const b=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),new THREE.MeshStandardMaterial({color:'#ffe0a8',emissive:'#ffb257',emissiveIntensity:0}));b.position.set(1.9,3.05,z);scene.add(b);const l=new THREE.PointLight('#ffb766',0,8,1.6);l.position.copy(b.position);scene.add(l);lamps.push({b,l})}
  const ppl=[];for(let i=0;i<6;i++){const g=new THREE.Group(),h=EYE*(.95+rand()*.08);const body=new THREE.Mesh(new THREE.CapsuleGeometry(.2,h*.42,4,10),mat('pp'+i%4,{color:['#3f6f8f','#8a5a7a','#6a8a50','#c65a43'][i%4]}));body.position.y=h*.55;const hd=new THREE.Mesh(new THREE.SphereGeometry(.17,12,10),mat('#e2b48f'));hd.position.y=h-.17;const lg=new THREE.Mesh(new THREE.CapsuleGeometry(.15,h*.3,4,8),mat('#33363f'));lg.position.y=h*.22;g.add(body,hd,lg);g.position.set((rand()-.5)*3,0,-7-rand()*16);g.scale.setScalar(.0001);scene.add(g);ppl.push(g)}
  return{hs,lamps,ppl,L};
 },
 reveal:{duration:8,update(k,c){c.hs.forEach((h,i)=>{h.visible=k>.03;const t=Math.min(1,Math.max(0,(k-.04-i*.08)/.25));h.scale.y=Math.max(.0001,1-Math.pow(1-t,3));h.userData.w.material.emissiveIntensity=Math.min(1,Math.max(0,(k-.4)/.2))*1.3});
  c.lamps.forEach((l,i)=>{const t=Math.min(1,Math.max(0,(k-.35-i*.05)/.12));l.b.material.emissiveIntensity=t*2;l.l.intensity=t*7});c.ppl.forEach((p,i)=>pop(p,k,.3+i*.04));
  c.L.sun.intensity=2.2-Math.min(1,k/.6)*1.2;dolly(c.api.camera,k,{to:[.8,1.7,-5],look1:[-30,1.6,-50],start:.35})}}
});
