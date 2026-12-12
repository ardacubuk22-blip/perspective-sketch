import assert from 'node:assert/strict';
import {fresh,validate,dropped,TARGETS} from '../world/engine.mjs';
import * as B from '../world/builder.mjs';
import {readStored,protect,RECOVERY_SUFFIX} from '../world/recovery.mjs';

// Minimal Storage stand-in; can be told to fail reads or writes.
function store(init={},{failRead=false,failWrite=false}={}){
 const m=new Map(Object.entries(init));
 return {
  m,
  getItem(k){if(failRead)throw new Error('denied');return m.has(k)?m.get(k):null;},
  setItem(k,v){if(failWrite)throw new Error('quota');m.set(k,String(v));},
 };
}
const complete=()=>({version:1,road:TARGETS.road.map(l=>l.map(p=>[...p])),house:TARGETS.house.map(l=>l.map(p=>[...p])),car:null,art:[],studioDone:false,exhibit:null});
const recoveryKeys=st=>[...st.m.keys()].filter(k=>k.includes(RECOVERY_SUFFIX));

// 1. Healthy chapter: nothing dropped, no backup, ordinary saves allowed.
{
 const raw=complete(),st=store({'ps-world-chapter-v1':JSON.stringify(raw)});
 const stored=readStored(st,'ps-world-chapter-v1');const s=validate(stored.parsed);
 assert.equal(dropped(stored.parsed,s),false);
 const g=protect(st,'ps-world-chapter-v1',stored,false);
 assert.deepEqual(g,{ok:true});assert.equal(recoveryKeys(st).length,0);
}

// 2. One damaged road point used to wipe road AND house in memory; the original must now be kept.
{
 const raw=complete();raw.road[0][5]=[NaN,NaN];
 const original=JSON.stringify(raw);
 const st=store({'ps-world-chapter-v1':original});
 const stored=readStored(st,'ps-world-chapter-v1');const s=validate(stored.parsed);
 assert.equal(s.road.length,0);assert.equal(s.house.length,0);
 assert.equal(dropped(stored.parsed,s),true);
 const g=protect(st,'ps-world-chapter-v1',stored,true);
 assert.equal(g.ok,true);assert.ok(g.backupKey);
 assert.equal(st.m.get(g.backupKey),original,'backup must be byte-identical to the damaged original');
 assert.equal(st.m.get('ps-world-chapter-v1'),original,'protect never rewrites the original key');
}

// 3. Unparseable JSON is backed up and blocks nothing once copied.
{
 const st=store({'ps-world-chapter-v1':'{not json'});
 const stored=readStored(st,'ps-world-chapter-v1');
 assert.equal(stored.unreadable,true);
 const g=protect(st,'ps-world-chapter-v1',stored,true);
 assert.equal(g.ok,true);assert.equal(st.m.get(g.backupKey),'{not json');
}

// 4. Storage unreadable: must refuse writes rather than risk overwriting unknown data.
{
 const st=store({},{failRead:true});
 const stored=readStored(st,'ps-world-chapter-v1');
 assert.equal(stored.unreadable,true);assert.equal(stored.raw,null);
 assert.deepEqual(protect(st,'ps-world-chapter-v1',stored,true),{ok:false});
}

// 5. Backup impossible (quota): writes to the original key are blocked, original untouched.
{
 const original=JSON.stringify({version:1,road:[[[1,1]]]});
 const st=store({'ps-world-chapter-v1':original},{failWrite:true});
 const stored=readStored(st,'ps-world-chapter-v1');
 assert.deepEqual(protect(st,'ps-world-chapter-v1',stored,true),{ok:false});
 assert.equal(st.m.get('ps-world-chapter-v1'),original);
}

// 6. Two damaged loads never overwrite the first recovery copy.
{
 const st=store({'ps-world-chapter-v1':'{a'});
 const first=protect(st,'ps-world-chapter-v1',readStored(st,'ps-world-chapter-v1'),true);
 st.m.set('ps-world-chapter-v1','{b');
 const second=protect(st,'ps-world-chapter-v1',readStored(st,'ps-world-chapter-v1'),true);
 assert.notEqual(first.backupKey,second.backupKey);
 assert.equal(st.m.get(first.backupKey),'{a');assert.equal(st.m.get(second.backupKey),'{b');
}

// 7. Missing key is a clean fresh start, nothing to protect.
{
 const st=store();const stored=readStored(st,'ps-world-chapter-v1');
 assert.deepEqual(protect(st,'ps-world-chapter-v1',stored,false),{ok:true});
 assert.equal(validate(stored.parsed).road.length,0);
}

// 8. City builder: a damaged plot is detected; valid plots are not flagged.
{
 const ink=[{color:'#263d40',width:3,points:[[0,0],[50,50]]}];
 const ok={version:1,plots:{4:{name:'Ok',ink},5:{name:'Also ok',ink}}};
 assert.equal(B.dropped(ok,B.validate(ok)),false);
 const bad={version:1,plots:{4:{name:'Ok',ink},5:{name:'Damaged',ink:[{color:'#000000',width:3,points:[[0,0],[50,50]]}]}}};
 assert.equal(B.dropped(bad,B.validate(bad)),true);
 assert.equal(B.dropped('garbage',B.validate(null)),true);
}

console.log('Data guard native PASS');
