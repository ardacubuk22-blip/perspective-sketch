import * as T from '../vendor/three.module.min.js';
import {profileToLathe,validArt} from './surface-geometry.mjs?v=28';
import {buildLoft,loftMesh,MAX_LOFTS,nearestRailHandle,deformLoft} from './freeform-loft.mjs';
import {makeAnchor,resolveAnchor} from './loft-ink.mjs';
import {hingeFrame,validWorkPlane} from './hinge-frame.mjs?v=28';
import {edgeSnap,endpointOnPlane} from './edge-join.mjs';
import {buildFace,faceMesh,MAX_FACES} from './planar-face.mjs';
import {analyzeShell} from './closed-shell.mjs';
let shellStatus={closed:false,reason:'empty',openEdges:0};
import {samplesBetween,smoothPoint,MAX_INK_POINTS,nextInkCapacity,sharpTurn} from './pen-motion.mjs';
import {INK_VERTICES as inkVertices,writeInkPatch,accumulateRange} from './ink-geometry.mjs';
let foldMode=false,foldBase=null,hingeDrag=null,hingeLine=null,hingeFace=null;
const pendingInk=new Set();let fillMode=false,drawOnLoft=false,reshapeDrag=null;let lastLoftHit=null,anchorMesh=null;const PX=.01,GRID=600;
const $=id=>document.getElementById(id),canvas=$('stage'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),KEY='ps-surface-studio-v1';
let data={shape:'blank',profile:null,strokes:[]},study=false,personal=null,personalHistory=null,personalRedo=null,redo=[],history=[],brush='ink',color='#2e2d2b',size=3,opacity=1,mode='draw',erase=false,grid=false,panel='',paper='#ffffff',light=1,drag=null,active=null,profile=[],profileDrag=null,noticeTimer,saveTimer,dirty=true;
const touches=new Map();let gesture=null,penId=null;
let renderer,scene,camera,surface,wire,hemi,sun,markGroup,activeMesh,yaw=0,pitch=0,distance=4.8,aspect=1,zoom=1,showClay=false;const textures=new Map();const yAxis=new T.Vector3(0,1,0),up=new T.Vector3(),across=new T.Vector3(),basis=new T.Matrix4();let savedView=null;const target=new T.Vector3(),cameraRight=new T.Vector3(),cameraUp=new T.Vector3();let smoothness=.82,filtered=null;const ZMIN=.12,ZMAX=1024;
const ray=new T.Raycaster(),ndc=new T.Vector2(),zAxis=new T.Vector3(0,0,1),matrix=new T.Matrix4(),quat=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3(),normal=new T.Vector3();
function tell(t){$('notice').textContent=t;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,2200)}
function captureWorkPlane(){if(data.shape!=='blank')return;const h=foldBase,p=h?{axis:h.axis,normal:h.n0.toArray(),depth:h.depth,viewDepth:h.viewDepth}:{axis:drawingAxis,normal:drawingNormal.toArray(),depth:drawingDepth,viewDepth};if(validWorkPlane(p))data.workPlane=p}
function persist(){try{captureWorkPlane();if(data.shape==='blank'&&!foldBase)data.cameraState={yaw,pitch,zoom,target:target.toArray()};localStorage.setItem(study?KEY+'-study':KEY,JSON.stringify(data));$('status').textContent=study?'Study saved':'Saved on device'}catch(e){$('status').textContent='Save failed · export JSON';tell('Save failed. Export an editable JSON backup.')}}function save(){clearTimeout(saveTimer);saveTimer=setTimeout(persist,220)}addEventListener('pagehide',()=>{if(saveTimer){clearTimeout(saveTimer);persist()}});
function dispose(obj){pendingInk.delete(obj);obj.dispose?.();obj.geometry?.dispose();if(Array.isArray(obj.material)){for(const m of obj.material)m.dispose()}else obj.material?.dispose()}
function treeGeometry(){
 // A single raycastable guide with trunk, branch and irregular overlapping crowns.
 const positions=[],normals=[];
 function append(g,x,y,z,sx,sy,sz,rot=0){
  g.scale(sx,sy,sz);g.rotateZ(rot);g.translate(x,y,z);
  const src=g.index?g.toNonIndexed():g;
  for(const a of src.attributes.position.array)positions.push(a);
  for(const a of src.attributes.normal.array)normals.push(a);
  if(src!==g)src.dispose();g.dispose();
 }
 append(new T.CylinderGeometry(.13,.20,1.35,16,6),0,-.61,0,1,1,1);
 append(new T.CylinderGeometry(.055,.095,.76,12,4),-.18,.02,0,1,1,1,.55);
 append(new T.CylinderGeometry(.05,.09,.70,12,4),.22,.06,0,1,1,1,-.48);
 for(const [x,y,z,sx,sy,sz] of [[-.49,.36,.04,.72,.60,.65],[.48,.42,.09,.70,.63,.64],[-.10,.86,-.12,.75,.69,.69],[.04,.34,.37,.68,.53,.57],[-.08,.20,-.40,.65,.54,.62]])append(new T.SphereGeometry(1,36,24),x,y,z,sx,sy,sz);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.computeBoundingSphere();return g
}
function houseGeometry(){
 const pos=[],nor=[];
 const add=g=>{const src=g.index?g.toNonIndexed():g;for(const a of src.attributes.position.array)pos.push(a);for(const a of src.attributes.normal.array)nor.push(a);if(src!==g)src.dispose();g.dispose()};
 const walls=new T.BoxGeometry(2.2,1.3,1.7);walls.translate(0,-.25,0);add(walls);
 const sh=new T.Shape();sh.moveTo(-1.25,.4);sh.lineTo(1.25,.4);sh.lineTo(0,1.3);sh.closePath();
 const roof=new T.ExtrudeGeometry(sh,{depth:1.95,bevelEnabled:false});roof.translate(0,0,-.975);add(roof);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.computeBoundingSphere();return g
}
function geometry(){switch(data.shape){case 'house':return houseGeometry();case 'blank':return new T.PlaneGeometry(6,6,12,12);case 'tree':return treeGeometry();case 'box':return new T.BoxGeometry(2,2,2,12,12,12);case 'cone':return new T.ConeGeometry(1.13,2.4,64,20);case 'torus':return new T.TorusGeometry(.88,.36,32,72);case 'cylinder':return new T.CylinderGeometry(.95,.95,2.3,64,20);case 'plane':return new T.PlaneGeometry(2.45,2.45,24,24);case 'custom':return new T.LatheGeometry(data.profile.map(p=>new T.Vector2(p.x,p.y)),80);default:return new T.SphereGeometry(1.19,72,40)}}
let outline=null;
function setSurface(){hideFoldChip();setFoldMode(false);drawOnLoft=false;if(surface){scene.remove(surface,wire);dispose(surface);dispose(wire)}if(outline){scene.remove(outline);dispose(outline);outline=null}const geo=geometry();surface=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#e5dfce',roughness:.9,side:T.DoubleSide}));surface.material.colorWrite=showClay&&data.shape!=='blank';surface.material.depthWrite=data.shape!=='blank';surface.renderOrder=0;scene.add(surface);wire=new T.LineSegments(new T.WireframeGeometry(geo),new T.LineBasicMaterial({color:'#847c68',transparent:true,opacity:.14,depthWrite:false}));wire.scale.setScalar(1.0009);wire.renderOrder=1;scene.add(wire);wire.visible=grid;if(data.shape==='house'||data.shape==='box'){outline=new T.LineSegments(new T.EdgesGeometry(geo,25),new T.LineBasicMaterial({color:'#4a3d2e',transparent:true,opacity:1,depthWrite:false}));outline.renderOrder=2;wire.material.opacity=.05;outline.visible=grid;scene.add(outline)}if(data.shape==='blank')resetDrawingPlane();dirty=true}
const layerPicker=$('layers'),isolate=$('isolate');
const currentLayer=()=>data.layer??0;
const owns=s=>(s.layer??0)===currentLayer();
const visibleInk=s=>!data.solo||owns(s);
function syncLayers(){
 const list=(data.folds||[]).map((f,i)=>({f,id:i+1})).filter(e=>validWorkPlane(e.f.plane));
 $('sheets').hidden=!list.length||data.shape!=='blank'||!!foldBase;
 const signature=list.map(e=>e.id+':'+e.f.angle).join(',');
 if(layerPicker.dataset.sig!==signature){
  layerPicker.dataset.sig=signature;
  layerPicker.replaceChildren(new Option('Layer 1','0'));
  list.forEach(({f,id},i)=>layerPicker.add(new Option('Layer '+(i+2)+' · '+Math.round(f.angle)+'°',String(id))));
 }
 layerPicker.value=String(currentLayer());
 isolate.setAttribute('aria-pressed',String(!!data.solo));
 isolate.textContent=data.solo?'Show all':'Solo';
}
function planeRecord(){return {axis:drawingAxis,depth:drawingDepth,normal:drawingNormal.toArray(),viewDepth}}
function enterLayer(i){
 if(drag||active||foldBase||reshapeDrag){syncLayers();return}
 const f=data.folds[i-1],p=i?f?.plane:data.basePlane;
 if(!validWorkPlane(p)){tell('This older angle has no saved plane.');syncLayers();return}
 data.layer=i;data.workPlane=p;drawOnLoft=false;modeSet('draw');resetDrawingPlane();
 const n=drawingNormal;pitch=Math.asin(clamp(n.y,-.999999,.999999));yaw=Math.atan2(n.x,n.z);
 const edge=f||data.folds.find(x=>x.parent===0);
 if(edge)target.copy(V3(edge.a)).lerp(V3(edge.b),.5);
 cameraUpdate();rebuild();update();save()
}
layerPicker.onchange=()=>enterLayer(+layerPicker.value);
isolate.onclick=()=>{if(drag||active||foldBase)return;data.solo=!data.solo;rebuild();update();save()};
function scaleReadout(){
 const el=$('measure');
 el.hidden=data.shape!=='blank'||(zoom<1.5&&!foldBase);
 if(el.hidden)return;
 const x=innerWidth/2,y=innerHeight/2;
 const onPlane=x=>{const r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*x/innerWidth-1,0),camera);return r.ray.intersectPlane(paperPlane,new T.Vector3())};
 const a=onPlane(x-40),b=onPlane(x+40);
 const fmt=n=>Number(n.toPrecision(4))+' u';
 el.textContent=foldBase?'Edge '+fmt(foldBase.A.distanceTo(foldBase.B)):a&&b?fmt(a.distanceTo(b)):'';
 el.hidden=!el.textContent;el.classList.toggle('edge',!!foldBase);
}

function cameraUpdate(){queueMicrotask(scaleReadout);queueMicrotask(gizmoUpdate);const r=Math.max(2.1,distance/Math.max(.12,Math.min(zoom,2)));camera.position.set(r*Math.sin(yaw)*Math.cos(pitch),r*Math.sin(pitch),r*Math.cos(yaw)*Math.cos(pitch)).add(target);camera.lookAt(target);camera.zoom=zoom*r/distance;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);if(drawingAxis==='view'&&data.shape==='blank'&&!active&&!data.strokes.length&&!data.folds?.length&&!hingeDrag&&!foldBase)alignViewPlane();$('view-zoom').textContent=Math.round(zoom*100)+'%';canvas.dataset.view=[yaw,pitch,zoom,target.x,target.y,target.z].map(n=>n.toFixed(4)).join(',');dirty=true}
function pan(dx,dy){cameraRight.setFromMatrixColumn(camera.matrixWorld,0);cameraUp.setFromMatrixColumn(camera.matrixWorld,1);const world=2*camera.position.distanceTo(target)*Math.tan(T.MathUtils.degToRad(21))/(Math.max(1,innerHeight)*camera.zoom);target.addScaledVector(cameraRight,-dx*world).addScaledVector(cameraUp,dy*world);if(target.length()>84)target.setLength(84);cameraUpdate()}
function zoomAnchor(x,y){const b=canvas.getBoundingClientRect();ndc.set((x-b.left)/b.width*2-1,-(y-b.top)/b.height*2+1);ray.setFromCamera(ndc,camera);const plane=new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),target);
 if(data.shape==='blank'&&!foldBase&&Math.abs(ray.ray.direction.dot(drawingNormal))>.15){
  const point=ray.ray.intersectPlane(paperPlane,new T.Vector3());
  if(point&&point.distanceTo(target)<distance*2)return point
 }
 return ray.ray.intersectPlane(plane,new T.Vector3())}
