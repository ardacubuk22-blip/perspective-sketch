// Read-only, bounded homepage snapshots. No database creation, migration, writes or uploads.
import {DB_NAME} from './studio/studio-library.mjs';
const MAX_RAW=800000;
const validId=id=>typeof id==='string'&&/^p-[0-9a-f-]{16,64}$/i.test(id);
export function latestDrawing(factory=globalThis.indexedDB){
 if(!factory)return Promise.resolve(null);
 return new Promise(resolve=>{
  let finished=false,db=null;
  const end=value=>{if(finished)return;finished=true;clearTimeout(timer);db?.close();resolve(value)};
  const timer=setTimeout(()=>end(null),2500);
  try{
   const q=factory.open(DB_NAME);
   q.onupgradeneeded=()=>{q.transaction.abort();end(null)};
   q.onerror=q.onblocked=()=>end(null);
   q.onsuccess=()=>{
    db=q.result;if(finished){db.close();return}
    try{
     const tx=db.transaction('projects','readonly'),cursor=tx.objectStore('projects').openCursor();
     let latest=null,count=0;
     tx.onabort=tx.onerror=()=>end(null);
     cursor.onsuccess=()=>{
      const c=cursor.result;if(!c){end(latest?{...latest,count}:null);return}
      const r=c.value;
      if(validId(r?.id)&&typeof r.title==='string'&&Number.isFinite(r.updated)&&typeof r.raw==='string'){
       count++;
       if(!latest||r.updated>latest.updated)latest={id:r.id,title:r.title.slice(0,80),updated:r.updated,raw:r.raw.length<=MAX_RAW?r.raw:null};
      }
      c.continue();
     };
    }catch{end(null)}
   };
  }catch{end(null)}
 });
}
export function readLocalDrawing(storage){
 for(const k of ['psst-project-v2-area-v1','psst-project-v2','psst-project-v1']){
  try{const raw=storage.getItem(k);if(raw!==null)return raw.length<=MAX_RAW?raw:null}catch{return null}
 }
 return null;
}
export async function drawingPreview(raw){
 if(typeof raw!=='string'||raw.length>MAX_RAW)return null;
 try{
  const p=JSON.parse(raw),width=p.width,height=p.height;
  if(![width,height].every(v=>Number.isFinite(v)&&v>=1&&v<=8192))return null;
  const [{createLayerStudio,STORAGE_KEY},{renderDocument}]=await Promise.all([import('./studio/studio-layers.mjs?v=tools-1'),import('./studio/studio-render.mjs?v=tools-3')]);
  const engine=createLayerStudio({width,height,largeProject:true});
  if(!engine.load({getItem:k=>k===STORAGE_KEY?raw:null}).ok)return null;
  const project=engine.snapshot().project;
  if(!project.layers.some(l=>l.visible&&l.strokes.length))return null;
  const canvas=renderDocument(project,192/Math.max(width,height),{width,height});
  const preview=document.createElement('canvas');preview.width=canvas.width;preview.height=canvas.height;preview.getContext('2d').drawImage(canvas,0,0);const src=preview.toDataURL('image/png');canvas.width=canvas.height=preview.width=preview.height=1;return src;
 }catch{return null}
}
export async function citySnapshot(storage){
 try{
  const B=await import('./world/builder.mjs?v=city-object-1');
  let raw=null;
  for(const key of ['ps-city-builder-v3',B.KEY,B.LEGACY_KEY]){
   raw=storage.getItem(key);if(raw!==null)break;
  }
  if(!raw||raw.length>3000000)return null;
  const state=B.validate(JSON.parse(raw)),count=Object.keys(state.plots).length;
  if(!count)return null;
  const {cityPlan}=await import('./world/city-plan.mjs');return {count,svg:cityPlan(state)};
 }catch{return null}
}
