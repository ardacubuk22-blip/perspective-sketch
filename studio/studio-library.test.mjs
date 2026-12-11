import {openLibrary,record} from './studio-library.mjs';
// Deterministic transaction mock. This is NOT a browser IndexedDB implementation.
let committed=new Map();
const factory={open(){const r={};queueMicrotask(()=>{r.result={objectStoreNames:{contains:()=>true},close(){},transaction(){
 const pending=new Map(committed);let failed=false,count=0,ended=false;
 const t={abort(){if(failed)return;failed=true;queueMicrotask(()=>t.onabort?.());},objectStore(){return store;}};
 const settle=()=>{if(!count&&!failed&&!ended){ended=true;committed=pending;t.oncomplete?.();}};
 const req=fn=>{const r={};count++;queueMicrotask(()=>{if(failed)return;try{r.result=fn();r.onsuccess?.();count--;queueMicrotask(settle);}catch(e){t.error=e;t.abort();}});return r;};
 const store={add:r=>req(()=>{if(pending.has(r.id)){const e=Error('duplicate');e.name='ConstraintError';throw e;}pending.set(r.id,structuredClone(r));}),put:r=>req(()=>pending.set(r.id,structuredClone(r))),get:id=>req(()=>structuredClone(pending.get(id))),openCursor(){const r={},rows=[...pending.values()];count++;let i=0;function step(){if(failed)return;r.result=i<rows.length?{value:structuredClone(rows[i++]),continue:()=>queueMicrotask(step)}:null;r.onsuccess?.();if(!r.result){count--;queueMicrotask(settle);}}queueMicrotask(step);return r;}};
 queueMicrotask(settle);return t;
 }};r.onsuccess?.();});return r;}};
let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++;};const id=i=>'p-'+String(i).padStart(16,'0');
const rejects=async(fn,msg)=>{try{await fn();}catch(e){check(e.message===msg,msg);return;}throw Error('expected '+msg);};
await rejects(()=>openLibrary(null),'storage-unavailable');
await rejects(()=>Promise.resolve(record('bad','x','{}')),'invalid-project');
const a=await openLibrary(factory),b=await openLibrary(factory),r=record(id(1),'Original','{"old":1}'),q=record(id(2),'New','{"new":1}');
await a.create([r,q]);check((await b.list()).length===2,'two records');check((await a.read(r.id)).raw===r.raw,'original intact');
const saved=await a.save(q.id,1,'{"new":2}');check(saved.rev===2,'revision');await rejects(()=>b.save(q.id,1,'wrong'),'revision-conflict');check((await b.read(q.id)).raw==='{"new":2}','stale overwrite prevented');
await rejects(()=>a.create([record(id(3),'Atomic','{}'),r]),'duplicate');check(await a.read(id(3))===null,'atomic rollback');
const big=record(id(4),'Recovery','x'.repeat(6100000));await a.create([big]);check((await b.read(big.id)).raw.length===6100000,'oversize archive');await rejects(()=>a.save(big.id,1,big.raw),'invalid-project');
check((await a.list()).every(r=>!('raw' in r)),'metadata only list');a.close();b.close();console.log(n+' mocked transaction assertions passed');
