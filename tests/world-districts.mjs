import assert from 'node:assert/strict';
import {WORLD,district,districtView,plotLocation,checkProposal} from '../shared-street/world-districts.mjs';
assert.equal(WORLD.id,'artist-world');assert.equal(WORLD.districts.length,2);assert.equal(new Set(WORLD.districts.map(d=>d.id)).size,2);
assert.deepEqual(district('garden-street').plots.map(p=>p.legacyPlot),[0,1,2,3,4,5]);
assert.equal(district('garden-street').route,'./index.html');assert.equal(district('modern-district').route,null);
assert(district('modern-district').plots.every(p=>p.legacyPlot===null));assert.equal(new Set(WORLD.districts.flatMap(d=>d.plots.map(p=>p.id))).size,12);
assert.equal(district('__proto__'),null);assert.equal(plotLocation('modern-district',6),null);assert.equal(plotLocation('garden-street',-1),null);
assert.deepEqual(districtView('missing'),WORLD.bounds);assert.notDeepEqual(districtView('modern-district'),WORLD.bounds);
for(const d of WORLD.districts){const [x,y,w,h]=d.bounds;for(let i=0;i<6;i++){const p=plotLocation(d.id,i);assert(p.x>=x&&p.y>=y&&p.x+p.w<=x+w&&p.y+p.h<=y+h)}}
for(const route of WORLD.routes){assert(district(route.from)&&district(route.to));const a=district(route.from).bounds,b=district(route.to).bounds;assert.equal(route.points[0][0],a[0]+a[2]);assert.equal(route.points.at(-1)[0],b[0])}
assert(checkProposal('modern-district',{floors:12,width:78,depth:46}).ok);
for(const floors of [0,13,1.5,NaN,Infinity,'2'])assert(!checkProposal('modern-district',{floors,width:78,depth:46}).ok);
assert(!checkProposal('modern-district',{floors:2,width:79,depth:46}).ok);assert(!checkProposal('garden-street',{floors:2,width:78,depth:46}).ok);
assert(Object.isFrozen(WORLD.districts[0].plots[0]));console.log('World district registry, stable IDs, bounds, connectivity and proposal rules PASS');
