import {runLesson,THREE} from '../lessons/kit.mjs';
import {lights,ground,tree,dolly} from '../lessons/scene.mjs';
const SL=.25,ZS=-10,XL=-1.6,XR=1.6,VP={vp:[0,0,-1]},UP={vp:[0,SL,-1]};
const y=z=>z<ZS?(ZS-z)*SL:0,g=(x,z)=>[x,y(z),z];
const HX=XR+.1,HZ=-17,HH=3,hb=[HX,y(HZ),HZ],ht=[HX,y(HZ)+HH,HZ];
runLesson({
 key:'ps-play-l19',practice:'l19',worksheet:'../../worksheets/play-level-19.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 19 · Going uphill',title:'Hill Street',
 lead:'When a street climbs, its edges run to a new point straight above the vanishing point. But the houses on it stay level: their lines still run to the horizon.',
 learn:['Hill VP above the VP','Road edges climb','Houses stay level'],
 resultTitle:'A street that climbs.',resultText:'Sloping things run to points above or below the VP. Level things, like floors, roofs and windows, still run to the VP on the horizon.',
 prev:{href:'../level-18/',label:'Level 18'},next:{href:'../level-20/',label:'Level 20'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,horizonY:.42,seed:331,
 fit:[g(XL,-5),g(XR,-5),ht,hb,g(XL,ZS)],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'Near you the street is flat. Its edges, carried on, meet at one point on the horizon. Tap it.',hintSegs:[[g(XL,-4),g(XL,ZS)],[g(XR,-4),g(XR,ZS)]]},
  {type:'given',paper:true,title:'The flat part',text:'The flat street is drawn for you, up to where the hill starts.',lines:[{a:g(XL,-4),b:g(XL,ZS),kind:'vp',style:'ink'},{a:g(XR,-4),b:g(XR,ZS),kind:'vp',style:'ink'},{a:g(XL,ZS),b:g(XR,ZS),kind:'horizontal',style:'guide'}]},
  {type:'vp',dir:[0,SL,-1],label:'Hill VP',title:'The hill’s own point',text:'The edges of the climbing street meet at a point straight above the VP. Tap it.',hintSegs:[[g(XL,ZS),g(XL,-26)],[g(XR,ZS),g(XR,-26)]],missText:'Straight above the VP, where the climbing edges meet.'},
  {type:'line',a:UP,b:g(XL,ZS),kind:'To the hill VP',style:'ink',title:'Left edge climbs',text:'From the hill point to the left edge where the climb starts.'},
  {type:'line',a:UP,b:g(XR,ZS),kind:'To the hill VP',style:'ink',title:'Right edge climbs',text:'From the hill point to the right edge where the climb starts.'},
  {type:'given',title:'A house on the hill',text:'A house stands on the climbing street. Its front corner is a vertical: walls stay vertical on a hill too.',lines:[{a:hb,b:ht,kind:'vertical'}]},
  {type:'line',a:VP,b:ht,kind:'vp',title:'The house stays level',text:'Its roof line runs to the VP on the horizon, not to the hill point. Houses are built level.'},
  {type:'line',a:VP,b:hb,kind:'vp',title:'Floor line',text:'From the VP to the foot of the corner. The floor is level and cuts into the hill.'}
 ],
 build(api){
  const {scene,mat,rand}=api;scene.fog=new THREE.Fog('#e2d8cb',35,130);lights(api,{sunPos:[-12,18,6],target:[0,0,-18],size:26});
  ground(api,{base:'#9aa06a',repeat:40});
  const cob=mat('#a59a8c');
  const flat=new THREE.Mesh(new THREE.PlaneGeometry(XR-XL,-ZS),cob);flat.rotation.x=-Math.PI/2;flat.position.set(0,.01,ZS/2);flat.receiveShadow=true;scene.add(flat);
  const L=40,a=Math.atan(SL),hill=new THREE.Mesh(new THREE.PlaneGeometry(XR-XL,L/Math.cos(a)),cob);hill.rotation.x=-Math.PI/2+a;hill.position.set(0,L*SL/2+.01,ZS-L/2);hill.receiveShadow=true;scene.add(hill);
  const bank=(sx)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(14,1,L/Math.cos(a)),mat('#8d9460'));m.rotation.x=a;m.position.set(sx*(XR+7),L*SL/2-.5,ZS-L/2);m.receiveShadow=true;scene.add(m)};bank(-1);bank(1);
  const houses=[];let z=-14;for(let i=0;i<5;i++){for(const side of[1,-1]){const zz=z-(side<0?2:0),yb=y(zz-1.5),h=HH,base=y(zz)-0;const hx=side>0?HX:XL-.1;
   const hs=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(5,h+ (y(zz-4)-yb)+.6,4),mat('h19'+(i+side)%3,{color:['#e6d3b6','#d7bb9c','#eadcc6'][(i+side+3)%3],roughness:.95}));
   const top=y(zz)+h;b.geometry.translate(0,0,0);b.position.set(hx+side*2.5,top-(b.geometry.parameters.height)/2,zz-2);hs.add(b);
   const r=new THREE.Mesh(new THREE.BoxGeometry(5.4,.3,4.4),mat('#9a4a36'));r.position.set(hx+side*2.5,top+.15,zz-2);hs.add(r);
   for(const wz of[-.9,-3.1]){const w=new THREE.Mesh(new THREE.PlaneGeometry(.8,1),new THREE.MeshStandardMaterial({color:'#ffd9a0',emissive:'#ffad55',emissiveIntensity:.9}));w.rotation.y=side>0?-Math.PI/2:Math.PI/2;w.position.set(hx-side*.01,top-1.3,zz+wz);hs.add(w)}
   hs.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});if(i===0&&side>0){hs.visible=false;houses.push(hs)}scene.add(hs)}z-=5.5}
  for(let i=0;i<6;i++)tree(api,-9-rand()*4,-14-i*6,1.2,'#6a8a40',y(-14-i*6))
  return{houses};
 },
 reveal:{duration:6.5,update(k,c){c.houses.forEach(h=>h.visible=k>.08);dolly(c.api.camera,k,{to:[0,1.6+.5,-8],look1:[0,3.2,-40]})}}
});
