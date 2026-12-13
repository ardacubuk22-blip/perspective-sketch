import assert from 'node:assert/strict';
import {facadeMap,facadeWindows} from './studio-perspective-repeat.mjs';
import {validArea} from './studio-area.mjs';
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-7;
let count=0;
function check(v){assert.ok(v);count++;}
for(const q of [[{x:100,y:100},{x:1000,y:100},{x:1000,y:1000},{x:100,y:1000}],[{x:100,y:100},{x:900,y:350},{x:850,y:850},{x:200,y:1100}],[{x:800,y:100},{x:250,y:300},{x:100,y:900},{x:1000,y:1100}]]){
 const m=facadeMap(q);check(!!m);
 for(const [i,[u,v]] of [[0,[0,0]],[1,[1,0]],[2,[1,1]],[3,[0,1]]])check(near(m(u,v),q[i]));
 for(let rows=1;rows<=16;rows++)for(let cols=1;cols<=16;cols++){
  const a=facadeWindows(q,cols,rows);check(a.length===rows*cols);
  for(const p of a){check(validArea(p,1200,1600));for(const v of p)check(Number.isFinite(v.x)&&Number.isFinite(v.y));}
 }
}
check(facadeMap([{x:0,y:0},{x:1,y:1},{x:0,y:1},{x:1,y:0}])===null);
check(facadeWindows([],17,2)===null);check(facadeWindows([],1,1)===null);
console.log(count+' perspective repeat assertions passed');
