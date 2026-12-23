// Curvilinear guide engine, fixed document coordinates. Conventions defined in studio-geometry.mjs.
// 4P cylindrical panorama (four cardinal horizontal directions, seam repeats back point).
// 5P equidistant 180° front hemisphere (four rim points plus center). No physical camera calibration.
import {projectCurved,unprojectCurved} from './studio-geometry.mjs';
const AXES=Object.freeze({x:{x:1,y:0,z:0},y:{x:0,y:1,z:0},z:{x:0,y:0,z:1}});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const mul=(a,k)=>({x:a.x*k,y:a.y*k,z:a.z*k});
const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const unit=a=>{const n=Math.hypot(a.x,a.y,a.z);return n>1e-9?mul(a,1/n):null;};
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const inside=(g,p)=>finite(p)&&p.x>=-1e-7&&p.x<=g.width+1e-7&&p.y>=-1e-7&&p.y<=g.height+1e-7;
const bounded=(g,p)=>({x:Math.min(g.width,Math.max(0,p.x)),y:Math.min(g.height,Math.max(0,p.y))});
const valid=g=>g&&[4,5].includes(g.mode)&&g.width>0&&g.height>0&&Number.isFinite(g.horizon)&&finite(g.center)&&g.radius>0;
function basis(g,start,family){
 if(!valid(g)||!inside(g,start)||!Object.hasOwn(AXES,family))return null;
 const a=unprojectCurved(g,start);if(!a)return null;
 const axis=AXES[family],b=unit(add(axis,mul(a,-dot(axis,a))));return b?{a,b}:null;
}
function at(g,B,t){
 const v=add(mul(B.a,Math.cos(t)),mul(B.b,Math.sin(t)));
 // eliminate floating-point negative zero at hemisphere boundary
 if(g.mode===5&&v.z<0&&v.z>-1e-12)v.z=0;
 return projectCurved(g,v);
}
function discontinuity(g,p,q){return g.mode===4&&Math.abs(p.x-q.x)>g.width/2;}
function path(g,B,from,to,count){
 const parts=[];let part=[];
 for(let i=0;i<=count;i++){
  const p=at(g,B,from+(to-from)*i/count);
  if(!inside(g,p)||(part.length&&discontinuity(g,part.at(-1),p))){if(part.length>1)parts.push(part);part=[];}
  if(inside(g,p))part.push(bounded(g,p));
 }
 if(part.length>1)parts.push(part);return parts;
}
export function curvedAnchors(g){
 if(!valid(g))return [];
 if(g.mode===4)return [{id:'back-left',x:0,y:g.horizon},{id:'left',x:g.width/4,y:g.horizon},{id:'front',x:g.width/2,y:g.horizon},{id:'right',x:3*g.width/4,y:g.horizon},{id:'back-right',x:g.width,y:g.horizon}];
 const {x,y}=g.center,r=g.radius;return [{id:'left',x:x-r,y},{id:'right',x:x+r,y},{id:'top',x,y:y-r},{id:'bottom',x,y:y+r},{id:'front',x,y}];
}
// Anchor-preserving great-circle locus of a projected straight 3D axis-parallel line.
export function curvedGuideThrough(g,start,family,{samples=180}={}){
 const B=basis(g,start,family);if(!B)return [];
 samples=Number.isFinite(samples)?Math.max(32,Math.min(360,Math.round(samples))):180;
 return [...path(g,B,-Math.PI,0,samples),...path(g,B,0,Math.PI,samples)];
}
export function curvedGuides(g,{density=5,samples=96}={}){
 if(!valid(g))return [];
 density=Number.isFinite(density)?Math.max(3,Math.min(64,Math.round(density))):5;
 const guides=[];
 // Use sparse axis-specific anchor sets, no arbitrary decorative splines.
 const seeds=[];
 if(g.mode===4){
  for(let i=1;i<density;i++){const x=g.width*i/density;seeds.push({family:'y',i,p:{x,y:g.horizon}});}
  for(let i=1;i<density;i++){const y=g.height*i/density;for(const f of ['x','z'])seeds.push({family:f,i,p:{x:g.width*(f==='x'?.5:.25),y}});}
 }else{
  for(let i=1;i<density;i++){const t=(2*i/density-1)*g.radius;
   seeds.push({family:'x',i,p:{x:g.center.x,y:g.center.y+t}},{family:'y',i,p:{x:g.center.x+t,y:g.center.y}});
   const a=i*Math.PI/density;seeds.push({family:'z',i,p:{x:g.center.x+.5*g.radius*Math.cos(a),y:g.center.y+.5*g.radius*Math.sin(a)}});
  }
 }
 for(const {family,p,i} of seeds)for(const points of curvedGuideThrough(g,p,family,{samples}))guides.push({family,points,major:(i-density/2)%4===0});
 return guides;
}
// Snap by local tangent, then project the requested endpoint onto the selected great-circle plane.
// Reject discontinuous/off-page arcs instead of jumping across the seam or inventing a chord.
export function constrainCurve(g,start,end,{assist=false,maxAngleDeg=7,lockedFamily=null,samples=48}={}){
 const raw={points:[start,end],assisted:false,family:null,reason:'free'};
 if(!assist||!valid(g)||!inside(g,start)||!inside(g,end))return raw;
 const v=unprojectCurved(g,end),dx=end.x-start.x,dy=end.y-start.y,L=Math.hypot(dx,dy);
 if(!v||L<1e-6)return raw;
 let best=null;
 for(const family of Object.keys(AXES)){
  if(lockedFamily&&family!==lockedFamily)continue;
  const B=basis(g,start,family);if(!B)continue;
  const a=at(g,B,-.0001),b=at(g,B,.0001);
  if(!finite(a)||!finite(b)||discontinuity(g,a,b))continue;
  const tx=b.x-a.x,ty=b.y-a.y,T=Math.hypot(tx,ty);if(T<1e-9)continue;
  const angle=Math.acos(Math.min(1,Math.abs((dx*tx+dy*ty)/(L*T))))*180/Math.PI;
  if(!best||angle<best.angle)best={family,B,angle};
 }
 if(!best||(!lockedFamily&&best.angle>maxAngleDeg))return raw;
 const A=dot(v,best.B.a),B=dot(v,best.B.b);
 if(Math.hypot(A,B)<1e-8)return {...raw,reason:'ambiguous'};
 const t=Math.atan2(B,A);if(Math.abs(t)<1e-8)return raw;
 samples=Number.isFinite(samples)?Math.max(8,Math.min(192,Math.round(samples))):48;
 const result=path(g,best.B,0,t,samples);
 if(result.length!==1||result[0].length!==samples+1)return {...raw,reason:'outside-or-seam'};
 result[0][0]={x:start.x,y:start.y};
 return {points:result[0],assisted:true,family:best.family,reason:'snapped'};
}
