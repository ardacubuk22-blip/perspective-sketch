import assert from 'node:assert/strict';
import {makeStructureDog,validateDog,worldParts} from './lab/dog-blockout.mjs';
import {dragPart,partAxes,screenDelta} from './lab/dog-manipulate.mjs';
let n=0;const check=x=>{assert.ok(x);n++},d=makeStructureDog(),raw=JSON.stringify(d),id='hind-hock-L';
const get=(m,id)=>m.parts.find(p=>p.id===id);
for(const mode of ['size','offset','rotation'])for(let i=0;i<3;i++){
 const a=partAxes(d,id,mode);check(a.axes.every(v=>Math.abs(Math.hypot(...v)-1)<1e-9));check(a.center.every(Number.isFinite));
 const m=dragPart(d,id,mode,i,.1,true);check(Math.abs(get(m,id)[mode][i]-get(d,id)[mode][i]-.1)<1e-9);
 check(JSON.stringify(validateDog(m))===JSON.stringify(m));check(JSON.stringify(d)===raw);
}
check(get(dragPart(d,id,'size',0,-100),id).size[0]===.04);
check(get(dragPart(d,id,'offset',0,100),id).offset[0]===4);
check(get(dragPart(d,id,'rotation',0,100),id).rotation[0]===Math.PI);
check(screenDelta(100,0,[100,0],'offset')===1);check(screenDelta(100,0,[100,0],'rotation')===1);
check(screenDelta(100,0,[0,100],'size')===0);check(screenDelta(100,0,[1,0],'offset')===0);
console.log(n+' direct axis manipulation assertions passed');