function zoomBy(f,x=null,y=null){const anchor=x===null?null:zoomAnchor(x,y);zoom=clamp(zoom*f,ZMIN,ZMAX);cameraUpdate();if(anchor){const after=zoomAnchor(x,y);if(after){target.add(anchor.sub(after));if(target.length()>84)target.setLength(84);cameraUpdate()}}}
function fitDistance(){const radius=data.shape==='house'?2.05:data.shape==='box'?1.75:data.shape==='tree'?1.65:1.36;const half=Math.atan(Math.tan(T.MathUtils.degToRad(21))*Math.min(aspect,1));distance=Math.max(4.6,radius/Math.sin(half)*1.16)}
function resize(){aspect=innerWidth/innerHeight;fitDistance();camera.aspect=aspect;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.setSize(innerWidth,innerHeight,false);cameraUpdate()}
// On devices without WebGL2 keep the same camera, ray casting and world ink.
function softwareInk(){
 const ctx=canvas.getContext('2d'),v=new T.Vector3();let ratio=1;
 function point(p){
  v.fromArray(p).project(camera);
  return v.z>=-1&&v.z<=1?[(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]:null;
 }
 function path(points,breaks){
  ctx.beginPath();let start=true,j=0;
  for(let i=0;i<points.length;i++){
   if(breaks?.[j]===i){start=true;j++}
   const xy=point(points[i]);if(!xy){start=true;continue}
   if(start){ctx.moveTo(...xy);ctx.lineTo(...xy);start=false}else ctx.lineTo(...xy);
  }
 }
 function ink(s){
  ctx.strokeStyle=s.color;ctx.globalAlpha=s.opacity;
  ctx.lineWidth=Math.max(.75,s.size*.44*zoom*(s.inkScale??1));
  path(s.points,s.breaks);ctx.stroke()
 }
 return {setPixelRatio(r){ratio=r},setSize(w,h){canvas.width=w*ratio;canvas.height=h*ratio},
 render(){
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
  ctx.lineCap=ctx.lineJoin='round';
  if(hingeFace){
   const p=hingeFace.geometry.attributes.position;
   path([0,1,2,5].map(i=>v.fromBufferAttribute(p,i).toArray()));
   ctx.fillStyle='#698ab229';ctx.fill()
  }
  data.strokes.filter(visibleInk).forEach(ink);if(active)ink(active);
  ctx.globalAlpha=1;ctx.setLineDash([6,5]);ctx.strokeStyle='#627186';ctx.lineWidth=1.3;
  for(const f of shownEdges()){path([f.a,f.b]);ctx.stroke()}
  if(hingeLine){path([0,1].map(i=>v.fromBufferAttribute(hingeLine.geometry.attributes.position,i).toArray()));ctx.stroke()}
  ctx.setLineDash([])
 }}
}
function init(){
 renderer=canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"})?new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'}):softwareInk();renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 scene=new T.Scene();camera=new T.PerspectiveCamera(42,1,.05,240);hemi=new T.HemisphereLight('#fff7e8','#8b9290',1.55);sun=new T.DirectionalLight('#fff0cf',2.5);sun.position.set(-3,4,5);scene.add(hemi,sun);
 markGroup=new T.Group();scene.add(markGroup);try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(validArt(saved)&&!(saved.shape==='sphere'&&!saved.strokes.length)){data=saved;history=(data.lofts?.length||data.faces?.length)?[]:data.strokes.map((stroke,index)=>({type:'add',stroke,index}));if(data.shape!=='blank'){yaw=.38;pitch=.14;grid=true;showClay=true}}}catch(e){}
 if(data.shape==='blank'){yaw=0;pitch=0;if(validWorkPlane(data.workPlane)){const n=data.workPlane.normal;yaw=Math.atan2(n[0],n[2]);pitch=clamp(Math.asin(n[1]),-1.55,1.55)}}setSurface();const cs=data.cameraState;
 if(cs&&Array.isArray(cs.target)&&cs.target.length===3&&[...cs.target,cs.zoom,cs.pitch,cs.yaw].every(Number.isFinite)){
 target.fromArray(cs.target);zoom=clamp(cs.zoom,ZMIN,ZMAX);pitch=cs.pitch;yaw=cs.yaw
 }rebuild();resize();planeVisuals();addEventListener('resize',resize);modeSet('draw');drawProfile();requestAnimationFrame(frame);
}
function flushInk(){for(const m of pendingInk){const range=m.userData.inkRange,attr=m.geometry.attributes.position;if(range){if(typeof attr.addUpdateRange==='function')attr.addUpdateRange(range.start,range.end-range.start);attr.needsUpdate=true}m.userData.inkRange=null}pendingInk.clear()}
function frame(){if(reshapeDrag?.pending){const r=reshapeDrag,next=r.pending;r.pending=null;if(r.deferInk){if(previewLoft(r.mesh,next))r.after=next}else{const changes=attachedProjection(r.index,next);if(changes&&previewLoft(r.mesh,next)){applyAttached(changes);r.after=next}}}if(dirty){flushInk();renderer.render(scene,camera);dirty=false}requestAnimationFrame(frame)}
const paperPlane=new T.Plane(new T.Vector3(0,0,1),0),paperHit=new T.Vector3();
let drawingAxis='view',drawingDepth=0,viewDepth=0,snapEnabled=false;
const drawingNormal=new T.Vector3(0,0,1);
const AXIS_COL={front:'#3f9a5b',side:'#c8483c',top:'#3b6fc4',view:'#8a6d4f',fold:'#c0703a'};let planeFill=null,planeEdge=null,ground=null;
function planeVisuals(){
 if(!planeFill){planeFill=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({color:'#3f9a5b',transparent:true,opacity:.05,depthWrite:false,side:T.DoubleSide}));planeFill.renderOrder=-1;
  const e=new T.BufferGeometry().setFromPoints([[-3,-3],[3,-3],[3,3],[-3,3],[-3,-3]].map(([x,y])=>new T.Vector3(x,y,0)));planeEdge=new T.Line(e,new T.LineBasicMaterial({color:'#3f9a5b',transparent:true,opacity:.55,depthWrite:false}));
  ground=new T.GridHelper(6,12,'#b9ad99','#d8cfbf');ground.material.transparent=true;ground.material.opacity=.45;ground.material.depthWrite=false;ground.position.y=-1.5;ground.renderOrder=-2;scene.add(planeFill,planeEdge,ground)}
 const on=data.shape==='blank';const c=AXIS_COL[drawingAxis]||AXIS_COL.view;
 for(const m of [planeFill,planeEdge]){m.visible=on&&grid&&drawingAxis!=='fold';m.material.color.set(c);m.quaternion.setFromUnitVectors(zAxis,drawingNormal);m.position.copy(drawingNormal).multiplyScalar(drawingDepth)}
 ground.visible=on&&grid&&drawingAxis!=='top';dirty=true
}
function syncDrawingPlane(){
 paperPlane.set(drawingNormal,-drawingDepth);if(scene)planeVisuals();
 if(data.shape==='blank'&&wire){wire.quaternion.setFromUnitVectors(zAxis,drawingNormal);wire.position.copy(drawingNormal).multiplyScalar(drawingDepth);wire.visible=grid;dirty=true}
}
function alignViewPlane(){drawingNormal.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize();drawingDepth=clamp(drawingNormal.dot(target)+viewDepth,-3,3);syncDrawingPlane()}
function resetDrawingPlane(){const p=data.workPlane;if(validWorkPlane(p)){drawingAxis=p.axis;drawingNormal.fromArray(p.normal);drawingDepth=p.depth;viewDepth=p.viewDepth;syncDrawingPlane();return}drawingAxis='view';viewDepth=0;alignViewPlane()}
function selectDrawingPlane(axis){if(drag||active)return;hideFoldChip();setFoldMode(false);drawOnLoft=false;
 if(data.shape!=='blank'){tell('Open a blank spatial sketch first.');return}
 if(drag||active)return;
 drawingAxis=axis;
 if(axis==='front')drawingNormal.set(0,0,1);
 else if(axis==='side')drawingNormal.set(1,0,0);
 else if(axis==='top')drawingNormal.set(0,1,0);
 else {viewDepth=0;alignViewPlane()}
 const look=camera.position.clone().sub(target).normalize();
 if(Math.abs(look.dot(drawingNormal))<.3){if(axis==='top'){pitch=.62}else if(axis==='side'){yaw=Math.PI/2-.62;pitch=.3}else{yaw=.62;pitch=.3}}
 syncDrawingPlane();cameraUpdate();update();open('');modeSet('draw');save()
}
function hit(x,y){lastLoftHit=null;const b=canvas.getBoundingClientRect();ndc.set((x-b.left)/b.width*2-1,-(y-b.top)/b.height*2+1);ray.setFromCamera(ndc,camera);if(data.shape==='blank'){if(drawOnLoft&&!fillMode&&!foldMode){const h=rayLoft();if(!h)return null;const index=h.object.userData.loftIndex;if(active&&active.loftIndex!==undefined&&active.loftIndex!==index)return null;const p=sampleHit(h,ray.ray.direction);if(active){if(!anchorMesh||anchorMesh.index!==index)anchorMesh={index,mesh:loftMesh(data.lofts[index])};const a=makeAnchor(anchorMesh.mesh,h.faceIndex,p.slice(0,3),p.slice(3,6));if(!a)return null;lastLoftHit={index,a}}return p}const p=ray.ray.intersectPlane(paperPlane,paperHit);if(!p||Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>48||Math.abs(ray.ray.direction.dot(drawingNormal))<.08)return null;const sign=ray.ray.direction.dot(drawingNormal)>0?-1:1;return [p.x,p.y,p.z,drawingNormal.x*sign,drawingNormal.y*sign,drawingNormal.z*sign]}const h=ray.intersectObject(surface,false)[0];if(!h||!h.face)return null;return sampleHit(h,ray.ray.direction)}
function sampleHit(h,direction){const n=(h.normal||h.face.normal).clone().transformDirection(h.object.matrixWorld).normalize();if(n.dot(direction)>0)n.negate();return [h.point.x,h.point.y,h.point.z,n.x,n.y,n.z]}
function markGeo(kind){
 if(kind==='leaf'){
  // Each stamp is a tiny cluster, with angular edges, a center ridge and varied pigment.
  const vertices=[],colors=[];let seed=8291;const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<7;i++){const theta=i*2.399963,r=.12+.24*rand(),cx=Math.cos(theta)*r,cy=Math.sin(theta)*r,turn=theta+rand(),s=.14+.12*rand(),c=.55+.43*rand();
   const rim=[[-1,0],[-.42,.52],[.32,.74],[1,.05],[.27,-.62],[-.48,-.40]];
   const p=rim.map(([x,y])=>[cx+(x*Math.cos(turn)-y*Math.sin(turn))*s,cy+(x*Math.sin(turn)+y*Math.cos(turn))*s,.01+rand()*.015]);
   for(let k=0;k<p.length;k++){vertices.push(cx,cy,.07,...p[k],...p[(k+1)%p.length]);for(const v of [c, c*(.78+.18*rand()),c*(.83+.14*rand())])colors.push(v,v,v)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo
 }
 if(kind==='bark'){const sh=new T.Shape();sh.moveTo(-.31,-.49);sh.lineTo(.13,-.5);sh.lineTo(.37,-.32);sh.lineTo(.25,-.10);sh.lineTo(.42,.16);sh.lineTo(.12,.48);sh.lineTo(-.19,.43);sh.lineTo(-.38,.23);sh.lineTo(-.22,.02);sh.closePath();return new T.ShapeGeometry(sh)}
 return new T.CircleGeometry(.5,kind==='ink'?20:14)
}
function brushTexture(kind){if(textures.has(kind))return textures.get(kind);const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),im=g.createImageData(64,64);let seed=217;for(let y=0;y<64;y++)for(let x=0;x<64;x++){seed=seed*16807%2147483647;const n=seed/2147483647,d=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5),a=kind==='graphite'?Math.max(0,1-d)*(.12+.88*n):Math.max(0,1-d*d)*(.8+.2*n);const i=(y*64+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=Math.round(a*255)}g.putImageData(im,0,0);const t=new T.CanvasTexture(c);textures.set(kind,t);return t}
// Connected ink patches preserve the artist's 3D surface coordinates.
function meshFor(s,capacity){if(s.brush==='ink'&&s.continuous===true){const geo=new T.BufferGeometry(),attr=new T.BufferAttribute(new Float32Array(Math.max(1,capacity)*inkVertices*3),3);attr.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',attr);geo.setDrawRange(0,0);const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:s.color,side:T.DoubleSide,transparent:s.opacity<.99,opacity:s.opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));m.frustumCulled=false;m.renderOrder=2;m.userData.continuous=true;return m}const m=new T.InstancedMesh(markGeo(s.brush),new T.MeshBasicMaterial({color:s.color,vertexColors:s.brush==='leaf',transparent:s.opacity<.99||['wash','graphite'].includes(s.brush),map:['wash','graphite'].includes(s.brush)?brushTexture(s.brush):null,opacity:s.brush==='wash'?s.opacity*.32:s.opacity,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),Math.max(1,capacity));m.count=0;m.frustumCulled=false;m.renderOrder=2;return m}
function put(m,s,i){const p=s.points[i];if(!p)return;if(m.userData.continuous){let attr=m.geometry.attributes.position;const required=i+1,capacity=attr.count/inkVertices;if(required>capacity){const old=m.geometry,g=new T.BufferGeometry();const next=new T.BufferAttribute(new Float32Array(nextInkCapacity(capacity,required)*inkVertices*3),3);next.setUsage(T.DynamicDrawUsage);next.array.set(attr.array);g.setAttribute('position',next);m.geometry=g;old.dispose();attr=next;m.userData.inkRange=null}const offset=i*inkVertices*3;writeInkPatch(attr.array,offset,s.points[i-1],p,s.size*(s.inkScale??1),Array.isArray(s.breaks)&&s.breaks.includes(i),.009*(s.inkScale??1));m.userData.inkRange=accumulateRange(m.userData.inkRange,offset,inkVertices*3);pendingInk.add(m);m.geometry.setDrawRange(0,(i+1)*inkVertices);return}normal.set(p[3],p[4],p[5]).normalize();pos.set(p[0],p[1],p[2]).addScaledVector(normal,.006+Math.min(.008,i*.000004));quat.setFromUnitVectors(zAxis,normal);
 const pressure=.55+.9*p[6],w=s.size*.0045*pressure*(s.brush==='leaf'?1.75:1),angle=s.brush==='leaf'?i*2.399963:s.brush==='graphite'?i*1.618:0;
 if(s.brush==='bark'){
  up.copy(yAxis).addScaledVector(normal,-normal.y);if(up.lengthSq()<.001)up.set(0,0,1).addScaledVector(normal,-normal.z);up.normalize();across.crossVectors(up,normal).normalize();basis.makeBasis(across,up,normal);quat.setFromRotationMatrix(basis);
  quat.multiply(new T.Quaternion().setFromAxisAngle(zAxis,Math.sin(i*2.399)*.12));scale.set(w*.48,w*2.5,1)
 }else{if(angle)quat.multiply(new T.Quaternion().setFromAxisAngle(zAxis,angle));scale.set(w,s.brush==='leaf'?w*.87:w,s.brush==='leaf'?w:1)}
 matrix.compose(pos,quat,scale);m.setMatrixAt(i,matrix);
 if(s.brush==='leaf'||s.brush==='graphite'){const c=new T.Color('#ffffff');c.multiplyScalar(s.brush==='leaf'?(.72+((i*73)%97)/97*.28):(.66+((i*73)%97)/97*.34));m.setColorAt(i,c)}
 m.count=i+1;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
}
function addMesh(s){const m=meshFor(s,s.points.length);m.renderOrder=1;m.material.transparent=true;for(let i=0;i<s.points.length;i++)put(m,s,i);m.userData.stroke=true;m.userData.strokeRef=s;markGroup.add(m)}
function hasArtwork(){return !!(data.strokes.length||data.lofts?.length||data.faces?.length||data.fills?.length||data.folds?.length)}
function loftGeometry(l){const mesh=loftMesh(l);if(!mesh)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(mesh.positions,3));g.setIndex(mesh.indices);g.computeVertexNormals();g.computeBoundingSphere();return g}
function addFaceSet(){shellStatus=analyzeShell(data.faces);if(!shellStatus.closed){data.faces.forEach(addFace);return}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(shellStatus.positions,3));g.setIndex(shellStatus.indices);g.computeVertexNormals();g.computeBoundingSphere();for(const x of shellStatus.groups)g.addGroup(x.start,x.count,x.face);const materials=data.faces.map(f=>new T.MeshStandardMaterial({color:f.color,roughness:.76,metalness:0,flatShading:true,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));const m=new T.Mesh(g,materials);m.userData.closedShell=true;markGroup.add(m);m.updateMatrixWorld(true)}
function addFace(f,index){const mesh=faceMesh(f);if(!mesh)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(mesh.positions,3));g.setIndex(mesh.indices);g.computeVertexNormals();g.computeBoundingSphere();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:f.color,roughness:.85,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));m.userData.faceIndex=index;markGroup.add(m);m.updateMatrixWorld(true)}
function addLoft(l,index){const g=loftGeometry(l);if(!g)return;const m=new T.Mesh(g,new T.MeshStandardMaterial({color:l.color,roughness:.82,side:T.DoubleSide}));m.userData.loftIndex=index;markGroup.add(m);m.updateMatrixWorld(true)}
function rayLoft(){return ray.intersectObjects(markGroup.children.filter(m=>Number.isInteger(m.userData.loftIndex)),false)[0]||null}
function loftHitAt(x,y){const b=canvas.getBoundingClientRect();ndc.set((x-b.left)/b.width*2-1,-(y-b.top)/b.height*2+1);ray.setFromCamera(ndc,camera);return rayLoft()}
function attachedProjection(index,loft){const mesh=loftMesh(loft);if(!mesh)return null;const changes=[];for(const stroke of data.strokes){if(stroke.loftIndex!==index||!stroke.anchors)continue;const points=stroke.anchors.map((a,i)=>resolveAnchor(mesh,a,stroke.points[i][6]));if(points.some(p=>!p))return null;changes.push({stroke,points})}return changes}
function applyAttached(changes,commit=false){for(const {stroke,points} of changes){if(commit){stroke.points=points;continue}const m=markGroup.children.find(m=>m.userData.strokeRef===stroke);if(!m)continue;const preview={...stroke,points};for(let i=0;i<points.length;i++)put(m,preview,i)}dirty=true}
function previewLoft(mesh,loft){const geo=loftGeometry(loft);if(!geo)return false;mesh.geometry.dispose();mesh.geometry=geo;dirty=true;return true}
function reshapeStart(x,y){const h=loftHitAt(x,y);if(!h){tell('Touch a curved surface to reshape it.');return}const index=h.object.userData.loftIndex,l=data.lofts[index];if(l.paintLocked!==false){tell('Older surfaces with unbound ink are protected. Create a new surface to reshape with attached ink.');return}const handle=nearestRailHandle(l,h.point.toArray());if(!handle)return;const plane=new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),h.point),start=ray.ray.intersectPlane(plane,new T.Vector3());if(!start)return;const attached=data.strokes.filter(s=>s.loftIndex===index&&s.anchors),deferInk=attached.reduce((sum,s)=>sum+s.points.length,0)>8000;reshapeDrag={index,mesh:h.object,before:{...l},handle,plane,start,after:null,deferInk};if(deferInk){for(const m of markGroup.children)if(attached.includes(m.userData.strokeRef))m.visible=false;tell('Detailed ink updates when you release the surface.')}h.object.material.emissive.set('#564029');h.object.material.emissiveIntensity=.18;dirty=true}
function reshapeMove(x,y){const r=reshapeDrag;if(!r)return;const b=canvas.getBoundingClientRect();ndc.set((x-b.left)/b.width*2-1,-(y-b.top)/b.height*2+1);ray.setFromCamera(ndc,camera);const point=ray.ray.intersectPlane(r.plane,new T.Vector3());if(!point)return;const delta=point.sub(r.start);if(delta.length()>2)delta.setLength(2);const next=deformLoft(r.before,r.handle,delta.toArray());if(next)r.pending=next}
function reshapeEnd(cancel=false){const r=reshapeDrag;if(!r)return;reshapeDrag=null;r.mesh.material.emissive.set('#000000');if(r.deferInk)for(const m of markGroup.children)if(m.userData.strokeRef?.loftIndex===r.index)m.visible=true;const next=r.pending||r.after,changes=!cancel&&next?attachedProjection(r.index,next):null;if(!changes){previewLoft(r.mesh,r.before);const original=attachedProjection(r.index,r.before);if(original)applyAttached(original);dirty=true;return}const changed=next.rails.some((rail,k)=>rail.some((p,i)=>p.some((v,j)=>Math.abs(v-r.before.rails[k][i][j])>.0001)));if(changed){data.lofts[r.index].rails=next.rails;applyAttached(changes,true);history.push({type:'loft-reshape',index:r.index,before:r.before.rails,after:next.rails});redo=[];save()}rebuild();update();dirty=true}
function rebuild(){if(reshapeDrag)reshapeEnd(true);snapCache=null;for(const m of [...markGroup.children]){markGroup.remove(m);if(m.material?.map&&![...textures.values()].includes(m.material.map))m.material.map.dispose();dispose(m)}if(!Array.isArray(data.faces))data.faces=[];addFaceSet();if(!Array.isArray(data.lofts))data.lofts=[];data.lofts.forEach(addLoft);if(!data.lofts.length)drawOnLoft=false;if(!Array.isArray(data.fills))data.fills=[];for(const f of data.fills)if(visibleInk(f))addFill(f);if(!Array.isArray(data.folds))data.folds=[];for(const f of shownEdges())addFoldLine(f);for(const s of data.strokes)if(visibleInk(s))addMesh(s);dirty=true}
function update(){syncLayers();scaleReadout();const shellLabel=$('shell-status');if(shellLabel)shellLabel.textContent=shellStatus.closed?'Closed form · '+shellStatus.vertexCount+' vertices':data.faces?.length?(shellStatus.reason==='open'?shellStatus.openEdges+' open edges':'Separate faces · '+shellStatus.reason):'No faces yet';canvas.dataset.shell=String(shellStatus.closed);const faceButton=$('face-build');if(faceButton)faceButton.disabled=data.shape!=='blank'||!data.strokes.length||(data.faces?.length||0)>=MAX_FACES;canvas.dataset.faces=String(data.faces?.length||0);const done=$('reshape-done');if(done)done.hidden=mode!=='reshape';const edit=$('loft-reshape');if(edit){edit.disabled=data.shape!=='blank'||!data.lofts?.some(l=>l.paintLocked===false);edit.setAttribute('aria-pressed',String(mode==='reshape'))}const loftCount=data.lofts?.length||0;const build=$('loft-build'),paint=$('loft-draw');if(build)build.disabled=data.shape!=='blank'||data.strokes.length<2||loftCount>=MAX_LOFTS;if(paint){paint.disabled=data.shape!=='blank'||!loftCount;paint.setAttribute('aria-pressed',String(drawOnLoft&&data.shape==='blank'))}canvas.dataset.lofts=String(loftCount);canvas.dataset.shape=data.shape;canvas.dataset.plane=drawingAxis;canvas.dataset.depth=String(drawingDepth);const depthValue=drawingAxis==='view'?viewDepth:drawingDepth;$('plane-depth').value=depthValue;$('plane-depth-label').textContent=depthValue.toFixed(2);$('snap-toggle')?.setAttribute('aria-pressed',String(snapEnabled));$('plane-mode').textContent=data.shape==='blank'?({front:'Front',side:'Side',top:'Top',view:'Free view',fold:'Fold'}[drawingAxis]):'Surface';for(const b of document.querySelectorAll('[data-plane]')){b.disabled=data.shape!=='blank';b.setAttribute('aria-pressed',String(drawingAxis===b.dataset.plane&&data.shape==='blank'))}$('plane-depth').disabled=data.shape!=='blank';canvas.dataset.guide=String(grid);$('clay').setAttribute('aria-pressed',String(showClay&&data.shape!=='blank'));$('clay').disabled=data.shape==='blank';$('study').textContent=study?'← My artwork':'Tree study';$('study').setAttribute('aria-pressed',String(study));$('brush-name').textContent=brush==='leaf'?'Leaf':brush==='graphite'?'Pencil':brush==='wash'?'Wash':brush==='bark'?'Bark':'Ink';$('color-swatch').style.background=color;$('size').value=size;$('size-label').textContent=size;$('opacity').value=opacity*100;$('color').value=color;$('pigment-hex').textContent=color.toUpperCase();$('draw-mode').setAttribute('aria-pressed',String(mode==='draw'));$('orbit-mode').setAttribute('aria-pressed',String(mode==='orbit'));$('pan-mode').setAttribute('aria-pressed',String(mode==='pan'));$('smoothness').value=Math.round(smoothness*100);$('eraser').setAttribute('aria-pressed',String(erase));$('guide').setAttribute('aria-pressed',String(grid));$('undo').disabled=!history.length;$('redo').disabled=!redo.length;for(const b of document.querySelectorAll('[data-brush]'))b.setAttribute('aria-pressed',String(b.dataset.brush===brush));for(const b of document.querySelectorAll('[data-shape]'))b.setAttribute('aria-pressed',String(b.dataset.shape===data.shape))}
function modeSet(v){if(drag||active||reshapeDrag)return;hideFoldChip();setFoldMode(false);if(v==='reshape'){drawOnLoft=false;setFoldMode(false);setViewTools(false)}if(v==='draw')setViewTools(false);mode=v;erase=false;if(v!=='draw')setFill(false);$('hint').textContent=v==='orbit'?'Drag to rotate freely. Pinch to move closer.':v==='pan'?'Drag to move the artwork in your view.':v==='reshape'?'Drag a curved surface to shape it. Two fingers orbit.':(data.shape==='blank'?(drawOnLoft?'Draw on the curved surface.':''):'Draw on the guide.');update()}
function setViewTools(on){const b=$('view-tools-toggle');if(!b)return;document.querySelector('.workspace-tools').classList.toggle('view-open',on);b.setAttribute('aria-expanded',String(on));b.setAttribute('aria-label',on?'Hide view tools':'Show view tools')}
$('view-tools-toggle')?.addEventListener('click',()=>{if(drag||active)return;setViewTools($('view-tools-toggle').getAttribute('aria-expanded')!=='true')});
$('ink-more')?.addEventListener('click',()=>{const b=$('ink-more'),on=b.getAttribute('aria-expanded')!=='true';$('ink-rail').classList.toggle('expanded',on);b.setAttribute('aria-expanded',String(on));b.setAttribute('aria-label',on?'Fewer ink tools':'More ink tools')});
function open(name){panel=panel===name?'':name;for(const p of document.querySelectorAll('[data-panel]'))p.hidden=p.dataset.panel!==panel;for(const b of document.querySelectorAll('[data-open]'))b.setAttribute('aria-expanded',String(b.dataset.open===panel));if(panel==='shape')drawProfile()}
addEventListener('keydown',e=>{if(e.key==='Escape'&&panel){const trigger=document.querySelector('[data-open="'+panel+'"]');open('');trigger?.focus()}else if(e.key==='Escape'&&!drag&&(foldBase||foldMode)){hideFoldChip();setFoldMode(false);update()}});
let missedSurface=false;
function penPressure(e){return e.pointerType==='pen'&&e.pressure>0?clamp(e.pressure,0,1):.5}
const snapV=new T.Vector3(),snapDir=new T.Vector3();let snapCache=null,snapKey='',snapStart=null,snapEnd=null,snapMarker=null;
function snapPoints(){const last=data.strokes.at(-1),key=data.strokes.length+':'+(last?last.points.length:0);if(snapCache&&key===snapKey)return snapCache;snapKey=key;const out=[];for(const st of data.strokes.filter(visibleInk)){const P=st.points;if(P.length<2)continue;out.push(P[0],P[P.length-1]);let prev=P[0];for(let i=3;i<P.length-3;i++){const a=P[i-3],b=P[i],c=P[i+3];const v1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v2=[c[0]-b[0],c[1]-b[1],c[2]-b[2]];const l1=Math.hypot(...v1),l2=Math.hypot(...v2);if(l1<1e-5||l2<1e-5)continue;if((v1[0]*v2[0]+v1[1]*v2[1]+v1[2]*v2[2])/(l1*l2)<.5&&Math.hypot(b[0]-prev[0],b[1]-prev[1],b[2]-prev[2])>.12){out.push(b);prev=b}}}snapCache=out;return out}
function nearestSnap(x,y,radius=24,planeTol=null){if((!snapEnabled&&!foldMode)||(drawOnLoft&&!foldMode)||data.shape!=='blank'||!data.strokes.length)return null;const r=canvas.getBoundingClientRect();let best=null,bd=radius;for(const p of [...snapPoints(),...guideSnaps,...foldSnaps()]){if(planeTol!==null&&Math.abs(drawingNormal.x*p[0]+drawingNormal.y*p[1]+drawingNormal.z*p[2]-drawingDepth)>planeTol)continue;snapV.set(p[0],p[1],p[2]).project(camera);if(snapV.z>1)continue;const d=Math.hypot((snapV.x+1)/2*r.width+r.left-x,(1-snapV.y)/2*r.height+r.top-y);if(d<bd){bd=d;best=p}}if(best&&!best.dirs){const g=guideSnaps.find(q=>Math.hypot(q[0]-best[0],q[1]-best[1],q[2]-best[2])<.04);if(g)best=g}return best}
function showSnap(p){if(!snapMarker){snapMarker=new T.Mesh(new T.RingGeometry(.8,1,32),new T.MeshBasicMaterial({color:'#c06a3c',transparent:true,opacity:.95,depthTest:false,side:T.DoubleSide}));snapMarker.renderOrder=9;scene.add(snapMarker)}if(!p){if(snapMarker.visible){snapMarker.visible=false;dirty=true}return}snapMarker.visible=true;snapMarker.position.set(p[0],p[1],p[2]);snapMarker.quaternion.copy(camera.quaternion);snapMarker.scale.setScalar(.035*camera.position.distanceTo(snapMarker.position)/camera.zoom);dirty=true}
function faceJoin(x,y,radius=12){if(data.shape!=='blank'||drawOnLoft||drawingAxis!=='fold')return null;const p=hit(x,y);if(!p)return null;const n=drawingNormal.toArray(),r=canvas.getBoundingClientRect();let best=null,bd=radius;const consider=q=>{if(!q)return;snapV.fromArray(q).project(camera);if(snapV.z>1)return;const d=Math.hypot((snapV.x+1)*r.width/2+r.left-x,(1-snapV.y)*r.height/2+r.top-y);if(d<bd){bd=d;best=q}};for(const q of snapPoints())consider(endpointOnPlane(q.slice(0,3),n,drawingDepth));for(const f of shownEdges())consider(edgeSnap(p.slice(0,3),f.a,f.b,n,drawingDepth));for(const f of data.faces||[])for(let i=0;i<f.points.length;i++){consider(endpointOnPlane(f.points[i],n,drawingDepth,.002));consider(edgeSnap(p.slice(0,3),f.points[i],f.points[(i+1)%f.points.length],n,drawingDepth,.002))}return best}
function hoverSnap(x,y){if(foldMode||foldBase||mode!=='draw'||erase||fillMode||data.shape!=='blank'){showSnap(null);return}showSnap(drawingAxis==='fold'?faceJoin(x,y,12):nearestSnap(x,y,active?16:18,active?.025:null))}
function snapSample(p){const sg=camera.getWorldDirection(snapDir).dot(drawingNormal)>0?-1:1;return [p[0],p[1],p[2],drawingNormal.x*sg,drawingNormal.y*sg,drawingNormal.z*sg]}
function startStroke(e){lastLoftHit=null;anchorMesh=null;filtered=null;missedSurface=false;snapStart=null;if(mode==='draw'&&data.shape==='blank'){if(drawingAxis==='view'&&!data.strokes.length&&!data.folds?.length)alignViewPlane();hideFoldChip();let sn=drawingAxis==='fold'?faceJoin(e.clientX,e.clientY,12):nearestSnap(e.clientX,e.clientY,16);if(sn&&!sn.dirs){sn=endpointOnPlane(sn.slice(0,3),drawingNormal.toArray(),drawingDepth,.018)}if(drawingAxis==='fold'){snapStart=sn}else if(sn&&sn.dirs){snapStart=sn}else if(sn){snapStart=sn}}if(data.strokes.length>=220){tell('Artwork limit reached. Export a backup or undo.');return}active={layer:currentLayer(),sx0:e.clientX,sy0:e.clientY,pendingDirs:snapStart&&snapStart.dirs?snapStart.dirs:null,brush,color,size,opacity,points:[],...(brush==='ink'?{continuous:true,breaks:[],inkScale:1/Math.max(1,zoom)}: {})};activeMesh=meshFor(active,active.continuous?128:900);activeMesh.renderOrder=1;activeMesh.material.transparent=true;markGroup.add(activeMesh);sample(e.clientX,e.clientY,e)}
function sample(x,y,e,force=false,pressure=penPressure(e)){
 if(!active)return;const cap=active.continuous?MAX_INK_POINTS:900;if(active.points.length>=cap){if(!active.limitNotified){active.limitNotified=true;tell('Long stroke limit reached. Lift your pen to continue.')}return}
 filtered=smoothPoint(filtered,{x,y,p:pressure},smoothness,force);
 if(active.pendingDirs&&Math.hypot(x-active.sx0,y-active.sy0)>14)resolveGuidePlane(x,y);
 let p=hit(filtered.x,filtered.y);if(snapStart&&!active.points.length){p=snapSample(snapStart)}else if(snapEnd&&force){const q=endpointOnPlane(snapEnd.slice(0,3),drawingNormal.toArray(),drawingDepth,.018);if(q)p=snapSample(q)}if(!p){missedSurface=true;return}
 const q=active.points.at(-1),pr=filtered.p,spacing=Math.max(.001,active.size*.0045*(active.brush==='leaf'?.42:active.brush==='wash'?.22:active.brush==='bark'?.18:.105))*(active.inkScale??1);
 if(q&&!missedSurface&&Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<spacing&&!force)return;
 if(q&&Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<.00001*(active.inkScale??1))return;
 if(missedSurface&&q&&active.continuous)active.breaks.push(active.points.length);missedSurface=false;if(lastLoftHit){const {index,a}=lastLoftHit;const resolved=resolveAnchor(anchorMesh.mesh,a,pr);if(!resolved)return;if(!active.anchors){active.loftIndex=index;active.anchors=[]}active.anchors.push(a);active.points.push(resolved)}else{if(active.anchors)return;active.points.push([...p,pr])}put(activeMesh,active,active.points.length-1);dirty=true
}
function finishStroke(cancel=false){if(!active)return;if(!cancel&&active.points.length){if(activeMesh.userData.continuous){const old=activeMesh.geometry,used=active.points.length*inkVertices,newGeo=new T.BufferGeometry();newGeo.setAttribute('position',new T.BufferAttribute(old.attributes.position.array.slice(0,used*3),3));newGeo.setDrawRange(0,used);activeMesh.geometry=newGeo;old.dispose();pendingInk.delete(activeMesh);activeMesh.userData.inkRange=null;activeMesh.userData.stroke=true;activeMesh.userData.strokeRef=active}else{markGroup.remove(activeMesh);dispose(activeMesh);addMesh(active)}delete active.limitNotified;if(active.anchors&&active.anchors.length!==active.points.length){delete active.anchors;if(data.lofts[active.loftIndex])data.lofts[active.loftIndex].paintLocked=true;delete active.loftIndex}data.strokes.push(active);snapCache=null;history.push({type:'add',stroke:active,index:data.strokes.length-1});redo=[];save()}else{markGroup.remove(activeMesh);dispose(activeMesh)}active=null;activeMesh=null;lastLoftHit=null;anchorMesh=null;filtered=null;update();dirty=true}
function eraseAt(x,y){const p=hit(x,y);if(!p)return;let found=-1,best=.15/Math.max(1,zoom);for(let i=data.strokes.length-1;i>=0;i--)if(owns(data.strokes[i]))for(const q of data.strokes[i].points){const d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);if(d<best){best=d;found=i}}if(found>=0){const removed=data.strokes.splice(found,1)[0];redo=[];history.push({type:'erase',stroke:removed,index:found});rebuild();save();update();tell('Stroke removed')}}
function touchFrame(){const [a,b]=touches.values();if(!a||!b)return null;return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}}
canvas.addEventListener('pointerdown',e=>{
 if(!foldMode&&!foldBase&&fillMode&&mode==='draw'&&e.button===0&&!panel&&!(e.pointerType==='touch'&&touches.size)){fillAt(e.clientX,e.clientY);return}
 if(e.pointerType==='touch')hoverSnap(e.clientX,e.clientY);
 if(e.button!==0||penId!==null&&e.pointerType==='touch')return;
 if(panel){open('');return}
 if(e.pointerType==='touch'){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(touches.size===2){cancelHingeDrag();reshapeEnd(true);finishStroke(true);drag=null;gesture=touchFrame();return}if(touches.size>2||gesture)return}
 if(drag)return;if(e.pointerType==='pen')penId=e.pointerId;
 canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:penPressure(e),previous:null};if(foldMode||foldBase)hingePointerStart(e.clientX,e.clientY);else if(mode==='reshape')reshapeStart(e.clientX,e.clientY);else if(mode==='draw'){if(erase)eraseAt(e.clientX,e.clientY);else startStroke(e)}
});
canvas.addEventListener('pointermove',e=>{
 hoverSnap(e.clientX,e.clientY);
 if(touches.has(e.pointerId)){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(gesture){const next=touchFrame();if(next){const kind=gesture.kind||(Math.abs(next.d/Math.max(gesture.d,8)-1)>.035?'pinch':Math.hypot(next.x-gesture.x,next.y-gesture.y)>6?(mode==='pan'?'pan':'orbit'):null);if(kind==='pinch'&&gesture.d>8)zoomBy(next.d/gesture.d,next.x,next.y);else if(kind==='pan')pan(next.x-gesture.x,next.y-gesture.y);else if(kind==='orbit'){yaw-=(next.x-gesture.x)*.007;pitch=clamp(pitch+(next.y-gesture.y)*.007,-1.55,1.55);cameraUpdate()}if(kind)gesture={...next,kind}}return}}
 if(drag?.id!==e.pointerId)return;
 if(foldMode||foldBase){hingePointerMove(e.clientX,e.clientY);return}
 if(mode==='reshape'){reshapeMove(e.clientX,e.clientY);return}
 const events=e.getCoalescedEvents?.();for(const item of events?.length?events:[e]){
  const dx=item.clientX-drag.x,dy=item.clientY-drag.y;
  if(mode==='orbit'){yaw-=dx*.007;pitch=clamp(pitch+dy*.007,-1.55,1.55);cameraUpdate()}
  else if(mode==='pan'){pan(dx,dy)}
  else if(active){
   const next={x:item.clientX,y:item.clientY,p:penPressure(item)};
   // Close the incoming segment at an intentional corner before continuing.
   if(active.continuous&&smoothness>0&&sharpTurn(drag.previous,drag,next)&&filtered&&!missedSurface)sample(drag.x,drag.y,item,true,drag.p);
   for(const pt of samplesBetween(drag,next))sample(pt.x,pt.y,item,false,pt.p)
  }
  if(Math.hypot(dx,dy)>0)drag.previous={x:drag.x,y:drag.y};drag.x=item.clientX;drag.y=item.clientY;drag.p=penPressure(item)
 }
});
function endPointer(e,cancel){touches.delete(e.pointerId);if(penId===e.pointerId)penId=null;if(gesture){if(!touches.size)gesture=null;return}if(drag?.id!==e.pointerId)return;if(foldMode||foldBase){if(!cancel)hingePointerMove(e.clientX,e.clientY);hingePointerEnd(cancel);drag=null;return}if(mode==='reshape'){if(!cancel)reshapeMove(e.clientX,e.clientY);reshapeEnd(cancel);drag=null;return}if(!cancel&&active&&filtered){const end={x:e.clientX,y:e.clientY,p:e.pointerType==='pen'&&e.pressure===0?drag.p:penPressure(e)};for(const pt of samplesBetween(drag,end))sample(pt.x,pt.y,e,false,pt.p);snapEnd=drawingAxis==='fold'?faceJoin(end.x,end.y,12):nearestSnap(end.x,end.y,16,.025);sample(end.x,end.y,e,true,end.p);snapEnd=null}showSnap(null);finishStroke(cancel);drag=null}
canvas.addEventListener('pointerup',e=>endPointer(e,false));canvas.addEventListener('pointercancel',e=>endPointer(e,true));canvas.addEventListener('lostpointercapture',e=>endPointer(e,true));
canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001),e.clientX,e.clientY)},{passive:false});
function changeShape(shape,p=null){if(drag||active||reshapeDrag)return;if(hasArtwork()&&!confirm('Start a new artwork? The current sketch will be kept as a separate local backup.'))return;if(hasArtwork()){try{const key=KEY+'-archive-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);localStorage.setItem(key,JSON.stringify(data));localStorage.setItem(KEY+'-last-archive',key)}catch(e){tell('Not enough storage to keep this artwork. Export JSON before starting again.');return}}data={shape,profile:p,strokes:[]};redo=[];history=[];showClay=false;grid=shape!=='blank';yaw=shape==='blank'?0:.38;pitch=shape==='blank'?0:.14;zoom=1;target.set(0,0,0);setSurface();fitDistance();cameraUpdate();rebuild();save();update();open('');modeSet('draw')}
for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>open(b.dataset.open);for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>open('');
for(const b of document.querySelectorAll('[data-shape]'))b.onclick=()=>changeShape(b.dataset.shape);
for(const b of document.querySelectorAll('[data-brush]'))b.onclick=()=>{brush=b.dataset.brush;size={ink:8,graphite:12,wash:32,leaf:29,bark:24}[brush];opacity=brush==='wash'?.65:1;modeSet('draw');open('')};
$('draw-mode').onclick=()=>modeSet('draw');$('orbit-mode').onclick=()=>modeSet('orbit');$('pan-mode').onclick=()=>modeSet('pan');$('near').onclick=()=>zoomBy(1.25);$('far').onclick=()=>zoomBy(.8);$('smoothness').oninput=e=>smoothness=+e.target.value/100;$('eraser').onclick=()=>{if(drag||active||reshapeDrag)return;hideFoldChip();setFoldMode(false);mode='draw';erase=!erase;update();$('hint').textContent=erase?'Tap an ink stroke to remove the entire stroke.':'Draw on the surface.'};
$('undo').onclick=()=>{if(drag||active||reshapeDrag)return;clearGuides();if(foldBase){hideFoldChip();setFoldMode(false);update();return}if(history.at(-1)?.type==='fold'){const h=history.pop();data.folds.pop();data.layer=h.f.parent??0;if(!data.folds.length)data.solo=false;drawingNormal.copy(h.prevN);drawingDepth=h.prevD;drawingAxis=h.prevA;viewDepth=h.prevView??0;syncDrawingPlane();gizmoUpdate();redo.push(h);rebuild();save();update();return}const h=history.pop();if(!h)return;if(h.type==='face'){data.faces.splice(h.index,1);redo.push(h);rebuild();save();update();return}if(h.type==='face-color'){data.faces[h.index].color=h.before;redo.push(h);rebuild();save();update();return}if(h.type==='loft'){data.lofts.splice(h.index,1);redo.push(h);rebuild();save();update();return}if(h.type==='loft-reshape'){data.lofts[h.index].rails=h.before;const changes=attachedProjection(h.index,data.lofts[h.index]);if(changes)applyAttached(changes,true);redo.push(h);rebuild();save();update();return}if(h.type==='loft-color'){data.lofts[h.index].color=h.before;redo.push(h);rebuild();save();update();return}if(h.type==='fill'){data.fills.splice(h.index,1);redo.push(h);rebuild();save();update();return}if(h.type==='erase')data.strokes.splice(h.index,0,h.stroke);else data.strokes.splice(h.index,1);redo.push(h);rebuild();save();update()};$('redo').onclick=()=>{if(drag||active||reshapeDrag)return;const h=redo.pop();if(!h)return;if(h.type==='fold'){data.folds.push(h.f);data.layer=data.folds.length;drawingNormal.copy(h.nextN);drawingDepth=h.nextD;drawingAxis=h.nextA;syncDrawingPlane();history.push(h);rebuild();save();update();return}if(h.type==='face'){data.faces.splice(h.index,0,h.face);history.push(h);rebuild();save();update();return}if(h.type==='face-color'){data.faces[h.index].color=h.after;history.push(h);rebuild();save();update();return}if(h.type==='loft'){data.lofts.splice(h.index,0,h.loft);history.push(h);rebuild();save();update();return}if(h.type==='loft-reshape'){data.lofts[h.index].rails=h.after;const changes=attachedProjection(h.index,data.lofts[h.index]);if(changes)applyAttached(changes,true);history.push(h);rebuild();save();update();return}if(h.type==='loft-color'){data.lofts[h.index].color=h.after;history.push(h);rebuild();save();update();return}if(h.type==='fill'){data.fills.splice(h.index,0,h.fill);history.push(h);rebuild();save();update();return}if(h.type==='erase')data.strokes.splice(h.index,1);else data.strokes.splice(h.index,0,h.stroke);history.push(h);rebuild();save();update()};
for(const b of document.querySelectorAll('[data-plane]'))b.onclick=()=>selectDrawingPlane(b.dataset.plane);
$('plane-depth').oninput=e=>{if(data.shape!=='blank'||drag||foldMode||foldBase)return;if(drawingAxis==='view'){viewDepth=+e.target.value;alignViewPlane()}else{drawingDepth=+e.target.value;syncDrawingPlane()}update();save()};
$('plane-ready').onclick=()=>{open('');modeSet('draw')};
$('face-build')?.addEventListener('click',()=>{if(drag||active||foldBase||data.shape!=='blank'||data.faces.length>=MAX_FACES)return;const f=buildFace(data.strokes.filter(owns),drawingNormal.toArray(),drawingDepth,color);if(!f){tell('Close a contour on the current plane first.');return}if(data.faces.some(old=>old.points.length===f.points.length&&f.points.every(p=>old.points.some(q=>Math.hypot(...p.map((v,i)=>v-q[i]))<.008)))){tell('This face already exists. Use Fill to recolor it.');return}const index=data.faces.length;data.faces.push(f);history.push({type:'face',index,face:f});redo=[];rebuild();dirty=true;save();open('');modeSet('draw');tell(shellStatus.closed?'Closed 3D form created.':'Face created. Use Hinge to continue building.')});
$('loft-build')?.addEventListener('click',()=>{if(drag||active||data.shape!=='blank'||data.lofts.length>=MAX_LOFTS)return;const [a,b]=data.strokes.slice(-2);const l=buildLoft(a,b,color);if(!l){tell('Draw two separate, open curves with no gaps.');return}const index=data.lofts.length;data.lofts.push(l);history.push({type:'loft',index,loft:l});redo=[];addLoft(l,index);dirty=true;save();open('');modeSet('draw');tell('Curved surface created. Orbit to inspect it.')});
$('reshape-done')?.addEventListener('click',()=>{if(!drag&&!reshapeDrag)modeSet('draw')});
$('loft-reshape')?.addEventListener('click',()=>{if(drag||active||!data.lofts?.some(l=>l.paintLocked===false))return;open('');modeSet(mode==='reshape'?'draw':'reshape')});
$('loft-draw')?.addEventListener('click',()=>{if(drag||active||!data.lofts?.length||data.shape!=='blank')return;drawOnLoft=!drawOnLoft;setFill(false);setFoldMode(false);modeSet('draw');open('');tell(drawOnLoft?'Draw directly on your curved surfaces.':'Free-view drawing restored.')});
$('snap-toggle')?.addEventListener('click',()=>{snapEnabled=!snapEnabled;showSnap(null);update()});
$('guide').onclick=()=>{grid=!grid;wire.visible=grid;if(outline)outline.visible=grid;planeVisuals();dirty=true;update()};$('fit').onclick=()=>{yaw=data.shape==='blank'?-.55:.38;pitch=data.shape==='blank'?.32:.14;zoom=1;target.set(0,0,0);fitDistance();cameraUpdate()};
$('size').oninput=e=>{size=+e.target.value;update()};$('opacity').oninput=e=>opacity=+e.target.value/100;$('color').oninput=e=>{color=e.target.value;update()};
for(const c of ['#343b35','#6c4833','#a27d52','#526a3b','#78984a','#adbf6a','#d5dcab','#496d79','#8d5861','#d5a04c','#e9e2cc','#ffffff']){const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label',c);b.onclick=()=>{color=c;update();open('')};$('palette').append(b)}
$('clay').onclick=()=>{showClay=!showClay;surface.material.colorWrite=showClay;$('clay').setAttribute('aria-pressed',String(showClay));dirty=true};$('zoom-in').onclick=()=>{zoomBy(1.25)};$('zoom-out').onclick=()=>{zoomBy(.8)};
$('paper-color').onchange=e=>{paper=e.target.value;document.body.style.background=paper};$('lighting').oninput=e=>{light=+e.target.value/100;sun.intensity=2.5*light;hemi.intensity=1.55*Math.sqrt(light);dirty=true};
function texturePaper(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256);let s=121;
 const rand=()=> (s=s*16807%2147483647)/2147483647;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const n=203+Math.floor(rand()*52),i=(y*256+x)*4;im.data[i]=n;im.data[i+1]=n;im.data[i+2]=n;im.data[i+3]=70}
 g.putImageData(im,0,0);for(let i=0;i<600;i++){const x=rand()*256,y=rand()*256;g.strokeStyle=rand()>.5?'#ffffff50':'#b8a68a18';g.lineWidth=.5+rand();g.beginPath();g.moveTo(x,y);g.lineTo(x+2+rand()*7,y+(rand()-.5)*3);g.stroke()}
 $('paper').style.backgroundImage='url('+c.toDataURL()+')'
}
function createStudy(){
 // Editable marks sampled on the same 3D guide as the artist's strokes.
 const collector=new Map(),probe=new T.Raycaster();let seed=13913;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 function add(kind,color,size,opacity,p){const k=[kind,color,size,opacity].join('|');let list=collector.get(k);if(!list){list=[];collector.set(k,list)}list.push(p)}
 const greens=['#263c25','#3c582b','#51712b','#71923c','#92ae4c','#b2c76a','#d2dba0'];
 const browns=['#4c352a','#71513a','#98744e','#c1a075'];
 const sunDir=new T.Vector3(-.57,.78,.37).normalize();
 surface.updateMatrixWorld(true);
 for(let band=0;band<6;band++){
  const angle=band*Math.PI/3,dir=new T.Vector3(-Math.sin(angle),0,-Math.cos(angle)),side=new T.Vector3(Math.cos(angle),0,-Math.sin(angle));
  for(let iy=0;iy<25;iy++)for(let ix=0;ix<21;ix++){
   const y=-1.28+iy*.118+(rand()-.5)*.080,x=-1.30+ix*.13+(rand()-.5)*.090;
   const o=side.clone().multiplyScalar(x).add(new T.Vector3(0,y,0)).addScaledVector(dir,-4);
   probe.set(o,dir);const hit=probe.intersectObject(surface,false)[0];if(!hit)continue;
   const p=sampleHit(hit,dir),n=new T.Vector3(p[3],p[4],p[5]);
   const lum=clamp(.44+n.dot(sunDir)*.38+y*.12+(rand()-.5)*.20,0,.999);
   if(y<-.21){add('bark',browns[Math.min(3,Math.floor(lum*4))],35,1,[...p,.62+rand()*.27]);if(rand()<.29)add('graphite','#4b3729',6,.75,[...p,.5]);}
   else{
    const level=Math.min(greens.length-1,Math.floor(lum*greens.length));
    add('leaf',greens[level],46,1,[...p,.48+rand()*.46]);
    if(rand()>.48)add('leaf',greens[Math.min(greens.length-1,level+1)],23,1,[...p,.45+rand()*.48]);
   }
  }
 }
 for(let i=0;i<12;i++){const a=i*2*Math.PI/12,dir=new T.Vector3(-Math.sin(a),0,-Math.cos(a));for(let j=0;j<20;j++){
  const y=-1.24+j*.052,x=Math.sin(y*8+i)*.018;const o=new T.Vector3(Math.sin(a)*3+x,y,Math.cos(a)*3);probe.set(o,dir);
  const hit=probe.intersectObject(surface,false)[0];if(hit&&hit.point.y<-.25)add('bark',i%3?'#533b2c':'#c1a075',8,.85,[...sampleHit(hit,dir),.38+rand()*.25])
 }}
 // Sparse pen accents: continuous irregular marks follow the surface instead of a screen overlay.
 for(let band=0;band<8;band++){
  const a=band*Math.PI/4,dir=new T.Vector3(-Math.sin(a),0,-Math.cos(a)),side=new T.Vector3(Math.cos(a),0,-Math.sin(a));
  for(let i=0;i<15;i++){const x=(rand()-.5)*2.15,y=.13+rand()*1.05;
   if(rand()<.40)continue;
   for(let step=0;step<14;step++){const t=step/13,px=x+(t-.5)*.14,py=y+Math.sin(t*7+i)*.034+Math.sin(t*17+i)*.012;
    const o=side.clone().multiplyScalar(px).add(new T.Vector3(0,py,0)).addScaledVector(dir,-4);probe.set(o,dir);const h=probe.intersectObject(surface,false)[0];if(!h)continue;
    const p=sampleHit(h,dir);p[0]+=p[3]*.026;p[1]+=p[4]*.026;p[2]+=p[5]*.026;add('ink','#33422a',5,.83,[...p,.45+rand()*.45])
   }
  }
 }
 // A ground sketch, in world coordinates, rotates with the artwork.
 for(let i=0;i<250;i++){const x=(rand()-.5)*2.20,z=(rand()-.5)*.82;if(Math.abs(x)>.55&&rand()>.44)continue;
  add('wash','#686f43',18,.42,[x,-1.295,z,0,1,0,.4+rand()*.48]);
  if(i%5===0)for(let j=0;j<8;j++){const t=j/7;add('ink',i%3?'#505b33':'#8c9b54',4,1,[x+t*.08,-1.289+t*.03,z+t*.035,0,1,0,.65-t*.35])}
 }
 for(let i=0;i<100;i++){const x=-1.1+i*.022;add('ink','#505641',5,.9,[x,-1.288+Math.sin(i*.36)*.012,Math.sin(i*.22)*.09,0,1,0,.40+.35*Math.sin(i*.19)**2])}
 const order=['wash','bark','graphite','leaf','ink'];const groups=[...collector.entries()].sort(([a],[b])=>order.indexOf(a.split('|')[0])-order.indexOf(b.split('|')[0]));
 const strokes=[];
 for(const [key,points] of groups){const [brush,color,size,opacity]=key.split('|');for(let i=0;i<points.length;i+=750)strokes.push({brush,color,size:+size,opacity:+opacity,points:points.slice(i,i+750)})}
 return {shape:'tree',profile:null,strokes}
}
function switchStudy(){
 if(drag||active)return;clearTimeout(saveTimer);persist();open('');
 if(study){data=personal;history=personalHistory;redo=personalRedo;personal=personalHistory=personalRedo=null;study=false;({showClay,grid,yaw,pitch,zoom}=savedView);target.copy(savedView.target);setSurface()}
 else{savedView={showClay,grid,yaw,pitch,zoom,target:target.clone()};personal=data;personalHistory=history;personalRedo=redo;study=true;data={shape:'tree',profile:null,strokes:[]};history=[];redo=[];grid=false;showClay=false;setSurface();
  let saved;try{saved=JSON.parse(localStorage.getItem(KEY+'-study')||'null')}catch(e){}
  if(validArt(saved)&&saved.shape==='tree'){data=saved}else data=createStudy();
  history=(data.lofts?.length||data.faces?.length)?[]:data.strokes.map((stroke,index)=>({type:'add',stroke,index}));persist()
 }
 $('clay').setAttribute('aria-pressed',String(showClay));if(study){yaw=.38;pitch=.08;zoom=1;target.set(0,0,0)}fitDistance();cameraUpdate();rebuild();modeSet('draw');update();tell(study?'Editable tree study — your original artwork is safe.':'Your artwork restored.')
}
$('study').onclick=switchStudy;
$('fresh-study').onclick=()=>{if(!study){switchStudy();return}if(!confirm('Replace only the editable study with a fresh example? Your own artwork stays safe.'))return;clearTimeout(saveTimer);data={shape:'tree',profile:null,strokes:[]};grid=false;showClay=false;setSurface();data=createStudy();history=(data.lofts?.length||data.faces?.length)?[]:data.strokes.map((stroke,index)=>({type:'add',stroke,index}));redo=[];rebuild();persist();update();$('clay').setAttribute('aria-pressed','false');open('')};
const pc=$('profile'),pg=pc.getContext('2d');
function drawProfile(){const w=pc.width,h=pc.height;pg.fillStyle='#f8f4eb';pg.fillRect(0,0,w,h);pg.strokeStyle='#ddd4c6';for(let x=0;x<w;x+=20){pg.beginPath();pg.moveTo(x,0);pg.lineTo(x,h);pg.stroke()}for(let y=0;y<h;y+=20){pg.beginPath();pg.moveTo(0,y);pg.lineTo(w,y);pg.stroke()}pg.strokeStyle='#b35b55';pg.beginPath();pg.moveTo(w*.15,0);pg.lineTo(w*.15,h);pg.stroke();pg.strokeStyle='#3c4d49';pg.lineWidth=2;pg.beginPath();profile.forEach((p,i)=>{const x=w*.15+p.x*w*.85,y=p.y*h;i?pg.lineTo(x,y):pg.moveTo(x,y)});pg.stroke();pg.lineWidth=1}
function pp(e){const r=pc.getBoundingClientRect();return{x:clamp(((e.clientX-r.left)/r.width-.15)/.85,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)}}
pc.onpointerdown=e=>{if(profileDrag!==null)return;profileDrag=e.pointerId;profile=[pp(e)];pc.setPointerCapture(e.pointerId);drawProfile()};pc.onpointermove=e=>{if(profileDrag!==e.pointerId||profile.length>=1500)return;const p=pp(e),q=profile.at(-1);if(Math.hypot(p.x-q.x,p.y-q.y)>.003)profile.push(p);drawProfile()};pc.onpointerup=pc.onpointercancel=()=>profileDrag=null;
$('profile-clear').onclick=()=>{profile=[];drawProfile()};$('revolve').onclick=()=>{const p=profileToLathe(profile);if(!p){tell('Draw a larger curve next to the red axis.');return}changeShape('custom',p)};
function dl(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
$('export').onclick=()=>{flushInk();renderer.render(scene,camera);const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;const g=c.getContext('2d');g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);g.drawImage(canvas,0,0);dl(c.toDataURL('image/png'),'surface-sketch.png')};
$('backup').onclick=()=>{captureWorkPlane();const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));dl(url,'surface-sketch.json');setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('restore').onchange=async e=>{const file=e.target.files[0];if(!file||file.size>16e6)return tell('Choose a valid artwork backup under 16 MB.');try{const d=JSON.parse(await file.text());if(!validArt(d))throw Error('invalid');if(hasArtwork()&&!confirm('Replace current artwork?'))return;data=d;redo=[];history=[];setSurface();fitDistance();cameraUpdate();rebuild();save();update();open('')}catch(e){tell('Invalid artwork backup.')}finally{e.target.value=''}};
$('new').onclick=()=>changeShape('blank');
$('previous-sketch').onclick=()=>{try{const key=localStorage.getItem(KEY+'-last-archive'),previous=JSON.parse(localStorage.getItem(key)||'null');if(!validArt(previous)){tell('No previous sketch saved yet.');return}if(hasArtwork()&&!confirm('Open the previous sketch? Your current work will also be backed up.'))return;if(hasArtwork()){const next=KEY+'-archive-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);localStorage.setItem(next,JSON.stringify(data));localStorage.setItem(KEY+'-last-archive',next)}data=previous;history=(data.lofts?.length||data.faces?.length)?[]:data.strokes.map((stroke,index)=>({type:'add',stroke,index}));redo=[];grid=data.shape!=='blank';showClay=false;setSurface();$('fit').click();rebuild();persist();open('');modeSet('draw')}catch(e){tell('Could not open the backup. Your current artwork is unchanged.')}};
// Initialize after all drawing and construction helpers are declared.

// Orientation gizmo: shows world axes from the current camera, tap an axis to draw on that plane without moving the view.
const gz=document.getElementById('gizmo'),gzSvg=gz?.querySelector('svg');let gzDrag=null;
function gizmoUpdate(){if(!gz||!camera)return;gz.hidden=data.shape!=='blank';const q=camera.quaternion.clone().invert(),R=34;const items=[['side',new T.Vector3(1,0,0),'RGT'],['top',new T.Vector3(0,1,0),'TOP'],['front',new T.Vector3(0,0,1),'FRT']].map(([k,v,l])=>{v.applyQuaternion(q);return{k,l,x:44+v.x*R,y:44-v.y*R,z:v.z}}).sort((a,b)=>a.z-b.z);
 let h='';for(const it of items){const on=it.k===drawingAxis;h+=`<line x1="44" y1="44" x2="${it.x.toFixed(1)}" y2="${it.y.toFixed(1)}" stroke="${AXIS_COL[it.k]}" stroke-width="2" opacity="${it.z<0?.35:.9}"/><g class="gz-dot" data-axis="${it.k}" opacity="${it.z<0?.55:1}"><circle cx="${it.x.toFixed(1)}" cy="${it.y.toFixed(1)}" r="${on?12:10}" fill="${AXIS_COL[it.k]}" stroke="${on?'#2b2420':'#fff'}" stroke-width="${on?2.5:1.5}"/><text x="${it.x.toFixed(1)}" y="${(it.y+2.6).toFixed(1)}">${it.l}</text></g>`}
 gzSvg.innerHTML=h;const lab=document.getElementById('gizmo-plane');if(lab)lab.textContent=({front:'Front plane',side:'Side plane',top:'Ground plane',view:'Free view',fold:'Fold plane'})[drawingAxis];dirty=true}
if(gz){gz.addEventListener('pointerdown',e=>{e.stopPropagation();gzDrag={x:e.clientX,y:e.clientY,moved:false,axis:e.target.closest('[data-axis]')?.dataset.axis};gz.setPointerCapture(e.pointerId)});
 gz.addEventListener('pointermove',e=>{if(!gzDrag)return;const dx=e.clientX-gzDrag.x,dy=e.clientY-gzDrag.y;if(!gzDrag.moved&&Math.hypot(dx,dy)<5)return;gzDrag.moved=true;yaw-=dx*.012;pitch=clamp(pitch+dy*.012,-1.55,1.55);gzDrag.x=e.clientX;gzDrag.y=e.clientY;cameraUpdate()});
 const endG=()=>{if(gzDrag&&!gzDrag.moved&&gzDrag.axis){selectDrawingPlane(gzDrag.axis);tell(({front:'Drawing on the front plane',side:'Drawing on the side plane',top:'Drawing on the ground plane'})[gzDrag.axis])}gzDrag=null};gz.addEventListener('pointerup',endG);gz.addEventListener('pointercancel',()=>gzDrag=null);
 document.getElementById('gizmo-face')?.addEventListener('click',()=>{if(drawingAxis==='front'){yaw=0;pitch=0}else if(drawingAxis==='side'){yaw=Math.PI/2;pitch=0}else if(drawingAxis==='top'){yaw=0;pitch=Math.PI/2-.001}else{const n=drawingNormal.clone();if(n.dot(camera.position.clone().sub(target))<0)n.negate();yaw=Math.atan2(n.x,n.z);pitch=clamp(Math.asin(n.y),-1.55,1.55)}target.set(0,0,0);cameraUpdate()});
 document.getElementById('gizmo-34')?.addEventListener('click',()=>{yaw=-.55;pitch=.32;target.set(0,0,0);cameraUpdate()})}

// Watercolor fill: tap inside a closed shape on the active plane.
function setFill(v){fillMode=v;const b=$('fill');if(b)b.setAttribute('aria-pressed',String(v));if(v){erase=false;$('eraser')?.setAttribute('aria-pressed','false');$('hint').textContent='Tap inside a closed shape to paint it.'}else if(mode==='draw')$('hint').textContent=data.shape==='blank'?'Draw freely. Two fingers rotate; Space changes depth.':'Draw on the guide. Two fingers rotate and zoom.'}
function planeBasis(n){const N=new T.Vector3(...n).normalize(),U=Math.abs(N.y)>.9?new T.Vector3(1,0,0):new T.Vector3().crossVectors(yAxis,N).normalize(),V=new T.Vector3().crossVectors(N,U);return{N,U,V}}
function rle(mask){const out=[];let cur=0,run=0;for(let i=0;i<mask.length;i++){const b=mask[i]?1:0;if(b===cur)run++;else{out.push(run);cur=b;run=1}}out.push(run);return out}
function unrle(r,len){const m=new Uint8Array(len);let i=0,cur=0;for(const n of r){if(cur)m.fill(1,i,i+n);i+=n;cur^=1}return m}
function fillTexture(f){const {w,h}=f,mask=unrle(f.mask,w*h),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 const m=document.createElement('canvas');m.width=w;m.height=h;const mg=m.getContext('2d'),mi=mg.createImageData(w,h);for(let i=0;i<w*h;i++)mi.data[i*4+3]=mask[i]?255:0;mg.putImageData(mi,0,0);
 const b=document.createElement('canvas');b.width=w;b.height=h;const bg=b.getContext('2d');bg.filter='blur(5px)';bg.drawImage(m,0,0);const blur=bg.getImageData(0,0,w,h).data;
 const col=new T.Color(f.color),im=g.createImageData(w,h);let seed=f.seed||91;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const noise=new Float32Array(Math.ceil(w/8+2)*Math.ceil(h/8+2));for(let i=0;i<noise.length;i++)noise[i]=rnd();const nw=Math.ceil(w/8+2);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!mask[i])continue;const gx=x/8,gy=y/8,x0=gx|0,y0=gy|0,fx=gx-x0,fy=gy-y0;const n=(noise[y0*nw+x0]*(1-fx)+noise[y0*nw+x0+1]*fx)*(1-fy)+(noise[(y0+1)*nw+x0]*(1-fx)+noise[(y0+1)*nw+x0+1]*fx)*fy;
  const edge=1-blur[i*4+3]/255,grain=rnd()*.08,dark=1-edge*.32-n*.08;
  im.data[i*4]=Math.round(clamp(col.r*dark,0,1)*255);im.data[i*4+1]=Math.round(clamp(col.g*dark,0,1)*255);im.data[i*4+2]=Math.round(clamp(col.b*dark,0,1)*255);
  im.data[i*4+3]=Math.round(clamp((.5+n*.3+edge*.5+grain)*f.opacity,0,1)*255)}
 g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function addFill(f){const {N,U,V}=planeBasis(f.n),mat=new T.MeshBasicMaterial({map:fillTexture(f),transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:8});const m=new T.Mesh(new T.PlaneGeometry(f.w*PX,f.h*PX),mat);
 const cu=f.x0*PX-3+f.w*PX/2,cv=3-(f.y0*PX+f.h*PX/2);m.position.copy(N).multiplyScalar(f.d).addScaledVector(U,cu).addScaledVector(V,cv);m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(U,V,N));m.renderOrder=-.5;m.userData.fill=true;markGroup.add(m)}
function fillAt(x,y){
 if(!data.folds?.length&&data.shape==='blank'&&(data.lofts?.length||data.faces?.length)){const rect=canvas.getBoundingClientRect();ndc.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);ray.setFromCamera(ndc,camera);const h=ray.intersectObjects(markGroup.children.filter(m=>m.userData.closedShell||Number.isInteger(m.userData.faceIndex)||Number.isInteger(m.userData.loftIndex)),false)[0];if(h){const closed=h.object.userData.closedShell,isFace=closed||Number.isInteger(h.object.userData.faceIndex),index=closed?h.face.materialIndex:isFace?h.object.userData.faceIndex:h.object.userData.loftIndex,l=(isFace?data.faces:data.lofts)[index];if(l.color!==color){history.push({type:isFace?'face-color':'loft-color',index,before:l.color,after:color});l.color=color;redo=[];(closed?h.object.material[index]:h.object.material).color.set(color);dirty=true;save();update()}tell('Surface painted');return}}
 if(data.shape!=='blank'){tell('Fill works in a blank spatial sketch.');return}
 const N0=drawingNormal.clone(),counts=new Map();for(const st of data.strokes.filter(owns))for(const q of st.points){const k=Math.round((N0.x*q[0]+N0.y*q[1]+N0.z*q[2])*50)/50;counts.set(k,(counts.get(k)||0)+1)}
 const depths=[drawingDepth,...[...counts.entries()].filter(e=>e[1]>=6).sort((a,b)=>b[1]-a[1]).map(e=>e[0])].filter((v,i,a)=>a.findIndex(w=>Math.abs(w-v)<.02)===i).slice(0,8);
 const keep=drawingDepth;let msg='';for(const dd of depths){drawingDepth=dd;syncDrawingPlane();const r=fillTry(x,y);if(r===true){drawingDepth=keep;syncDrawingPlane();update();return}msg=msg||r}drawingDepth=keep;syncDrawingPlane();update();tell(msg||'Draw a closed shape on this plane first.')}
function fillTry(x,y){
 if(!Array.isArray(data.fills))data.fills=[];if(data.fills.length>=60)return 'Fill limit reached.';
 const p=hit(x,y);if(!p)return '';
 const n=[drawingNormal.x,drawingNormal.y,drawingNormal.z],{N,U,V}=planeBasis(n),d=drawingDepth;
 const cv=document.createElement('canvas');cv.width=cv.height=GRID;const g=cv.getContext('2d');g.lineCap=g.lineJoin='round';g.strokeStyle='#000';
 const toPx=q=>{const P=new T.Vector3(q[0],q[1],q[2]);return[(P.dot(U)+3)/PX,(3-P.dot(V))/PX]};let segs=0;
 for(const st of data.strokes.filter(owns)){const breaks=new Set(st.breaks||[]);g.lineWidth=Math.max(4,st.size*.0045*100*1.4);let prev=null;
  st.points.forEach((q,i)=>{const on=Math.abs(N.x*q[0]+N.y*q[1]+N.z*q[2]-d)<.035;if(!on||breaks.has(i)){prev=on?q:null;return}if(prev){const a=toPx(prev),b=toPx(q);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();segs++}prev=q})}
 if(!segs)return '';
 const wall=g.getImageData(0,0,GRID,GRID).data,[sx,sy]=toPx(p).map(Math.floor);if(sx<0||sy<0||sx>=GRID||sy>=GRID)return '';
 if(wall[(sy*GRID+sx)*4+3]>40)return 'Tap inside the shape, not on the line.';
 const seen=new Uint8Array(GRID*GRID),stack=[sy*GRID+sx];seen[stack[0]]=1;let x0=GRID,y0=GRID,x1=0,y1=0,open=false;
 while(stack.length){const i=stack.pop(),px=i%GRID,py=(i/GRID)|0;if(px===0||py===0||px===GRID-1||py===GRID-1){open=true;break}if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
  for(const j of [i-1,i+1,i-GRID,i+GRID])if(!seen[j]&&wall[j*4+3]<=40){seen[j]=1;stack.push(j)}}
 if(open)return 'This shape is not closed. Connect the lines, then tap again.';
 // grow into the ink so color reaches under the line
 const pad=3;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(GRID-1,x1+pad);y1=Math.min(GRID-1,y1+pad);const w=x1-x0+1,h=y1-y0+1,mask=new Uint8Array(w*h);
 for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const gx=xx+x0,gy=yy+y0;let on=0;for(let oy=-pad;oy<=pad&&!on;oy++)for(let ox=-pad;ox<=pad;ox++){const qx=gx+ox,qy=gy+oy;if(qx>=0&&qy>=0&&qx<GRID&&qy<GRID&&seen[qy*GRID+qx]){on=1;break}}mask[yy*w+xx]=on}
 const f={n,d,x0,y0,w,h,mask:rle(mask),color,opacity:Math.min(opacity,.9),seed:1+Math.floor(Math.random()*1e6)};
 f.layer=currentLayer();data.fills.push(f);history.push({type:'fill',fill:f,index:data.fills.length-1});redo=[];addFill(f);dirty=true;save();tell('Painted');return true}
