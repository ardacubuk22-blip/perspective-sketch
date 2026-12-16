import {runLesson,THREE} from '../lessons/kit.mjs';
import {lights,ground,strip,tree,dolly} from '../lessons/scene.mjs';
const X=-2.2,Z0=-9,Z1=-13,S=2,R=2,TOP=4,ZC=(Z0+Z1)/2,VP={vp:[0,0,-1]};
const P=(y,z)=>[X,y,z];
runLesson({
 key:'ps-play-l16',practice:'l16',worksheet:'../../worksheets/play-level-16.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 16 · Arches in perspective',title:'The Arcade',
 lead:'An arch is half a circle standing on two posts. On a wall that runs away from you it leans and squeezes. Build a half-square, find its middle, and the curve almost draws itself.',
 learn:['Springing line','Half-square and its X','Arch through 3 points'],
 resultTitle:'Arches you can walk under.',resultText:'Posts, springing line, a half-square with its X, then one curve through three points. Bridges, doors and windows with round tops work the same way.',
 prev:{href:'../level-15/',label:'Level 15'},next:{href:'../level-17/',label:'Level 17'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,seed:271,
 fit:[P(TOP,Z0),P(0,Z0),P(TOP,Z1),[X,0,Z0+1]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The street and the top of the wall meet at one point on the horizon. Tap it.',hintSegs:[[[-1.8,0,-5],[-1.8,0,-30]],[[1.8,0,-5],[1.8,0,-30]]]},
  {type:'given',paper:true,title:'The front post',text:'This vertical is the front post of the arch.',lines:[{a:P(0,Z0),b:P(TOP,Z0),kind:'vertical'}],measure:[{a:P(0,Z0),b:P(S,Z0),label:'post'},{a:P(S,Z0),b:P(TOP,Z0),label:'arch'}]},
  {type:'line',a:VP,b:P(TOP,Z0),kind:'vp',title:'Top line',text:'From the VP to the top of the post. The top of the arch will touch this line.'},
  {type:'line',a:VP,b:P(S,Z0),kind:'vp',title:'Springing line',text:'From the VP to the middle mark. The arch starts on this line, so it is called the springing line.'},
  {type:'line',a:VP,b:P(0,Z0),kind:'vp',title:'Ground line',text:'From the VP to the foot of the post.'},
  {type:'given',title:'The back post',text:'The arch is twice as wide as it is tall above the springing line. Its back post is drawn for you.',lines:[{a:P(0,Z1),b:P(TOP,Z1),kind:'vertical'}]},
  {type:'line',a:P(TOP,Z0),b:P(S,Z1),kind:'slanted',title:'Diagonal one',text:'In the half-square between the springing line and the top line: corner to corner.'},
  {type:'line',a:P(S,Z0),b:P(TOP,Z1),kind:'slanted',title:'Diagonal two',text:'The other corner to corner.'},
  {type:'tap',at:P((S+TOP)/2,ZC),title:'The true middle',text:'Tap where the diagonals cross.',missText:'Exactly where the two diagonals cross.'},
  {type:'line',a:P(S,ZC),b:P(TOP,ZC),kind:'vertical',title:'The crown',text:'A vertical through the crossing, from the springing line to the top line. Its top is the crown of the arch.'},
  {type:'curve',kind:'curve',circle:{c:P(S,ZC),r:R,ax:[0,0,1],ay:[0,1,0],t0:0,t1:Math.PI},touch:[P(S,Z0),P(TOP,ZC),P(S,Z1)],title:'Draw the arch',text:'One smooth curve: from the front post, through the crown, to the back post. It looks fuller at the front, that is correct.'}
 ],
 build(api){
  const {scene,mat}=api;scene.fog=new THREE.Fog('#dccbb6',30,110);const L=lights(api,{sunPos:[12,16,6],target:[-2,0,-14],size:20});
  ground(api,{base:'#a69684',cells:8,repeat:60});strip(api,{w:3.6,color:'#8a7f74'});
  const stone=mat('st16',{color:'#d8c2a2',roughness:.92});
  const sh=new THREE.Shape();const zA=Z0+.4,zB=-26.6;sh.moveTo(zA,0);sh.lineTo(zA,TOP+.6);sh.lineTo(zB,TOP+.6);sh.lineTo(zB,0);sh.closePath();
  const bays=[[Z0,Z1],[Z1-.6,Z1-4.6],[Z1-5.2,Z1-9.2],[Z1-9.8,Z1-13.8]];
  const arcade=new THREE.Group();scene.add(arcade);
  const holes=bays.map(([a,b])=>{const h=new THREE.Path(),c=(a+b)/2,r=(a-b)/2;h.moveTo(a,0);h.lineTo(a,S);h.absarc(c,S,r,0,Math.PI,false);h.lineTo(b,0);h.closePath();return h});
  const solid=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false}),stone);solid.rotation.y=-Math.PI/2;solid.position.set(X+.01,0,0);solid.castShadow=solid.receiveShadow=true;
  const sh2=sh.clone();sh2.holes=holes;const open=new THREE.Mesh(new THREE.ExtrudeGeometry(sh2,{depth:.5,bevelEnabled:false,curveSegments:24}),stone);open.rotation.y=-Math.PI/2;open.position.set(X+.01,0,0);open.castShadow=open.receiveShadow=true;open.visible=false;
  arcade.add(solid,open);
  const back=new THREE.Mesh(new THREE.BoxGeometry(.4,TOP+.6,30),mat('#b9906a'));back.position.set(X-3.4,(TOP+.6)/2,-20);back.receiveShadow=true;scene.add(back);
  const roofA=new THREE.Mesh(new THREE.BoxGeometry(3.6,.25,20),mat('#8a6a52'));roofA.position.set(X-1.7,TOP+.72,-18);roofA.castShadow=true;scene.add(roofA);
  const lamps=bays.map(([a,b])=>{const l=new THREE.PointLight('#ffb766',0,6,1.6);l.position.set(X-1.6,S+1.2,(a+b)/2);scene.add(l);return l});
  for(let i=0;i<6;i++)tree(api,4.5,-6-i*6,1.1);
  return{solid,open,lamps};
 },
 reveal:{duration:6.5,update(k,c){const on=k>.08;c.solid.visible=!on;c.open.visible=on;c.lamps.forEach((l,i)=>l.intensity=Math.min(1,Math.max(0,(k-.15-i*.07)/.15))*8);
  dolly(c.api.camera,k,{to:[.6,1.6,-6],look1:[-40,1.2,-40]})}}
});
