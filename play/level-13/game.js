import {start,THREE} from '../lessons/street-path.mjs?v=order1';
import {lights,ground,strip,tree,box,windowPane,pop,dolly} from '../lessons/scene.mjs';
const X=2.2,F=-8,B=-14,H=4,T=.4,VP={vp:[0,0,-1]};
const top=z=>[X,H,z],foot=z=>[X,0,z],tick=j=>[X-j*T,0,F],zj=j=>F+(B-F)*j/4,MP={vp:[X-tick(4)[0],0,B-F]};
start({
 key:'ps-play-l13',practice:'l13',worksheet:'../../worksheets/play-level-13.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 13 · Equal parts in depth',title:'Window Rhythm',
 lead:'Need 4, 5 or 7 equal windows on a wall that runs away from you? Mark equal steps on a flat line in front, then one point on the horizon carries them onto the wall.',
 learn:['Measuring line','Measuring point','Any number of equal parts'],
 resultTitle:'Four equal bays, measured.',resultText:'Equal marks on a flat line, one measuring point on the horizon, and lines through every mark. It works for any number of parts.',
 prev:{href:'../level-12/',label:'Level 12'},next:{href:'../level-14/',label:'Level 14'},
 cam:{pos:[0,1.6,0],look:[0,1.6,-100]},horizon:true,seed:211,
 fit:[top(F),foot(F),tick(4),[X,0,F+.6]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'The street edges meet at one point on the horizon. Tap it.',hintSegs:[[[-1.6,0,-5],[-1.6,0,-30]],[[1.8,0,-5],[1.8,0,-30]]]},
  {type:'given',paper:true,title:'The front of the wall',text:'This vertical is the near end of the wall on the right.',lines:[{a:foot(F),b:top(F),kind:'vertical'}]},
  {type:'line',a:VP,b:top(F),kind:'vp',title:'Top of the wall',text:'From the VP to the top of the front edge.'},
  {type:'line',a:VP,b:foot(F),kind:'vp',title:'Bottom of the wall',text:'From the VP to the foot of the front edge.'},
  {type:'given',title:'The far end',text:'The wall ends at this vertical. We want 4 equal bays between the two ends.',lines:[{a:foot(B),b:top(B),kind:'vertical'}]},
  {type:'line',a:foot(F),b:tick(4),kind:'horizontal',title:'Measuring line',text:'From the foot of the front edge, draw a flat horizontal line toward the street.'},
  {type:'given',title:'Four equal steps',text:'On the flat line sizes are true, so mark 4 equal steps with a ruler. Any size works.',lines:[1,2,3,4].map(j=>({a:[tick(j)[0],0,F],b:[tick(j)[0],.12,F],kind:'vertical'})),measure:[0,1,2,3].map(j=>({a:tick(j),b:tick(j+1),label:'1'}))},
  {type:'line',a:tick(4),b:foot(B),kind:'slanted',title:'Last mark to the corner',text:'From the last mark through the foot of the far end.'},
  {type:'vp',dir:MP.vp,label:'MP',title:'The measuring point',text:'Carry that line on until it meets the horizon. Tap that point. It is the measuring point.',hintSegs:[[tick(4),foot(B)]],missText:'Keep following the line from the last mark through the far corner, to the horizon.'},
  ...[3,2,1].map(j=>({type:'line',a:MP,b:tick(j),kind:'From the MP',style:'guide',title:`Through mark ${j}`,text:`From the measuring point through mark ${j}. Where it crosses the bottom of the wall is a division.`})),
  {type:'given',title:'Raise the verticals',text:'A vertical at each crossing. Four equal bays, measured, not guessed.',lines:[1,2,3].map(j=>({a:foot(zj(j)),b:top(zj(j)),kind:'vertical'}))}
 ],
 build(api){
  const {scene,THREE,mat}=api;scene.fog=new THREE.Fog('#dcd2c4',30,120);lights(api,{sunPos:[-12,16,4],target:[2,0,-12]});
  ground(api,{base:'#8d8478',cells:8,repeat:50});strip(api,{w:3.4,color:'#6e6a66'});
  box(api,{x0:X,x1:X+6,y1:H,z0:F,z1:B,color:'#e1cdb0'});box(api,{x0:X-.12,x1:X+6.1,y0:H,y1:H+.3,z0:F+.1,z1:B-.1,color:'#8f7a64'});
  for(let z=B-1;z>-80;z-=7){box(api,{x0:X,x1:X+6,y1:3.5+api.rand()*3,z0:z,z1:z-6.2,color:['#cdb49a','#d8c4a8','#bfa58c'][(-z|0)%3]})}
  for(let z=-6;z>-70;z-=6.5)box(api,{x0:-8,x1:-2.2,y1:4+api.rand()*3,z0:z,z1:z-6,color:['#c7b5a3','#b9a48f','#d4c2ad'][(-z|0)%3]});
  const items=[];for(let j=0;j<4;j++){const zc=(zj(j)+zj(j+1))/2,g=new THREE.Group();
   for(const y of[1.4,3.0]){const w=windowPane(api,{x:X-.01,y,z:zc,w:.9,h:1.05,face:'-x',lit:y<2});scene.remove(w);g.add(w);
    for(const s of[-1,1]){const sh=new THREE.Mesh(new THREE.BoxGeometry(.05,1.05,.42),mat('sh',{color:'#4f7a6b',roughness:.8}));sh.position.set(X-.04,y,zc+s*.68);g.add(sh)}
    const fb=new THREE.Mesh(new THREE.BoxGeometry(.25,.18,1),mat('#8a5a3c'));fb.position.set(X-.14,y-.62,zc);g.add(fb);
    const fl=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,1),mat('fl',{color:'#d0485a',flatShading:true}));fl.scale.set(1,1,3);fl.position.set(X-.18,y-.45,zc);g.add(fl)}
   g.scale.setScalar(.0001);g.position.set(0,0,0);scene.add(g);items.push(g)}
  for(let i=0;i<5;i++)tree(api,-3,-6-i*6,.9);
  return{items};
 },
 reveal:{duration:6.5,update(k,c){c.items.forEach((g,i)=>{const e=pop(g,k,.08+i*.1);g.position.set((1-e)*X,(1-e)*2,(1-e)*((zj(i)+zj(i+1))/2))});
  dolly(c.api.camera,k,{to:[-.6,1.8,-2.5],look1:[30,1,-30]})}}
});