$('fill')?.addEventListener('click',()=>{if(drag||active)return;hideFoldChip();setFoldMode(false);if(mode!=='draw')modeSet('draw');setFill(!fillMode)});
$('eraser')?.addEventListener('click',()=>setFill(false));

// Artist-led guides: the app never draws the shape. It reads the artist's stroke and offers dashed continuations to trace by hand.
let guideGroup=null,guideSnaps=[],guideSegs=[];const GUIDE_COL='#c0603a';
function clearGuides(){if(guideGroup){for(const m of [...guideGroup.children]){guideGroup.remove(m);dispose(m)}}guideSnaps=[];guideSegs=[];snapCache=null;dirty=true}
function V3(p){return new T.Vector3(p[0],p[1],p[2])}
function addGuideLine(a,b){if(!guideGroup){guideGroup=new T.Group();scene.add(guideGroup)}const g=new T.BufferGeometry().setFromPoints([a,b]);const l=new T.Line(g,new T.LineDashedMaterial({color:GUIDE_COL,dashSize:.06,gapSize:.045,transparent:true,opacity:.85,depthWrite:false}));l.computeLineDistances();l.renderOrder=3;guideGroup.add(l);const dir=b.clone().sub(a).normalize();guideSegs.push({a:a.clone(),b:b.clone(),dir});for(const p of [a,b]){let q=guideSnaps.find(s=>Math.hypot(s[0]-p.x,s[1]-p.y,s[2]-p.z)<.02);if(!q){q=[p.x,p.y,p.z];q.dirs=[];guideSnaps.push(q)}q.dirs.push(p===a?dir.clone():dir.clone().negate())}dirty=true}
function addGuideCircle(c,u,v,r){if(!guideGroup){guideGroup=new T.Group();scene.add(guideGroup)}const pts=[];for(let i=0;i<=96;i++){const t=i/96*Math.PI*2;pts.push(c.clone().addScaledVector(u,Math.cos(t)*r).addScaledVector(v,Math.sin(t)*r))}const l=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineDashedMaterial({color:GUIDE_COL,dashSize:.06,gapSize:.045,transparent:true,opacity:.85,depthWrite:false}));l.computeLineDistances();l.renderOrder=3;guideGroup.add(l);dirty=true}
function dp(P,a,b,eps,out){let best=-1,bd=eps;const A=V3(P[a]),B=V3(P[b]),AB=B.clone().sub(A),L=AB.lengthSq();for(let i=a+1;i<b;i++){const X=V3(P[i]);let t=L?X.clone().sub(A).dot(AB)/L:0;t=clamp(t,0,1);const d=X.distanceTo(A.clone().addScaledVector(AB,t));if(d>bd){bd=d;best=i}}if(best<0)return;dp(P,a,best,eps,out);out.push(best);dp(P,best,b,eps,out)}
function corners(P,closed){const n=P.length;if(n<6)return null;let size=0;for(let i=1;i<n;i++)size+=V3(P[i]).distanceTo(V3(P[i-1]));const eps=Math.max(.035,size*.035);
 if(!closed){const out=[0];dp(P,0,n-1,eps,out);out.push(n-1);return{idx:out,size}}
 let far=0,fd=0;for(let i=1;i<n;i++){const d=V3(P[i]).distanceTo(V3(P[0]));if(d>fd){fd=d;far=i}}const out=[0];dp(P,0,far,eps,out);out.push(far);dp(P,far,n-1,eps,out);return{idx:out,size}}
