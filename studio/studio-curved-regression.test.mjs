import {createGeometry,projectCurved,unprojectCurved} from './studio-geometry.mjs';
import {curvedGuideThrough,constrainCurve} from './studio-curved-guides.mjs';
// Deterministic projection regression. Pure math, not visual/device quality certification.
let n=0,seed=0x20261211,maxRoundTrip=0,maxPlaneError=0;const check=(v,m)=>{if(!v)throw Error(m);n++};
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const axes={x:{x:1,y:0,z:0},y:{x:0,y:1,z:0},z:{x:0,y:0,z:1}};
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
for(const mode of [4,5])for(const [width,height] of [[1200,1600],[1600,900],[800,800]]){
 const g=createGeometry({mode,width,height});
 for(let i=0;i<200;i++){
  const a=rand()*2*Math.PI,r=Math.sqrt(rand())*g.radius;
  const p=mode===4?{x:rand()*width,y:rand()*height}:{x:g.center.x+r*Math.cos(a),y:g.center.y+r*Math.sin(a)};
  const u=unprojectCurved(g,p),q=projectCurved(g,u);
  const err=Math.hypot(q.x-p.x,q.y-p.y);maxRoundTrip=Math.max(maxRoundTrip,err);
  check(err<1e-7,'projection round trip');
  const family=['x','y','z'][i%3],axis=axes[family],normal=cross(u,axis);
  const parts=curvedGuideThrough(g,p,family,{samples:96});
  check(parts.length>0,'interior guide exists');
  check(parts.flat().some(v=>Math.hypot(v.x-p.x,v.y-p.y)<1e-7),'anchor maintained');
  for(const part of parts){
   check(part.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.x<=width&&v.y>=0&&v.y<=height),'finite in-page guide');
   check(mode!==4||part.every((v,j)=>!j||Math.abs(v.x-part[j-1].x)<=width/2),'no cylindrical seam chord');
   for(const v of part){const e=Math.abs(dot(unprojectCurved(g,v),normal));maxPlaneError=Math.max(maxPlaneError,e);check(e<1e-7,'projected axis plane');}
  }
  const target=projectCurved(g,{x:u.x+.01*axis.x,y:u.y+.01*axis.y,z:u.z+.01*axis.z});
  if(target&&target.x>=0&&target.x<=width&&target.y>=0&&target.y<=height&&Math.abs(target.x-p.x)<width/2){
   const s=constrainCurve(g,p,target,{assist:true,lockedFamily:family});
   check(s.assisted&&s.family===family,'small locked assist');
   check(Math.hypot(s.points.at(-1).x-target.x,s.points.at(-1).y-target.y)<1e-6,'locked endpoint');
  }
 }
}
console.log(JSON.stringify({assertions:n,anchors:1200,maxRoundTrip,maxPlaneError}));
