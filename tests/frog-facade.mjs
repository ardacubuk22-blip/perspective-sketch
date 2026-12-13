import assert from 'node:assert/strict';
import {camera,boxFaces,projectPolygon,BLOCK} from '../shared-street/frog-camera/projection.mjs';
import {facade,frogOptions,SITE} from '../shared-street/frog-camera/facade.mjs';
let n=0;const check=(x)=>{assert.ok(x);n++};
for(const [w,h] of [[320,480],[393,650],[768,800],[1280,720]]){
const c=camera(frogOptions(w,h));
check(c.f>0&&Number.isFinite(c.f));check(2*Math.atan(w/(2*c.f))*180/Math.PI>=49.9||w/h<.31);
for(const b of BLOCK)for(const tone of [0,1]){
const details=facade(b,tone,c.position);check(details.length>0&&details.length<=80);
const axis=tone===0?2:0,edge=tone===0?b.z:b.x;
for(const d of details){check(d.points.every(p=>Math.abs(p[axis]-edge)<1e-9&&p[1]>=0&&p[1]<=b.h));check(projectPolygon(c,d.points).flat().every(Number.isFinite));}
}
for(const s of SITE)check(projectPolygon(c,s.points).flat().every(Number.isFinite));
}
console.log('Facade: '+n+' assertions passed');
