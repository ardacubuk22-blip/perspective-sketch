import test from 'node:test';
import assert from 'node:assert/strict';
import {edgeSnap,endpointOnPlane} from './edge-join.mjs';
import {smoothPoint,samplesBetween} from './pen-motion.mjs';
test('join the shared edge without moving either face',()=>{const n=[1,0,0];assert.deepEqual(edgeSnap([1,.4,.3],[1,0,0],[1,1,0],n,1),[1,.4,0]);assert.deepEqual(edgeSnap([1,2,0],[1,0,0],[1,1,0],n,1),[1,1,0]);assert.equal(edgeSnap([1,0,0],[0,0,0],[0,1,0],n,1),null);assert.equal(edgeSnap([1,0,0],[1,0,0],[1,0,0],n,1),null);assert.deepEqual(endpointOnPlane([1.01,0,0],n,1),[1,0,0]);assert.equal(endpointOnPlane([1.2,0,0],n,1),null);});
test('pressure is bounded, smooth and independent of spatial lag',()=>{const a={x:0,y:0,p:.2},b={x:1,y:0,p:.8},p=smoothPoint(a,b,.95);assert.ok(p.x>0&&p.x<1&&p.p>.2&&p.p<.8);assert.equal(smoothPoint(a,b,0).p,p.p);assert.deepEqual(smoothPoint(a,b,.95,true),b);assert.equal(smoothPoint(a,{x:1,y:0,p:2},.95,true).p,1);assert.deepEqual(samplesBetween(a,b).at(-1),b);});
