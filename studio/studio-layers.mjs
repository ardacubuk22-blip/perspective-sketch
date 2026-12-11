import {createStudio as createV1,STORAGE_KEY as V1_KEY} from './studio-state.mjs';
import {stabilize} from './studio-stabilize.mjs';
export const STORAGE_KEY='psst-project-v2';
const clone=x=>JSON.parse(JSON.stringify(x));
const MAX_LAYERS=12,MAX_HISTORY=48,MAX_BYTES=3000000;
const layer=(id,name)=>({id,name,visible:true,locked:false,opacity:1,strokes:[]});
const nameOK=n=>typeof n==='string'&&n.trim().length>0&&n.length<=64;
const validLayer=l=>l&&typeof l.id==='string'&&/^layer-[1-9][0-9]{0,8}$/.test(l.id)&&nameOK(l.name)&&typeof l.visible==='boolean'&&typeof l.locked==='boolean'&&Number.isFinite(l.opacity)&&l.opacity>=0&&l.opacity<=1&&Array.isArray(l.strokes);
const storageFor=(v)=>({getItem:()=>JSON.stringify(v)});
export function createLayerStudio({width=1200,height=1600}={}){
 let core=createV1({width,height}),layers=[layer('layer-1','Drawing')],selected='layer-1',seq=2,past=[],future=[],dirty=false,activeId=null,amount=0,pressureAmount=0,blocked=false;
 const current=()=>({layers,selected});
 const remember=()=>{past.push(current());if(past.length>MAX_HISTORY)past.shift();future=[];dirty=true;};
 const selectedLayer=()=>layers.find(l=>l.id===selected);
 const activeStroke=()=>{const a=core.snapshot().active;if(!a)return null;
 return {...a,layerId:selected,points:['pencil','pen'].includes(a.tool)?stabilize(a.points,amount,pressureAmount):a.points};};
 function snapshot(){
  const s=core.snapshot(),{strokes,...base}=s.project;
  return {project:clone({...base,version:2,layers,selectedLayerId:selected,nextLayerId:seq}),tool:s.tool,active:activeStroke(),canUndo:past.length>0&&activeId===null,canRedo:future.length>0&&activeId===null,dirty:dirty||s.dirty,storageBlocked:blocked};
 }
 function begin(id,p){const l=selectedLayer();if(activeId!==null||!l||l.locked||!l.visible||layers.reduce((n,l)=>n+l.strokes.length,0)>=2000||!core.begin(id,p))return false;activeId=id;return true;}
 function sample(id,p){return core.sample(id,p);}
 function cancel(id){if(!core.cancel(id))return false;activeId=null;return true;}
 function end(id,p){
  if(activeId!==id)return false;
  const ok=core.end(id,p);activeId=null;if(!ok)return false;
  const s=core.snapshot().project.strokes.at(-1);core.undo();
  if(['pencil','pen'].includes(s.tool)&&(amount||pressureAmount))s.points=stabilize(s.points,amount,pressureAmount);
  remember();layers=layers.map(l=>l.id===selected?{...l,strokes:[...l.strokes,s]}:l);return true;
 }
 function setSmoothing(a,b=a){if(activeId!==null||![a,b].every(x=>Number.isFinite(x)&&x>=0&&x<=1))return false;amount=a;pressureAmount=b;return true;}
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
   core=replacement;layers=result;selected=sel;seq=next;past=[];future=[];dirty=migrated;blocked=false;return {ok:true,migrated};
  }catch{return fail('storage-or-parse-error');}
 }
 // active(): cheap, non-cloning view of the in-progress stroke for per-frame preview (Claude; ChatGPT to review).
 return {snapshot,active:activeStroke,selectedId:()=>selected,begin,sample,end,cancel,setSmoothing,selectLayer,addLayer,updateLayer,moveLayer,deleteLayer,undo,redo,save,load,
 setStyle:s=>core.setStyle(s),setTool:t=>core.setTool(t),setToggle:(k,v)=>core.setToggle(k,v),setMode:m=>core.setMode(m),setVP:(i,p)=>core.setVP(i,p)};
}
