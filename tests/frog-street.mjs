import assert from 'node:assert/strict';
import {camera,horizon,vanishing,visibleFaces,projectPolygon,BLOCK} from '../shared-street/frog-camera/projection.mjs';
import {cameraOptions,STATIONS,facade} from '../shared-street/frog-camera/facade.mjs';
let n=0;const check=x=>{assert.ok(x);n++};
for(const [w,h] of [[320,480],[393,650],[768,800],[1280,720]])for(let i=0;i<STATIONS.length;i++){
const s=camera(cameraOptions('street',w,h,i)),f=camera(cameraOptions('frog',w,h,i));
check(s.position[1]===1.6&&f.position[1]===.25);
check(s.position[0]===f.position[0]&&s.position[2]===f.position[2]);
check(Math.abs(horizon(s)-h/2)<1e-8);
check(vanishing(s,[0,1,0])===null);
check(vanishing(f,[0,1,0])!==null);
for(const c of [s,f]){
const faces=visibleFaces(c,BLOCK);
check(faces.some(x=>x.id==='tower'));
check(faces.every(x=>x.points.flat().every(Number.isFinite)));
for(const face of faces){const b=BLOCK.find(x=>x.id===face.id);check(facade(b,face.tone,c.position).every(d=>projectPolygon(c,d.points).flat().every(Number.isFinite)));}
}
}
console.log('Street camera: '+n+' checks passed');
