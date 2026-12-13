import assert from 'node:assert/strict';
import {DEFAULT,MATERIALS,validModel,modelBlock,modelJSON} from '../world/perspective-city/architecture.mjs';
import {BLOCK,camera,visibleFaces,projectPolygon} from '../world/perspective-city/projection.mjs';
import {cameraOptions,facade} from '../world/perspective-city/facade.mjs';
let n=0;const check=x=>{assert.ok(x);n++};
for(const material of Object.keys(MATERIALS))for(const width of [3,8])for(const depth of [3,10])for(const height of [6,30])for(const windows of [0,6]){
 const m={width,depth,height,floors:height===6?3:12,windows,material};
 check(validModel(m));const block=modelBlock(m),b=block[1];
 check(b.w===width&&b.d===depth&&b.h===height&&b.floors===m.floors&&b.windows===windows);
 check(block[0]===BLOCK[0]&&block[2]===BLOCK[2]);
 check(JSON.parse(modelJSON(m)).material===material);
 for(const mode of ['street','frog'])for(const station of [0,1,2]){
  const c=camera(cameraOptions(mode,393,650,station));check(visibleFaces(c,block).every(f=>f.points.flat().every(Number.isFinite)));
  for(const tone of [0,1]){const details=facade(b,tone,c.position);const expected=tone===1&&c.position[0]===b.x?0:m.floors*windows;check(details.filter(d=>d.kind==='window').length===expected);check(details.every(d=>projectPolygon(c,d.points).flat().every(Number.isFinite)));}
 }
}
for(const m of [{...DEFAULT,width:9},{...DEFAULT,floors:12},{...DEFAULT,material:'__proto__'},{...DEFAULT,height:NaN},{...DEFAULT,windows:-1}])check(!validModel(m));
check(BLOCK[1].h===19);console.log('Manual architecture: '+n+' checks passed');
