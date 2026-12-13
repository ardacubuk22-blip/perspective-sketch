import assert from 'node:assert/strict';
import {facadeRepeat,facadeWindows,REPEAT_PRESETS} from './studio-perspective-repeat.mjs';
import {validArea} from './studio-area.mjs';
import {createLayerStudio} from './studio-layers.mjs';
let count=0;
for(const q of [[{x:100,y:100},{x:1100,y:100},{x:1100,y:1400},{x:100,y:1400}],[{x:100,y:100},{x:1000,y:300},{x:900,y:1200},{x:180,y:1400}],[{x:900,y:100},{x:200,y:300},{x:100,y:1300},{x:1100,y:1450}]])for(const type of REPEAT_PRESETS)for(const rows of [1,3,8])for(const cols of [1,3,8])for(const gap of [.05,.18,.3]){
 const arr=facadeRepeat(q,cols,rows,gap,type);assert.equal(arr.length,cols*rows);count++;
 for(const p of arr){assert.ok(validArea(p,1200,1600));count++;}
}
const q=[{x:100,y:100},{x:1000,y:200},{x:900,y:1200},{x:200,y:1400}];
assert.deepEqual(facadeRepeat(q,4,3,.18,'window'),facadeWindows(q,4,3,.18));
assert.equal(facadeRepeat(q,2,2,.18,'unknown'),null);
for(const type of REPEAT_PRESETS){
 const s=createLayerStudio({width:1200,height:1600}),before=s.snapshot().project;
 const edges=facadeRepeat(q,4,3,.18,type);
 assert.equal(s.commitShape({kind:'facade-array',tool:'fill',layerId:s.selectedId(),geometryRevision:s.geometryRevision(),edges,style:{width:1,color:'#345678'}}).ok,true);
 assert.equal(s.snapshot().project.layers[0].strokes.length,12);
 assert.equal(s.undo(),true);assert.deepEqual(s.snapshot().project,before);
 assert.equal(s.redo(),true);assert.equal(s.snapshot().project.layers[0].strokes.length,12);
}
console.log(count+' pattern geometry checks and all five atomic transactions PASS');
