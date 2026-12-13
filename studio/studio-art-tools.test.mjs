import assert from 'node:assert/strict';
import {createLayerStudio,STORAGE_KEY} from './studio-layers.mjs';
const s=createLayerStudio({width:1200,height:1600});
for(const tool of ['soft','gradient-linear','gradient-radial']){
 assert.equal(s.setTool(tool),true);
 assert.equal(s.setStyle({width:48,color:'#456789'}),true);
 assert.equal(s.begin(1,{x:10,y:10,pressure:.5}),true);
 for(let i=1;i<100;i++)s.sample(1,{x:10+i,y:10+i,pressure:.5});
 assert.equal(s.end(1),true);
 const st=s.snapshot().project.layers[0].strokes.at(-1);
 assert.equal(st.tool,tool);
 if(tool.startsWith('gradient-')){assert.equal(st.raw.length,2);assert.equal(st.points.length,2);assert.equal(st.points[1].x,109);}
}
const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
assert.equal(s.save(storage).ok,true);
const r=createLayerStudio({width:1200,height:1600});
assert.equal(r.load(storage).ok,true);
assert.deepEqual(r.snapshot().project,s.snapshot().project);
assert.equal(s.undo(),true);assert.equal(s.redo(),true);
console.log('Art tools: endpoints, undo/redo and exact save/reopen PASS');
