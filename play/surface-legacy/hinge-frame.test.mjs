import test from 'node:test';
import assert from 'node:assert/strict';
import {hingeFrame,validWorkPlane} from './hinge-frame.mjs';
const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0),close=(a,b)=>Math.abs(a-b)<1e-8;
test('both hinge endpoints remain on rotated plane at every angle',()=>{for(const deg of [-180,-90,-45,0,45,90,180]){const a=[1,0,0],b=[1,2,0],f=hingeFrame(a,b,[0,0,1],deg);assert.ok(f&&close(dot(f.normal,a),f.depth)&&close(dot(f.normal,b),f.depth)&&close(Math.hypot(...f.normal),1));}});
test('signed right angle rotation and invalid inputs',()=>{assert.ok(close(hingeFrame([1,0,0],[1,2,0],[0,0,1],90).normal[0],1));assert.ok(close(hingeFrame([1,0,0],[1,2,0],[0,0,1],-90).normal[0],-1));assert.equal(hingeFrame([1,0,0],[1,0,0],[0,0,1],90),null);assert.equal(hingeFrame([1,0,0],[1,2,1],[0,0,1],90),null);});

test('successive right-angle hinges describe six faces of a unit cube',()=>{const faces=[{normal:[0,0,1],depth:0}];for(const [a,b] of [[[1,0,0],[1,1,0]],[[1,0,-1],[1,1,-1]],[[0,0,-1],[0,1,-1]]]){const next=hingeFrame(a,b,faces.at(-1).normal,90);assert.ok(next);faces.push(next)}const top=hingeFrame([0,1,0],[1,1,0],faces[0].normal,90),bottom=hingeFrame([0,0,0],[1,0,0],faces[0].normal,-90);assert.ok(top&&bottom);faces.push(top,bottom);assert.equal(new Set(faces.map(f=>f.normal.map(v=>Math.round(v)).join(','))).size,6);});
test('saved folded plane round-trips and rejects invalid values',()=>{const p={axis:'fold',normal:[1,0,0],depth:1,viewDepth:0};assert.ok(validWorkPlane(JSON.parse(JSON.stringify(p))));assert.equal(validWorkPlane({...p,normal:[2,0,0]}),false);assert.equal(validWorkPlane({...p,depth:Infinity}),false);assert.equal(validWorkPlane({...p,axis:'unknown'}),false);});
