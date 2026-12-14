import assert from 'node:assert/strict';import {INK_VERTICES,writeInkPatch,accumulateRange} from './ink-geometry.mjs';
const p=[0,0,0,0,0,1,.5],q=[.04,0,0,0,0,1,.5],stride=INK_VERTICES*3;
let n=0;const check=v=>{assert(v);n++};
for(const size of [1,8,24,100]){
 const out=new Float64Array(stride*3).fill(NaN);
 check(!writeInkPatch(out,0,null,p,size));
 check(writeInkPatch(out,stride,p,q,size));
 check(!writeInkPatch(out,2*stride,p,q,size,true));
 check(out.every(Number.isFinite));
 const r=size*.0045*(.55+.9*.5)*.5;
 for(let i=0;i<12;i++){const j=i*9;check(Math.abs(Math.hypot(out[j+3],out[j+4],out[j+5]-.009)-r)<1e-10)}
 check(Math.abs(out[stride+108+1]-r)<1e-10);
 check(Math.abs(out[stride+108+4]+r)<1e-10);
}
for(const normal of [[0,1,0],[1,0,0],[0,0,-1],[.6,.8,0]]){const out=new Float32Array(stride);writeInkPatch(out,0,null,[0,0,0,...normal,.5],8);check(out.every(Number.isFinite))}
const out=new Float32Array(stride);check(!writeInkPatch(out,0,p,[.9,0,0,0,0,1,.5],8));check(!writeInkPatch(out,0,p,[.02,0,0,0,0,-1,.5],8));
let range=accumulateRange(null,126,126);range=accumulateRange(range,252,126);range=accumulateRange(range,0,126);check(range.start===0&&range.end===378);
console.log(n+' ink geometry assertions passed');
