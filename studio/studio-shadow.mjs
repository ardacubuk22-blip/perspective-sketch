// Pure directional sunlight and planar cast shadows. X/Z ground, Y up.
const EPS=1e-9;
const point=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export function sunDirection(azimuth,elevation){
 if(!Number.isFinite(azimuth)||!Number.isFinite(elevation)||elevation<5||elevation>90)return null;
 const a=(azimuth%360)*Math.PI/180,e=elevation*Math.PI/180,clean=x=>Math.abs(x)<EPS?0:x;
 return {x:clean(Math.sin(a)*Math.cos(e)),y:Math.sin(e),z:clean(Math.cos(a)*Math.cos(e))};
}
export function groundShadow(p,sun,groundY=0){
 if(!point(p)||!point(sun)||!Number.isFinite(groundY)||p.y<groundY||sun.y<=EPS)return null;
 const t=(p.y-groundY)/sun.y,q={x:p.x-t*sun.x,y:groundY,z:p.z-t*sun.z};
 return point(q)?q:null;
}
// Convex silhouette only: not a concave mesh or inter-object shadow solver.
export function shadowHull(vertices,sun,groundY=0){
 if(!Array.isArray(vertices)||vertices.length<3||vertices.length>256)return null;
 const projected=vertices.map(p=>groundShadow(p,sun,groundY));if(projected.some(p=>!p))return null;
 const sorted=projected.sort((a,b)=>a.x-b.x||a.z-b.z).filter((p,i,a)=>!i||p.x!==a[i-1].x||p.z!==a[i-1].z);
 if(sorted.length<3)return null;
 const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 const half=pts=>{const h=[];for(const p of pts){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}return h;};
 const a=half(sorted),b=half([...sorted].reverse());a.pop();b.pop();const hull=[...a,...b];return hull.length>=3?hull:null;
}
// Drawing construction: intersect light line through top with ground-direction line
// through base. Finite VP or parallel direction. No inferred calibrated camera.
export function constructShadow(top,base,light,ground){
 const p=q=>q&&[q.x,q.y].every(Number.isFinite);
 if(!p(top)||!p(base))return null;
 function direction(anchor,v){if(!v||!['point','parallel'].includes(v.kind)||!p(v))return null;const x=v.x-(v.kind==='point'?anchor.x:0),y=v.y-(v.kind==='point'?anchor.y:0),n=Math.hypot(x,y);return n>EPS?{x:x/n,y:y/n}:null;}
 const a=direction(top,light),b=direction(base,ground);if(!a||!b)return null;
 const det=a.x*b.y-a.y*b.x;if(Math.abs(det)<EPS)return null;
 const x=base.x-top.x,y=base.y-top.y,t=(x*b.y-y*b.x)/det,q={x:top.x+a.x*t,y:top.y+a.y*t};
 return p(q)?q:null;
}
