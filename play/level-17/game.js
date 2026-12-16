import {runLesson,THREE} from '../lessons/kit.mjs';
import {lights,ground,strip,tree,box,pop,dolly} from '../lessons/scene.mjs';
const XW=2.4,R=.9,ZC=-6.5,ZF=ZC+R,ZB=ZC-R,VP={vp:[0,0,-1]},P=(y,z)=>[XW,y,z];
runLesson({
 key:'ps-play-l17',practice:'l17',worksheet:'../../worksheets/play-level-17.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 17 · Circles standing up',title:'The Cart Wheel',
 lead:'Level 7 laid a circle on the ground. Now stand it up, like a wheel on a cart that runs away from you. Same trick: a square, its X, a cross, and four touch points.',
 learn:['Standing square in depth','Cross through the centre','Wheel through 4 points'],
 resultTitle:'A wheel that rolls into the distance.',resultText:'Any circle, lying or standing, sits in a square. Find the square in perspective and the circle follows.',
 prev:{href:'../level-16/',label:'Level 16'},next:{href:'../level-18/',label:'Level 18'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,vpX:.22,seed:293,
 fit:[P(2*R,ZF),P(0,ZF),P(0,ZB),[XW,0,ZF+.6]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The edges of the lane meet at one point on the horizon. Tap it.',hintSegs:[[[-1.9,0,-4],[-1.9,0,-25]],[[1.9,0,-4],[1.9,0,-25]]]},
  {type:'given',paper:true,title:'A standing square',text:'The wheel fits in a square that stands up and runs away from you. Its front side is drawn: as tall as the wheel.',lines:[{a:P(0,ZF),b:P(2*R,ZF),kind:'vertical'}]},
  {type:'line',a:VP,b:P(2*R,ZF),kind:'vp',title:'Top of the square',text:'From the VP to the top of the front side.'},
  {type:'line',a:VP,b:P(0,ZF),kind:'vp',title:'Bottom of the square',text:'From the VP to the foot of the front side.'},
  {type:'given',title:'Back side',text:'The back side of the square is another vertical.',lines:[{a:P(0,ZB),b:P(2*R,ZB),kind:'vertical'}]},
  {type:'line',a:P(2*R,ZF),b:P(0,ZB),kind:'slanted',title:'Diagonal one',text:'Corner to corner across the square.'},
  {type:'line',a:P(0,ZF),b:P(2*R,ZB),kind:'slanted',title:'Diagonal two',text:'The other corner to corner.'},
  {type:'tap',at:P(R,ZC),title:'The hub',text:'Tap where the diagonals cross. That is the centre of the wheel.',missText:'Exactly where the diagonals cross.'},
  {type:'line',a:P(0,ZC),b:P(2*R,ZC),kind:'vertical',title:'Vertical cross line',text:'A vertical through the hub, from bottom to top of the square.'},
  {type:'line',a:VP,b:P(R,ZF),kind:'vp',title:'Cross line in depth',text:'From the VP through the hub to the front side. It finds the middle of the front and back sides.'},
  {type:'given',title:'Four touch points',text:'The wheel touches the square at the middle of each side: the blue marks.',lines:[],dots:[P(0,ZC),P(2*R,ZC),P(R,ZF),P(R,ZB)]},
  {type:'curve',kind:'curve',circle:{c:P(R,ZC),r:R,ax:[0,0,1],ay:[0,1,0]},touch:[P(0,ZC),P(2*R,ZC),P(R,ZF),P(R,ZB)],title:'Draw the wheel',text:'One smooth stroke through the four blue points. The front half looks bigger than the back half.'}
 ],
 build(api){
  const {scene,mat}=api;scene.fog=new THREE.Fog('#e2d7c0',30,110);lights(api,{sunPos:[-10,15,4],target:[1,0,-10]});
  ground(api,{base:'#a3955f',speck:[[120,110,60],[90,100,50]],repeat:40});strip(api,{w:3.8,color:'#b9a27c'});
  const cart=new THREE.Group();const wood=mat('#8a5f3c'),dark=mat('#5a3b25');
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.6,.7,3),wood);body.position.set(XW+.9,R+.55,ZC);cart.add(body);
  const wheel=(x)=>{const w=new THREE.Group();const rim=new THREE.Mesh(new THREE.TorusGeometry(R-.06,.07,8,40),dark);w.add(rim);for(let i=0;i<8;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.05,R*1.85,.05),wood);sp.rotation.z=i*Math.PI/8;w.add(sp)}const hub=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.2,12),dark);hub.rotation.x=Math.PI/2;w.add(hub);w.rotation.y=Math.PI/2;w.position.set(x,R,ZC);return w};
  cart.add(wheel(XW),wheel(XW+1.8));const shaft=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,2.4),wood);shaft.position.set(XW+.4,R+.2,ZF+1.2);shaft.rotation.x=.2;cart.add(shaft);
  for(let i=0;i<4;i++){const h=new THREE.Mesh(new THREE.BoxGeometry(.5,.35,.7),mat('#d8b85a'));h.position.set(XW+.6+(i%2)*.6,R+1.05,ZC-.8+i*.5);cart.add(h)}
  cart.traverse(o=>{if(o.isMesh)o.castShadow=true});cart.scale.setScalar(.0001);cart.position.set(0,0,0);scene.add(cart);
  for(let i=0;i<6;i++){tree(api,-4,-6-i*6,1.1);tree(api,6,-12-i*7,1)}
  box(api,{x0:4.5,x1:9,y1:3.2,z0:-14,z1:-20,color:'#d9c6a6'});
  return{cart};
 },
 reveal:{duration:6,update(k,c){const e=pop(c.cart,k,.05,.3);c.cart.position.set((1-e)*(XW+.9),0,(1-e)*ZC);dolly(c.api.camera,k,{to:[-.4,1.8,-3.2],look1:[30,.2,-40]})}}
});
