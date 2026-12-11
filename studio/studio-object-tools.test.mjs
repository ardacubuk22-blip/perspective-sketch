import assert from 'node:assert/strict';
import {makePreset,objectAxes,dragObject} from './lab/object-tools.mjs';
import {validateScene} from './lab/object-scene.mjs';
let n=0;const check=x=>{assert.ok(x);n++};
for(const key of ['empty','house','chair','still']){
 const d=makePreset(key);check(d.objects.length===({empty:0,house:6,chair:6,still:4}[key]));check(JSON.stringify(validateScene(d))===JSON.stringify(d));
 for(const p of d.objects)for(const mode of ['size','center','rotation'])for(let i=0;i<3;i++){
  const a=objectAxes(d,p.id,mode);check(a.axes.every(x=>Math.abs(Math.hypot(...x)-1)<1e-9));const next=dragObject(d,p.id,mode,i,.05);check(Math.abs(next.objects.find(x=>x.id===p.id)[mode][i]-p[mode][i]-.05)<1e-9);check(JSON.stringify(d)===JSON.stringify(makePreset(key)));
 }
}
console.log(n+' universal object tools assertions passed');
