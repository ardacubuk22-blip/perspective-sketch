import test from 'node:test';
import assert from 'node:assert/strict';
import {writeInkPatch,INK_VERTICES} from './ink-geometry.mjs';
import {hingeFrame} from './hinge-frame.mjs';
import {validArt} from './surface-geometry.mjs';
test('fine ink at 128x has bounded geometry and preserves the center',()=>{
 const p=[0,0,0,0,0,1,.5],normal=new Float32Array(INK_VERTICES*3),fine=new Float32Array(INK_VERTICES*3);
 writeInkPatch(normal,0,null,p,3,false,.009);writeInkPatch(fine,0,null,p,3/128,false,.009/128);
 assert.ok(fine.every(Number.isFinite));for(let i=0;i<fine.length;i++)assert.ok(Math.abs(fine[i]*128-normal[i])<1e-7);
});
test('small hinge at high zoom keeps both endpoints on rotated plane',()=>{const a=[.2,.3,0],b=[.2,.301,0],f=hingeFrame(a,b,[0,0,1],70);assert.ok(f);for(const p of [a,b])assert.ok(Math.abs(p.reduce((s,v,i)=>s+v*f.normal[i],0)-f.depth)<1e-8);assert.equal(hingeFrame(a,a,[0,0,1],70),null);});
test('fine ink saves and invalid width is rejected; empty guide faces reload',()=>{const s={brush:'ink',color:'#222222',size:3,opacity:1,continuous:true,breaks:[],points:[[0,0,0,0,0,1,.5]],inkScale:1/128};assert.ok(validArt({shape:'blank',faces:[],strokes:[s]}));assert.equal(validArt({shape:'blank',strokes:[{...s,inkScale:0}]}),false);assert.ok(validArt({shape:'tree',faces:[],strokes:[]}));});
