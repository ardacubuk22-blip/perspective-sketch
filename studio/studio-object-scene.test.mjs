import assert from 'node:assert/strict';
import {emptyScene,validateScene,addObject,editObject,duplicateObject,removeObject,sceneParts,SHAPES,LIMIT} from './lab/object-scene.mjs';
import {meshScene,primitive,fitCamera,cameraBasis} from './lab/dog-render.mjs';
let n=0;const check=v=>{assert.ok(v);n++};
const original=emptyScene();let scene=original;
check(meshScene(scene).data.length===0);
check(Object.values(fitCamera(meshScene(scene),{yaw:0,pitch:0},1)).every(Number.isFinite));
for(const shape of SHAPES){scene=addObject(scene,shape);check(scene.objects.at(-1).shape===shape);for(const {v,n} of primitive(shape))check(v.every(Number.isFinite)&&Math.abs(Math.hypot(...n)-1)<1e-9);}
check(original.objects.length===0);check(scene.objects.length===4);
const changed=editObject(scene,'o1',{name:'Tower',size:[.5,1,.5],center:[0,1,0],rotation:[.1,.2,.3],color:'#123456'});
check(changed.objects[0].name==='Tower');check(scene.objects[0].name==='Box 1');
const copy=duplicateObject(changed,'o1');check(copy.objects.length===5);check(copy.objects[4].id==='o5');check(copy.objects[4].color==='#123456');
const deleted=removeObject(copy,'o1');check(deleted.objects.length===4);check(!deleted.objects.some(p=>p.id==='o1'));check(addObject(deleted,'box').objects.at(-1).id==='o6');
check(JSON.stringify(validateScene(JSON.parse(JSON.stringify(copy))))===JSON.stringify(copy));
const mesh=meshScene(copy);check(mesh.ids.length===5);check(mesh.data.every(Number.isFinite));
for(const yaw of [0,1,-1])for(const pitch of [-1,0,1])for(const aspect of [.6,1,2]){
 const fit=fitCamera(mesh,{yaw,pitch},aspect),axes=cameraBasis(yaw,pitch);
 for(let i=0;i<mesh.data.length;i+=10){const p=Array.from(mesh.data.slice(i,i+3)).map((x,j)=>x-mesh.center[j]);for(let j=0;j<3;j++)check(Math.abs(p.reduce((s,v,k)=>s+v*axes[j][k],0)*[fit.x,fit.y,fit.depth][j])<=.951);}
}
for(const patch of [{size:[0,1,1]},{name:''},{center:[21,0,0]},{shape:'cone'}]){assert.throws(()=>editObject(scene,'o1',patch));n++;}
let full=emptyScene();for(let i=0;i<LIMIT;i++)full=addObject(full,'box');assert.throws(()=>addObject(full,'box'));n++;
console.log(n+' independent object scene assertions passed');
