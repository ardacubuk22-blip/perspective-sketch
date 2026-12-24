// Run with Node 22+. Build the same editable geometry used by the viewer.
import * as THREE from '../vendor/three.module.min.js';
import { cafe } from './cafe.js';
import assert from 'node:assert/strict';
import * as INK from './surface-ink.mjs';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('./surface.js',import.meta.url),'utf8');
const doc=cafe();
const build=Function('THREE','doc','INK_BRUSHES','ribbonInk','halftoneInk','rainbowInk','washDabs',src.slice(src.indexOf('function ribbonGeometry'),src.indexOf('function buildPlane'))+';return strokeMesh;')(THREE,doc,INK.INK_BRUSHES,INK.ribbonInk,INK.halftoneInk,INK.rainbowInk,INK.washDabs);
const ids=new Set(), stats={surfaces:0,strokes:0,triangles:0};
for(const pl of doc.planes){
  assert.ok(!ids.has(pl.id));ids.add(pl.id);
  const u=new THREE.Vector3(...pl.U),v=new THREE.Vector3(...pl.V);
  assert.ok(Math.abs(u.dot(v))<1e-5 && Math.abs(u.length()-1)<1e-5 && Math.abs(v.length()-1)<1e-5);
  stats.surfaces++;
  for (const [i,s] of pl.strokes.entries()){
    const m=build(s,i),g=m.geometry;
    assert.ok(g.index?.count && g.attributes.position.array.every(Number.isFinite),pl.name+' '+i);
    assert.ok(m.userData.solid && !m.material.depthWrite && !m.material.transparent);
    stats.triangles+=g.index.count/3;
    stats.strokes++;
    m.geometry.dispose();m.material.dispose();
  }
}
assert.ok(ids.has(doc.active) && !ids.has(doc.next));
assert.deepEqual(JSON.parse(JSON.stringify(doc)),cafe());
const pen=Function('THREE','doc','INK_BRUSHES','ribbonInk','halftoneInk','rainbowInk','washDabs',src.slice(src.indexOf('function ribbonGeometry'),src.indexOf('function buildPlane'))+';return strokeMesh;')(THREE,{},INK.INK_BRUSHES,INK.ribbonInk,INK.halftoneInk,INK.rainbowInk,INK.washDabs);
const sample=pen({t:'line',c:'#333333',p:[[0,0,.04],[1,1,.04]],depth:true},0);
assert.equal(sample.geometry.index.count,12);
console.log(stats);
