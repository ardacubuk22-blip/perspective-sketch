// Opt-in local project library. No access to legacy localStorage or cloud.
export const DB_NAME='psst-library-v1';
const validRaw=(r,max=6000000)=>typeof r==='string'&&r.length>0&&r.length<=max;
const validId=id=>typeof id==='string'&&/^p-[0-9a-f-]{16,64}$/i.test(id);
export function record(id,title,raw,now=Date.now()){
 if(!validId(id)||!validRaw(raw,12000000)||typeof title!=='string'||!title.trim()||title.length>80||!Number.isFinite(now))throw Error('invalid-project');
 return {id,title:title.trim(),raw,updated:now,rev:1};
}
export async function openLibrary(factory=globalThis.indexedDB){
 if(!factory)throw Error('storage-unavailable');
 const db=await new Promise((resolve,reject)=>{
  let abandoned=false;const req=factory.open(DB_NAME,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('projects'))req.result.createObjectStore('projects',{keyPath:'id'});};
  req.onsuccess=()=>{if(abandoned)req.result.close();else resolve(req.result);};
  req.onerror=()=>reject(req.error||Error('storage-unavailable'));
  req.onblocked=()=>{abandoned=true;reject(Error('storage-blocked'));};
 });
 db.onversionchange=()=>db.close();
 function tx(mode,work){return new Promise((resolve,reject)=>{
  let t,value,reason;try{t=db.transaction('projects',mode);}catch(e){reject(e);return;}
  t.oncomplete=()=>resolve(value);
  t.onabort=()=>reject(reason||t.error||Error('storage-aborted'));
  const fail=e=>{reason=e;try{t.abort();}catch{}};
  try{work(t.objectStore('projects'),v=>{value=v;},fail);}catch(e){fail(e);}
 });}
 const create=rows=>tx('readwrite',(s,done,fail)=>{
  if(!Array.isArray(rows)||!rows.length||rows.length>2||new Set(rows.map(r=>r.id)).size!==rows.length){fail(Error('invalid-batch'));return;}
  for(const r of rows){const v=record(r.id,r.title,r.raw,r.updated);s.add(v);}done(rows.map(r=>({...r,rev:1})));
 });
 const save=(id,expected,raw)=>tx('readwrite',(s,done,fail)=>{
  if(!validId(id)||!validRaw(raw)||!Number.isInteger(expected)||expected<1){fail(Error('invalid-project'));return;}
  const req=s.get(id);req.onsuccess=()=>{const old=req.result;if(!old||old.rev!==expected){fail(Error('revision-conflict'));return;}
   const next={...old,raw,updated:Date.now(),rev:old.rev+1};s.put(next);done(next);};
 });
 const read=id=>tx('readonly',(s,done)=>{const q=s.get(id);q.onsuccess=()=>done(q.result||null);});
 const list=()=>tx('readonly',(s,done)=>{const q=s.openCursor(),rows=[];q.onsuccess=()=>{const c=q.result;if(!c){done(rows.sort((a,b)=>b.updated-a.updated));return;}const {id,title,updated,rev}=c.value;rows.push({id,title,updated,rev});c.continue();};});
 return {create,save,read,list,close:()=>db.close()};
}
