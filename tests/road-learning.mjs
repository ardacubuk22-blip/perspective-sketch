import assert from 'node:assert/strict';
import {ROAD_CASES,roadOptions,checkRoadLine} from '../world/perspective-practice.mjs';
const line=(a,b,n=10)=>Array.from({length:n+1},(_,i)=>a.map((v,j)=>v+(b[j]-v)*i/n));
assert.deepEqual([0,1].map(i=>roadOptions(i).filter(x=>x.correct).map(x=>x.label)),[['B'],['C']]);
for(const g of ROAD_CASES){
 const {start:a,vp:b}=g;
 assert.equal(checkRoadLine(line(a,b),g),'pass');
 assert.equal(checkRoadLine(line(b,a),g),'pass');
 assert.equal(checkRoadLine(line([50,350],b),g),'start');
 assert.equal(checkRoadLine(line(a,b).slice(0,6),g),'short');
 assert.equal(checkRoadLine(line(a,[b[0]+66,b[1]]),g),'aim');
 assert.equal(checkRoadLine(line(a,[b[0]+(b[0]-a[0])*.2,b[1]+(b[1]-a[1])*.2]),g),'end');
 assert.equal(checkRoadLine([...line(a,[(a[0]+b[0])*0.5-86,(a[1]+b[1])*0.5]),...line([(a[0]+b[0])*0.5-86,(a[1]+b[1])*0.5],b)],g),'curve');
 const good=line(a,b);assert.equal(checkRoadLine([...good.slice(0,7),...good.slice(0,7).reverse(),...good],g),'curve');
 assert.equal(checkRoadLine([a,[Infinity,10],b],g),'short');
}
console.log('Road practice geometry and distinct feedback pass.');
