import {createStudio as createV1,STORAGE_KEY as V1_KEY} from './studio-state.mjs';
import {createIncrementalFilter,validatePressureCurve} from './studio-stabilize.mjs';
export const STORAGE_KEY='psst-project-v2';
const clone=x=>JSON.parse(JSON.stringify(x));
const MAX_LAYERS=12,MAX_HISTORY=48,MAX_BYTES=3000000;
const layer=(id,name)=>({id,name,visible:true,locked:false,opacity:1,strokes:[]});
const nameOK=n=>typeof n==='string'&&n.trim().length>0&&n.length<=64;
const validLayer=l=>l&&typeof l.id==='string'&&/^layer-[1-9][0-9]{0,8}$/.test(l.id)&&nameOK(l.name)&&typeof l.visible==='boolean'&&typeof l.locked==='boolean'&&Number.isFinite(l.opacity)&&l.opacity>=0&&l.opacity<=1&&Array.isArray(l.strokes);
const storageFor=(v)=>({getItem:()=>JSON.stringify(v)});
export function createLayerStudio({width=1200,height=1600}={}){
 let core=createV1({width,height}),layers=[layer('layer-1','Drawing')],selected='layer-1',seq=2,past=[],future=[],dirty=false,activeId=null,amount=0,pressureAmount=0,blocked=false,live=null,strokeSerial=0,geometryRev=0,shapeSerial=0,curve=[[0,0],[1,1]];
 const current=()=>({layers,selected});
 const remember=()=>{past.push(current());if(past.length>MAX_HISTORY)past.shift();future=[];dirty=true;};
 const selectedLayer=()=>layers.find(l=>l.id===selected);
 const meta=()=>{const l=selectedLayer();if(!l)return null;const {strokes,...m}=l;return {...m,strokeCount:strokes.length};};
 function previewSince(cursor=0,token=null){
  if(!live)return null;
  const tip=core.activeTip();if(!tip)return null;
  const count=live.filter?live.filter.count():tip.points.length;
  const reset=token!==live.token||!Number.isInteger(cursor)||cursor<0||cursor>count||!live.filter;
  const from=reset?0:cursor;
  return {id:tip.id,token:live.token,tool:tip.tool,style:tip.style,assisted:tip.assisted,family:tip.family,layerId:selected,replaceFrom:from,count,points:live.filter?live.filter.since(from):tip.points};
 }
 const activeStroke=()=>previewSince();
 function snapshot(){
  const s=core.snapshot(),{strokes,...base}=s.project;
  return {project:clone({...base,version:2,layers,selectedLayerId:selected,nextLayerId:seq}),tool:s.tool,active:s.active?{...s.active,...activeStroke()}:null,canUndo:past.length>0&&activeId===null,canRedo:future.length>0&&activeId===null,dirty:dirty||s.dirty,storageBlocked:blocked};
 }
 function begin(id,p,{cssPerDoc=1,timeMs,pointerType='unspecified'}={}){const l=selectedLayer();if(!['pen','touch','mouse','unspecified'].includes(pointerType)||!Number.isFinite(cssPerDoc)||cssPerDoc<1e-6||cssPerDoc>1e6||activeId!==null||!l||l.locked||!l.visible||layers.reduce((n,l)=>n+l.strokes.length,0)>=2000||!core.begin(id,p))return false;activeId=id;const t=core.tool(),even=pointerType==='touch'||pointerType==='mouse',filter=t==='line'?null:createIncrementalFilter({amount:t==='eraser'?0:amount,pressureAmount:t==='pencil'&&!even?pressureAmount:0,cssPerDoc,curve:t==='pencil'&&!even?curve:[[0,0],[1,1]]});live={token:++strokeSerial,filter,even};if(filter)filter.append(even?{...p,pressure:.5}:p,timeMs);return true;}
 function sample(id,p,{timeMs}={}){if(!core.sample(id,p))return false;if(live?.filter)live.filter.append(live.even?{...p,pressure:.5}:p,timeMs);return true;}
 function cancel(id){if(!core.cancel(id))return false;activeId=null;live=null;return true;}
 function end(id,p,{timeMs}={}){
  if(activeId!==id)return false;
  if(p)sample(id,p,{timeMs});const finished=live?.filter?.finalize();
  const ok=core.end(id);activeId=null;live=null;if(!ok)return false;
  const s=core.snapshot().project.strokes.at(-1);core.undo();
  if(finished)s.points=finished;
  remember();layers=layers.map(l=>l.id===selected?{...l,strokes:[...l.strokes,s]}:l);return true;
 }
 function setSmoothing(a,b=a){if(activeId!==null||![a,b].every(x=>Number.isFinite(x)&&x>=0&&x<=1))return false;amount=a;pressureAmount=b;return true;}
 function setPressureCurve(c){if(activeId!==null||!validatePressureCurve(c))return false;curve=c.map(p=>p.slice());return true;}
 function selectLayer(id){if(activeId!==null||!layers.some(l=>l.id===id))return false;selected=id;dirty=true;return true;}
 function addLayer(name='New layer'){
  if(activeId!==null||layers.length>=MAX_LAYERS||!nameOK(name)||seq>999999999)return null;
  remember();const id='layer-'+seq++,i=layers.findIndex(l=>l.id===selected);layers=[...layers.slice(0,i+1),layer(id,name.trim()),...layers.slice(i+1)];selected=id;return id;
 }
 function updateLayer(id,patch){
  if(activeId!==null||!patch||typeof patch!=='object'||!layers.some(l=>l.id===id))return false;
  const keys=Object.keys(patch);if(!keys.length||keys.some(k=>!['name','visible','locked','opacity'].includes(k)))return false;
  const old=layers.find(l=>l.id===id),next={...old,...patch};if(!validLayer(next))return false;
  next.name=next.name.trim();if(keys.every(k=>next[k]===old[k]))return false;
  remember();layers=layers.map(l=>l.id===id?next:l);return true;
 }
 function moveLayer(id,index){
  const i=layers.findIndex(l=>l.id===id);if(activeId!==null||i<0||!Number.isInteger(index)||index<0||index>=layers.length||i===index)return false;
  remember();const a=[...layers];a.splice(index,0,a.splice(i,1)[0]);layers=a;return true;
 }
 function deleteLayer(id){
  const i=layers.findIndex(l=>l.id===id);if(activeId!==null||i<0||layers.length===1||layers[i].locked)return false;
  remember();layers=layers.filter(l=>l.id!==id);if(selected===id)selected=layers[Math.min(i,layers.length-1)].id;return true;
 }
 function undo(){if(activeId!==null||!past.length)return false;future.push(current());({layers,selected}=past.pop());dirty=true;return true;}
 function redo(){if(activeId!==null||!future.length)return false;past.push(current());({layers,selected}=future.pop());dirty=true;return true;}
 function save(storage){
  if(activeId!==null)return {ok:false,reason:'active-stroke'};if(blocked)return {ok:false,reason:'unreadable-storage'};
  try{const project=snapshot().project,raw=JSON.stringify(project);if(raw.length>MAX_BYTES||layers.flatMap(l=>l.strokes).reduce((n,s)=>n+s.raw.length+s.points.length,0)>100000)return {ok:false,reason:'size-limit'};
  storage.setItem(STORAGE_KEY,raw);dirty=false; // clear core dirty without writing v1 to real storage
  core.save({setItem(){}});return {ok:true};}catch{return {ok:false,reason:'storage-unavailable'};}
 }
 function load(storage){
  if(activeId!==null)return {ok:false,reason:'active-stroke'};
  const fail=reason=>{blocked=true;return {ok:false,reason};};
  try{
   let raw=storage.getItem(STORAGE_KEY),migrated=false;if(raw===null){raw=storage.getItem(V1_KEY);if(raw===null){blocked=false;return {ok:false,reason:'missing'};}migrated=true;}
   if(typeof raw!=='string'||raw.length>MAX_BYTES)return fail('size-limit');
   const d=JSON.parse(raw);
   if(migrated&&d.version!==1||!migrated&&d.version!==2)return fail('invalid-version');
   const ls=migrated?[{...layer('layer-1','Drawing'),strokes:d.strokes}]:d.layers;
   const sel=migrated?'layer-1':d.selectedLayerId,next=migrated?2:d.nextLayerId;
   if(!Array.isArray(ls)||!ls.length||ls.length>MAX_LAYERS||!ls.every(validLayer)||new Set(ls.map(l=>l.id)).size!==ls.length||!ls.some(l=>l.id===sel)||!Number.isInteger(next)||next<=Math.max(...ls.map(l=>+l.id.slice(6)))||next>1000000000)return fail('invalid-layers');
   const flat=ls.flatMap(l=>l.strokes),base={...d,version:1,strokes:flat};
   delete base.layers;delete base.selectedLayerId;delete base.nextLayerId;
   const validated=createV1({width,height}),r=validated.load(storageFor(base));if(!r.ok)return fail(r.reason);
   const clean=validated.snapshot().project;let i=0;
   const result=ls.map(l=>({id:l.id,name:l.name.trim(),visible:l.visible,locked:l.locked,opacity:l.opacity,strokes:clean.strokes.slice(i,i+=l.strokes.length)}));
   const replacement=createV1({width,height}),r2=replacement.load(storageFor({...clean,strokes:[]}));if(!r2.ok)return fail(r2.reason);
   core=replacement;geometryRev++;layers=result;selected=sel;seq=next;past=[];future=[];dirty=migrated;blocked=false;return {ok:true,migrated};
  }catch{return fail('storage-or-parse-error');}
 }
 // Atomic flattened shape transaction. Shape editing and construction metadata are not persisted.
 function commitShape(spec){
  const fail=reason=>({ok:false,reason});
  if(!spec||typeof spec!=='object')return fail('invalid-shape');
  const {kind,layerId,edges,style=core.style(),geometryRevision,tool='pen'}=spec;
  if(activeId!==null)return fail('active-stroke');
  if(blocked)return fail('unreadable-storage');
  if(!['line','ruler','rectangle','circle','ellipse','cuboid','subdivision','polyline'].includes(kind)||!['pen','pencil'].includes(tool))return fail('unsupported-shape');
  if(geometryRevision!==geometryRev)return fail('stale-geometry');
  const target=selectedLayer();
  if(!target||target.id!==layerId||target.locked||!target.visible)return fail('layer-unavailable');
  if(!Array.isArray(edges)||!edges.length||edges.length>256||(kind==='cuboid'&&edges.length!==12))return fail('invalid-edges');
  if(style!==null&&(!style||!Number.isFinite(style.width)||style.width<.5||style.width>200||typeof style.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(style.color)))return fail('invalid-style');
  const base=core.snapshot().project;
  if(kind==='cuboid'&&base.geometry.mode>3)return fail('unsupported-projection');
  const strokes=[];let count=0;
  for(const e of edges){
   const ps=Array.isArray(e)?e:e?.points;
   if(!Array.isArray(ps)||ps.length<2||ps.length>20000)return fail('invalid-edge');
   const points=[];
   for(const p of ps){const pressure=p?.pressure??.5;if(!p||![p.x,p.y,pressure].every(Number.isFinite)||p.x<0||p.x>width||p.y<0||p.y>height||pressure<0||pressure>1)return fail('invalid-point');points.push({x:p.x,y:p.y,pressure});}
   if(!points.some(p=>p.x!==points[0].x||p.y!==points[0].y))return fail('degenerate-edge');
   count+=points.length*2;if(count>100000)return fail('size-limit');
   strokes.push({tool,raw:clone(points),points,assisted:false,family:null,...(style?{style:{width:style.width,color:style.color}}:{})});
  }
  // Reject incomplete cuboids (12 unique segments, 8 vertices, degree 3, connected bipartite graph).
  if(kind==='cuboid'){
   // Complete-link clustering of 24 endpoints, in document units. Reject ambiguous
   // tolerance chains, never round or rewrite stored artist coordinates.
   const eps=1e-4,vertices=[],graph=new Map(),seen=new Set();
   function vertex(p){
    const near=vertices.map((v,i)=>({i,v})).filter(({v})=>v.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<=eps));
    if(near.length>1)return -1;
    if(near.length){const {i,v}=near[0];if(!v.every(q=>Math.hypot(p.x-q.x,p.y-q.y)<=eps))return -1;v.push(p);return i;}
    vertices.push([p]);return vertices.length-1;
   }
   for(const s of strokes){if(s.points.length!==2)return fail('invalid-cuboid');const a=vertex(s.points[0]),b=vertex(s.points[1]),k=[a,b].sort((x,y)=>x-y).join('|');if(a<0||b<0||a===b||seen.has(k))return fail('invalid-cuboid');seen.add(k);if(!graph.has(a))graph.set(a,[]);if(!graph.has(b))graph.set(b,[]);graph.get(a).push(b);graph.get(b).push(a);}
   if(graph.size!==8||[...graph.values()].some(v=>v.length!==3))return fail('invalid-cuboid');
   const first=graph.keys().next().value,colors=new Map([[first,0]]),queue=[first];
   while(queue.length){const a=queue.shift();for(const b of graph.get(a)){if(!colors.has(b)){colors.set(b,1-colors.get(a));queue.push(b);}else if(colors.get(a)===colors.get(b))return fail('invalid-cuboid');}}
   if(colors.size!==8)return fail('invalid-cuboid');
  }
  const all=layers.flatMap(l=>l.strokes);
  if(all.length+strokes.length>2000||all.reduce((n,s)=>n+s.raw.length+s.points.length,0)+count>100000)return fail('size-limit');
  const next=layers.map(l=>l.id===layerId?{...l,strokes:[...l.strokes,...strokes]}:l);
  const {strokes:unused,...fields}=base;
  if(JSON.stringify({...fields,version:2,layers:next,selectedLayerId:selected,nextLayerId:seq}).length>MAX_BYTES)return fail('size-limit');
  remember();layers=next;return {ok:true,commandId:'shape-'+(++shapeSerial)};
 }
 function changeGeometry(f){if(!f())return false;geometryRev++;return true;}

 return {snapshot,active:activeStroke,preview:activeStroke,previewSince,tool:()=>core.tool(),canUndo:()=>past.length>0&&activeId===null,canRedo:()=>future.length>0&&activeId===null,selectedLayerMeta:meta,selectedId:()=>selected,geometryRevision:()=>geometryRev,commitShape,setPressureCurve,pressureCurve:()=>curve.map(p=>p.slice()),begin,sample,end,cancel,setSmoothing,selectLayer,addLayer,updateLayer,moveLayer,deleteLayer,undo,redo,save,load,
 setStyle:s=>core.setStyle(s),setTool:t=>core.setTool(t),setToggle:(k,v)=>core.setToggle(k,v),setMode:m=>changeGeometry(()=>core.setMode(m)),setVP:(i,p)=>changeGeometry(()=>core.setVP(i,p))};
}
