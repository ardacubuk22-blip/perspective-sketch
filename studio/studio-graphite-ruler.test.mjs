import assert from 'node:assert/strict';
import {graphiteSegment} from './studio-graphite-ruler.mjs';
import {createLayerStudio,STORAGE_KEY} from './studio-layers.mjs';
for (const [a,b] of [[{x:40,y:70},{x:890,y:610}],[{x:80,y:20},{x:80,y:1100}],[{x:990,y:700},{x:600,y:700}],[{x:5,y:4},{x:6,y:5}]]){
 const pts=graphiteSegment(a,b,1), dx=b.x-a.x,dy=b.y-a.y;
 assert(pts.length>=9&&pts.length<=73);
 assert.deepEqual([pts[0].x,pts[0].y,pts.at(-1).x,pts.at(-1).y],[a.x,a.y,b.x,b.y]);
 for(const p of pts){assert(Math.abs(dx*(p.y-a.y)-dy*(p.x-a.x))<1e-8);assert(p.pressure>=0&&p.pressure<=1);}
 assert(pts[0].pressure<pts[Math.floor(pts.length/2)].pressure);
 assert(pts.at(-1).pressure<pts[Math.floor(pts.length/2)].pressure);
 assert.deepEqual(pts,graphiteSegment(a,b,1));
 assert.notDeepEqual(pts,graphiteSegment(a,b,0));
}
assert.deepEqual(graphiteSegment({x:3,y:4},{x:3,y:4}),[]);
assert.deepEqual(graphiteSegment(null,{x:3,y:4}),[]);
const st=createLayerStudio({width:1200,height:1600}),pts=graphiteSegment({x:60,y:70},{x:740,y:760});
const r=st.commitShape({kind:'ruler',tool:'pencil',edges:[pts],style:{width:7,color:'#2E3238'},layerId:st.selectedId(),geometryRevision:st.geometryRevision()});
assert(r.ok);
const after=st.snapshot().project;assert.equal(after.layers[0].strokes.length,1);
assert(st.undo());assert.equal(st.snapshot().project.layers[0].strokes.length,0);
assert(st.redo());assert.deepEqual(st.snapshot().project,after);
const copy=createLayerStudio({width:1200,height:1600});
assert(copy.load({getItem:k=>k===STORAGE_KEY?JSON.stringify(after):null}).ok);
assert.deepEqual(after,copy.snapshot().project);
console.log('Sketch Ruler collinearity, taper, bounds, undo and legacy reload PASS');
