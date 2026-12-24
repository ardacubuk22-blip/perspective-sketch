import assert from 'node:assert/strict';
import {KEY, inspect, read, write, accept, complete, coins} from './surface-city-living-core.mjs';

let checks=0;
const check=(message,fn)=>{fn();checks++;console.log('PASS '+message);};
function memory(raw){
  return {raw,writes:0,getItem(k){assert.equal(k,KEY);return this.raw;},setItem(k,v){assert.equal(k,KEY);this.writes++;this.raw=v;}};
}
const json=JSON.stringify;
check('missing state creates first commission',()=>{
  const s=memory(null), before=inspect(s);
  assert.equal(before.status,'missing');
  assert.equal(write(s,accept(before.state,'avenue'),before.raw),true);
  assert.equal(read(s).active,'avenue');
});
check('legacy completions and credits stay intact',()=>{
  const s=memory(json({done:['avenue'],active:'corner'})), before=inspect(s);
  assert.equal(before.status,'ready');
  assert.equal(coins(before.state),45);
  assert.equal(write(s,complete(before.state,'corner',true),before.raw),true);
  assert.equal(coins(read(s)),110);
});
check('malformed and future records are preserved byte-for-byte',()=>{
  for(const raw of ['{broken','null','[]','{}',json({done:['avenue','future'],active:null}),json({done:['avenue'],active:null,v:2}),json({done:['avenue'],active:'future'})]){
    const s=memory(raw), before=inspect(s);
    assert.equal(before.status,'blocked',raw);
    assert.equal(write(s,accept(before.state,'river'),before.raw),false,raw);
    assert.equal(s.raw,raw);
    assert.equal(s.writes,0);
  }
});
check('known legacy duplicate done IDs are safely normalized without losing credits',()=>{
  const s=memory(json({done:['avenue','avenue'],active:'corner'})), before=inspect(s);
  assert.equal(before.status,'ready');
  assert.equal(coins(before.state),45);
  assert.equal(write(s,complete(before.state,'corner',true),before.raw),true);
  assert.deepEqual(read(s).done,['avenue','corner']);
});
check('a stale snapshot cannot overwrite a more recent commission',()=>{
  const s=memory(json({done:['avenue'],active:'corner'})), before=inspect(s);
  const updated=json({done:['avenue','corner'],active:'river'});
  s.raw=updated;
  assert.equal(write(s,accept(before.state,'museum'),before.raw),false);
  assert.equal(s.raw,updated);
});
check('ordinary write cannot erase earned credits even without a token',()=>{
  const raw=json({done:['avenue','corner'],active:null}),s=memory(raw);
  assert.equal(write(s,{done:[],active:'river'}),false);
  assert.equal(s.raw,raw);
});
check('blocked storage access never attempts a write',()=>{
  let writes=0;
  const s={getItem(){throw Error('disabled');},setItem(){writes++;}};
  assert.equal(inspect(s).status,'blocked');
  assert.equal(write(s,accept(null,'avenue')),false);
  assert.equal(writes,0);
});
check('quota error keeps prior credit record',()=>{
  const raw=json({done:['avenue'],active:'corner'}),s=memory(raw);
  s.setItem=()=>{throw Error('quota');};
  const before=inspect(s);
  assert.equal(write(s,complete(before.state,'corner',true),before.raw),false);
  assert.equal(s.raw,raw);
});
check('duplicate submission cannot award extra credits',()=>{
  const s=memory(json({done:['avenue'],active:'corner'})), before=inspect(s);
  const next=complete(before.state,'corner',true);
  assert.equal(write(s,next,before.raw),true);
  assert.equal(write(s,next,before.raw),false);
  assert.equal(coins(read(s)),110);
});
console.log(checks+' commission recovery checks passed');
