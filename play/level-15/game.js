import {runLesson,THREE} from '../lessons/kit.mjs';
import {lights,ground,tree,pop,dolly} from '../lessons/scene.mjs';
const EYE=1.6,VP={vp:[0,0,-1]},F1=[-1.2,0,-6],F2=[1.5,0,-11],FC=[-.2,0,-14],HC=.8;
const head=(f,h=EYE)=>[f[0],h,f[2]],DIR=[FC[0]-F1[0],0,FC[2]-F1[2]],HP={vp:DIR};
runLesson({
 key:'ps-play-l15',practice:'l15',worksheet:'../../worksheets/play-level-15.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 15 · People in perspective',title:'People in the Square',
 lead:'Your eyes are on the horizon. So when you stand on flat ground, the heads of all grown-ups are on the horizon too, near or far. For anyone else, carry the height with a line to the horizon.',
 learn:['Heads on the horizon','Carry a height sideways','Children and tall people'],
 resultTitle:'A square full of people.',resultText:'Adults: heads on the horizon. Anyone else: a line from a known person through the new feet to the horizon, and back through the right height.',
 prev:{href:'../level-14/',label:'Level 14'},next:{href:'../level-16/',label:'Level 16'},
 cam:{pos:[0,EYE,0],look:[0,EYE,-100]},horizon:true,seed:251,
 fit:[F1,head(F1),F2,FC,[F1[0]-.3,0,F1[2]]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The paving lines of the square meet at one point on the horizon. Tap it.',hintSegs:[[[-.5,0,-3],[-.5,0,-20]],[[.5,0,-3],[.5,0,-20]]]},
  {type:'given',paper:true,title:'One grown-up',text:'This person is as tall as your eyes are high. Look: the head touches the horizon.',lines:[{a:F1,b:head(F1),kind:'vertical'}],measure:[{a:F1,b:head(F1,EYE/2),label:'½'},{a:head(F1,EYE/2),b:head(F1),label:'½'}]},
  {type:'given',title:'Another grown-up',text:'A second adult stands further away. The blue mark shows the feet.',lines:[],dots:[F2]},
  {type:'line',a:F2,b:head(F2),kind:'vertical',hideEnd:true,title:'Heads on the horizon',text:'From the feet straight up. Stop on the horizon: every adult head is there.',missEnd:'Straight up from the feet, stop on the horizon line.'},
  {type:'given',title:'A child',text:'A child, half as tall as an adult, stands here. Half the height is marked on the first person.',lines:[],dots:[FC],measure:[{a:F1,b:head(F1,HC),label:'child'}]},
  {type:'line',a:F1,b:HP,kind:'To the horizon',style:'guide',hideEnd:true,through:[FC],title:'Feet to the horizon',text:'From the feet of the first person, through the child’s feet, all the way to the horizon.',missEnd:'Through the child’s feet, all the way to the horizon.'},
  {type:'line',a:HP,b:head(F1,HC),kind:'From the horizon point',style:'guide',title:'Carry the height',text:'From that point on the horizon back to the half mark on the first person. The child’s head is on this line.'},
  {type:'line',a:FC,b:head(FC,HC),kind:'vertical',hideEnd:true,title:'The child',text:'From the child’s feet straight up to your last line. That is exactly half an adult, at that distance.',missEnd:'Straight up from the feet, stop on the line you just drew.'}
 ],
 build(api){
  const {scene,mat,rand}=api;scene.fog=new THREE.Fog('#ddd2c3',30,110);lights(api,{sunPos:[-8,15,5],target:[0,0,-10]});
  ground(api,{base:'#c9b89e',cells:4,repeat:80});
  for(let i=0;i<6;i++){const h=4+rand()*4,b=new THREE.Mesh(new THREE.BoxGeometry(7,h,4),mat('pb'+i%3,{color:['#e1cdb4','#d2b89c','#ead9c2'][i%3],roughness:.95}));b.position.set(-17.5+i*7,h/2,-42);b.castShadow=b.receiveShadow=true;scene.add(b)}
  for(const [x,z] of[[-6,-12],[6,-13],[-7,-20],[7,-21]])tree(api,x,z,1.2);
  const people=[];const person=(f,h,col)=>{const g=new THREE.Group(),r=h*.12;
   const body=new THREE.Mesh(new THREE.CapsuleGeometry(r*1.25,h*.42,4,10),mat('p'+col,{color:col,roughness:.8}));body.position.y=h*.55;
   const legs=new THREE.Mesh(new THREE.CapsuleGeometry(r*.9,h*.3,4,8),mat('#3c3f4a'));legs.position.y=h*.22;
   const hd=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),mat('#e2b48f'));hd.position.y=h-r;g.add(body,legs,hd);g.position.set(f[0],0,f[2]);g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.scale.setScalar(.0001);scene.add(g);people.push(g)};
  person(F1,EYE,'#c65a43');person(F2,EYE,'#3f6f8f');person(FC,HC,'#e2a23b');
  for(let i=0;i<7;i++){const x=(rand()-.5)*9,z=-8-rand()*14;person([x,0,z],EYE*(.95+rand()*.08),['#6a8a50','#8a5a7a','#5a6a8a','#b07a3a'][i%4])}
  return{people};
 },
 reveal:{duration:6,update(k,c){c.people.forEach((p,i)=>pop(p,k,.05+i*.05));dolly(c.api.camera,k,{to:[.5,1.6,-1.5],look1:[0,1.2,-60]})}}
});
