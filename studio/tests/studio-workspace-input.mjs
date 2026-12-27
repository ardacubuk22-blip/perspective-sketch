import assert from 'node:assert/strict';
import {screenPageSize,penPressure,pressureSensitivity,samplesFor,sampleThreshold} from '../studio-input.mjs';
const tests=[
 ['phone ratio',()=>{const p=screenPageSize(360,650);assert.ok(Math.abs(p.height/p.width-650/360)<.002)}],
 ['tablet ratio',()=>{const p=screenPageSize(716,900);assert.ok(Math.abs(p.height/p.width-900/716)<.002)}],
 ['landscape ratio',()=>{const p=screenPageSize(950,600);assert.ok(Math.abs(p.height/p.width-600/950)<.002)}],
 ['invalid viewport',()=>assert.deepEqual(screenPageSize(0,0),{width:1200,height:1600})],
 ['bounded dimension',()=>assert.ok(screenPageSize(100,10000).height<=8192)],
 ['low pressure preserved',()=>assert.equal(penPressure({type:'pointermove',pointerType:'pen',pressure:.01}),.01)],
 ['zero is valid while drawing',()=>assert.equal(penPressure({type:'pointermove',pointerType:'pen',pressure:0},.7),0)],
 ['pen lift does not flatten final stroke',()=>assert.equal(penPressure({type:'pointerup',pointerType:'pen',pressure:0},.3),.3)],
 ['coalesced pen kind fallback',()=>assert.equal(penPressure({pressure:.16},.8,'pen'),.16)],
 ['missing pressure fallback',()=>assert.equal(penPressure({pointerType:'pen'},.2),.2)],
 ['mouse not pressure sensitive',()=>assert.equal(penPressure({pointerType:'mouse',pressure:.2}),.5)],
 ['linear calibration',()=>assert.equal(pressureSensitivity(.2,50),.2)],
 ['soft calibration preserves light changes',()=>assert.ok(pressureSensitivity(.02,100)>0&&pressureSensitivity(.04,100)>pressureSensitivity(.02,100))],
 ['zero and max calibrated',()=>{assert.equal(pressureSensitivity(0,100),0);assert.equal(pressureSensitivity(1,100),1)}],
 ['even pressure at zero sensitivity',()=>assert.equal(pressureSensitivity(.1,0),.5)],
 ['coalesced list includes final position',()=>{const a={clientX:1,clientY:2,pressure:.1};const e={clientX:2,clientY:2,pressure:.2,getCoalescedEvents:()=>[a]};assert.deepEqual(samplesFor(e),[a,e])}],
 ['coalesced duplicates not added',()=>{const a={clientX:1,clientY:2,pressure:.1};const e={...a,getCoalescedEvents:()=>[a]};assert.deepEqual(samplesFor(e),[a])}],
 ['coalesced unsupported fallback',()=>{const e={getCoalescedEvents(){throw Error()}};assert.deepEqual(samplesFor(e),[e])}],
 ['finer stylus sample than mouse',()=>assert.ok(sampleThreshold('pen',.5)<sampleThreshold('mouse',.5))]
];for(const [name,fn] of tests){fn();console.log('PASS '+name)}
