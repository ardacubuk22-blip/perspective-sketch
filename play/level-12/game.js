import {runLesson,THREE} from '../lessons/kit.mjs';
const VP={vp:[0,0,-1]};
const P1=[1.3,-8.5],H1=2,P2=[-1.5,-11],B2=.6,H2=1.7,BX0=.2,BX1=2.4,BZ0=-15,BZ1=-18,BH=1.5;
runLesson({
 key:'ps-play-l12',practice:'l12',worksheet:'../../worksheets/play-level-12.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 12 · Reflections',title:'Still Lake',
 lead:'Calm water is a mirror. A reflection hangs straight down from the water line, exactly as long as the thing above it. The secret is to measure from the water, not from the object.',
 learn:['Measure from the water line','Bank plus post','Reflected edges to the VP'],
 resultTitle:'A lake that holds the sky.',resultText:'Reflections drop straight down from the water line and keep their length. Edges that go to the VP still go to the VP in the water.',
 prev:{href:'../level-11/',label:'Level 11'},next:{href:'../level-13/',label:'Level 13'},
 cam:{pos:[0,1.2,0],look:[0,1.2,-100]},horizon:true,seed:191,
 fit:[[P1[0],H1,P1[1]],[P1[0],-H1,P1[1]],[P2[0],B2+H2,P2[1]],[P2[0],-(B2+H2),P2[1]],[BX1,BH,BZ0],[BX1,-BH,BZ0],[BX0,-BH,BZ0]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The boards of the jetty run back to one point on the horizon. Tap it.',hintSegs:[[[-.35,0.05,-3],[-.35,0.05,-8]],[[.35,0.05,-3],[.35,0.05,-8]]]},
  {type:'given',paper:true,title:'A post in the water',text:'This post stands in the water. Its foot is on the water line.',lines:[{a:[P1[0],0,P1[1]],b:[P1[0],H1,P1[1]],kind:'vertical'}],measure:[{a:[P1[0],0,P1[1]],b:[P1[0],H1,P1[1]],label:'post'}]},
  {type:'line',a:[P1[0],0,P1[1]],b:[P1[0],-H1,P1[1]],kind:'vertical',hideEnd:true,title:'Its reflection',text:'From the foot, straight down, exactly as long as the post. Stop when the lengths match.',measure:[{a:[P1[0],0,P1[1]],b:[P1[0],H1,P1[1]],label:'post'}],missEnd:'Straight down, the same length as the post. Use the bracket to compare.'},
  {type:'given',title:'A post on the bank',text:'This post stands on a bank, above the water. The bank edge goes down to the water line.',lines:[{a:[P2[0],0,P2[1]],b:[P2[0],B2,P2[1]],kind:'vertical'},{a:[P2[0],B2,P2[1]],b:[P2[0],B2+H2,P2[1]],kind:'vertical'}],measure:[{a:[P2[0],0,P2[1]],b:[P2[0],B2,P2[1]],label:'bank'},{a:[P2[0],B2,P2[1]],b:[P2[0],B2+H2,P2[1]],label:'post'}]},
  {type:'line',a:[P2[0],0,P2[1]],b:[P2[0],-(B2+H2),P2[1]],kind:'vertical',hideEnd:true,title:'Measure from the water',text:'Start at the water line, not at the foot of the post. The reflection is the bank plus the post.',measure:[{a:[P2[0],0,P2[1]],b:[P2[0],B2+H2,P2[1]],label:'bank + post'}],missEnd:'From the water line down: bank plus post. Compare with the bracket.'},
  {type:'given',title:'A boathouse',text:'A boathouse stands in the water. Its front faces you, its roof edge runs back to the VP.',lines:[{a:[BX0,0,BZ0],b:[BX1,0,BZ0],kind:'horizontal'},{a:[BX0,BH,BZ0],b:[BX1,BH,BZ0],kind:'horizontal'},{a:[BX0,0,BZ0],b:[BX0,BH,BZ0],kind:'vertical'},{a:[BX1,0,BZ0],b:[BX1,BH,BZ0],kind:'vertical'},{a:[BX1,BH,BZ0],b:[BX1,BH,BZ1],kind:'vp',style:'ink'},{a:[BX1,0,BZ0],b:[BX1,0,BZ1],kind:'vp',style:'ink'},{a:[BX1,0,BZ1],b:[BX1,BH,BZ1],kind:'vertical'}]},
  {type:'line',a:[BX0,0,BZ0],b:[BX0,-BH,BZ0],kind:'vertical',hideEnd:true,title:'Reflect the left edge',text:'From the water line straight down, as long as the wall is tall.',missEnd:'As long as the wall above it.'},
  {type:'line',a:[BX1,0,BZ0],b:[BX1,-BH,BZ0],kind:'vertical',hideEnd:true,title:'Reflect the right edge',text:'Same length, down from the right corner.',missEnd:'As long as the wall above it.'},
  {type:'line',a:[BX0,-BH,BZ0],b:[BX1,-BH,BZ0],kind:'horizontal',title:'Upside-down roof line',text:'Join the two ends. A horizontal edge stays horizontal in the water.'},
  {type:'line',a:VP,b:[BX1,-BH,BZ0],kind:'vp',title:'Reflected side edge',text:'From the VP to the bottom right corner of the reflection. Edges that go to the VP still go to the VP in the water.'}
 ],
 build({THREE,scene,tex,rand,mat}){
  scene.fog=new THREE.Fog('#d6dde3',35,140);
  scene.add(new THREE.HemisphereLight('#e5efff','#5d6f73',1.5));
  const sun=new THREE.DirectionalLight('#ffe7c4',2.6);sun.position.set(-10,14,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:70});sun.target.position.set(0,0,-12);scene.add(sun,sun.target);
  const world=new THREE.Group();scene.add(world);
  const wood=mat('#6b4a33'),boards=mat('#8a6a4c');
  const jetty=new THREE.Group();for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.9,.06,.32),boards);b.position.set(0,.08,-2.2-i*.38);jetty.add(b)}world.add(jetty);
  const p1=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,H1,10),wood);p1.position.set(P1[0],H1/2,P1[1]);world.add(p1);
  const bank=new THREE.Mesh(new THREE.BoxGeometry(14,B2,40),mat('#7d8a55'));bank.position.set(P2[0]-7,B2/2,P2[1]-18);world.add(bank);
  const bankFace=new THREE.Mesh(new THREE.BoxGeometry(.1,B2,40),mat('#8a7458'));bankFace.position.set(P2[0],B2/2,P2[1]-18);world.add(bankFace);
  const p2=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,H2,10),wood);p2.position.set(P2[0],B2+H2/2,P2[1]);world.add(p2);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.14,14,10),mat('#f3e7c8'));lamp.position.set(P2[0],B2+H2,P2[1]);world.add(lamp);
  const bh=new THREE.Mesh(new THREE.BoxGeometry(BX1-BX0,BH,BZ0-BZ1),mat('#b65a43'));bh.position.set((BX0+BX1)/2,BH/2,(BZ0+BZ1)/2);world.add(bh);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(BX1-BX0+.3,.14,BZ0-BZ1+.3),mat('#3e3a3a'));roof.position.set((BX0+BX1)/2,BH+.07,(BZ0+BZ1)/2);world.add(roof);
  const door=new THREE.Mesh(new THREE.PlaneGeometry(.8,1),mat('#2f2523'));door.position.set((BX0+BX1)/2,.5,BZ0+.01);world.add(door);
  const leaf=new THREE.IcosahedronGeometry(1,1);for(let i=0;i<9;i++){const x=P2[0]-2-rand()*6,z=-9-i*4,t=new THREE.Mesh(new THREE.CylinderGeometry(.1,.14,2,6),mat('#5d4632'));t.position.set(x,B2+1,z);world.add(t);const l=new THREE.Mesh(leaf,mat('lf12',{color:'#5e7f3c',roughness:.9,flatShading:true}));l.scale.set(1.3,1.6,1.3);l.position.set(x,B2+2.8,z);world.add(l)}
  for(let i=0;i<6;i++){const h=3+rand()*4,m=new THREE.Mesh(new THREE.ConeGeometry(14+rand()*8,h*3,6),mat('mt',{color:'#7d8fa6',roughness:1,flatShading:true}));m.position.set(-30+i*14,h*1.5-.2,-75-rand()*10);world.add(m)}
  world.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  // mirror copy below the water (hidden until the reveal)
  const mirror=world.clone(true);mirror.scale.y=-1;mirror.visible=false;mirror.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.side=THREE.DoubleSide;o.castShadow=false}});scene.add(mirror);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#4f7891',roughness:.25,metalness:.1,transparent:true,opacity:1}));water.rotation.x=-Math.PI/2;water.position.set(0,0,-60);water.receiveShadow=true;scene.add(water);
  return{mirror,water};
 },
 reveal:{duration:6.5,start(c){c.mirror.visible=true},update(k,c){
  c.mirror.visible=true;const a=Math.min(1,k/.4);c.water.material.opacity=1-a*.45;
  const cam=c.api.camera,m=Math.min(1,Math.max(0,(k-.35)/.65)),s=m*m*(3-2*m);cam.clearViewOffset();cam.updateProjectionMatrix();cam.position.set(.3*s,1.2+.5*s,-1.5*s);cam.lookAt(new THREE.Vector3(0,1.2,-100).lerp(new THREE.Vector3(0,-2.5,-14),s*.75));cam.updateMatrixWorld(true)}}
});
