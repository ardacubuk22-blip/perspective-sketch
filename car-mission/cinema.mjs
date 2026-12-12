// Original low-poly automotive study. Local Three.js r128, on-demand rendering.
export const SHAPE_KEY='ps-car-shape-v1';
const bounded=(n,a,b,d)=>typeof n==='number'&&Number.isFinite(n)?Math.min(b,Math.max(a,n)):d;
export function shapeSettings(v){return {length:bounded(v?.length,.88,1.14,1),roof:bounded(v?.roof,.78,1.24,1),width:bounded(v?.width,.9,1.14,1)};}
let library;
function getThree(){if(window.THREE)return Promise.resolve(window.THREE);if(!library)library=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='../lib/three-r128.min.js';script.onload=()=>window.THREE?resolve(window.THREE):reject(Error('3D library unavailable'));script.onerror=()=>reject(Error('3D library unavailable'));document.head.append(script)});return library;}
export async function createCinema(host,onLost){
 const T=await getThree(),renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.physicallyCorrectLights=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,60),car=new T.Group(),cabin=new T.Group(),wheelGroup=new T.Group();scene.add(car);car.add(cabin,wheelGroup);
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','Interactive 3D concept car');canvas.tabIndex=0;host.append(canvas);
 // Synthetic softbox environment generated in memory, no remote image assets.
 const envCanvas=document.createElement('canvas');envCanvas.width=512;envCanvas.height=256;const ctx=envCanvas.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#b2c3d3');grad.addColorStop(.45,'#53616c');grad.addColorStop(.65,'#272f39');grad.addColorStop(1,'#55585a');ctx.fillStyle=grad;ctx.fillRect(0,0,512,256);ctx.fillStyle='#fff8e8';ctx.fillRect(34,27,118,45);ctx.fillStyle='#e6efff';ctx.fillRect(255,58,170,36);ctx.fillStyle='#bcd5ef';ctx.fillRect(445,95,44,70);
 const tex=new T.CanvasTexture(envCanvas);tex.encoding=T.sRGBEncoding;tex.mapping=T.EquirectangularReflectionMapping;const pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromEquirectangular(tex);scene.environment=env.texture;tex.dispose();pmrem.dispose();
 const mat=(color,roughness=.45,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const paint=new T.MeshPhysicalMaterial({color:0xa63f36,roughness:.24,metalness:.48,clearcoat:1,clearcoatRoughness:.16,envMapIntensity:1.35});
 const glass=mat(0x243e4d,.16,.36),trim=mat(0x151d24,.44,.15),rubber=mat(0x171a1e,.93,0),alloy=mat(0xb8c5cd,.22,.85),brake=mat(0x843a29,.42,.4),lamp=mat(0xe4f1f6,.18,.15),tail=mat(0xa51d23,.2,.2);lamp.emissive.setHex(0x8cb9cc);lamp.emissiveIntensity=.3;tail.emissive.setHex(0xd11419);tail.emissiveIntensity=.25;
 const mesh=(geo,material,parent=car)=>{const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const box=(x,y,z,w,h,d,m,parent=car)=>{const o=mesh(new T.BoxGeometry(w,h,d),m,parent);o.position.set(x,y,z);return o;};
 // Profile includes open wheel arches. Extrusion bevel makes continuous rounded shoulder edges.
 const profile=new T.Shape();profile.moveTo(-1.78,.34);profile.bezierCurveTo(-1.82,.53,-1.69,.76,-1.35,.79);profile.bezierCurveTo(-.65,.87,.74,.87,1.39,.75);profile.quadraticCurveTo(1.79,.67,1.79,.40);profile.lineTo(1.53,.30);
 for(const x of [1.12,-1.12]){profile.lineTo(x+.35,.32);profile.absarc(x,.32,.35,0,Math.PI,false);profile.lineTo(x-.35,.29);}
 profile.lineTo(-1.55,.29);profile.lineTo(-1.78,.34);
 const shell=mesh(new T.ExtrudeGeometry(profile,{depth:1.02,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:.075,bevelThickness:.075,curveSegments:24}),paint);shell.position.z=-.51;
 // Smooth loft through tapered cabin cross sections. Glass and roof are separate strips.
 const sections=[[-.87,.83,.54],[-.63,1.14,.45],[-.32,1.24,.40],[.36,1.24,.40],[.61,1.13,.44],[.94,.83,.54]];
 const loft=(rows,material,parent)=>{const v=[],idx=[];for(const row of rows)for(const p of row)v.push(...p);const n=rows[0].length;for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;idx.push(a,a+1,b,a+1,b+1,b);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();return mesh(g,material,parent);};
 glass.side=T.DoubleSide;paint.side=T.DoubleSide;
 const rows=sections.map(([x,y,w])=>Array.from({length:17},(_,i)=>{const t=-Math.PI/2+i*Math.PI/16;return [x,y+.035*Math.cos(t),w*Math.sin(t)];}));loft(rows,glass,cabin);
 for(const side of [-1,1]){loft(sections.map(([x,y,w])=>[[x,.83,side*.54],[x,y,side*w]]),glass,cabin);const pillar=box(-.04,1.03,side*.47,.075,.40,.045,trim,cabin);pillar.rotation.z=-.08;}
 loft(sections.slice(2,4).map(([x,y,w])=>Array.from({length:17},(_,i)=>{const t=-Math.PI/2+i*Math.PI/16;return [x,y+.047*Math.cos(t)+.007,w*Math.sin(t)];})),paint,cabin);
 // Lower sill, inset intake, lamps, mirrors, visible wheel components.
 box(1.79,.39,0,.07,.19,.69,trim);box(-1.77,.39,0,.07,.12,.64,trim);
 for(const sign of [-1,1]){
  const head=box(1.69,.65,sign*.38,.18,.075,.25,lamp);head.rotation.y=sign*.16;
  box(-1.75,.64,sign*.36,.08,.07,.28,tail);
  box(0,.29,sign*.56,1.48,.07,.10,trim);box(.38,.72,sign*.586,.14,.025,.025,alloy);
  const mirror=mesh(new T.SphereGeometry(.10,20,12),paint,cabin);mirror.position.set(.57,.91,sign*.60);mirror.scale.set(1.25,.55,.7);
 }
 const wheels=[];
 for(const x of [-1.12,1.12])for(const side of [-1,1]){
  const group=new T.Group();group.position.set(x,.34,side*.57);wheelGroup.add(group);
  const tire=mesh(new T.TorusGeometry(.253,.082,12,48),rubber,group);
  const disc=mesh(new T.CylinderGeometry(.225,.225,.14,48),trim,group);disc.rotation.x=Math.PI/2;
  const rim=mesh(new T.TorusGeometry(.213,.022,8,48),alloy,group);rim.position.z=side*.09;
  const rotor=mesh(new T.CylinderGeometry(.17,.17,.018,36),alloy,group);rotor.rotation.x=Math.PI/2;rotor.position.z=side*.065;
  box(.12,.035,side*.08,.055,.12,.035,brake,group);
  const hub=mesh(new T.CylinderGeometry(.055,.055,.045,24),alloy,group);hub.rotation.x=Math.PI/2;hub.position.z=side*.10;
  const spokes=new T.Group();group.add(spokes);wheels.push({spokes,side});
 }
 let rimType='';
 function setRims(kind){if(kind===rimType)return;rimType=kind;for(const {spokes,side} of wheels){while(spokes.children.length){const o=spokes.children[0];spokes.remove(o);o.geometry.dispose();}const n=kind==='classic'?10:kind==='turbine'?12:5;for(let i=0;i<n;i++){const a=i*2*Math.PI/n,o=box(.132*Math.cos(a),.132*Math.sin(a),side*.104,.165,kind==='sport'?.045:.025,.035,alloy,spokes);o.rotation.z=a+(kind==='turbine'?.36:0);}}}
 const floorMat=mat(0x526369,.82,.05),floor=mesh(new T.PlaneGeometry(100,100),floorMat,scene);floor.rotation.x=-Math.PI/2;floor.position.y=-.025;floor.castShadow=false;
 const hemi=new T.HemisphereLight(0xd9eaff,0x5b5147,1.4);scene.add(hemi);
 const key=new T.DirectionalLight(0xfff1d6,3.3);key.position.set(3,6,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-4;key.shadow.camera.right=4;key.shadow.camera.top=4;key.shadow.camera.bottom=-4;key.shadow.normalBias=.035;scene.add(key);
 const fill=new T.DirectionalLight(0xaddaff,1.5);fill.position.set(-4,3,-3);scene.add(fill);
 let angle=.64,elevation=.28,zoom=1,disposed=false,drag=null,settings=shapeSettings(null);
 function draw(){if(disposed||host.hidden)return;const rect=host.getBoundingClientRect();if(rect.width<2||rect.height<2)return;renderer.setSize(Math.round(rect.width),Math.round(rect.height),false);camera.aspect=rect.width/rect.height;camera.fov=camera.aspect<1.25?42:34;camera.updateProjectionMatrix();const bounds=new T.Box3().setFromObject(car),center=bounds.getCenter(new T.Vector3()),forward=new T.Vector3(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)),right=new T.Vector3(Math.cos(angle),0,-Math.sin(angle)),up=new T.Vector3().crossVectors(forward,right),tanV=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tanH=tanV*camera.aspect;let fit=0;for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new T.Vector3(x,y,z).sub(center),d=p.dot(forward);fit=Math.max(fit,d+Math.abs(p.dot(right))/(tanH*.84),d+Math.abs(p.dot(up))/(tanV*.76));}camera.position.copy(center).addScaledVector(forward,Math.max(3,fit)*zoom);camera.lookAt(center);renderer.render(scene,camera);host.dataset.rendered='yes';}
 function update(color,opts,form){settings=shapeSettings(form);paint.color.set(color);paint.roughness=opts.finish==='matte'?.72:opts.finish==='satin'?.38:.19;paint.metalness=opts.finish==='metallic'?.52:.12;paint.clearcoat=opts.finish==='matte'?.08:opts.finish==='satin'?.45:1;setRims(opts.rims);car.scale.set(settings.length,1,settings.width);cabin.scale.y=settings.roof;cabin.position.y=.83*(1-settings.roof);
 const night=opts.light==='night',warm=opts.light==='warm';scene.background=new T.Color(night?0x172631:warm?0x9b8065:0x768d92);floorMat.color.set(night?0x273c4a:warm?0x806d58:0x657b7e);key.color.set(warm?0xffc186:0xfff1d6);key.intensity=night?1.3:3.3;fill.intensity=night?2.0:1.5;hemi.intensity=night?.65:1.4;paint.envMapIntensity=night?.8:1.35;draw();}
 canvas.addEventListener('pointerdown',e=>{if(drag||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,elevation};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;angle=drag.angle+(e.clientX-drag.x)*.009;elevation=Math.max(.12,Math.min(.8,drag.elevation+(e.clientY-drag.y)*.008));draw();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.82,Math.min(1.65,zoom*Math.exp(e.deltaY*.001)));draw();},{passive:false});
 const turn=()=>{angle+=Math.PI/6;draw();};canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')angle+=e.key==='ArrowLeft'?-.2:.2;else elevation=Math.max(.12,Math.min(.8,elevation+(e.key==='ArrowUp'?.1:-.1)));draw();}});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disposed=true;onLost();});
 const observer=new ResizeObserver(draw);observer.observe(host);
 function dispose(){disposed=true;observer.disconnect();const materials=new Set(),geometries=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material)});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());env.dispose();renderer.dispose();canvas.remove();}
 return {draw,update,turn,dispose,reset:()=>{angle=.64;elevation=.28;zoom=1;draw();}};
}
