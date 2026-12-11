import assert from 'node:assert/strict';
import {makeStructureDog,validateDog} from './lab/dog-blockout.mjs';
import {brushPressure,brushAmount,brushVolume} from './lab/dog-brush.mjs';
let n=0;const check=v=>{assert.ok(v);n++};
const d=makeStructureDog(),raw=JSON.stringify(d),id='front-upper-L',get=(m,id)=>m.parts.find(p=>p.id===id);
for(const p of [0,.25,.5,1]){check(brushPressure('pen',p)===p);check(brushPressure('mouse',p)===1);check(brushPressure('touch',p)===1);}
check(brushPressure('pen',2)===1);check(brushPressure('pen',-1)===0);
for(const strength of [.1,1,2])for(const sign of [-1,1])for(const p of [.25,.5,1]){
 const a=brushAmount(90,p,strength,sign),m=brushVolume(d,id,a,true);
 check(Math.abs(a-sign*p*strength/2)<1e-10);
 check(get(m,id).size.every((x,i)=>Math.abs(x-get(d,id).size[i]*Math.exp(a))<1e-9));
 check(JSON.stringify(get(m,id).size)===JSON.stringify(get(m,'front-upper-R').size));
 check(JSON.stringify(validateDog(m))===JSON.stringify(m));
 check(JSON.stringify(d)===raw);
}
check(get(brushVolume(d,id,100),id).size.every(x=>x<=4));
check(get(brushVolume(d,id,-100),id).size.every(x=>x>=.04));
check(brushAmount(90,0,1,1)===0);
console.log(n+' volume brush assertions passed');
