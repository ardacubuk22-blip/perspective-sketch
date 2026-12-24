import assert from 'node:assert/strict';
import {JOBS,clean,coins,accept,complete,phaseAt,read,write} from './surface-city-living-core.mjs';
assert.deepEqual(clean(null),{done:[],active:null});assert.equal(JOBS.length,4);
let s=accept(null,'avenue');assert.equal(s.active,'avenue');assert.equal(coins(s),0);assert.deepEqual(complete(s,'river',true),s);assert.deepEqual(complete(s,'avenue',false),s);s=complete(s,'avenue',true);assert.equal(coins(s),45);assert.deepEqual(complete(s,'avenue',true),s);assert.deepEqual(accept(s,'avenue'),s);s=accept(s,'museum');s=complete(s,'museum',true);assert.equal(coins(s),130);assert.equal(phaseAt(149),'day');assert.equal(phaseAt(150),'sunset');assert.equal(phaseAt(190),'night');assert.equal(phaseAt(240),'day');let v;const store={getItem:()=>v,setItem:(k,x)=>v=x};assert.equal(write(store,s),true);assert.deepEqual(read(store),s);assert.equal(coins({done:['museum','museum','fake']}),85);console.log('18 living city checks passed');

import {missionBoard} from './surface-city-living.mjs';
const fresh=missionBoard(clean(null));
assert.equal(fresh.total,4);assert.equal(fresh.suggested.id,'avenue');assert.equal(fresh.earned,0);
const running=missionBoard(clean({done:['avenue'],active:'corner'}));
assert.equal(running.current.id,'corner');assert.deepEqual(running.available.map(j=>j.id),['museum','river']);assert.equal(running.suggested,null);assert.equal(running.earned,45);
const closed=missionBoard(clean({done:JOBS.map(j=>j.id)}));assert.equal(closed.available.length,0);assert.equal(closed.earned,270);
const damaged=missionBoard(clean({done:['avenue'],active:'corner'}),true);assert.equal(damaged.earned,null);assert.equal(damaged.suggested,null);assert.equal(damaged.current,null);assert.equal(damaged.available.length,3);
console.log('mission board projections passed');
