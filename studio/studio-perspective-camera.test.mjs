import assert from 'node:assert/strict';
import {meshScene,fitCamera,cameraBasis,projectClip} from './lab/dog-render.mjs';
import {makePreset} from './lab/object-tools.mjs';
import {emptyScene,addObject,editObject} from './lab/object-scene.mjs';
let n=0;const check=x=>{assert.ok(x);n++};
let extreme=addObject(emptyScene(),'box');extreme=editObject(extreme,'o1',{center:[20,-20,20],size:[4,.04,4],rotation:[.7,1.3,-2]});extreme=addObject(extreme,'cone');extreme=editObject(extreme,'o2',{center:[-20,20,-20],size:[4,4,4]});
for(const scene of [makePreset('empty'),makePreset('house'),makePreset('chair'),makePreset('still'),extreme]){
 const mesh=meshScene(scene);
 for(const [yaw,pitch] of [[0,0],[-.65,0],[-.65,-.3],[2,1.4]])for(const aspect of [.4,1,2.4])for(const fov of [35,50,70]){
  const fit=fitCamera(mesh,{yaw,pitch,fov,projection:'perspective'},aspect),basis=cameraBasis(yaw,pitch);
  check(fit.perspective.every(Number.isFinite));
  for(let i=0;i<mesh.data.length;i+=10){
   const q=[0,1,2].map(j=>mesh.data[i+j]-mesh.center[j]),p=basis.map(a=>a.reduce((sum,v,j)=>sum+v*q[j],0)),[x,y,z,w]=projectClip(p,fit);
   check(w>0&&Math.abs(x/w)<=.901&&Math.abs(y/w)<=.901&&Math.abs(z/w)<=1.00001);
  }
  const k=1/fit.perspective[0],near=projectClip([1,0,k*.1],fit),far=projectClip([1,0,-k*.1],fit);
  check(near[0]/near[3]>far[0]/far[3]);check(near[2]/near[3]<far[2]/far[3]);
  const ortho=fitCamera(mesh,{yaw,pitch},aspect);check(!ortho.perspective&&projectClip([1,2,3],ortho)[3]===1);
 }
}
console.log(n+' perspective camera assertions passed (including per-vertex bounds)');