import assert from 'node:assert/strict';
import {makeDog,validateDog,editPart,worldParts} from './lab/dog-blockout.mjs';
const d=makeDog(),raw=JSON.stringify(d),p=worldParts(d),get=(a,id)=>a.find(x=>x.id===id);
assert.equal(p.length,23);assert.equal(new Set(p.map(x=>x.id)).size,23);
assert.deepEqual(validateDog(JSON.parse(raw)),d);
const mirrored=editPart(d,'front-upper-L',{size:[.2,.5,.2],offset:[.5,-.3,.4],rotation:[.1,.2,.3],color:'#aabbcc'},{mirror:true});
assert.deepEqual(get(mirrored.parts,'front-upper-R').size,[.2,.5,.2]);
assert.deepEqual(get(mirrored.parts,'front-upper-R').offset,[.5,-.3,-.4]);
assert.deepEqual(get(mirrored.parts,'front-upper-R').rotation,[-.1,-.2,.3]);
assert.equal(get(mirrored.parts,'front-upper-R').color,'#aabbcc');
assert.equal(JSON.stringify(d),raw);
const posed=worldParts(editPart(d,'neck',{rotation:[0,0,Math.PI/2]}));
assert.notDeepEqual(get(posed,'head').center,get(p,'head').center);
assert.deepEqual(get(posed,'pelvis').center,get(p,'pelvis').center);
for(const x of posed){for(const row of x.matrix)assert.ok(Math.abs(Math.hypot(...row)-1)<1e-10);assert.ok(x.center.every(Number.isFinite));}
for(const bad of [{size:[0,1,1]},{rotation:[NaN,0,0]},{color:'red'},{parent:'head'}])assert.throws(()=>editPart(d,'neck',bad));
const corrupt=JSON.parse(raw);corrupt.parts[1].parent='pelvis';assert.throws(()=>validateDog(corrupt));
console.log('107 dog blockout assertions passed');
