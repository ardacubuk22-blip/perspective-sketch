import assert from 'node:assert/strict';
import {TEMPLATES, changes} from '../surface-templates.mjs';
import {sections,architecturePlan,applyArchitecture,towerGroup} from '../surface-architecture.mjs';
const tower=()=>TEMPLATES.find(t=>t.id==='tower').make();
const near=(a,b)=>assert.ok(Math.abs(a-b)<.004,`${a} != ${b}`);
const get=(d,n)=>d.planes.find(p=>p.name===n);
const sect=(d,id)=>sections(d).find(s=>s.id===id);
let count=0;
for(const t of TEMPLATES){
  const d=t.make(), b=sect(d,'all'), n=d.planes.reduce((n,p)=>n+p.strokes.length,0);
  for(const axis of [0,1,2]){
    const copy=JSON.parse(JSON.stringify(d));const plan=architecturePlan(copy,'all',axis,1.25); assert.ok(plan);applyArchitecture(copy,plan);
    const a=sect(copy,'all');near(a.max[axis]-a.min[axis],(b.max[axis]-b.min[axis])*1.25);
    assert.equal(copy.planes.reduce((n,p)=>n+p.strokes.length,0),n);
    assert.equal(changes(copy),changes(d)+1);count++;
  }
}
for(const id of ['base','tower','bells','roof']){
  const d=tower(), before=sect(d,id), top=sect(d,'all').max[1], base=get(d,'Base · Front').O[1];
  applyArchitecture(d,architecturePlan(d,id,1,1.5));const a=sect(d,id);
  near(a.max[1]-a.min[1],(before.max[1]-before.min[1])*1.5);near(a.min[1],before.min[1]);near(sect(d,'all').max[1]-top,(before.max[1]-before.min[1])*.5);near(get(d,'Base · Front').O[1],base);
  count++;
}
for(const id of ['base','tower','bells','roof'])for(const axis of [0,2]){
  const d=tower(),b=sect(d,id);applyArchitecture(d,architecturePlan(d,id,axis,1.3));const a=sect(d,id);
  near(a.max[axis]-a.min[axis],(b.max[axis]-b.min[axis])*1.3);count++;
}
{
 const d=tower(),b=sect(d,'tower'); const plan=architecturePlan(d,'tower',1,.1);assert.equal(plan.factor,.5); applyArchitecture(d,plan);
 near(sect(d,'tower').max[1]-sect(d,'tower').min[1],(b.max[1]-b.min[1])*.5);
 const saved=JSON.parse(JSON.stringify(d)); assert.deepEqual(sections(saved),sections(d));assert.equal(changes(d),1);
 applyArchitecture(d,architecturePlan(d,'tower',1,1.1));assert.equal(changes(d),1);count++;
}
{
 const d=tower();d.planes.push({...d.planes[0],kind:'fold'});assert.equal(sections(d).length,0);assert.equal(architecturePlan(d,'all',1,1.5),null);count++;
}
console.log(count+' architecture checks passed');
