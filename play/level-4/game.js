import {start,THREE} from '../lessons/street-path.mjs?v=order1';
const X=2.4,H=5,Z=[-10,-17,-24,-31,-38],FRONT=-7;
const top=z=>[X,H,z],foot=z=>[X,0,z],mid=z=>[X,H/2,z],VP={vp:[0,0,-1]};
start({
 key:'ps-play-l4',voice:'./voice/',voiceV:1,practice:'l4',worksheet:'../../worksheets/play-level-4.pdf',kicker:'Level 4 · Equal steps in depth',title:'Telegraph Road',
 lead:'Poles stand at equal distances, but on paper the gaps shrink. Find each next pole with one diagonal — no guessing.',
 learn:['Middle line','Measuring diagonal','Equal spacing'],
 resultTitle:'Every step, measured.',resultText:'You placed poles 3 and 4 with the diagonal method. It works for fences, columns, windows and trees too.',
 prev:{href:'../level-3/',label:'Level 3'},next:{href:'../level-5/',label:'Level 5'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,seed:41,
 fit:[top(FRONT),foot(FRONT),top(Z[0]),foot(Z[0]),[-1.8,0,-8]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'Both road edges run back to one point on the horizon. Tap it.',hintSegs:[[[-1.7,0,-6],[-1.7,0,-30]],[[1.7,0,-6],[1.7,0,-30]]]},
  {type:'given',paper:true,title:'Two poles to start',text:'Pole 1 and pole 2 are drawn for you. Now find where pole 3 and pole 4 stand, without guessing.',lines:[{a:foot(Z[0]),b:top(Z[0]),kind:'vertical'},{a:foot(Z[1]),b:top(Z[1]),kind:'vertical'}]},
  {type:'line',a:VP,b:top(FRONT),kind:'vp',title:'Top line',text:'Put your ruler on the VP and draw through the top of pole 1.'},
  {type:'line',a:VP,b:foot(FRONT),kind:'vp',title:'Ground line',text:'From the VP again, through the foot of pole 1. Every pole stands on this line.'},
  {type:'tap',at:mid(Z[0]),title:'Halve pole 1',text:'Tap the exact middle of pole 1. Halving is how we measure.',measure:[{a:top(Z[0]),b:mid(Z[0]),label:'½'},{a:mid(Z[0]),b:foot(Z[0]),label:'½'}],missText:'Halfway between the top and the foot of pole 1.'},
  {type:'line',a:VP,b:mid(FRONT),kind:'vp',title:'Middle line',text:'From the VP through the middle of pole 1. It cuts every pole exactly in half.'},
  {type:'line',a:top(Z[0]),b:foot(Z[2]),kind:'slanted',hideEnd:true,through:[mid(Z[1])],title:'Measuring diagonal',text:'From the top of pole 1, through the middle of pole 2, down to the ground line. Stop there.',missEnd:'Go through the middle of pole 2 and stop on the ground line.'},
  {type:'line',a:foot(Z[2]),b:top(Z[2]),kind:'vertical',title:'Pole 3',text:'Pole 3 stands where the diagonal meets the ground line. Draw it straight up to the top line.'},
  {type:'line',a:top(Z[1]),b:foot(Z[3]),kind:'slanted',hideEnd:true,through:[mid(Z[2])],title:'Diagonal again',text:'Top of pole 2, through the middle of pole 3, down to the ground line.',missEnd:'Go through the middle of pole 3 and stop on the ground line.'},
  {type:'line',a:foot(Z[3]),b:top(Z[3]),kind:'vertical',title:'Pole 4',text:'Straight up to the top line. Same distance as the others, measured, not guessed.'}
 ],
 build({THREE,scene,tex,rand,mat}){
  scene.fog=new THREE.Fog('#e8d6b8',40,150);
  scene.add(new THREE.HemisphereLight('#cfe1ff','#8a7350',1.5));
  const sun=new THREE.DirectionalLight('#ffe0b5',3);sun.position.set(-18,22,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:80});sun.target.position.set(0,0,-18);scene.add(sun,sun.target);
  const field=tex(256,256,(g)=>{g.fillStyle='#b6a46a';g.fillRect(0,0,256,256);for(let i=0;i<2600;i++){const v=rand();g.fillStyle=`rgba(${120+v*70|0},${110+v*60|0},${60+v*30|0},.35)`;g.fillRect(rand()*256,rand()*256,1+rand()*2,3+rand()*5)}});field.repeat.set(40,40);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({map:field,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const asph=tex(128,512,(g)=>{g.fillStyle='#575a5f';g.fillRect(0,0,128,512);for(let i=0;i<3000;i++){g.fillStyle=`rgba(${rand()<.5?30:120},${rand()<.5?30:120},${rand()<.5?34:124},.18)`;g.fillRect(rand()*128,rand()*512,1,1)}g.fillStyle='#ece5d2';g.fillRect(4,0,5,512);g.fillRect(119,0,5,512);g.fillRect(61,0,6,250)});asph.repeat.set(1,30);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(3.6,300),new THREE.MeshStandardMaterial({map:asph,roughness:.95}));road.rotation.x=-Math.PI/2;road.position.set(0,.01,-150);road.receiveShadow=true;scene.add(road);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.2,300),mat('#9c8c66'));sh.rotation.x=-Math.PI/2;sh.position.set(2.4,.005,-150);scene.add(sh);
  // hills
  for(let i=0;i<9;i++){const r=20+rand()*25,h=new THREE.Mesh(new THREE.SphereGeometry(r,24,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(.2+rand()*.05,.25,.42+rand()*.1),roughness:1}));h.scale.y=.22+rand()*.15;h.position.set((rand()-.5)*260,-1,-130-rand()*60);scene.add(h)}
  // trees on the left
  const leaf=new THREE.IcosahedronGeometry(1,1),trunk=new THREE.CylinderGeometry(.12,.16,1,6);
  for(let i=0;i<26;i++){const z=-6-i*4.5-rand()*2,x=-4.5-rand()*6,s=.8+rand()*.7;const t=new THREE.Mesh(trunk,mat('#5d4632'));t.scale.set(s,2*s,s);t.position.set(x,s,z);t.castShadow=true;scene.add(t);for(let k=0;k<3;k++){const l=new THREE.Mesh(leaf,mat('leaf'+(k%2),{color:k%2?'#5f7a3a':'#6f8a42',roughness:.9,flatShading:true}));l.scale.setScalar(s*(1.1-k*.2));l.position.set(x+(rand()-.5)*.6,s*(2.4+k*.8),z+(rand()-.5)*.6);l.castShadow=true;scene.add(l)}}
  // poles
  const wood=new THREE.MeshStandardMaterial({color:'#4a3626',roughness:.9});
  const poles=Z.map((z,i)=>{const p=new THREE.Group();const c=new THREE.Mesh(new THREE.CylinderGeometry(.08,.11,H,10),wood);c.position.y=H/2;c.castShadow=true;p.add(c);const bar=new THREE.Mesh(new THREE.BoxGeometry(1.4,.1,.1),wood);bar.position.y=H-.35;p.add(bar);for(const dx of[-.55,.55]){const ins=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.16,8),mat('#e9e2d0'));ins.position.set(dx,H-.22,0);p.add(ins)}p.position.set(X,0,z);if(i>=2)p.scale.y=0.0001;scene.add(p);return p});
  const wires=[];for(const dx of[-.55,.55]){const pts=[];for(let i=0;i<Z.length-1;i++)for(let k=0;k<=12;k++){const t=k/12,z=Z[i]+(Z[i+1]-Z[i])*t;pts.push(new THREE.Vector3(X+dx,H-.15-Math.sin(t*Math.PI)*.35,z))}const w=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,.012,4),new THREE.MeshBasicMaterial({color:'#2b2a2a',transparent:true,opacity:0}));scene.add(w);wires.push(w)}
  return{poles,wires};
 },
 reveal:{duration:6.5,update(k,c){
  const cam=c.api.camera;c.poles.forEach((p,i)=>{if(i<2)return;const a=Math.min(1,Math.max(0,(k-.05-(i-2)*.12)/.25)),e=1-Math.pow(1-a,3);p.scale.y=Math.max(.0001,e)});
  const w=Math.min(1,Math.max(0,(k-.45)/.2));c.wires.forEach(x=>x.material.opacity=w);
  const m=Math.min(1,Math.max(0,(k-.35)/.65)),s=m*m*(3-2*m);cam.position.set(0,1.6+Math.sin(s*12)*.015,-s*14);cam.lookAt(0,1.5,-120);cam.updateMatrixWorld(true)}}
});
