import assert from 'node:assert/strict';
import {makeDog,editPart} from './lab/dog-blockout.mjs';
import {meshDog,primitive,cameraBasis} from './lab/dog-render.mjs';
let n=0;const check=x=>{assert.ok(x);n++};
check(primitive('box').length===36);check(primitive('ellipsoid').length===1728);
for(const shape of ['box','ellipsoid'])for(const {v,n} of primitive(shape))check(v.every(Number.isFinite)&&Math.abs(Math.hypot(...n)-1)<1e-10);
const d=makeDog(),m=meshDog(d);check(m.ids.length===23);check(m.data.length%30===0);check(m.radius>0&&m.center.every(Number.isFinite));check(m.data.every(Number.isFinite));
const ids=new Set();for(let i=0;i<m.data.length;i+=10){ids.add(m.data[i+9]);check(Math.abs(Math.hypot(...m.data.slice(i+3,i+6))-1)<1e-6);}
check(ids.size===23);const changed=meshDog(editPart(d,'head',{size:[.9,.8,.7]}));check(changed.data.some((v,i)=>v!==m.data[i]));
for(const y of [-Math.PI,-1,0,1,Math.PI])for(const p of [-1.5,0,1.5]){const a=cameraBasis(y,p);for(let i=0;i<3;i++)for(let j=0;j<3;j++)check(Math.abs(a[i].reduce((s,x,k)=>s+x*a[j][k],0)-(i===j?1:0))<1e-10);}
console.log(n+' dog renderer geometry assertions passed');
