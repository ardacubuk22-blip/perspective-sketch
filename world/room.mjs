import * as T from '../play/vendor/three.module.min.js';

// World units are metres. The entrance looks towards the featured drawing.
export function createRoom(canvas,images,inspect,failed){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.035,45);
 const targets=[],frames=[],resources=new Set(),events=[],held=new Map();
 let yaw=0,pitch=0,drag=null,raf=0,last=0,dead=false,paused=false;
 const keep=x=>{resources.add(x);return x};
 const on=(el,type,fn)=>{el.addEventListener(type,fn);events.push(()=>el.removeEventListener(type,fn))};
 const cube=keep(new T.BoxGeometry()),plane=keep(new T.PlaneGeometry());
 function mat(color,map=null){return keep(new T.MeshBasicMaterial({color,map}))}
 function piece(parent,geo,m,w,h,d,x,y,z){
  const o=new T.Mesh(geo,m);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o
 }
 const block=(parent,m,w,h,d,x,y,z)=>piece(parent,cube,m,w,h,d,x,y,z);
 const flat=(parent,m,w,h,x,y,z)=>piece(parent,plane,m,w,h,1,x,y,z);
 function texture(c){
  const t=keep(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t
 }
 function surface(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return texture(c)
 }
 const clamp=T.MathUtils.clamp;
 const depth=Math.max(9,3.6+Math.ceil((images.length-1)/2)*3.45);
 const half=3.65,height=4.25;
 camera.position.set(0,1.59,Math.min(depth-1,6.2));
 const brass=mat(0xc69654),walnut=mat(0x553829),trim=mat(0x30443d),white=mat(0xfff8e6),light=mat(0xfff9cf);
 const boards=surface(1024,1024,(g,w,h)=>{
  let seed=930;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  g.fillStyle='#72523c';g.fillRect(0,0,w,h);
  for(let i=0;i<16;i++)for(let j=-1;j<2;j++){
   const x=i*64,y=j*512+i%4*128;
   g.fillStyle='hsl(30 34% '+(51+rand()*10)+'%)';g.fillRect(x+1,y+1,63,511);
   for(let k=0;k<70;k++){
    g.fillStyle=rand()>.5?'#66351412':'#ffe1ae24';g.fillRect(x+rand()*62,y+rand()*380,1,rand()*130)
   }
  }
 });
 boards.wrapS=boards.wrapT=T.RepeatWrapping;boards.repeat.set(half*2/3.2,depth/3.2);
 flat(scene,mat(0xffffff,boards),half*2,depth,0,0,depth/2).rotation.x=-Math.PI/2;
 flat(scene,mat(0xe3dccd),half*2,depth,0,height,depth/2).rotation.x=Math.PI/2;
 const shadow=mat(0xffffff,surface(128,128,g=>{
  const grad=g.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#36190e99');grad.addColorStop(1,'#36190e00');g.fillStyle=grad;g.fillRect(0,0,128,128)
 }));shadow.transparent=true;shadow.depthWrite=false;
 function wall(x,z,angle,width,green){
  const group=new T.Group();group.rotation.y=angle;group.position.set(x,0,z);scene.add(group);
  const tex=surface(1024,512,(g,w,h)=>{
   const bg=g.createLinearGradient(0,0,0,h);
   (green?['#163a39','#36706a','#235550','#112f30']:['#ac9f8a','#e6dcc6','#e7dac2','#b9a892']).forEach((color,i)=>bg.addColorStop([0,.24,.78,1][i],color));
   g.fillStyle=bg;g.fillRect(0,0,w,h)
  });
  flat(group,mat(0xffffff,tex),width,height,0,height/2,0);
  for(const [y,h,m] of [[.09,.18,trim],[.185,.02,brass],[4.17,.16,trim],[4.07,.024,brass]])block(group,m,width,h,.055,0,y,.03);
  return group
 }
 const end=wall(0,0,0,half*2,true);
 wall(0,depth,Math.PI,half*2,true);
 const left=wall(-half,depth/2,Math.PI/2,depth,false),right=wall(half,depth/2,-Math.PI/2,depth,false);
 const glow=mat(0xffffff,surface(256,256,g=>{
  g.translate(128,104);g.scale(1,1.28);const grad=g.createRadialGradient(0,0,0,0,0,122);
  grad.addColorStop(0,'#fff9d9aa');grad.addColorStop(1,'#fff2cb00');g.fillStyle=grad;g.fillRect(-128,-128,256,256)
 }));glow.transparent=true;glow.depthWrite=false;
 function hang(parent,x,image,i){
  const group=new T.Group();group.position.set(x,1.66,0);parent.add(group);
  flat(group,glow,3.45,4,0,.42,.009);
  flat(group,shadow,3.4,2.4,.03,-.13,.012);
  block(group,walnut,2.36,1.86,.095,0,0,.068);
  flat(group,brass,2.29,1.79,0,0,.119);
  flat(group,white,2.24,1.74,0,0,.121);
  const picture=flat(group,mat(0xffffff,texture(image)),1.98,1.485,0,0,.125);
  picture.userData.id=i;targets.push(picture);frames.push(group);
  const tag=surface(256,68,g=>{g.fillStyle='#fff5dd';g.fillRect(0,0,256,68);g.fillStyle='#183f39';g.font='bold 34px sans-serif';g.fillText('STUDY   '+String(i+1).padStart(2,'0'),20,46)});
  flat(group,mat(0xffffff,tag),.49,.13,.91,-1.08,.04);
  block(group,brass,.035,.22,.28,0,1.19,.14);
  block(group,walnut,.85,.07,.1,0,1.1,.27);block(group,light,.76,.028,.1,0,1.065,.278)
 }
 if(!images.length){
  const welcome=surface(1200,400,g=>{
   g.fillStyle='#ffedbf';g.textAlign='center';g.font='italic 108px Georgia, serif';
   g.fillText('Your first exhibition',600,165);
   g.font='54px sans-serif';g.fillText('Finish a lesson, then draw freely',600,267);
   g.fillText('to hang your first study here.',600,337)
  });
  flat(end,mat(0xffffff,welcome),4.9,4.9/3,0,1.85,.05)
 }
 images.forEach((img,i)=>{
  if(!i)hang(end,0,img,0);
  else {const z=2.2+Math.floor((i-1)/2)*3.45;hang(i%2?left:right,(z-depth/2)*(i%2?-1:1),img,i)}
 });
 for(const side of [-1,1]){
  for(let j=0;j<4;j++)block(end,brass,.028,3.86,.04,side*(2.64+j*.12),2.12,.035);
  block(scene,trim,.09,.075,depth,side*2,4.1,depth/2);
  for(let z=1;z<depth;z+=2.1)block(scene,light,.105,.04,1.53,side*2,4.042,z);
  const x=side*2.32;
  flat(scene,shadow,1.55,.92,x,.007,.59).rotation.x=-Math.PI/2;
  block(scene,mat(0xb49a72),.59,.83,.59,x,.415,.6);
  block(scene,brass,.61,.04,.61,x,.84,.6);
  const vessel=new T.Mesh(keep(new T.LatheGeometry([[0,0],[.16,0],[.26,.26],[.22,.42],[.11,.52],[.11,.62],[0,.62]].map(([a,b])=>new T.Vector2(a,b)),24)),keep(new T.MeshStandardMaterial({color:side<0?0xce6b42:0xe8debf})));
  vessel.position.set(x,.86,.6);scene.add(vessel)
 }
 scene.add(new T.HemisphereLight(0xfff1ca,0x917054,1.7));const sun=new T.DirectionalLight(0xffedd0,2);sun.position.set(4,6,2);scene.add(sun);
 scene.updateMatrixWorld(true);
 function render(){
  if(dead||paused)return;
  camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera)
 }
 function resize(){
  if(dead)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.fov=clamp(2*Math.atan(.65/camera.aspect)*180/Math.PI,57,96);
  camera.updateProjectionMatrix();render()
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 const stop=()=>{held.clear();drag=null;cancelAnimationFrame(raf);raf=0;last=0};
 function tick(t){
  raf=0;if(!held.size||dead||paused)return;
  const dt=last?Math.min(.06,(t-last)/1000):.035;last=t;
  const input=new Set(held.values()),axis=(l,r)=>Number(input.has(l))-Number(input.has(r));
  yaw+=axis('left','right')*dt*1.65;
  const distance=axis('forward','back')*dt*2.1;
  camera.position.x=clamp(camera.position.x-Math.sin(yaw)*distance,-half+.8,half-.8);
  camera.position.z=clamp(camera.position.z-Math.cos(yaw)*distance,1.12,depth-.62);
  render();raf=requestAnimationFrame(tick)
 }
 function move(key,direction){
  if(!direction){held.delete(key);if(!held.size)stop();return}
  if(!paused&&!dead){held.set(key,direction);if(!raf)raf=requestAnimationFrame(tick)}
 }
 function focus(i){
  const frame=frames[i];if(!frame)return;
  stop();const center=frame.getWorldPosition(new T.Vector3()),normal=new T.Vector3(0,0,1).transformDirection(frame.matrixWorld);
  const dist=Math.min(4.7,1.42/Math.tan(camera.fov*Math.PI/360)/Math.min(1,camera.aspect));
  camera.position.copy(center).addScaledVector(normal,dist);yaw=Math.atan2(normal.x,normal.z);pitch=0;render()
 }
 function pick(x,y){
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),camera);
  const hit=ray.intersectObjects(targets,false)[0];if(hit)inspect(hit.object.userData.id)
 }
 on(canvas,'pointerdown',e=>{if(!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false}});
 on(canvas,'pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>5)drag.moved=true;
  if(drag.moved){yaw=drag.yaw+dx*.006;pitch=clamp(drag.pitch+dy*.004,-.73,.73);render()}
 });
 on(canvas,'pointerup',e=>{if(drag?.id===e.pointerId&&!drag.moved)pick(e.clientX,e.clientY);drag=null});
 on(canvas,'pointercancel',()=>drag=null);on(window,'blur',stop);on(document,'visibilitychange',stop);
 on(canvas,'webglcontextlost',e=>{e.preventDefault();if(!dead)failed()});
 resize();
 return {move,focus,stop,pause(value){stop();paused=value;if(!paused)resize()},
 dispose(){dead=true;stop();observer.disconnect();events.forEach(off=>off());resources.forEach(r=>r.dispose());renderer.dispose();renderer.forceContextLoss()}}
}
