import assert from 'node:assert/strict';
import {faceEdges,directedEdge} from './studio-drafting.mjs';
import {createLayerStudio} from './studio-layers.mjs';
const q=[{x:300,y:300},{x:600,y:300},{x:800,y:700},{x:100,y:700}];
const studio=createLayerStudio({width:1200,height:1600});
for(const kind of ['mesh','cross','oval']){
  const edges=faceEdges(q,kind,5);
  assert.equal(edges.length,{mesh:12,cross:2,oval:1}[kind]);
  if(kind==='oval')assert.deepEqual(edges[0][0],edges[0].at(-1));
  assert.ok(studio.commitShape({kind:'subdivision',tool:'pen',layerId:studio.selectedId(),edges,geometryRevision:studio.geometryRevision(),style:{color:'#112233',width:3}}).ok);
  assert.equal(studio.snapshot().project.layers[0].strokes.length,edges.length);
  assert.ok(studio.undo());
  assert.equal(studio.snapshot().project.layers[0].strokes.length,0);
}
assert.equal(faceEdges([q[0],q[2],q[1],q[3]],'mesh'),null);
for(let n=2;n<=16;n++){
 const edges=faceEdges(q,'mesh',n);
 assert.equal(edges.length,2*(n+1));
 assert.ok(edges[3][0].y-q[0].y<q[3].y-edges.at(-3)[0].y);
}
const a={x:320,y:75};
for(const t of [{x:-1500,y:323},{x:320,y:-200},{x:620,y:75},{x:450,y:320}])
 for(const x of [-500,0,360,1900])for(const y of [-425,0,500,1200]){
  const [[,b]]=directedEdge(a,{x,y},t,640,800);
  assert.ok(b.x>=0&&b.x<=640&&b.y>=0&&b.y<=800);
  assert.ok(Math.abs((b.x-a.x)*(t.y-a.y)-(b.y-a.y)*(t.x-a.x))<1e-6);
 }
assert.deepEqual(directedEdge(a,q[0],a,640,800),[]);
console.log('Face commits and undo, 15 grid densities, 64 clipped directions passed');