function towardCamera(n,p){return camera.position.clone().sub(p).dot(n)>0?1:-1}
function onGuide(p){for(const g of guideSegs){const ab=g.b.clone().sub(g.a),t=clamp(p.clone().sub(g.a).dot(ab)/ab.lengthSq(),0,1);if(p.distanceTo(g.a.clone().addScaledVector(ab,t))<.06)return true}return false}
function readStroke(st){
 if(data.shape!=='blank'||st.points.length<6)return;const P=st.points,n=P.length,A=V3(P[0]),Z=V3(P[n-1]);
 const N=new T.Vector3(P[0][3],P[0][4],P[0][5]).normalize();
 // tracing an existing guide keeps the guides
 if(guideSegs.length&&onGuide(A)&&onGuide(Z)&&onGuide(V3(P[n>>1])))return;
 let len=0;for(let i=1;i<n;i++)len+=V3(P[i]).distanceTo(V3(P[i-1]));if(len<.2)return;
 const closed=A.distanceTo(Z)<Math.max(.12,len*.12);
 if(closed){
  // circle?
  const c=new T.Vector3();for(const q of P)c.add(V3(q));c.divideScalar(n);const rs=P.map(q=>V3(q).distanceTo(c)),r=rs.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(rs.reduce((a,b)=>a+(b-r)**2,0)/n);
  const C=corners(P,true);const verts=C?[...new Set(C.idx)].filter((v,i,a)=>!(i===a.length-1&&V3(P[v]).distanceTo(V3(P[a[0]]))<.12)):[];
  if(sd/r<.08&&verts.length>6&&r>.25){clearGuides();const {U,V}=planeBasis([N.x,N.y,N.z]);addGuideCircle(c,U,V,r);addGuideCircle(c,U,N,r);addGuideCircle(c,V,N,r);
   const s1=[c.x+N.x*r,c.y+N.y*r,c.z+N.z*r];s1.dirs=[];const s2=[c.x-N.x*r,c.y-N.y*r,c.z-N.z*r];s2.dirs=[];guideSnaps.push(s1,s2);tell('Sphere guide · trace the dashed circles');return}
  if(verts.length===4){const Q=verts.map(i=>V3(P[i]));let side=0;for(let i=0;i<4;i++)side+=Q[i].distanceTo(Q[(i+1)%4]);if(side/4<.6)return;clearGuides();const D=N.clone().multiplyScalar(-towardCamera(N,Q[0])*side/4*.8);
   const B=Q.map(q=>q.clone().add(D));for(let i=0;i<4;i++){addGuideLine(Q[i],B[i]);addGuideLine(B[i],B[(i+1)%4])}tell('Box guide · trace the depth edges');return}
  return}
 const C=corners(P,false);if(!C)return;const idx=C.idx,Q=idx.map(i=>V3(P[i]));
 const depthLines=(pts,l)=>{const D=N.clone().multiplyScalar(-towardCamera(N,pts[0])*l);for(const q of pts)addGuideLine(q,q.clone().add(D))};
 if(Q.length===3){clearGuides();const p4=Q[0].clone().add(Q[2]).sub(Q[1]);addGuideLine(Q[2],p4);addGuideLine(Q[0],p4);depthLines([Q[0],Q[1],Q[2],p4],(Q[0].distanceTo(Q[1])+Q[1].distanceTo(Q[2]))/2*.7);tell('Trace the dashed side to close it');return}
 if(Q.length!==2)return;
 // straight line: an L with the previous straight line closes a face
 const prev=data.strokes.at(-2);if(prev&&prev.points.length>=6){const pc=corners(prev.points,false);if(pc&&pc.idx.length===2){const a=V3(prev.points[0]),b=V3(prev.points.at(-1));for(const [s,o] of [[a,b],[b,a]])for(const [t,u] of [[A,Z],[Z,A]])if(s.distanceTo(t)<.06){const d1=o.clone().sub(s).normalize(),d2=u.clone().sub(t).normalize();if(Math.abs(d1.dot(d2))<.9){clearGuides();const p4=o.clone().add(u).sub(s);addGuideLine(o,p4);addGuideLine(u,p4);depthLines([s,o,u,p4],(s.distanceTo(o)+t.distanceTo(u))/2*.7);tell('Trace the dashed lines to finish the face');return}}}}
 clearGuides();const dir=Z.clone().sub(A).normalize(),l=A.distanceTo(Z),{U,V}=planeBasis([N.x,N.y,N.z]);const perp=Math.abs(dir.dot(U))>Math.abs(dir.dot(V))?V:U;
 addGuideLine(Z,Z.clone().addScaledVector(dir,l*.45));addGuideLine(A,A.clone().addScaledVector(dir,-l*.45));
 for(const q of [A,Z]){addGuideLine(q,q.clone().addScaledVector(perp,l*.8))}depthLines([A,Z],l*.7)
}
function resolveGuidePlane(x,y){
 const dirs=active.pendingDirs;active.pendingDirs=null;if(!snapStart)return;const r=canvas.getBoundingClientRect(),P=V3(snapStart);
 const sp=v=>{const q=v.clone().project(camera);return[(q.x+1)/2*r.width+r.left,(1-q.y)/2*r.height+r.top]};const s0=sp(P),mv=[x-active.sx0,y-active.sy0],ml=Math.hypot(...mv);
 let best=null,bs=.55;for(const d of dirs){const s1=sp(P.clone().addScaledVector(d,.3)),v=[s1[0]-s0[0],s1[1]-s0[1]],vl=Math.hypot(...v);if(vl<1)continue;const c=(v[0]*mv[0]+v[1]*mv[1])/(vl*ml);if(c>bs){bs=c;best=d}}
 if(!best)return;const view=camera.getWorldDirection(new T.Vector3());let pick=null,ps=-1;if(Math.abs(drawingNormal.dot(best))<.15&&drawingAxis!=='view'){drawingDepth=clamp(drawingNormal.dot(P),-3,3);syncDrawingPlane();update();return}
 for(const [k,nv] of [['front',new T.Vector3(0,0,1)],['side',new T.Vector3(1,0,0)],['top',new T.Vector3(0,1,0)]]){if(Math.abs(nv.dot(best))>.15)continue;const f=Math.abs(nv.dot(view));if(f>ps){ps=f;pick=[k,nv]}}
 if(!pick)return;drawingAxis=pick[0];drawingNormal.copy(pick[1]);drawingDepth=clamp(pick[1].dot(P),-3,3);syncDrawingPlane();gizmoUpdate();update();
 const keep=active.points[0];markGroup.remove(activeMesh);dispose(activeMesh);activeMesh=meshFor(active,active.continuous?128:900);activeMesh.renderOrder=1;activeMesh.material.transparent=true;markGroup.add(activeMesh);active.points=[[...snapSample(snapStart),keep?keep[6]:.5]];if(active.breaks)active.breaks=[];put(activeMesh,active,0)}

