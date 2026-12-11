import {createLayerStudio,STORAGE_KEY} from './studio-layers.mjs';
import {createIncrementalFilter,mapPressure,validatePressureCurve} from './studio-stabilize.mjs';
import {perspectiveBox,rectangle,ellipse} from './studio-precision.mjs';
let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++};
const P=(x,y,pressure=.5)=>({x,y,pressure});
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const s=createLayerStudio();s.setSmoothing(.5,.5);
check(s.begin(1,P(10,10),{cssPerDoc:2}),'begin');
const a=s.preview();check(a.count===1&&a.replaceFrom===0,'initial preview');
check(s.sample(1,P(14,12,.7)),'sample');
const b=s.previewSince(a.count,a.token);check(b.points.length===1&&b.replaceFrom===1&&b.points[0].x<14,'visible causal tip');
check(s.previewSince(b.count,b.token).points.length===0,'no unchanged data');
check(Object.isFrozen(b.points[0]),'immutable point');
check(!s.setPressureCurve([[0,0],[1,1]])&&!s.setSmoothing(0),'frozen settings');
check(s.end(1,P(16,14,.8)),'commit');
let st=s.snapshot().project.layers[0].strokes[0];check(st.points.at(-1).x===16&&st.raw.at(-1).pressure===.8,'exact final/raw');
check(s.preview()===null,'preview cleared');
check(s.canUndo()&&s.undo()&&s.canRedo()&&s.redo(),'history getters');
check(s.selectedLayerMeta().strokeCount===1&&!('strokes' in s.selectedLayerMeta()),'cheap metadata');
check(!s.begin(2,P(10,10),{cssPerDoc:0}),'invalid scale');
check(s.setPressureCurve([[0,0],[.5,.8],[1,1]]),'curve set');
check(!validatePressureCurve([[0,0],[.7,.8],[.9,.2],[1,1]])&&!s.setPressureCurve([[0,0],[0,.5],[1,1]]),'invalid curves');
check(mapPressure(.25,[[0,0],[.5,.8],[1,1]])===.4,'interpolation');
check(s.begin(2,P(10,10,.5))&&s.sample(2,P(12,10,.5))&&s.end(2),'graphite stroke');
st=s.snapshot().project.layers[0].strokes.at(-1);check(st.raw[0].pressure===.5&&st.points[0].pressure===.8,'raw unaffected');
check(s.setTool('pen')&&s.tool()==='pen'&&s.begin(3,P(10,10,.5))&&s.sample(3,P(12,10,.5))&&s.end(3),'pen stroke');
check(s.snapshot().project.layers[0].strokes.at(-1).points[0].pressure===.5,'graphite curve not applied to pen');
check(s.begin(4,P(10,10))&&s.cancel(4)&&s.preview()===null,'cancel');
for(const m of [1,2,3,4,5]){check(s.setMode(m),'mode');const store=mem();check(s.save(store).ok,'save');const t=createLayerStudio();check(t.load(store).ok&&t.snapshot().project.geometry.mode===m,'reopen');if(m>=4){const bad=JSON.parse(store.getItem(STORAGE_KEY));bad.geometry.projection='unknown';store.setItem(STORAGE_KEY,JSON.stringify(bad));const old=store.getItem(STORAGE_KEY);check(!t.load(store).ok&&!t.save(store).ok&&store.getItem(STORAGE_KEY)===old,'unknown projection untouched');}}
check(s.setMode(2),'mode2');
const box=perspectiveBox(s.snapshot().project.geometry,{x:500,y:950});
const spec={kind:'cuboid',layerId:s.selectedId(),geometryRevision:s.geometryRevision(),edges:box.edges};
const count=()=>s.selectedLayerMeta().strokeCount,pre=count();
check(s.commitShape(spec).ok&&count()===pre+12,'box atomic');
check(s.undo()&&count()===pre&&s.redo()&&count()===pre+12,'box single undo redo');
check(!s.commitShape({...spec,edges:Array(12).fill(box.edges[0])}).ok&&count()===pre+12,'duplicate rejected');
check(!s.commitShape({...spec,geometryRevision:-1}).ok,'stale revision');
check(!s.commitShape({...spec,edges:[...box.edges.slice(0,11),[{x:1,y:1},{x:-2,y:1}]]}).ok&&count()===pre+12,'bad edge atomic');
check(s.updateLayer(s.selectedId(),{locked:true})&&!s.commitShape(spec).ok,'locked');
check(s.updateLayer(s.selectedId(),{locked:false})&&s.setMode(5),'mode5');
check(!s.commitShape({...spec,geometryRevision:s.geometryRevision()}).ok,'curved cuboid disabled');
const poly={kind:'ellipse',layerId:s.selectedId(),geometryRevision:s.geometryRevision(),edges:[ellipse({x:500,y:600},50,20)]};
check(s.commitShape(poly).ok,'ellipse');
const store=mem();check(s.save(store).ok,'shape save');
const t=createLayerStudio();check(t.load(store).ok&&JSON.stringify(t.snapshot().project)===JSON.stringify(s.snapshot().project),'shape replay roundtrip');
const rms=a=>Math.sqrt(a.reduce((n,v)=>n+v*v,0)/a.length);
const metrics=[];
for(const hz of [60,120,240])for(const amount of [0,.5,1]){
 const input=Array.from({length:hz+1},(_,i)=>P(i*240/hz,2*Math.sin(i/hz*18*2*Math.PI)));
 const f=createIncrementalFilter({amount,cssPerDoc:1});const out=input.map((p,i)=>f.append(p,1000*i/hz));const skip=Math.ceil(hz*.1);
 const jitterRaw=rms(input.slice(skip).map(p=>p.y)),jitter=rms(out.slice(skip).map(p=>p.y));
 const lag=rms(out.slice(skip).map((p,i)=>input[i+skip].x-p.x))*1000/240;
 const corner=createIncrementalFilter({amount,cssPerDoc:1});
 let ce=0;for(let i=0;i<=hz;i++){const x=Math.min(i,hz/2)*240/hz,y=Math.max(0,i-hz/2)*240/hz;const q=corner.append(P(x,y),1000*i/hz);if(i===hz/2)ce=Math.hypot(q.x-x,q.y-y);}
 let maxScaleError=0;
 for(const scale of [.2,1,24])for(const angle of [0,Math.PI/6,Math.PI/2]){
  const c=Math.cos(angle),s=Math.sin(angle),g=createIncrementalFilter({amount,cssPerDoc:scale});
  for(let i=0;i<input.length;i++){const p=input[i],q=g.append(P((c*p.x+s*p.y)/scale,(-s*p.x+c*p.y)/scale),1000*i/hz);maxScaleError=Math.max(maxScaleError,Math.hypot(scale*(c*q.x-s*q.y)-out[i].x,scale*(s*q.x+c*q.y)-out[i].y));}
 }
 check(maxScaleError<1e-8,'scale and rotation invariance');
 check(Math.hypot(f.finalize().at(-1).x-input.at(-1).x,f.finalize().at(-1).y-input.at(-1).y)<1e-9,'endpoint');
 metrics.push({hz,amount,jitterReductionPct:+(100*(1-jitter/jitterRaw)).toFixed(2),lagMs:+lag.toFixed(2),cornerErrorCssPx:+ce.toFixed(3),maxScaleError});
}
console.log(n+' v0.4 engine assertions passed');
console.log(JSON.stringify(metrics));
