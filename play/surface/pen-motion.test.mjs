import assert from 'node:assert/strict';import './ink-geometry.test.mjs';import {samplesBetween,smoothPoint,MAX_INK_POINTS,nextInkCapacity,sharpTurn} from './pen-motion.mjs';
let count=0;
for(const distance of [0,1,12,80,120,1200]){const a={x:0,y:0,p:.1},b={x:distance,y:0,p:.9},out=samplesBetween(a,b);assert(out.length<=160);assert(Math.abs(out.at(-1).x-b.x)<1e-9);assert(Math.abs(out.at(-1).p-b.p)<1e-9);assert(out.every((v,i)=>i===0||v.p>=out[i-1].p));count+=4}
const a={x:0,y:0,p:.5};assert(smoothPoint(a,{x:1,y:0,p:.5},.9).x<.5);assert.deepEqual(smoothPoint(a,{x:12,y:4,p:.8},.9,true),{x:12,y:4,p:.8});count+=2;
for(const s of [0,.3,.65,.95]){let p=a;for(let i=1;i<=80;i++)p=smoothPoint(p,{x:i*.8,y:Math.sin(i*.07)*8,p:.5},s);assert(Number.isFinite(p.x));assert(p.x>57);count+=2}
console.log(count+' pen flow assertions passed');
assert.equal(MAX_INK_POINTS,3600);
let capacity=128;for(const required of [129,257,513,1025,2049,3600]){capacity=nextInkCapacity(capacity,required);assert(capacity>=required&&capacity<=MAX_INK_POINTS)}
assert.equal(capacity,3600);

assert(sharpTurn({x:0,y:0},{x:10,y:0},{x:10,y:10}));
assert(sharpTurn({x:0,y:0},{x:10,y:0},{x:0,y:0}));
assert(!sharpTurn({x:0,y:0},{x:10,y:0},{x:20,y:1}));
assert(!sharpTurn({x:0,y:0},{x:1,y:0},{x:1,y:1}));
assert(!sharpTurn(null,{x:10,y:0},{x:10,y:10}));
let previous=null,rawNoise=0,filteredNoise=0;
for(let i=0;i<200;i++){
 const next={x:i*.8,y:Math.sin(i*2.4)*.7,p:.5};previous=smoothPoint(previous,next,.75);
 rawNoise+=next.y**2;filteredNoise+=previous.y**2;
 assert(next.x-previous.x<2);
}
const noiseRatio=Math.sqrt(filteredNoise/rawNoise);
assert(noiseRatio<.4);
console.log('Corner detection and synthetic jitter/lag checks passed; RMS ratio='+noiseRatio.toFixed(3));