// Hinge line: a dedicated construction gesture, independent of ink.
function shownEdges(){return (data.folds||[]).filter((f,i)=>!data.solo||currentLayer()===i+1||currentLayer()===(f.parent??0))}
function foldSnaps(){return shownEdges().flatMap(f=>[f.a,f.b])}
function addFoldLine(f){const l=new T.Line(new T.BufferGeometry().setFromPoints([V3(f.a),V3(f.b)]),new T.LineDashedMaterial({color:'#9a7658',dashSize:.065/zoom,gapSize:.045/zoom,transparent:true,opacity:.8,depthWrite:false}));l.computeLineDistances();l.renderOrder=3;l.userData.fold=true;markGroup.add(l)}
function dropHingePreview(){for(const m of [hingeLine,hingeFace])if(m){scene?.remove(m);dispose(m)}hingeLine=hingeFace=null;dirty=true}
function drawHingePreview(A,B,N=null){
 if(A.distanceTo(B)<.000001){dropHingePreview();return}
 if(!hingeLine){hingeLine=new T.Line(new T.BufferGeometry().setFromPoints([A,B]),new T.LineDashedMaterial({color:'#565d69',dashSize:.07/zoom,gapSize:.045/zoom,depthTest:false,transparent:true,opacity:1}));hingeLine.renderOrder=10;scene.add(hingeLine)}else{hingeLine.geometry.setFromPoints([A,B]);hingeLine.geometry.computeBoundingSphere()}hingeLine.computeLineDistances();
 if(N){const axis=B.clone().sub(A).normalize(),side=new T.Vector3().crossVectors(axis,N).normalize().multiplyScalar((foldBase?.outward??1)*Math.min(2.5,A.distanceTo(B)));const C=B.clone().add(side),D=A.clone().add(side);if(!hingeFace){const g=new T.BufferGeometry().setFromPoints([A,B,C,A,C,D]);hingeFace=new T.Mesh(g,new T.MeshBasicMaterial({color:'#a2a5ad',transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}));hingeFace.renderOrder=-1;scene.add(hingeFace)}else{hingeFace.geometry.setFromPoints([A,B,C,A,C,D]);hingeFace.geometry.computeBoundingSphere()}}else if(hingeFace){scene.remove(hingeFace);dispose(hingeFace);hingeFace=null}dirty=true
}
function setFoldMode(v){foldMode=v;if(v)setViewTools(false);$('fold')?.setAttribute('aria-pressed',String(v||!!foldBase));if(v){drawOnLoft=false;erase=false;setFill(false);$('hint').textContent='Draw an angle line along the edge.'}else if(mode==='draw')$('hint').textContent=''}
// Keep the hinge midpoint under the same screen pixel through the turn.
function followCorner(h){
 const mid=h.A.clone().lerp(h.B,.5), pixel=mid.clone().project(camera);
 const normal=drawingNormal.clone().multiplyScalar(h.side);
 const direction=normal.applyAxisAngle(h.d,-h.deg*Math.PI/180*.38);
 yaw=Math.atan2(direction.x,direction.z);
 pitch=Math.asin(clamp(direction.y,-.99999,.99999));
 target.copy(mid);cameraUpdate();
 pixel.z=mid.clone().project(camera).z;
 target.add(mid.sub(pixel.unproject(camera)));cameraUpdate();
}
function hideFoldChip(){if(foldBase){
 yaw=foldBase.yaw;pitch=foldBase.pitch;target.copy(foldBase.target);cameraUpdate();drawingNormal.copy(foldBase.n0);drawingDepth=foldBase.depth;drawingAxis=foldBase.axis;viewDepth=foldBase.viewDepth;syncDrawingPlane()}foldBase=null;hingeDrag=null;dropHingePreview();const c=$('fold-chip');if(c)c.hidden=true;syncLayers();$('fold')?.setAttribute('aria-pressed',String(foldMode))}
