import {validReference,cleanReference} from './studio-reference.mjs?v=architecture-pro-3-webkit1';
import {validScale} from './studio-pro-drafting.mjs?v=architecture-pro-3';
import {validArea} from './studio-area.mjs';
import {createStudio as createV1,STORAGE_KEY as V1_KEY,validStyle,packStyle} from './studio-state.mjs?v=architecture-pro-3';
import {createIncrementalFilter,validatePressureCurve} from './studio-stabilize.mjs';
export const STORAGE_KEY='psst-project-v2';
const clone=x=>JSON.parse(JSON.stringify(x));
const MAX_LAYERS=12,MAX_HISTORY=48;
const layer=(id,name)=>({id,name,visible:true,locked:false,opacity:1,strokes:[]});
const weight=s=>s.raw.length+s.points.length+(s.cuts||[]).reduce((n,c)=>n+c.points.length,0);
const PAPERS=['plain','white','water','grain','kraft','night'];
const nameOK=n=>typeof n==='string'&&n.trim().length>0&&n.length<=64;
const validLayer=l=>l&&typeof l.id==='string'&&/^layer-[1-9][0-9]{0,8}$/.test(l.id)&&nameOK(l.name)&&typeof l.visible==='boolean'&&typeof l.locked==='boolean'&&Number.isFinite(l.opacity)&&l.opacity>=0&&l.opacity<=1&&Array.isArray(l.strokes);
const storageFor=(v)=>({getItem:()=>JSON.stringify(v)});
// Only collapse provably straight, monotone samples of constant pressure.
// Never simplify pencil, curved/freeform paths or assisted raw input.
export function compactStraight(points){
 if(!Array.isArray(points)||points.length<3)return points;
 const a=points[0],b=points.at(-1),dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
 if(!(d>0))return points;
 let last=0;
 for(const p of points){
  const x=p.x-a.x,y=p.y-a.y,t=(x*dx+y*dy)/d;
  if(p.pressure!==a.pressure||Math.abs(x*dy-y*dx)>1e-8||t<last||t>1)return points;
  last=t;
 }
 return [a,b];
}
export function createLayerStudio({width=1200,height=1600,largeProject=false}={}){
 const MAX_BYTES=largeProject===true?6000000:3000000,MAX_POINTS=largeProject===true?200000:100000,MAX_STROKES=largeProject===true?4000:2000;
 let core=createV1({width,height,largeProject}),layers=[layer('layer-1','Drawing')],selected='layer-1',seq=2,past=[],future=[],dirty=false,activeId=null,amount=0,pressureAmount=0,blocked=false,live=null,strokeSerial=0,geometryRev=0,shapeSerial=0,lastCommitError=null,curve=[[0,0],[1,1]],mirror=false,paper='plain',drawingScale=null,reference=null;
 // Mirror: every mark is repeated across the vertical centre of the page, in the same undo step.
 const reflect=s=>({...clone(s),raw:s.raw.map(p=>({...p,x:width-p.x})),points:s.points.map(p=>({...p,x:width-p.x})),assisted:false,family:null});
 const twins=list=>mirror?[...list,...list.filter(s=>!s.tool.startsWith('gradient-')).map(reflect)]:list;
 const current=()=>({layers,selected,drawingScale,reference});
 const remember=()=>{past.push(current());if(past.length>MAX_HISTORY)past.shift();future=[];dirty=true;};
 const selectedLayer=()=>layers.find(l=>l.id===selected);
 function capacity(next=layers){
  let strokes=0,points=0;
  for(const l of next)for(const s of l.strokes){strokes++;points+=weight(s);}
  const {strokes:unused,...fields}=core.snapshot().project;
  const bytes=JSON.stringify({...fields,version:2,layers:next,selectedLayerId:selected,nextLayerId:seq,...(drawingScale?{drawingScale}:{}),...(reference?{reference}:{})}).length;
  const metrics=[{kind:'strokes',used:strokes,limit:MAX_STROKES},{kind:'points',used:points,limit:MAX_POINTS},{kind:'storage',used:bytes,limit:MAX_BYTES}];
  const limiting=metrics.reduce((a,b)=>a.used/a.limit>=b.used/b.limit?a:b);
  return {metrics,limiting,usage:limiting.used/limiting.limit};
 }
 function fitsBudget(next,ref=reference){
  let strokes=0,points=0;
  for(const l of next)for(const s of l.strokes){strokes++;points+=weight(s);if(strokes>MAX_STROKES||points>MAX_POINTS)return false;}
  const {strokes:unused,...fields}=core.snapshot().project;
  return JSON.stringify({...fields,version:2,layers:next,selectedLayerId:selected,nextLayerId:seq,...(drawingScale?{drawingScale}:{}),...(ref?{reference:ref}:{})}).length<=MAX_BYTES;
 }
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
  const project=clone({...base,version:2,layers,selectedLayerId:selected,nextLayerId:seq,...(paper==='plain'?{}:{paper}),...(drawingScale?{drawingScale}:{})});if(reference)project.reference=cleanReference(reference);
  return {project,tool:s.tool,active:s.active?{...s.active,...activeStroke()}:null,canUndo:past.length>0&&activeId===null,canRedo:future.length>0&&activeId===null,dirty:dirty||s.dirty,storageBlocked:blocked};
 }
 function begin(id,p,{cssPerDoc=1,timeMs}={}){lastCommitError=null;const l=selectedLayer();if(!Number.isFinite(cssPerDoc)||cssPerDoc<1e-6||cssPerDoc>1e6||activeId!==null||!l||l.locked||!l.visible||layers.reduce((n,l)=>n+l.strokes.length,0)>=MAX_STROKES||!core.begin(id,p))return false;activeId=id;const t=core.tool(),filter=(t==='line'||t.startsWith('gradient-'))?null:createIncrementalFilter({amount:t==='eraser'?0:amount,pressureAmount:t==='pencil'?pressureAmount:0,cssPerDoc,curve:t==='pencil'?curve:[[0,0],[1,1]]});live={token:++strokeSerial,filter};if(filter)filter.append(p,timeMs);return true;}
 function sample(id,p,{timeMs}={}){if(!core.sample(id,p))return false;if(live?.filter)live.filter.append(p,timeMs);return true;}
 function cancel(id){if(!core.cancel(id))return false;activeId=null;live=null;return true;}
 function end(id,p,{timeMs}={}){
  lastCommitError=null;if(activeId!==id)return false;
  if(p)sample(id,p,{timeMs});const finished=live?.filter?.finalize();
  const ok=core.end(id);activeId=null;live=null;if(!ok)return false;
  const s=core.snapshot().project.strokes.at(-1);core.undo();
  if(finished)s.points=finished;
  if(!s.assisted&&(s.tool==='pen'||s.tool==='line')){s.raw=compactStraight(s.raw);s.points=compactStraight(s.points);}
  const next=layers.map(l=>l.id===selected?{...l,strokes:[...l.strokes,...twins([s])]}:l);
  if(!fitsBudget(next)){lastCommitError='size-limit';return false;}
  remember();layers=next;return true;
 }
 function setSmoothing(a,b=a){if(activeId!==null||![a,b].every(x=>Number.isFinite(x)&&x>=0&&x<=1))return false;amount=a;pressureAmount=b;return true;}
 function setPressureCurve(c){if(activeId!==null||!validatePressureCurve(c))return false;curve=c.map(p=>p.slice());return true;}
 function selectLayer(id){if(activeId!==null||!layers.some(l=>l.id===id))return false;selected=id;dirty=true;return true;}
 function addLayer(name='New layer',opacity=1){
  if(activeId!==null||layers.length>=MAX_LAYERS||!nameOK(name)||seq>999999999||!Number.isFinite(opacity)||opacity<0||opacity>1)return null;
  const id='layer-'+seq,i=layers.findIndex(l=>l.id===selected),next=[...layers.slice(0,i+1),{...layer(id,name.trim()),opacity},...layers.slice(i+1)];
  if(!fitsBudget(next))return null;
  remember();seq++;layers=next;selected=id;return id;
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
 function undo(){if(activeId!==null||!past.length)return false;future.push(current());({layers,selected,drawingScale,reference}=past.pop());dirty=true;return true;}
 function redo(){if(activeId!==null||!future.length)return false;past.push(current());({layers,selected,drawingScale,reference}=future.pop());dirty=true;return true;}
 function save(storage){
  if(activeId!==null)return {ok:false,reason:'active-stroke'};if(blocked)return {ok:false,reason:'unreadable-storage'};
  try{const project=snapshot().project,raw=JSON.stringify(project),all=layers.flatMap(l=>l.strokes),points=all.reduce((n,s)=>n+weight(s),0),usage=Math.max(raw.length/MAX_BYTES,points/MAX_POINTS,all.length/MAX_STROKES);if(usage>1)return {ok:false,reason:'size-limit'};
  storage.setItem(STORAGE_KEY,raw);dirty=false; // clear core dirty without writing v1 to real storage
  core.save({setItem(){}});return {ok:true,usage};}catch{return {ok:false,reason:'storage-unavailable'};}
 }
 function load(storage){
  if(activeId!==null)return {ok:false,reason:'active-stroke'};
  const fail=reason=>{blocked=true;return {ok:false,reason};};
  try{
   let raw=storage.getItem(STORAGE_KEY),migrated=false;if(raw===null){raw=storage.getItem(V1_KEY);if(raw===null){blocked=false;return {ok:false,reason:'missing'};}migrated=true;}
   if(typeof raw!=='string'||raw.length>MAX_BYTES)return fail('size-limit');
   const d=JSON.parse(raw);
   if(d.drawingScale!==undefined&&!validScale(d.drawingScale))return fail('invalid-scale');
   if(d.reference!==undefined&&!validReference(d.reference,{width,height}))return fail('invalid-reference');
   if(migrated&&d.version!==1||!migrated&&d.version!==2)return fail('invalid-version');
   const ls=migrated?[{...layer('layer-1','Drawing'),strokes:d.strokes}]:d.layers;
   const sel=migrated?'layer-1':d.selectedLayerId,next=migrated?2:d.nextLayerId;
   if(!Array.isArray(ls)||!ls.length||ls.length>MAX_LAYERS||!ls.every(validLayer)||new Set(ls.map(l=>l.id)).size!==ls.length||!ls.some(l=>l.id===sel)||!Number.isInteger(next)||next<=Math.max(...ls.map(l=>+l.id.slice(6)))||next>1000000000)return fail('invalid-layers');
   const flat=ls.flatMap(l=>l.strokes),base={...d,version:1,strokes:flat};
   delete base.layers;delete base.selectedLayerId;delete base.nextLayerId;delete base.reference;
   const validated=createV1({width,height,largeProject}),r=validated.load(storageFor(base));if(!r.ok)return fail(r.reason);
   const clean=validated.snapshot().project;let i=0;
   const result=ls.map(l=>({id:l.id,name:l.name.trim(),visible:l.visible,locked:l.locked,opacity:l.opacity,strokes:clean.strokes.slice(i,i+=l.strokes.length)}));
   const replacement=createV1({width,height,largeProject}),r2=replacement.load(storageFor({...clean,strokes:[]}));if(!r2.ok)return fail(r2.reason);
   core=replacement;geometryRev++;layers=result;selected=sel;seq=next;paper=PAPERS.includes(d.paper)?d.paper:'plain';drawingScale=d.drawingScale?{...d.drawingScale}:null;reference=d.reference?cleanReference(d.reference):null;past=[];future=[];dirty=migrated;blocked=false;return {ok:true,migrated};
  }catch{return fail('storage-or-parse-error');}
 }
 // Atomic flattened shape transaction. Shape editing and construction metadata are not persisted.
 function commitShape(spec){
  const fail=reason=>({ok:false,reason});
  if(!spec||typeof spec!=='object')return fail('invalid-shape');
  const {kind,layerId,edges,style=core.style(),geometryRevision,tool='pen'}=spec;
  if(activeId!==null)return fail('active-stroke');
  if(blocked)return fail('unreadable-storage');
  if(!['line','ruler','rectangle','circle','ellipse','cuboid','subdivision','polyline','area','facade-array'].includes(kind)||!(['area','facade-array'].includes(kind)?tool==='fill':['pen','pencil'].includes(tool)))return fail('unsupported-shape');
  if(geometryRevision!==geometryRev)return fail('stale-geometry');
  const target=selectedLayer();
  if(!target||target.id!==layerId||target.locked||!target.visible)return fail('layer-unavailable');
  if(!Array.isArray(edges)||!edges.length||edges.length>256||(kind==='cuboid'&&edges.length!==12))return fail('invalid-edges');
  if(style!==null&&(!style||!validStyle(style)))return fail('invalid-style');
  if(['sheet-text','dimension','arch-symbol'].includes(style?.kind)&&(kind!=='area'||edges.length!==1||edges[0]?.length!==4||mirror))return fail('invalid-label');
  if((kind==='area'||kind==='facade-array')&&(!style||(kind==='area'&&edges.length!==1)||!edges.every(p=>validArea(p,width,height))))return fail('invalid-area');
  const base=core.snapshot().project;
  if(kind==='cuboid'&&base.geometry.mode>3)return fail('unsupported-projection');
  const strokes=[];let count=0;
  for(const e of edges){
   const ps=Array.isArray(e)?e:e?.points;
   if(!Array.isArray(ps)||ps.length<2||ps.length>20000)return fail('invalid-edge');
   const points=[];
   for(const p of ps){const pressure=p?.pressure??.5;if(!p||![p.x,p.y,pressure].every(Number.isFinite)||p.x<0||p.x>width||p.y<0||p.y>height||pressure<0||pressure>1)return fail('invalid-point');points.push({x:p.x,y:p.y,pressure});}
   if(!points.some(p=>p.x!==points[0].x||p.y!==points[0].y))return fail('degenerate-edge');
   count+=points.length*2;if(count>MAX_POINTS)return fail('size-limit');
   strokes.push({tool,raw:clone(points),points,assisted:false,family:null,...(style?{style:packStyle(style)}:{})});
  }
  // Reject incomplete cuboids (12 unique segments, 8 vertices, degree 3, connected bipartite graph).
  if(kind==='cuboid'){
   const graph=new Map(),seen=new Set(),key=p=>p.x+','+p.y;
   for(const s of strokes){if(s.points.length!==2)return fail('invalid-cuboid');const a=key(s.points[0]),b=key(s.points[1]),k=[a,b].sort().join('|');if(a===b||seen.has(k))return fail('invalid-cuboid');seen.add(k);if(!graph.has(a))graph.set(a,[]);if(!graph.has(b))graph.set(b,[]);graph.get(a).push(b);graph.get(b).push(a);}
   if(graph.size!==8||[...graph.values()].some(v=>v.length!==3))return fail('invalid-cuboid');
   const first=graph.keys().next().value,colors=new Map([[first,0]]),queue=[first];
   while(queue.length){const a=queue.shift();for(const b of graph.get(a)){if(!colors.has(b)){colors.set(b,1-colors.get(a));queue.push(b);}else if(colors.get(a)===colors.get(b))return fail('invalid-cuboid');}}
   if(colors.size!==8)return fail('invalid-cuboid');
  }
  if(mirror){strokes.push(...strokes.map(reflect));count*=2;}
  const all=layers.flatMap(l=>l.strokes);
  if(all.length+strokes.length>MAX_STROKES)return fail(kind==='facade-array'?'stroke-limit':'size-limit');
  if(all.reduce((n,s)=>n+weight(s),0)+count>MAX_POINTS)return fail(kind==='facade-array'?'point-limit':'size-limit');
  const next=layers.map(l=>l.id===layerId?{...l,strokes:[...l.strokes,...strokes]}:l);
  if(!fitsBudget(next))return fail('size-limit');
  remember();layers=next;return {ok:true,commandId:'shape-'+(++shapeSerial)};
 }
 // Replace the marks of the selected layer in one undo step (move, copy, recolour, delete, liquify).
 // The list goes through the same validation as a saved file, so an edit can never create a drawing that will not reopen.
 function editStrokes(layerId,next){
  const fail=reason=>({ok:false,reason});
  if(activeId!==null)return fail('active-stroke');if(blocked)return fail('unreadable-storage');
  const target=selectedLayer();if(!target||target.id!==layerId||target.locked||!target.visible)return fail('layer-unavailable');
  if(!Array.isArray(next))return fail('invalid-stroke');
  const probe=createV1({width,height,largeProject}),r=probe.load(storageFor({...core.snapshot().project,strokes:next}));if(!r.ok)return fail(r.reason);
  const list=layers.map(l=>l.id===layerId?{...l,strokes:probe.snapshot().project.strokes}:l);
  if(!fitsBudget(list))return fail('size-limit');
  remember();layers=list;return {ok:true};
 }
 function setReference(r){if(activeId!==null||blocked||r!==null&&!validReference(r,{width,height})||!fitsBudget(layers,r))return false;remember();reference=r?cleanReference(r):null;return true;}
 function setDrawingScale(s){if(activeId!==null||blocked||s!==null&&!validScale(s))return false;remember();drawingScale=s?{...s}:null;return true;}
 function setMirror(on){if(activeId!==null||typeof on!=='boolean')return false;mirror=on;return true;}
 function setPaper(id){if(activeId!==null||!PAPERS.includes(id)||id===paper)return false;paper=id;dirty=true;return true;}
 function changeGeometry(f){if(!f())return false;geometryRev++;return true;}

 return {lastCommitError:()=>lastCommitError,capacity,snapshot,active:activeStroke,preview:activeStroke,previewSince,tool:()=>core.tool(),canUndo:()=>past.length>0&&activeId===null,canRedo:()=>future.length>0&&activeId===null,selectedLayerMeta:meta,selectedId:()=>selected,geometryRevision:()=>geometryRev,commitShape,editStrokes,setReference,setDrawingScale,setMirror,mirror:()=>mirror,setPaper,paper:()=>paper,setPressureCurve,pressureCurve:()=>curve.map(p=>p.slice()),begin,sample,end,cancel,setSmoothing,selectLayer,addLayer,updateLayer,moveLayer,deleteLayer,undo,redo,save,load,
 setStyle:s=>core.setStyle(s),setTool:t=>core.setTool(t),setToggle:(k,v)=>core.setToggle(k,v),setMode:m=>changeGeometry(()=>core.setMode(m)),setVP:(i,p)=>changeGeometry(()=>core.setVP(i,p))};
}

