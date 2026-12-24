import assert from 'node:assert/strict';
import {inspect,scene,mountCoach} from './perspective-coach.mjs';
const a={x:0,y:0},v={x:200,y:0};
assert.equal(inspect([a,{x:10,y:0}],v),null);
assert.equal(inspect([a,{x:100,y:100}],v).angle,45);
assert.equal(inspect([a,{x:-90,y:0}],v).forward,false);
assert.equal(inspect([a,{x:45,y:30},{x:100,y:0}],v).bend,.3);
for(const [w,h] of [[276,260],[350,520],[692,610],[325,195]]){
  for(let m=1;m<=3;m++)for(let i=34;i<=68;i++){
    const {vps,edges,faces,ticks}=scene(w,h,m,i/100);
    assert.equal(edges.length,2*m);
    for(const {a,b,i} of edges){
      const result=inspect([a,b],vps[i]);
      assert.ok(result.forward&&result.angle<1e-6);
    }
    if(m===3)for(const [,base,top] of faces)assert.ok(inspect([base,top],vps[2]).angle<1e-6);
    if(m===1)for(let j=2;j<ticks.length;j++)
      assert.ok(ticks[j-2][0].y-ticks[j-1][0].y>ticks[j-1][0].y-ticks[j][0].y);
  }
}
// Simulate each pointer sequence in a minimal canvas host.
globalThis.devicePixelRatio=2;
globalThis.ResizeObserver=class {observe(){}};
const noop=()=>{}, controls={};
const get=s=>controls[s]??={setAttribute:noop};
Object.assign(get('canvas'),{getContext:()=>new Proxy({},{get:()=>noop}),
  setPointerCapture:noop,getBoundingClientRect:()=>({left:0,top:0,width:350,height:500})});
const open=mountCoach({querySelector:get,querySelectorAll:()=>[],showModal:noop,addEventListener:noop});
const event=p=>({pointerId:1,button:0,clientX:p.x,clientY:p.y});
for(let m=1;m<=3;m++){
  open(m);
  const canvas=get('canvas'),next=get('.pc-next');
  for(const {a,b} of scene(350,500,m,m===3?.68:.45).edges){
    canvas.onpointerdown(event(a));canvas.onpointercancel(event(a));assert.ok(next.disabled);
    canvas.onpointerdown(event(a));canvas.onpointerup(event(a));assert.ok(next.disabled);
    canvas.onpointerdown(event(a));canvas.onpointerup(event(b));assert.ok(!next.disabled);
    next.onclick();
  }
  assert.equal(next.textContent,'Again');
}
console.log('420 layouts and all 12 practice steps passed');