function applyFoldAngle(deg){if(!foldBase)return;const {n0,A,B}=foldBase;deg=clamp(deg,-180,180);const frame=hingeFrame(A.toArray(),B.toArray(),n0.toArray(),deg);if(!frame)return;drawingNormal.fromArray(frame.normal);drawingDepth=frame.depth;drawingAxis='fold';foldBase.deg=deg;syncDrawingPlane();followCorner(foldBase);drawHingePreview(A,B,drawingNormal);gizmoUpdate();update();$('fold-angle').textContent=Math.round(deg)+'°';$('fold-range').value=String(Math.round(deg))}
function hingePoint(x,y){const p=hit(x,y);if(!p)return null;const near=(drawingAxis==='fold'?faceJoin(x,y,14):null)||nearestSnap(x,y,14,.025);return near?V3(near).addScaledVector(drawingNormal,drawingDepth-drawingNormal.dot(V3(near))):V3(p)}
function hingePointerStart(x,y){if(foldBase){hingeDrag={angle:true,x,y,deg:foldBase.deg};return}if(drawingAxis==='view'&&!data.strokes.length&&!data.folds?.length)alignViewPlane();const A=hingePoint(x,y);if(!A)return;hingeDrag={A,B:A.clone(),startX:x,startY:y,endX:x,endY:y}}
function hingePointerMove(x,y){if(!hingeDrag)return;if(hingeDrag.angle){const {A,B}=foldBase,r=canvas.getBoundingClientRect(),a=A.clone().project(camera),b=B.clone().project(camera),dx=(b.x-a.x)*r.width,dy=-(b.y-a.y)*r.height,len=Math.hypot(dx,dy);if(len>1){const shift=((x-hingeDrag.x)*(-dy)+(y-hingeDrag.y)*dx)/len;const raw=hingeDrag.deg+shift*180/Math.max(120,Math.min(r.width,r.height)*.65),stop=Math.round(raw/45)*45;applyFoldAngle(Math.abs(raw-stop)<4?stop:raw)}return}const B=hingePoint(x,y);if(B){hingeDrag.B=B;hingeDrag.endX=x;hingeDrag.endY=y;drawHingePreview(hingeDrag.A,B)}}
function cancelHingeDrag(){if(!hingeDrag)return;if(hingeDrag.angle)applyFoldAngle(hingeDrag.deg);else dropHingePreview();hingeDrag=null}
function hingePointerEnd(cancel){if(cancel){cancelHingeDrag();return}const h=hingeDrag;hingeDrag=null;if(!h||h.angle)return;if(h.A.distanceTo(h.B)<.000001||Math.hypot(h.endX-h.startX,h.endY-h.startY)<12){dropHingePreview();tell('Draw a longer angle line.');return}foldBase={A:h.A,B:h.B,d:h.B.clone().sub(h.A).normalize(),n0:drawingNormal.clone(),depth:drawingDepth,axis:drawingAxis,viewDepth,deg:0,yaw,pitch,target:target.clone(),side:camera.position.clone().sub(target).dot(drawingNormal)<0?-1:1};const side=foldBase.d.clone().cross(drawingNormal);
 const previous=data.strokes.filter(owns).at(-1)?.points||[];
 foldBase.outward=previous.reduce((sum,p)=>sum+V3(p).sub(h.A).dot(side),0)>0?-1:1;
 foldMode=false;$('fold-chip').hidden=false;applyFoldAngle(35);$('fold').setAttribute('aria-pressed','true');$('hint').textContent='Drag sideways to turn the new plane. Tap ✓ to draw.'}
