import {start,THREE} from '../lessons/street-path.mjs?v=corner1';
import {lights,tree,grow,pop} from '../lessons/scene.mjs';
const Q=Math.SQRT1_2,D1=[-Q,0,-Q],D2=[Q,0,-Q],C0=[0,0,-4],A=2.2,HB=1.6,EYE=2.4;
const add=(p,d,s)=>[p[0]+d[0]*s,p[1]+d[1]*s,p[2]+d[2]*s],up=p=>[p[0],HB,p[2]];
const L=add(C0,D1,A),R=add(C0,D2,A),BK=add(L,D2,A),V1={vp:D1},V2={vp:D2};
start({
 key:'ps-play-l14',practice:'l14',worksheet:'../../worksheets/play-level-14.pdf',voice:'./voice/',voiceV:1,
 kicker:'Level 14 · Two-point box',title:'The Corner Kiosk',
 lead:'Turn a box so you see its corner. Now there are two vanishing points, both on the horizon. Every box, house and table in two-point starts like this. Tip: turn your phone sideways for more room.',
 learn:['VP1 and VP2','Edges from both points','The hidden back corner'],
 resultTitle:'A box from its corner.',resultText:'Front corner first, then every edge to VP1 or VP2. Where the back edges cross is the far corner. Houses, furniture and cars all grow from this box.',
 prev:{href:'../level-13/',label:'Level 13'},next:{href:'../level-15/',label:'Level 15'},
 cam:{pos:[0,EYE,0],look:[0,EYE,-100]},horizon:true,seed:233,
 fit:[up(C0),C0,L,R,up(L),up(R)],
 steps:[
  {type:'vp',dir:D1,label:'VP1',title:'Find VP 1',text:'The paving joints that run to the left meet at a point on the horizon. Tap it.',hintSegs:[[[1,0,-3],add([1,0,-3],D1,9)],[[2.4,0,-4.5],add([2.4,0,-4.5],D1,10)]]},
  {type:'vp',dir:D2,label:'VP2',title:'Find VP 2',text:'The joints that run to the right meet at a second point on the same horizon. Tap it.',hintSegs:[[[-1,0,-3],add([-1,0,-3],D2,9)],[[-2.4,0,-4.5],add([-2.4,0,-4.5],D2,10)]]},
  {type:'given',paper:true,title:'The front corner',text:'The nearest corner of the kiosk is a vertical. It is drawn for you.',lines:[{a:C0,b:up(C0),kind:'vertical'}]},
  {type:'line',a:V1,b:up(C0),kind:'To VP1',style:'guide',title:'Top, to VP 1',text:'From VP 1 to the top of the corner.'},
  {type:'line',a:V1,b:C0,kind:'To VP1',style:'guide',title:'Bottom, to VP 1',text:'From VP 1 to the foot of the corner.'},
  {type:'line',a:V2,b:up(C0),kind:'To VP2',style:'guide',title:'Top, to VP 2',text:'From VP 2 to the top of the corner.'},
  {type:'line',a:V2,b:C0,kind:'To VP2',style:'guide',title:'Bottom, to VP 2',text:'From VP 2 to the foot of the corner.'},
  {type:'given',title:'The side corners',text:'The kiosk is as deep as it is wide. Its left and right corners are verticals between your lines.',lines:[{a:L,b:up(L),kind:'vertical'},{a:R,b:up(R),kind:'vertical'}]},
  {type:'line',a:V2,b:up(L),kind:'To VP2',style:'guide',title:'Back edge, left',text:'From VP 2 to the top of the left corner. The back edges swap points.'},
  {type:'line',a:V1,b:up(R),kind:'To VP1',style:'guide',title:'Back edge, right',text:'From VP 1 to the top of the right corner.'},
  {type:'tap',at:up(BK),title:'The far corner',text:'Tap where the two back edges cross. That is the far top corner of the box.',missText:'Where your last two lines cross, behind the box.'},
  {type:'given',title:'Ink the box',text:'Ink the edges you can see. The top face is closed by the two back edges.',lines:[{a:up(C0),b:up(L),kind:'To VP1',style:'ink'},{a:up(C0),b:up(R),kind:'To VP2',style:'ink'},{a:C0,b:L,kind:'To VP1',style:'ink'},{a:C0,b:R,kind:'To VP2',style:'ink'},{a:up(L),b:up(BK),kind:'To VP2',style:'ink'},{a:up(R),b:up(BK),kind:'To VP1',style:'ink'}]}
 ],
 build(api){
  const {scene,mat,tex,rand}=api;scene.fog=new THREE.Fog('#dccfbe',25,90);lights(api,{sunPos:[-9,14,3],target:[0,0,-6],size:12});
  const pave=tex(256,256,(g)=>{g.fillStyle='#bfae96';g.fillRect(0,0,256,256);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=rand()*18;g.fillStyle=`rgb(${200+v|0},${186+v|0},${162+v|0})`;g.fillRect(x*64+2,y*64+2,60,60)}});pave.repeat.set(70,70);
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(140,140),new THREE.MeshStandardMaterial({map:pave,roughness:.95}));gr.rotation.x=-Math.PI/2;gr.rotation.z=Math.PI/4;gr.position.set(0,0,-4);gr.receiveShadow=true;scene.add(gr);
  const k=new THREE.Group(),cx=(C0[0]+BK[0])/2,cz=(C0[2]+BK[2])/2;
  const body=new THREE.Mesh(new THREE.BoxGeometry(A,HB,A),mat('kb',{color:'#3f6f8f',roughness:.7}));body.position.y=HB/2;body.castShadow=body.receiveShadow=true;k.add(body);
  const win=new THREE.Mesh(new THREE.BoxGeometry(A*.7,HB*.45,A+.02),new THREE.MeshStandardMaterial({color:'#ffe2a8',emissive:'#ffb757',emissiveIntensity:.6}));win.position.y=HB*.6;k.add(win);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(A*.95,.9,4),mat('kr',{color:'#c9543c',roughness:.8,flatShading:true}));roof.position.y=HB+.45;roof.castShadow=true;k.add(roof);
  k.rotation.y=Math.PI/4;k.position.set(cx,0,cz);k.scale.y=.0001;k.visible=false;scene.add(k);
  for(const [x,z] of[[-6,-9],[6,-10],[-9,-16],[8,-17],[0,-22]])tree(api,x,z,1.1);
  return{k};
 },
 reveal:{duration:6.5,update(kk,c){c.k.visible=kk>.04;grow(c.k,kk,.05,.3);const cam=c.api.camera,m=Math.min(1,Math.max(0,(kk-.3)/.7)),s=m*m*(3-2*m),cx=(C0[0]+BK[0])/2,cz=(C0[2]+BK[2])/2,ang=s*.9,r=6.5;
  cam.clearViewOffset();cam.updateProjectionMatrix();cam.position.set(cx+Math.sin(ang)*r*s,EYE-(EYE-2.6)*s,cz+Math.cos(ang)*r*s+(1-s)*(0-cz));if(s===0)cam.position.set(0,EYE,0);
  cam.lookAt(new THREE.Vector3(0,EYE,-100).lerp(new THREE.Vector3(cx,-1.2,cz),s));cam.updateMatrixWorld(true)}}
});
