import assert from 'node:assert/strict';
import {makeDog,makeStudyDog,makeStructureDog,validateDog,worldParts,connectionMargin} from './lab/dog-blockout.mjs';
import {groundLines,meshDog,fitCamera} from './lab/dog-render.mjs';
let n=0;const check=x=>{assert.ok(x);n++};
const d=makeStructureDog(),parts=worldParts(d),by=new Map(parts.map(p=>[p.id,p]));
for(const p of parts){if(p.parent)check(connectionMargin(p,by.get(p.parent))>.025);if(p.id.includes('paw'))check(Math.abs(p.center[1]-p.size[1])<1e-9);}
for(const p of parts.filter(p=>p.id.endsWith('-L'))){const r=by.get(p.id.slice(0,-2)+'-R');check(p.center.every((v,i)=>Math.abs(v-r.center[i]*(i===2?-1:1))<1e-9));}
for(const old of [makeDog(),makeStudyDog(),d])check(JSON.stringify(validateDog(JSON.parse(JSON.stringify(old))))===JSON.stringify(old));
const grid=groundLines();check(grid.length===680);
for(let i=0;i<grid.length;i+=10){check(grid[i+1]===0);check(grid[i+9]===0);check(grid.slice(i,i+10).every(Number.isFinite));}
const m=meshDog(d);check(m.ids.length===23);
for(const a of [.6,1,2]){const f=fitCamera(m,{yaw:-.65,pitch:-.3,zoom:1},a);check(Object.values(f).every(v=>Number.isFinite(v)&&v>0));}
console.log(n+' structure, ground and compatibility assertions passed');