function commitHinge(){if(!foldBase||drag)return;const h=foldBase;if(Math.abs(h.deg)<1){hideFoldChip();setFoldMode(false);return}const f={a:h.A.toArray(),b:h.B.toArray(),plane:planeRecord(),parent:currentLayer(),angle:h.deg};if(data.folds.length>=120){tell('Hinge limit reached.');return}if(!currentLayer())data.basePlane={normal:h.n0.toArray(),depth:h.depth,axis:h.axis,viewDepth:h.viewDepth};
 data.folds.push(f);data.layer=data.folds.length;history.push({type:'fold',prevN:h.n0,prevD:h.depth,prevA:h.axis,prevView:h.viewDepth,nextN:drawingNormal.clone(),nextD:drawingDepth,nextA:'fold',f});redo=[];foldBase=null;hingeDrag=null;dropHingePreview();$('fold-chip').hidden=true;setFoldMode(false);rebuild();captureWorkPlane();const look=camera.position.clone().sub(target).normalize();if(Math.abs(look.dot(drawingNormal))<.35){const n=drawingNormal.clone().multiplyScalar(look.dot(drawingNormal)>=0?1:-1),dir=n.multiplyScalar(.7).addScaledVector(look,.5).normalize();yaw=Math.atan2(dir.x,dir.z);pitch=clamp(Math.asin(dir.y),-1.55,1.55);cameraUpdate()}update();save();tell('Layer '+(layerPicker.selectedIndex+1)+' ready')}
$('fold')?.addEventListener('click',()=>{if(drag||active)return;if(data.shape!=='blank'){tell('Hinge works in a blank spatial sketch.');return}if(foldBase){hideFoldChip();setFoldMode(false);return}if(mode!=='draw')modeSet('draw');setFoldMode(!foldMode)});
$('fold-range')?.addEventListener('input',e=>{if(!drag)applyFoldAngle(+e.target.value)});
$('fold-less')?.addEventListener('click',()=>{if(!drag)applyFoldAngle((foldBase?.deg??90)-15)});
$('fold-more')?.addEventListener('click',()=>{if(!drag)applyFoldAngle((foldBase?.deg??90)+15)});
$('fold-done')?.addEventListener('click',commitHinge);
$('fold-cancel')?.addEventListener('click',()=>{if(!drag){hideFoldChip();setFoldMode(false);update()}});

try{init()}catch(e){console.error(e);tell('3D drawing requires a browser with WebGL.');for(const b of document.querySelectorAll('button'))b.disabled=true}
