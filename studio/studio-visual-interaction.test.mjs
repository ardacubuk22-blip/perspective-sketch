import assert from 'node:assert/strict';
import {perspectiveDrag,gridSpec} from './lab/visual-interaction.mjs';
import {adaptiveGround} from './lab/dog-render.mjs';
const fr={center:[0,0,0],basis:[[1,0,0],[0,1,0],[0,0,1]],width:600,height:400,fit:{x:1,y:1.5,perspective:[.2,1,0]}};
const point=(c,a,d)=>{const [x,y,z]=c.map((v,i)=>v+a[i]*d),w=1-z*.2;return [300+300*x/w,200-300*y/w];};
let count=0;
for(const c of [[0,0,0],[1,.5,-1],[-.5,-.3,1]])for(const a of [[1,0,0],[0,1,0],[.6,0,.8]])for(const d of [-.5,-.1,.1,.5]){
 const p=point(c,a,0),q=point(c,a,d),actual=perspectiveDrag(fr,c,a,q[0]-p[0],q[1]-p[1]);assert.ok(Math.abs(actual-d)<1e-9);count++;
}
assert.equal(perspectiveDrag(fr,[0,0,0],[0,0,1],20,20),0);count++;
for(const radius of [.1,1,4,25,80])for(const center of [[0,0,0],[20,1,-20]]){
 const mesh={radius,center},s=gridSpec(mesh),g=adaptiveGround(mesh);
 assert.ok(s.half<=30&&s.step>0);assert.ok(s.half*s.step>=Math.max(.5,radius));assert.ok(g.length<=2440&&g.every(Number.isFinite));count+=3;
}
console.log('Visual interaction assertions PASS',count);
