import {runLesson,THREE} from '../lessons/kit.mjs';
const R=2,CZ=-11,FZ=CZ+R,BZ=CZ-R,VP={vp:[0,0,-1]};
const p=(x,z)=>[x,0,z];
runLesson({
 key:'ps-play-l7',voice:'./voice/',voiceV:1,practice:'l7',worksheet:'../../worksheets/play-level-7.pdf',kicker:'Level 7 · Circles in perspective',title:'The Fountain',
 lead:'A circle on the ground looks like a flat oval. Never guess it: build a square first, find its middle, then draw the circle through four points.',
 learn:['Square on the ground','Centre with the X','Circle through 4 points'],
 resultTitle:'A circle that sits on the ground.',resultText:'Square, X, cross, four points, then one smooth curve. Wheels, tables, wells and towers all start like this.',
 prev:{href:'../level-6/',label:'Level 6'},next:{href:'../level-8/',label:'Level 8'},
 cam:{pos:[0,3.4,0],look:[0,3.4,-100]},horizon:true,horizonY:.3,seed:91,
 fit:[p(-R,FZ),p(R,FZ),p(-R,BZ),p(R,BZ)],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'You are looking down at a square. The paving lines run back to one point on the horizon. Tap it.',hintSegs:[[[-1,0,-6],[-1,0,-16]],[[1,0,-6],[1,0,-16]]]},
  {type:'given',paper:true,title:'Front edge',text:'The front edge of the square faces you, so it is horizontal. It is drawn for you.',lines:[{a:p(-R,FZ),b:p(R,FZ),kind:'horizontal'}]},
  {type:'line',a:VP,b:p(-R,FZ),kind:'vp',title:'Left side',text:'From the VP to the left end of the front edge.'},
  {type:'line',a:VP,b:p(R,FZ),kind:'vp',title:'Right side',text:'From the VP to the right end of the front edge.'},
  {type:'given',title:'Back edge',text:'The back edge is horizontal too. Now you have a square lying on the ground.',lines:[{a:p(-R,BZ),b:p(R,BZ),kind:'horizontal'}]},
  {type:'line',a:p(-R,FZ),b:p(R,BZ),kind:'slanted',title:'Diagonal one',text:'Corner to corner, front-left to back-right.'},
  {type:'line',a:p(R,FZ),b:p(-R,BZ),kind:'slanted',title:'Diagonal two',text:'Front-right to back-left.'},
  {type:'tap',at:p(0,CZ),title:'The centre',text:'Tap where the diagonals cross. This is the centre of the circle.',missText:'Exactly where the two diagonals cross.'},
  {type:'line',a:VP,b:p(0,FZ),kind:'vp',title:'Cross line in depth',text:'From the VP through the centre to the front edge. It finds the middle of the front and back edges.'},
  {type:'line',a:p(-R,CZ),b:p(R,CZ),kind:'horizontal',title:'Cross line across',text:'A horizontal through the centre, from the left side to the right side.'},
  {type:'given',title:'Four touch points',text:'The circle touches the square at the middle of each side: the four blue marks.',lines:[],dots:[p(0,FZ),p(R,CZ),p(0,BZ),p(-R,CZ)]},
  {type:'curve',kind:'curve',circle:{c:[0,0,CZ],r:R},touch:[p(0,FZ),p(R,CZ),p(0,BZ),p(-R,CZ)],title:'Draw the circle',text:'One smooth stroke through the four blue points. It is rounder in front and flatter at the back. That is correct.'}
 ],
 build({THREE,scene,tex,rand,mat}){
  scene.fog=new THREE.Fog('#dccdb6',30,110);
  scene.add(new THREE.HemisphereLight('#d7e6ff','#8b7a64',1.4));
  const sun=new THREE.DirectionalLight('#ffe6c2',3);sun.position.set(-8,16,-2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:60});sun.target.position.set(0,0,CZ);scene.add(sun,sun.target);
  const pave=tex(256,256,(g)=>{g.fillStyle='#c9b9a0';g.fillRect(0,0,256,256);for(let y=0;y<8;y++)for(let x=0;x<4;x++){const v=rand()*22;g.fillStyle=`rgb(${196+v|0},${181+v|0},${156+v|0})`;g.fillRect(x*64+2,y*32+2,60,28)}g.fillStyle='rgba(90,75,60,.5)';g.fillRect(0,0,256,2);for(let x=0;x<4;x++)g.fillRect(x*64,0,2,256)});pave.repeat.set(30,30);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.MeshStandardMaterial({map:pave,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.position.z=-40;ground.receiveShadow=true;scene.add(ground);
  const leaf=new THREE.IcosahedronGeometry(1,1);
  for(const [x,z] of [[-6,-8],[6,-8],[-6.5,-15],[6.5,-15],[-5,-21],[5,-21]]){const t=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,2.2,6),mat('#5d4632'));t.position.set(x,1.1,z);t.castShadow=true;scene.add(t);const l=new THREE.Mesh(leaf,mat('lf',{color:'#6d8c46',roughness:.9,flatShading:true}));l.scale.set(1.5,1.3,1.5);l.position.set(x,2.9,z);l.castShadow=true;scene.add(l)}
  for(let i=0;i<7;i++){const h=5+rand()*4,b=new THREE.Mesh(new THREE.BoxGeometry(6,h,4),mat('bd'+i%3,{color:['#d9c3a2','#c7a98d','#e2d3bb'][i%3],roughness:.95}));b.position.set(-18+i*6,h/2,-30);scene.add(b)}
  // revealed fountain
  const f=new THREE.Group();f.position.set(0,0,CZ);scene.add(f);
  const stone=new THREE.MeshStandardMaterial({color:'#e7dccb',roughness:.8});
  const rim=new THREE.Mesh(new THREE.LatheGeometry([[R-.25,0],[R,0],[R,.55],[R-.05,.62],[R-.25,.62],[R-.25,0]].map(([x,y])=>new THREE.Vector2(x,y)),64),stone);rim.castShadow=rim.receiveShadow=true;f.add(rim);
  const water=new THREE.Mesh(new THREE.CircleGeometry(R-.25,64),new THREE.MeshStandardMaterial({color:'#5f9fc4',roughness:.15,metalness:.1,transparent:true,opacity:.92}));water.rotation.x=-Math.PI/2;water.position.y=.42;f.add(water);
  const col=new THREE.Mesh(new THREE.LatheGeometry([[.35,0],[.22,.3],[.18,1.2],[.6,1.35],[.62,1.45],[.15,1.5],[.1,1.9]].map(([x,y])=>new THREE.Vector2(x,y)),32),stone);col.castShadow=true;f.add(col);
  const N=160,geo=new THREE.BufferGeometry(),pos=new Float32Array(N*3),seeds=[];for(let i=0;i<N;i++)seeds.push([rand()*Math.PI*2,rand()]);geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const spray=new THREE.Points(geo,new THREE.PointsMaterial({color:'#e8f6ff',size:.07,transparent:true,opacity:0}));f.add(spray);
  f.scale.setScalar(.0001);
  return{f,spray,seeds,water,pos,geo};
 },
 reveal:{duration:7,update(k,c){
  const cam=c.api.camera,a=Math.min(1,k/.3),e=1-Math.pow(1-a,3);c.f.scale.set(1,Math.max(.0001,e),1);
  c.spray.material.opacity=Math.min(1,Math.max(0,(k-.25)/.15))*.9;const t=k*7;
  c.seeds.forEach(([ang,s],i)=>{const ph=(t*.8+s)%1,r=.15+ph*1.45;c.pos[i*3]=Math.cos(ang)*r;c.pos[i*3+1]=1.9+ph*1.4-ph*ph*2.6;c.pos[i*3+2]=Math.sin(ang)*r});c.geo.attributes.position.needsUpdate=true;
  const m=Math.min(1,Math.max(0,(k-.25)/.75)),sm=m*m*(3-2*m),ang=sm*.45,rad=9.5;
  cam.clearViewOffset();cam.updateProjectionMatrix();cam.position.set(Math.sin(ang)*rad*sm,3.4+.4*sm,(1-sm)*0+sm*(CZ+Math.cos(ang)*rad));
  cam.lookAt(new THREE.Vector3(0,3.4,-100).lerp(new THREE.Vector3(0,-1.9,CZ+.5),sm));cam.updateMatrixWorld(true)}}
});
