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
