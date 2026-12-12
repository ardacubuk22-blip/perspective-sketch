import assert from 'node:assert/strict';import {fresh,validate,current,trace,TARGETS,importCar,addArt,undoArt,finishArt,exhibit,beginPractice,practiceTrace} from '../world/engine.mjs';import * as c from '../car-mission/engine.mjs';
let s=fresh();assert.equal(current(s),'road');assert.equal(trace(s,'house',TARGETS.house[0]),s);assert.equal(trace(s,'road',[[0,0],[1,1],[2,2],[3,3]]),s);
for(const id of ['road','house'])for(const p of TARGETS[id])s=trace(s,id,p);
assert.equal(current(s),'car');assert.equal(importCar(s,{done:true}),s);let car=c.fresh();for(const group of c.targets){for(const p of group)car=c.advance(car,p.map(q=>c.project(q).slice(0,2)));car=c.next(car);}s=importCar(s,{...car,done:true});assert.equal(current(s),'atelier');assert.equal(exhibit(s,'Early'),s);for(let i=0;i<3;i++)s=addArt(s,{color:'#31474c',width:5,points:[[10,10+i],[20,20],[30,30],[40,40]]});assert.equal(current(s),'atelier');assert.equal(undoArt(s).art.length,2);s=finishArt(s);assert.equal(current(s),'gallery');s=exhibit(s,'My art');assert.equal(current(s),null);assert.deepEqual(validate(JSON.parse(JSON.stringify(s))),s);assert.equal(current(validate({...s,road:[]})),'road');assert.equal(importCar(s,car),s);console.log('World mission chain PASS');
assert.equal(beginPractice(fresh(),'road'),null);
assert.equal(beginPractice(s,'car'),null);
assert.equal(beginPractice(s,'__proto__'),null);
const snapshot=JSON.stringify(s);
for(const id of ['road','house']){
 let p=beginPractice(s,id);assert.deepEqual(p,{id,lines:[]});
 assert.equal(practiceTrace(p,[[0,0],[1,1],[2,2],[3,3]]),p);
 for(const target of TARGETS[id])p=practiceTrace(p,target);
 assert.equal(p.lines.length,TARGETS[id].length);
 assert.equal(practiceTrace(p,TARGETS[id][0]),p);
 assert.equal(JSON.stringify(s),snapshot);
}
console.log('Independent practice PASS');

const {briefing}=await import('../world/briefing.mjs');
for(const id of ['road','house','car','atelier','gallery']){
 const b=briefing(id);
 if(!b.line||!b.goal||!b.reward||!Object.isFrozen(b)) throw Error('Invalid briefing: '+id);
}
if(briefing(null)||briefing('constructor')) throw Error('Unexpected briefing');
