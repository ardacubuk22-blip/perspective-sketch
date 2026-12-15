import test from 'node:test';
import assert from 'node:assert/strict';
import {buildFace,faceMesh,MAX_FACES} from './planar-face.mjs';
import {validArt} from './surface-geometry.mjs';
const st=points=>({points,breaks:[]}),n=[0,0,1],color='#abcdef',q=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,0]];
test('a closed outline or four separate strokes create a triangulated face',()=>{const f=buildFace([st(q)],n,0,color);assert.ok(f);assert.equal(f.points.length,4);assert.equal(faceMesh(f).indices.length,6);assert.ok(buildFace(q.slice(0,-1).map((p,i)=>st([p,q[i+1]])),n,0,color));});
test('concave contours triangulate and open, crossing, or off-plane contours are rejected',()=>{assert.ok(buildFace([st([[0,0,0],[1,0,0],[.4,.4,0],[1,1,0],[0,1,0],[0,0,0]])],n,0,color));assert.equal(buildFace([st(q.slice(0,-1))],n,0,color),null);assert.equal(buildFace([st([q[0],q[2],q[1],q[3],q[0]])],n,0,color),null);assert.equal(buildFace([st(q)],n,1,color),null);});
test('face artwork round trips and rejects invalid geometry and excessive face count',()=>{const f=buildFace([st(q)],n,0,color),art={shape:'blank',strokes:[],faces:[f]};assert.ok(validArt(JSON.parse(JSON.stringify(art))));assert.equal(validArt({...art,faces:Array(MAX_FACES+1).fill(f)}),false);assert.equal(validArt({...art,faces:[{...f,points:[[0,0,0],[1,0,0],[1,1,1]]}]}),false);});
