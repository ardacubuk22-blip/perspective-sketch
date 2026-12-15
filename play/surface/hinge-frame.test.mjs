import test from 'node:test';
import assert from 'node:assert/strict';
import {hingeFrame} from './hinge-frame.mjs';
const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0),close=(a,b)=>Math.abs(a-b)<1e-8;
test('both hinge endpoints remain on rotated plane at every angle',()=>{for(const deg of [-180,-90,-45,0,45,90,180]){const a=[1,0,0],b=[1,2,0],f=hingeFrame(a,b,[0,0,1],deg);assert.ok(f&&close(dot(f.normal,a),f.depth)&&close(dot(f.normal,b),f.depth)&&close(Math.hypot(...f.normal),1));}});
test('signed right angle rotation and invalid inputs',()=>{assert.ok(close(hingeFrame([1,0,0],[1,2,0],[0,0,1],90).normal[0],1));assert.ok(close(hingeFrame([1,0,0],[1,2,0],[0,0,1],-90).normal[0],-1));assert.equal(hingeFrame([1,0,0],[1,0,0],[0,0,1],90),null);assert.equal(hingeFrame([1,0,0],[1,2,1],[0,0,1],90),null);});
