import assert from 'node:assert/strict';
import {cameraBasis,fitCamera,meshScene} from './lab/dog-render.mjs';
import {makePreset} from './lab/object-tools.mjs';
import {sceneParts} from './lab/object-scene.mjs';
import {buildGuides,vanishingPoint,screenPoint,clipLine} from './lab/perspective-guide.mjs';
const scene=makePreset('house'),mesh=meshScene(scene);
let checks=0;
for(const [yaw,pitch,count] of [[0,0,1],[-.65,0,2],[-.65,-.3,3],[Math.PI/2,0,1],[0,1.56,2]]){
 for(const [width,height] of [[900,500],[330,360],[1,1]]){
  const fr={center:mesh.center,basis:cameraBasis(yaw,pitch),fit:fitCamera(mesh,{yaw,pitch,projection:'perspective',zoom:1,fov:50},width/height),width,height};
  const g=buildGuides(fr);
  assert.equal(g.points.filter(p=>!p.parallel).length,count);checks++;
  for(const part of [null,...sceneParts(scene)]){
   const guide=buildGuides(fr,part);
   for(const p of guide.points)for(const line of p.lines)for(const [x,y] of line){assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=width&&y>=0&&y<=height);checks++;}
  }
  if(pitch===0){assert.ok(g.horizon&&g.horizon.every(p=>Math.abs(p[1]-height/2)<1e-6));checks++;}
  for(let i=0;i<3;i++){
   const v=[0,0,0];v[i]=1;const p=vanishingPoint(v,fr),a=screenPoint(fr.center,fr),b=screenPoint(fr.center.map((x,j)=>x+.001*v[j]),fr);
   if(b){const l=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];assert.ok(Math.abs(l.reduce((s,x,j)=>s+x*p[j],0))<1e-6);checks++;}
  }
 }
}
assert.equal(buildGuides({fit:{},width:100,height:100}),null);
assert.equal(clipLine([0,0,1],100,100),null);
assert.deepEqual(clipLine([0,1,-50],100,100),[[0,50],[100,50]]);
console.log('Perspective guide checks:',checks+3);
