// Independent convergence assessment, experimental; no persistence or telemetry.
import {recommendPractice} from './adaptive-engine.mjs';
import {artistDNA} from './artist-dna.mjs';
export const TASKS=Object.freeze({"room-a":{"vp":[210,95],"starts":[[25,25],[25,225],[395,225]]},"room-b":{"vp":[145,140],"starts":[[30,30],[390,35],[390,230]]}});
// Deep-freeze task geometry to prevent accidental mutation by the UI.
for(const task of Object.values(TASKS)){Object.freeze(task.vp);task.starts.forEach(Object.freeze);Object.freeze(task.starts);Object.freeze(task);}
export function assessConvergence(taskId,strokes){
  const task=Object.hasOwn(TASKS,taskId)?TASKS[taskId]:null;
  const invalid=reason=>({valid:false,reason,coverage:null,offTarget:null,perRay:[]});
  if(!task)return invalid('unknown-task');
  if(!Array.isArray(strokes)||!strokes.length||strokes.length>24)return invalid('stroke-count');
  let points=0;const segs=[];
  for(const stroke of strokes){
    if(!Array.isArray(stroke)||stroke.length<2||stroke.length>2048)return invalid('point-count');
    points+=stroke.length;if(points>4096)return invalid('point-budget');
    for(const p of stroke)if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||p[0]<0||p[0]>420||p[1]<0||p[1]>260)return invalid('point-bounds');
    for(let i=1;i<stroke.length;i++){const a=stroke[i-1],b=stroke[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len>0)segs.push({a,b,len});}
  }
  const total=segs.reduce((s,v)=>s+v.len,0);
  if(total<15||total>12000)return invalid('ink-length');
  const rays=task.starts.map(a=>({a,b:task.vp,len:Math.hypot(task.vp[0]-a[0],task.vp[1]-a[1])}));
  const dist=(p,s)=>{const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],t=Math.max(0,Math.min(1,((p[0]-s.a[0])*dx+(p[1]-s.a[1])*dy)/(s.len*s.len)));return Math.hypot(p[0]-s.a[0]-t*dx,p[1]-s.a[1]-t*dy)};
  const at=(s,t)=>[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t];
  const tolerance=7; // logical units, pilot calibration only
  const perRay=rays.map(ray=>{let hit=0;for(let i=0;i<40;i++){const p=at(ray,(i+.5)/40);if(segs.some(s=>dist(p,s)<=tolerance))hit++;}return hit/40});
  let outside=0;
  for(const s of segs){const n=Math.ceil(s.len/3);for(let i=0;i<n;i++){const p=at(s,(i+.5)/n);if(rays.every(ray=>dist(p,ray)>tolerance))outside+=s.len/n;}}
  return {valid:true,reason:'measured',coverage:Math.min(...perRay),offTarget:Math.min(1,outside/total),perRay};
}
export function makeAssessmentSession({mode,consent}={}){
  const enabled=mode==='adult'&&consent===true;
  const attempts=new Map();
  return Object.freeze({
    submit(taskId,strokes,{assisted}={}){
      if(!enabled||typeof assisted!=='boolean')return {valid:false,reason:'not-enabled-or-unknown-assistance'};
      const result=assessConvergence(taskId,strokes);
      if(result.valid){
        // Replace repeated versions; only two distinct known tasks can contribute.
        attempts.delete(taskId);
        attempts.set(taskId,Object.freeze({attemptId:taskId,lessonId:'room',source:'verified-exercise-v1',kind:assisted?'guided':'independent',assisted,completed:true,coverage:result.coverage,offTarget:result.offTarget}));
      }
      return result;
    },
    recommendation(){return recommendPractice({mode,consent,lessonId:'room',evidence:[...attempts.values()]});},
    profile(){return artistDNA([...attempts.values()]);},
    forget(){attempts.clear();},
    count(){return attempts.size;}
  });
}
