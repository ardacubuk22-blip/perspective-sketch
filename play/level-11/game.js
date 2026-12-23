import {start,THREE} from '../lessons/street-path.mjs?v=order1';
const X=-1.2,F=-5,R=.5,D=1,VP={vp:[0,0,-1]},NEAR=-4;
const lev=k=>[X,k*R,NEAR],nose=k=>[X,k*R,F-(k-1)*D];
start({
 key:'ps-play-l11',practice:'l11',worksheet:'../../worksheets/play-level-11.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 11 · Stairs in perspective',title:'Garden Stairs',
 lead:'Stairs look hard, but they are just equal heights and one slope line. Measure the steps on the front edge, carry them back, and let the slope find every step.',
 learn:['Equal heights on the front','Slope line','Steps without guessing'],
 resultTitle:'Every step in its place.',resultText:'Heights measured on the front, carried back to the VP, and one slope line to cut them. That builds any staircase, inside or outside.',
 prev:{href:'../level-10/',label:'Level 10'},next:{href:'../level-12/',label:'Level 12'},
 cam:{pos:[0,1,0],look:[0,1,-100]},horizon:true,seed:171,
 fit:[lev(0),lev(4),[X,4*R,F],nose(4),[X,0,F-4*D]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The garden path and the wall meet at one point on the horizon. Tap it.',hintSegs:[[[-1.1,0,-3],[-1.1,0,-14]],[[1.2,0,-3],[1.2,0,-14]]]},
  {type:'given',paper:true,title:'Measure the steps',text:'This vertical is the front edge of the stairs. On the front, sizes are true, so the four step heights are equal marks.',lines:[{a:[X,0,F],b:[X,4*R,F],kind:'vertical'},...[1,2,3,4].map(k=>({a:[X-.12,k*R,F],b:[X,k*R,F],kind:'horizontal'}))],measure:[0,1,2,3].map(k=>({a:[X,k*R,F],b:[X,(k+1)*R,F],label:'step'}))},
  {type:'line',a:VP,b:lev(0),kind:'vp',title:'Ground line',text:'From the VP through the foot of the front edge, toward you.'},
  {type:'line',a:VP,b:lev(1),kind:'vp',title:'Step 1 height',text:'From the VP through the first mark. Every point of step 1 sits on this line.'},
  {type:'line',a:VP,b:lev(2),kind:'vp',title:'Step 2 height',text:'From the VP through the second mark.'},
  {type:'line',a:VP,b:lev(3),kind:'vp',title:'Step 3 height',text:'From the VP through the third mark.'},
  {type:'line',a:VP,b:lev(4),kind:'vp',title:'Top height',text:'From the VP through the top mark. This is the level of the terrace.'},
  {type:'given',title:'The first step',text:'The first step is drawn for you: one riser up, one tread back. The corner of each step is called the nose.',lines:[{a:[X,R,F],b:[X,R,F-D],kind:'vp',style:'ink'},{a:[X,R,F-D],b:nose(2),kind:'vertical'}],dots:[nose(1),nose(2)]},
  {type:'line',a:nose(1),b:nose(4),kind:'Slope line',style:'measure',hideEnd:true,through:[nose(2)],title:'Slope line',text:'From the first nose through the second nose, up to the top line. Stop there. All the noses sit on this line.',missEnd:'Through the second nose, stop on the top line.'},
  {type:'line',a:[X,2*R,F-2*D],b:nose(3),kind:'vertical',title:'Step 3 riser',text:'Where the slope crosses the step 3 line is the next nose. Draw a vertical down from it to the step 2 line.'},
  {type:'line',a:[X,3*R,F-3*D],b:nose(4),kind:'vertical',title:'Top riser',text:'Where the slope meets the top line, draw the last vertical down to the step 3 line.'},
  {type:'vp',dir:[0,R,-D],label:'Slope VP',title:'The slope’s own point',text:'Like the roof in Level 8, the slope line runs to a point straight above the VP. Tap it.',hintSegs:[[nose(1),nose(4)]],missText:'Follow the slope line up. It meets the vertical line through the VP.'},
  {type:'given',title:'Ink the stairs',text:'Ink the zigzag: up, back, up, back. The tread lines lie on your height lines, and the risers are your verticals.',lines:[{a:nose(2),b:[X,2*R,F-2*D],kind:'vp',style:'ink'},{a:nose(3),b:[X,3*R,F-3*D],kind:'vp',style:'ink'},{a:nose(4),b:[X,4*R,F-4*D],kind:'vp',style:'ink'},{a:[X,0,F],b:[X,0,F-4*D],kind:'vp',style:'ink'}]}
 ],
 build({THREE,scene,tex,rand,mat}){
  scene.fog=new THREE.Fog('#dfe2cf',30,110);
  scene.add(new THREE.HemisphereLight('#e2ecff','#6f7350',1.4));
  const sun=new THREE.DirectionalLight('#ffe8c8',2.8);sun.position.set(12,16,2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:60});sun.target.position.set(-3,0,-10);scene.add(sun,sun.target);
  const grass=tex(256,256,(g)=>{g.fillStyle='#7f9055';g.fillRect(0,0,256,256);for(let i=0;i<3000;i++){const v=rand();g.fillStyle=`rgba(${80+v*60|0},${110+v*50|0},${50+v*30|0},.4)`;g.fillRect(rand()*256,rand()*256,1,3+rand()*4)}});grass.repeat.set(40,40);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({map:grass,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.z=-60;ground.receiveShadow=true;scene.add(ground);
  const path=new THREE.Mesh(new THREE.PlaneGeometry(2.7,60),mat('#c9b99c'));path.rotation.x=-Math.PI/2;path.position.set(0,.01,-30);path.receiveShadow=true;scene.add(path);
  const stoneT=tex(128,128,(g)=>{g.fillStyle='#c7bba8';g.fillRect(0,0,128,128);for(let i=0;i<500;i++){g.fillStyle=`rgba(${rand()<.5?230:120},${rand()<.5?220:110},${rand()<.5?200:100},.12)`;g.fillRect(rand()*128,rand()*128,3,3)}});
  const stone=new THREE.MeshStandardMaterial({map:stoneT,roughness:.9});
  // terrace wall behind the stairs (left), terrace top
  const terr=new THREE.Mesh(new THREE.BoxGeometry(8,4*R,30),stone);terr.position.set(X-4-2,2*R,F-4*D-12);terr.receiveShadow=true;terr.castShadow=true;scene.add(terr);
  const hedge=new THREE.Mesh(new THREE.BoxGeometry(.8,1.1,30),mat('#4f6a37',{color:'#4f6a37',roughness:1}));hedge.position.set(X-1.2,4*R+.55,F-4*D-12);hedge.castShadow=true;scene.add(hedge);
  // stairs (revealed): steps from the drawn profile, 2 m wide to the left of X
  const stairs=new THREE.Group();for(let k=1;k<=4;k++){const len=(4-k+1)*D+.01;const s=new THREE.Mesh(new THREE.BoxGeometry(2.4,R,len+(k===4?0:0)),stone);s.position.set(X-1.2,(k-.5)*R,F-(k-1)*D-len/2+0);s.castShadow=s.receiveShadow=true;stairs.add(s)}
  for(let k=1;k<=4;k++){const s=new THREE.Mesh(new THREE.BoxGeometry(2.4,R,(5-k)*D),stone);}
  stairs.scale.y=.0001;scene.add(stairs);
  const pots=[];for(let k=1;k<=4;k++){const p=new THREE.Group();const pot=new THREE.Mesh(new THREE.CylinderGeometry(.18,.13,.3,12),mat('#b8603f'));pot.position.y=.15;const pl=new THREE.Mesh(new THREE.IcosahedronGeometry(.25,1),mat('pl',{color:'#5f8a3c',roughness:.9,flatShading:true}));pl.position.y=.42;p.add(pot,pl);p.position.set(X-.25,k*R,F-(k-1)*D-D/2);p.scale.setScalar(.0001);scene.add(p);pots.push(p)}
  const leaf=new THREE.IcosahedronGeometry(1,1);for(let i=0;i<10;i++){const x=3+rand()*5,z=-6-i*4.5,t=new THREE.Mesh(new THREE.CylinderGeometry(.1,.14,1.8,6),mat('#5d4632'));t.position.set(x,.9,z);t.castShadow=true;scene.add(t);const l=new THREE.Mesh(leaf,mat('lf11',{color:'#6a8a40',roughness:.9,flatShading:true}));l.scale.set(1.3,1.5,1.3);l.position.set(x,2.5,z);l.castShadow=true;scene.add(l)}
  return{stairs,pots};
 },
 reveal:{duration:6.5,update(k,c){
  const cam=c.api.camera,a=Math.min(1,Math.max(0,(k-.05)/.3)),e=1-Math.pow(1-a,3);c.stairs.scale.y=Math.max(.0001,e);
  c.pots.forEach((p,i)=>{const t=Math.min(1,Math.max(0,(k-.35-i*.06)/.15));p.scale.setScalar(Math.max(.0001,t))});
  const m=Math.min(1,Math.max(0,(k-.3)/.7)),s=m*m*(3-2*m);cam.clearViewOffset();cam.updateProjectionMatrix();cam.position.set(1.6*s,1+1.4*s,-.5*s);cam.lookAt(new THREE.Vector3(0,1,-100).lerp(new THREE.Vector3(X-1.4,.4,F-2.2),s));cam.updateMatrixWorld(true)}}
});
