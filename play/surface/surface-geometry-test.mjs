// Run with Node 22+ from any directory. Test the actual studio geometry with
// Three.js and a perspective camera, without a browser or a WebGL context.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
const src = readFileSync(new URL('./surface.js',import.meta.url),'utf8');
function part(from,to) {
  const start = src.indexOf(from), end = src.indexOf(to,start);
  assert.ok(start >= 0 && end > start, from);
  return src.slice(start,end);
}
const model = Function('THREE',[
  `let doc, sel=null, tool='pen', curveP=null, live=null;
   const objs=new Map(), innerWidth=393, innerHeight=851;
   const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.05,500);
   const noop=()=>{},stopAnim=noop, buildPlane=p=>objs.set(p.id,{}), buildHinge=noop, placeAll=noop,
     updateUI=noop,updateUndo=noop,showBoth=noop,showFoldbar=noop,styleActive=noop,
     setTool=t=>tool=t, save=noop, rebuildAll=()=>doc.planes.forEach(buildPlane);`,
  part('const planeById','function updateUndo'),
  part('const v3 =','function planeLabel'),
  part('const ray =','function toClient'),
  part('const HINGED','function hitMesh'),
  part('const DRAW_TOOLS','let flashObj'),
  part('function strokeNear','function eraseAt'),
  part('function zoom(f','// animated camera moves'),
  part('function autoPickEnabled','function startTool'),
  part('function hingeFromLine',"$('guide-quick').onclick"),
  part('function makeFold','function showBoth'),
  `const cam={target:new THREE.Vector3(),r:10};
   function applyCamera(){camera.position.copy(cam.target);camera.position.z+=cam.r;camera.lookAt(cam.target);camera.updateMatrixWorld();}
   return {strokeNear, zoomTest(){
     applyCamera();
     const before=hitPlane(activePlane(),240,345).P;
     zoom(.15,240,345);
     return before.distanceTo(hitPlane(activePlane(),240,345).P);
   },wallsOf,hingeFromLine,makeFold,fullBasis,toWorld,undo,redo,autoPickEnabled,
    reset(d){doc=d;objs.clear();rebuildAll();undoStack.length=redoStack.length=0;},
    get d(){return doc;}, pick(z){camera.position.set(2,2,z);camera.lookAt(2,2,0);
       camera.updateMatrixWorld();return pageUnder(innerWidth/2,innerHeight/2).pl.id;}}`
].join('\n'))(THREE);
const root=(id=1,z=0)=>({id,kind:'root',O:[0,0,z],U:[1,0,0],V:[0,1,0],ext:[-5,5,-5,5],strokes:[]});
const line=p=>({t:'line',p});
const box=(g=0)=>[[[g,0],[4-g,0]],[[g,4],[4-g,4]],[[0,g],[0,4-g]],[[4,g],[4,4-g]]];
const plane=root(), front=root(2,1);
model.reset({planes:[plane,front],active:2,mode:'pro'});
function count(ps) {plane.strokes=ps.map(line);return model.wallsOf(plane).length;}
assert.equal(count(box(-.4)),1);
assert.equal(count(box(.1)),1);
assert.equal(count(box().slice(1)),0);
assert.equal(count(box().flatMap(p=>[p,p.slice().reverse()])),1);
assert.equal(count(box().concat([1,2,3].map(i=>[[i,-.4],[i,.4]]))),1);
assert.equal(count([Array.from({length:33},(_,i)=>[Math.cos(i*Math.PI/16),Math.sin(i*Math.PI/16)])]),1);
plane.strokes=[{t:'fill',p:[[0,0],[1,0],[0,1]]}];
assert.equal(model.wallsOf(plane).length,1);
const grid=Array.from({length:60},(_,i)=>[[[0,i],[60,i]],[[i,0],[i,60]]]).flat();
console.time('120 lines');assert.equal(count(grid),3481);console.timeEnd('120 lines');
count(box());
assert.equal(model.pick(10),1);
front.strokes=box().map(line);
assert.equal(model.pick(10),2);
assert.equal(model.pick(-10),1);
assert.equal(model.autoPickEnabled(),true);
model.d.mode='learn';assert.equal(model.autoPickEnabled(),false);
const parent=root(), ink=line([[0,0,.2],[.02,1,.3],[0,4,.4]]);
parent.strokes=[ink];
model.reset({planes:[parent],next:2,active:1,mode:'pro'});
assert.ok(model.zoomTest()<1e-8);
assert.ok(model.strokeNear([[0,0,.02],[4,0,.02]],2,0,.05));
assert.ok(!model.strokeNear([[0,0,.02],[4,0,.02]],2,.2,.05));
const before=JSON.stringify(model.d);
assert.equal(model.hingeFromLine(line([[0,0],[2,2],[4,0]]),.3),null);
assert.equal(model.hingeFromLine(line([[0,0],[.01,0]]),.3),null);
model.makeFold(parent,...model.hingeFromLine(ink,.3));
assert.equal(model.autoPickEnabled(),false);
assert.equal(model.d.active,2);
const child=model.d.planes[1], B=model.fullBasis(child);
assert.ok(Math.abs(B.N.dot(model.fullBasis(parent).N))<1e-9);
assert.ok(model.toWorld(B,4,0).distanceTo(new THREE.Vector3(0,4,0))<1e-9);
const after=JSON.stringify(model.d);
model.undo();assert.equal(JSON.stringify(model.d),before);
model.redo();assert.equal(JSON.stringify(model.d),after);
const second=model.d.planes[1];
second.strokes=[line([[0,0],[2,0]])];
model.makeFold(second,[0,0],[2,0]);
assert.equal(model.d.planes[2].parent,2);
second.angle=45;
assert.ok(Math.abs(model.fullBasis(second).N.dot(model.fullBasis(model.d.planes[2]).N))<1e-9);
console.log('Surface geometry checks passed');
