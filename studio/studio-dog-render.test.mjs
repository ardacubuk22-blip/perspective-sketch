import assert from 'node:assert/strict';
import {makeDog,makeStudyDog,editPart,worldParts,validateDog} from './lab/dog-blockout.mjs';
import {meshDog,primitive,cameraBasis,fitCamera} from './lab/dog-render.mjs';
let n=0;const check=x=>{assert.ok(x);n++};
check(primitive('box').length===36);check(primitive('ellipsoid').length===1728);
for(const shape of ['box','ellipsoid'])for(const {v,n} of primitive(shape))check(v.every(Number.isFinite)&&Math.abs(Math.hypot(...n)-1)<1e-10);
const d=makeDog(),m=meshDog(d);check(m.ids.length===23);check(m.data.length%30===0);check(m.radius>0&&m.center.every(Number.isFinite));check(m.data.every(Number.isFinite));
const ids=new Set();for(let i=0;i<m.data.length;i+=10){ids.add(m.data[i+9]);check(Math.abs(Math.hypot(...m.data.slice(i+3,i+6))-1)<1e-6);}
check(ids.size===23);const changed=meshDog(editPart(d,'head',{size:[.9,.8,.7]}));check(changed.data.some((v,i)=>v!==m.data[i]));
for(const y of [-Math.PI,-1,0,1,Math.PI])for(const p of [-1.5,0,1.5]){const a=cameraBasis(y,p);for(let i=0;i<3;i++)for(let j=0;j<3;j++)check(Math.abs(a[i].reduce((s,x,k)=>s+x*a[j][k],0)-(i===j?1:0))<1e-10);}
const study=makeStudyDog(),sp=worldParts(study),sm=meshDog(study);
check(sp.length===23);check(JSON.stringify(validateDog(study))===JSON.stringify(study));check(JSON.stringify(validateDog(d))===JSON.stringify(d));
for(const p of sp.filter(x=>x.id.includes('paw')))check(Math.abs(p.center[1]-p.size[1])<1e-10);
for(const yaw of [-Math.PI,-1,0,1,Math.PI])for(const pitch of [-1.3,0,1.3])for(const aspect of [.6,1,1.8]){
 const view={yaw,pitch,zoom:1},basis=cameraBasis(yaw,pitch),fit=fitCamera(sm,view,aspect);
 check([fit.x,fit.y,fit.depth].every(Number.isFinite));
 for(const p of sm.parts){for(let i=0;i<3;i++){
  const axis=basis[i],offset=Math.abs(p.center.reduce((sum,x,k)=>sum+(x-sm.center[k])*axis[k],0)),r=Math.hypot(...p.size.map((x,j)=>x*axis.reduce((sum,a,k)=>sum+a*p.matrix[k][j],0)));
  check((offset+r)*[fit.x,fit.y,fit.depth][i]<=.951);
 }}
 const zoomed=fitCamera(sm,{...view,zoom:1.2},aspect);check(Math.abs(zoomed.x/fit.x-1.2)<1e-10);
}
console.log(n+' dog renderer geometry assertions passed');
