import {runLesson,THREE} from '../lessons/kit.mjs';
import {lights,ground,tree,grow,dolly} from '../lessons/scene.mjs';
const R=1.4,C=-10,F=C+R,B=C-R,H=2.6,VP={vp:[0,0,-1]},p=(x,y,z)=>[x,y,z];
const sq=y=>[{a:p(-R,y,F),b:p(R,y,F),kind:'horizontal'},{a:p(-R,y,B),b:p(R,y,B),kind:'horizontal'},{a:p(-R,y,F),b:p(-R,y,B),kind:'vp',style:'guide'},{a:p(R,y,F),b:p(R,y,B),kind:'vp',style:'guide'},{a:p(-R,y,F),b:p(R,y,B),kind:'slanted'},{a:p(R,y,F),b:p(-R,y,B),kind:'slanted'},{a:p(-R,y,C),b:p(R,y,C),kind:'horizontal',style:'guide'},{a:p(0,y,F),b:p(0,y,B),kind:'vp',style:'guide'}];
const touch=y=>[p(0,y,F),p(R,y,C),p(0,y,B),p(-R,y,C)];
runLesson({
 key:'ps-play-l18',practice:'l18',worksheet:'../../worksheets/play-level-18.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 18 · The cylinder',title:'The Water Tower',
 lead:'A cylinder is two circles, one above the other, joined by two straight sides. Cans, cups, towers and columns are all cylinders.',
 learn:['Bottom ellipse','Top ellipse','Straight sides that touch'],
 resultTitle:'From two circles to a tower.',resultText:'Bottom circle, top circle, then two verticals that touch both. Every can, cup, pillar and tower is built this way.',
 prev:{href:'../level-17/',label:'Level 17'},next:{href:'../level-19/',label:'Level 19'},
 cam:{pos:[0,4.2,0],look:[0,4.2,-100]},horizon:true,horizonY:.3,seed:313,
 fit:[p(-R,0,F),p(R,0,F),p(-R,H,B),p(R,H,B),p(R,H,F)],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'You look down at a paved yard. The paving lines meet at one point on the horizon. Tap it.',hintSegs:[[[-.8,0,-4],[-.8,0,-16]],[[.8,0,-4],[.8,0,-16]]]},
  {type:'given',paper:true,title:'The ground square',text:'Like in Level 7: a square on the ground with its X and its cross. The four blue marks are the touch points.',lines:sq(0),dots:touch(0)},
  {type:'curve',kind:'curve',circle:{c:p(0,0,C),r:R},touch:touch(0),title:'The bottom circle',text:'One smooth stroke through the four blue points.'},
  {type:'given',title:'The top square',text:'The same square, lifted to the height of the tower. Height is measured on the front corner, where it is true.',lines:[...sq(H),{a:p(-R,0,F),b:p(-R,H,F),kind:'vertical',style:'guide'},{a:p(R,0,F),b:p(R,H,F),kind:'vertical',style:'guide'}],dots:touch(H),measure:[{a:p(R,0,F),b:p(R,H,F),label:'height'}]},
  {type:'curve',kind:'curve',circle:{c:p(0,H,C),r:R},touch:touch(H),title:'The top circle',text:'Again one smooth stroke through the four blue points of the top square.'},
  {type:'line',a:p(-R,0,C),b:p(-R,H,C),kind:'vertical',title:'Left side',text:'A vertical from the widest point of the bottom circle up to the widest point of the top circle.'},
  {type:'line',a:p(R,0,C),b:p(R,H,C),kind:'vertical',title:'Right side',text:'The same on the right. The sides just touch the two circles.'}
 ],
 build(api){
  const {scene,mat,tex,rand}=api;scene.fog=new THREE.Fog('#e0d6c6',30,110);lights(api,{sunPos:[-8,16,4],target:[0,0,C],size:14});
  ground(api,{base:'#bfae94',cells:4,repeat:70});
  const t=new THREE.Group();const metal=new THREE.MeshStandardMaterial({color:'#9fb4c0',roughness:.45,metalness:.5});
  const body=new THREE.Mesh(new THREE.CylinderGeometry(R,R,H,48),metal);body.position.y=H/2;t.add(body);
  for(let i=1;i<4;i++){const band=new THREE.Mesh(new THREE.TorusGeometry(R+.01,.03,6,48),mat('#6f8590'));band.rotation.x=Math.PI/2;band.position.y=i*H/4;t.add(band)}
  const roof=new THREE.Mesh(new THREE.ConeGeometry(R*1.08,.9,48),mat('#b9533c'));roof.position.y=H+.45;t.add(roof);
  const lad=new THREE.Mesh(new THREE.BoxGeometry(.3,H,.05),mat('#3f3f44'));lad.position.set(0,H/2,R+.03);t.add(lad);
  t.traverse(o=>{if(o.isMesh)o.castShadow=true});t.position.set(0,0,C);t.scale.y=.0001;t.visible=false;scene.add(t);
  for(const [x,z] of[[-6,-12],[6,-13],[-7,-20],[7,-21],[-3,-26]])tree(api,x,z,1.2);
  return{t};
 },
 reveal:{duration:6,update(k,c){c.t.visible=k>.04;grow(c.t,k,.05,.3);dolly(c.api.camera,k,{from:[0,4.2,0],to:[3.5,2.6,-2],look0:[0,4.2,-100],look1:[0,-.8,C]})}}
});
