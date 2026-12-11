import {createLayerStudio} from './studio-layers.mjs';
const now=()=>typeof performance==='undefined'?Date.now():performance.now();
const quantile=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*q)-1];
const P=(x,y)=>({x,y,pressure:.5});
const results=[];let sink=0;
for(const count of [300,1000,2000]){
 const s=createLayerStudio();
 for(let i=0;i<count;i+=256){
  const edges=Array.from({length:Math.min(256,count-i)},(_,j)=>Array.from({length:12},(_,k)=>P(10+(i+j)%100*8+k,10+(i+j)%140*9)));
  const r=s.commitShape({kind:'polyline',layerId:s.selectedId(),edges,geometryRevision:s.geometryRevision()});
  if(!r.ok)throw Error(r.reason);
 }
 const full=()=>{const v=s.snapshot();sink+=v.project.layers[0].strokes.length+v.tool.length};
 const cheap=()=>{sink+=s.selectedLayerMeta().strokeCount+s.tool().length+Number(s.canUndo())+Number(s.canRedo())};
 const measure=(f,reps)=>{for(let i=0;i<10;i++)f();const a=[];for(let j=0;j<15;j++){const t=now();for(let i=0;i<reps;i++)f();a.push((now()-t)/reps);}return {p50:quantile(a,.5),p95:quantile(a,.95)}};
 results.push({strokes:count,points:count*12*2,serializedBytes:JSON.stringify(s.snapshot().project).length,snapshot:measure(full,5),getters:measure(cheap,10000)});
}
console.log(JSON.stringify({timer:typeof performance==='undefined'?'Date.now':'performance.now',unit:'ms per call',results,sink}));
