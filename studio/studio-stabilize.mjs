// Deterministic, bounded, opt-in freehand smoothing in document units.
// Raw input is never changed. Straight line and eraser are never smoothed.
export function stabilize(points,amount=0,pressureAmount=0){
 if(!Array.isArray(points)||!points.length)return [];
 const a=Math.max(0,Math.min(1,Number.isFinite(amount)?amount:0));
 const b=Math.max(0,Math.min(1,Number.isFinite(pressureAmount)?pressureAmount:0));
 const out=[{...points[0]}],limit=6*a;
 for(let i=1;i<points.length;i++){
  const p=points[i],prev=out[i-1],d=Math.hypot(p.x-prev.x,p.y-prev.y);
  const lag=Math.min(limit,d*a*.65),k=d>0?lag/d:0;
  out.push({x:p.x+(prev.x-p.x)*k,y:p.y+(prev.y-p.y)*k,pressure:p.pressure+(prev.pressure-p.pressure)*b*.65});
 }
 // exact final position; no endpoint extrapolation; pressure remains filtered.
 const last=points.at(-1);out.at(-1).x=last.x;out.at(-1).y=last.y;
 return out;
}

// v0.4: append-only causal filter; max lag is in CSS pixels, never device pixels.
export function validatePressureCurve(curve){
 return Array.isArray(curve)&&curve.length>=2&&curve.length<=16&&curve.every((p,i)=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&(!i||(p[0]>curve[i-1][0]&&p[1]>=curve[i-1][1])))&&curve[0][0]===0&&curve[0][1]===0&&curve.at(-1)[0]===1&&curve.at(-1)[1]===1;
}
export function mapPressure(p,curve){
 for(let i=1;i<curve.length;i++){const [x,y]=curve[i], [a,b]=curve[i-1];if(p<=x)return b+(y-b)*(p-a)/(x-a);}
 return 1;
}
export function createIncrementalFilter({amount=0,pressureAmount=0,cssPerDoc=1,curve=[[0,0],[1,1]]}={}){
 if(![amount,pressureAmount].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||!Number.isFinite(cssPerDoc)||cssPerDoc<1e-6||cssPerDoc>1e6||!validatePressureCurve(curve))throw new RangeError('invalid filter');
 const c=curve.map(p=>p.slice()), points=[];let rawLast=null,lastTime=null;
 // Time-aware retention, calibrated to the legacy 60Hz coefficient. Missing timestamps use 60Hz.
 const retain=(v,dt)=>v===0?0:Math.pow(v*.65,dt/(1000/60));
 function append(p,timeMs){
  const prev=points.at(-1),pressure=mapPressure(p.pressure,c);
  const dt=Number.isFinite(timeMs)&&lastTime!==null&&timeMs>=lastTime?Math.max(.5,Math.min(100,timeMs-lastTime)):1000/60;
  lastTime=Number.isFinite(timeMs)?timeMs:null;
  const d=prev?Math.hypot(p.x-prev.x,p.y-prev.y):0;
  const k=d?Math.min(12*amount/cssPerDoc,d*retain(amount,dt))/d:0;
  const q=Object.freeze({x:p.x+(prev?prev.x-p.x:0)*k,y:p.y+(prev?prev.y-p.y:0)*k,pressure:prev?pressure+(prev.pressure-pressure)*retain(pressureAmount,dt):pressure});
  points.push(q);rawLast={x:p.x,y:p.y};return q;
 }
 function finalize(){const out=points.slice();if(out.length){out[out.length-1]={...out.at(-1),...rawLast};}return out;}
 return {append,finalize,count:()=>points.length,since:(n=0)=>points.slice(n)};
}
