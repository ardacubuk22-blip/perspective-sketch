import {start,THREE} from '../lessons/street-path.mjs?v=order1';
const RX=2,RH=2.8,BACK=-9,NEAR=-6.5,SILL=1,TOPW=2.1,W1=-6.8,W2=-8.2;
const VP={vp:[0,0,-1]};
start({
 key:'ps-play-l5',voice:'./voice/',voiceV:1,practice:'l5',worksheet:'../../worksheets/play-level-5.pdf',kicker:'Level 5 · Inside one-point',title:'The Quiet Room',
 lead:'Stand inside a room. The back wall faces you, everything else runs to one point. Then carry a window’s height along the wall — measured on the back wall, where sizes are true.',
 learn:['Room box','Carry heights to the VP','True sizes on the back wall'],
 resultTitle:'A room you can walk into.',resultText:'You built the room from the back wall and carried the window height along lines to the VP. That is how every interior starts.',
 prev:{href:'../level-4/',label:'Level 4'},next:{href:'../level-6/',label:'Level 6'},
 cam:{pos:[0,1.45,0],look:[0,1.45,-100]},horizon:true,seed:57,exposure:1.05,
 fit:[[-RX,0,NEAR],[RX,0,NEAR],[-RX,RH,NEAR],[RX,RH,NEAR]],
 steps:[
  {type:'vp',dir:[0,0,-1],title:'Find the vanishing point',text:'Follow the floorboards. They all run back to one point at eye level. Tap it.',hintSegs:[[[-.9,0,-3],[-.9,0,-8.5]],[[.9,0,-3],[.9,0,-8.5]]]},
  {type:'given',paper:true,title:'The back wall',text:'The back wall faces you, so its edges stay horizontal and vertical. It is drawn for you.',lines:[{a:[-RX,0,BACK],b:[RX,0,BACK],kind:'horizontal'},{a:[-RX,RH,BACK],b:[RX,RH,BACK],kind:'horizontal'},{a:[-RX,0,BACK],b:[-RX,RH,BACK],kind:'vertical'},{a:[RX,0,BACK],b:[RX,RH,BACK],kind:'vertical'}]},
  {type:'line',a:VP,b:[-RX,0,NEAR],kind:'vp',title:'Floor, left',text:'Ruler on the VP, through the bottom-left corner of the back wall, out toward you.'},
  {type:'line',a:VP,b:[RX,0,NEAR],kind:'vp',title:'Floor, right',text:'From the VP through the bottom-right corner.'},
  {type:'line',a:VP,b:[-RX,RH,NEAR],kind:'vp',title:'Ceiling, left',text:'From the VP through the top-left corner.'},
  {type:'line',a:VP,b:[RX,RH,NEAR],kind:'vp',title:'Ceiling, right',text:'From the VP through the top-right corner. Your room box is done.'},
  {type:'given',title:'Measure on the back wall',text:'The window is 1 m above the floor and 1.1 m tall. Measure it on the back wall, where sizes are true.',lines:[{a:[RX-.18,SILL,BACK],b:[RX,SILL,BACK],kind:'horizontal'},{a:[RX-.18,TOPW,BACK],b:[RX,TOPW,BACK],kind:'horizontal'}],measure:[{a:[RX,0,BACK],b:[RX,SILL,BACK],label:'1 m'},{a:[RX,SILL,BACK],b:[RX,TOPW,BACK],label:'1.1 m'}]},
  {type:'line',a:VP,b:[RX,SILL,NEAR],kind:'vp',title:'Carry the sill',text:'From the VP through the lower mark, onto the right wall. The height travels with the line.'},
  {type:'line',a:VP,b:[RX,TOPW,NEAR],kind:'vp',title:'Carry the top',text:'From the VP through the upper mark.'},
  {type:'line',a:[RX,SILL,W1],b:[RX,TOPW,W1],kind:'vertical',title:'Window, near edge',text:'A vertical between your two lines. Verticals stay vertical, even on a side wall.'},
  {type:'line',a:[RX,SILL,W2],b:[RX,TOPW,W2],kind:'vertical',title:'Window, far edge',text:'One more vertical, closer to the back wall. The window is ready.'}
 ],
 build({THREE,scene,tex,rand,mat}){
  scene.add(new THREE.HemisphereLight('#fff3e2','#6a5646',1.25));
  const lamp=new THREE.PointLight('#ffc98a',7,12,1.6);lamp.position.set(-1.3,1.7,-7.8);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);scene.add(lamp);
  const boards=tex(256,512,(g)=>{for(let i=0;i<8;i++){const v=rand()*24;g.fillStyle=`rgb(${150+v|0},${104+v|0},${66+v*.6|0})`;g.fillRect(i*32,0,32,512);g.fillStyle='rgba(60,35,20,.5)';g.fillRect(i*32,0,1.5,512);const cut=rand()*512;g.fillRect(i*32,cut,32,1.5);for(let k=0;k<40;k++){g.fillStyle='rgba(90,55,30,.12)';g.fillRect(i*32+rand()*32,rand()*512,1,10+rand()*40)}}});boards.repeat.set(1,2.2);
  const plaster=tex(256,256,(g)=>{g.fillStyle='#e9dcc6';g.fillRect(0,0,256,256);for(let i=0;i<1600;i++){g.fillStyle=`rgba(${rand()<.5?255:150},${rand()<.5?240:130},${rand()<.5?220:110},.07)`;g.fillRect(rand()*256,rand()*256,2+rand()*3,2+rand()*3)}});plaster.repeat.set(3,2);
  const L=-BACK+1;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(RX*2,L),new THREE.MeshStandardMaterial({map:boards,roughness:.7}));floor.rotation.x=-Math.PI/2;floor.position.set(0,0,BACK+L/2);floor.receiveShadow=true;scene.add(floor);
  const wallM=new THREE.MeshStandardMaterial({map:plaster,color:'#efe2cc',roughness:.95});
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(RX*2,L),new THREE.MeshStandardMaterial({color:'#f2e8d8',roughness:1}));ceil.rotation.x=Math.PI/2;ceil.position.set(0,RH,BACK+L/2);scene.add(ceil);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(RX*2,RH),new THREE.MeshStandardMaterial({map:plaster,color:'#d9c3a3',roughness:.95}));back.position.set(0,RH/2,BACK);back.receiveShadow=true;scene.add(back);
  for(const s of[-1,1]){const w=new THREE.Mesh(new THREE.PlaneGeometry(L,RH),wallM);w.rotation.y=-s*Math.PI/2;w.position.set(s*RX,RH/2,BACK+L/2);w.receiveShadow=true;scene.add(w)}
  const skirting=mat('#6e4d34');for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.03,.12,L),skirting);b.position.set(s*(RX-.015),.06,BACK+L/2);scene.add(b)}{const b=new THREE.Mesh(new THREE.BoxGeometry(RX*2,.12,.03),skirting);b.position.set(0,.06,BACK+.015);scene.add(b)}
  // revealed: window, light, furniture
  const reveal=new THREE.Group();scene.add(reveal);
  const win=new THREE.Group();const wl=W1-W2,wh=TOPW-SILL;
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(wl,wh),new THREE.MeshBasicMaterial({color:'#cfe6ff',transparent:true,opacity:0}));glass.rotation.y=-Math.PI/2;glass.position.set(RX-.01,SILL+wh/2,(W1+W2)/2);win.add(glass);
  const frameM=new THREE.MeshStandardMaterial({color:'#f6f1e7',roughness:.6,transparent:true,opacity:0});
  for(const [y,len,vert] of[[SILL,wl,false],[TOPW,wl,false],[(SILL+TOPW)/2,wl,false]]){const f=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,len+.06),frameM);f.position.set(RX-.03,y,(W1+W2)/2);win.add(f)}
  for(const z of[W1,W2,(W1+W2)/2]){const f=new THREE.Mesh(new THREE.BoxGeometry(.06,wh,.06),frameM);f.position.set(RX-.03,SILL+wh/2,z);win.add(f)}
  scene.add(win);
  const sunIn=new THREE.SpotLight('#fff1d6',0,20,.5,.6,1.2);sunIn.position.set(RX+3,TOPW+2.4,(W1+W2)/2+1);sunIn.target.position.set(-.4,0,(W1+W2)/2+1.4);sunIn.castShadow=true;scene.add(sunIn,sunIn.target);
  const items=[];const add=(m,y)=>{m.userData.y=y;m.scale.setScalar(.0001);reveal.add(m);items.push(m);return m};
  const rug=add(new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,.02,40),mat('#a5503b')),0);rug.position.set(-.2,.011,-5.6);rug.userData.sz=.62;
  const shelf=new THREE.Group();const wood=mat('#7a5638');const sb=new THREE.Mesh(new THREE.BoxGeometry(.35,2,1.6),wood);sb.position.y=1;shelf.add(sb);for(let i=0;i<4;i++){for(let k=0;k<7;k++){const bk=new THREE.Mesh(new THREE.BoxGeometry(.25,.32+rand()*.1,.12),mat('book'+(k%4),{color:['#3f5f7a','#b35b3c','#d8b45c','#5b7a4a'][k%4],roughness:.8}));bk.position.set(.02,.3+i*.46,-.62+k*.2);shelf.add(bk)}}shelf.position.set(-RX+.2,0,-6.6);shelf.children.forEach(o=>o.castShadow=true);add(shelf,0);
  const chair=new THREE.Group();const seat=new THREE.Mesh(new THREE.BoxGeometry(.7,.45,.7),mat('#556b5d'));seat.position.y=.32;const backr=new THREE.Mesh(new THREE.BoxGeometry(.7,.7,.15),mat('#556b5d'));backr.position.set(0,.75,-.3);chair.add(seat,backr);chair.position.set(.9,0,-7.6);chair.rotation.y=-.5;chair.children.forEach(o=>o.castShadow=true);add(chair,0);
  const lampS=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,1.6,8),mat('#2d2a27'));pole.position.y=.8;const shade=new THREE.Mesh(new THREE.ConeGeometry(.28,.32,24,1,true),new THREE.MeshStandardMaterial({color:'#f3d9a8',emissive:'#ffbf6b',emissiveIntensity:.8,side:THREE.DoubleSide}));shade.position.y=1.7;lampS.add(pole,shade);lampS.position.set(-1.3,0,-7.8);add(lampS,0);
  return{win,glass,frameM,sunIn,items,lamp};
 },
 reveal:{duration:6,update(k,c){
  const cam=c.api.camera,a=Math.min(1,k/.35);c.glass.material.opacity=a*.9;c.frameM.opacity=a;c.sunIn.intensity=a*60;
  c.items.forEach((m,i)=>{const t=Math.min(1,Math.max(0,(k-.2-i*.09)/.25)),e=t<1?1-Math.pow(1-t,3)*Math.cos(t*4):1;const s=Math.max(.0001,e);m.scale.set(s,s,s*(m.userData.sz||1))});
  const m=Math.min(1,Math.max(0,(k-.3)/.7)),s=m*m*(3-2*m);cam.position.set(-.7*s,1.45,-2.6*s);cam.lookAt(new THREE.Vector3(0,1.45,-100).lerp(new THREE.Vector3(30,1.3,-40),s*.33));cam.updateMatrixWorld(true)}}
});
