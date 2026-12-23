// Pure geometry, Studio engine v0.1. All coordinates in fixed document units (1200x1600 default).
// Linear modes are free artistic directional guides, not calibrated orthogonal camera reconstruction.
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
const unit=v=>{const n=Math.hypot(v.x,v.y);return n>1e-8?{x:v.x/n,y:v.y/n}:null};
export function createGeometry({width=1200,height=1600,mode=1}={}){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||width>8192||height>8192||![1,2,3,4,5].includes(mode))throw new RangeError('invalid geometry');
 const h=.42*height;
 return {width,height,mode,horizon:h,vps:mode===1?[{x:.5*width,y:h}]:mode<=3?[{x:-.5*width,y:h},{x:1.5*width,y:h},...(mode===3?[{x:.5*width,y:-height}]:[])]:[],center:{x:width/2,y:height/2},radius:Math.min(width,height)*.45,...(mode===4?{projection:'cylindrical-360'}:mode===5?{projection:'equidistant-180'}:{})};
}
export function moveVP(g,i,p){
 if(!finite(p)||!Number.isInteger(i)||i<0||i>=g.vps.length)return g;
 const vps=g.vps.map(v=>({...v})),w=g.width,h=g.height;
 const q={x:clamp(p.x,-8*w,9*w),y:clamp(p.y,-8*h,9*h)};
 let horizon=g.horizon;
 if(i<2){horizon=q.y=clamp(q.y,-2*h,3*h);for(let j=0;j<Math.min(2,vps.length);j++)vps[j].y=horizon;
 if(vps.length>1){const gap=.08*w;q.x=i===0?Math.min(q.x,vps[1].x-gap):Math.max(q.x,vps[0].x+gap);}
 if(vps.length===3&&Math.abs(vps[2].y-horizon)<.1*h)vps[2].y=horizon-.1*h;
 }else if(Math.abs(q.y-horizon)<.1*h)q.y=horizon+(q.y<horizon?-.1:.1)*h;
 vps[i]=q;return {...g,vps,horizon};
}
// Clip an infinite line to document bounds, no sampled rays required.
export function clipLine(p,d,w,h){
 if(!finite(p)||!finite(d)||!(w>0&&h>0))return null;
 let lo=-Infinity,hi=Infinity;
 for(const [a,b,max] of [[p.x,d.x,w],[p.y,d.y,h]]){
  if(Math.abs(b)<1e-12){if(a<0||a>max)return null;continue;}
  const t0=-a/b,t1=(max-a)/b;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
 }
 if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi-lo<1e-10)return null;
 return [{x:clamp(p.x+lo*d.x,0,w),y:clamp(p.y+lo*d.y,0,h)},{x:clamp(p.x+hi*d.x,0,w),y:clamp(p.y+hi*d.y,0,h)}];
}
export function familiesAt(g,anchor){
 if(!finite(anchor)||g.mode>3)return [];
 const f=g.vps.map((v,i)=>({id:'vp'+(i+1),direction:unit(sub(v,anchor))})).filter(f=>f.direction);
 if(g.mode===1)f.push({id:'horizontal',direction:{x:1,y:0}});
 if(g.mode<=2)f.push({id:'vertical',direction:{x:0,y:1}});
 return f;
}
// Snap direction through ORIGINAL start, not endpoint onto a sparse radial guide.
export function constrainLine(g,start,end,{assist=false,maxAngleDeg=7,lockedFamily=null}={}){
 if(!finite(start)||!finite(end)||!assist||g.mode>3)return {end,assisted:false,family:null};
 const v=sub(end,start),u=unit(v);if(!u)return {end,assisted:false,family:null};
 let best=null;
 for(const f of familiesAt(g,start)){
 if(lockedFamily&&f.id!==lockedFamily)continue;
 const c=clamp(Math.abs(dot(u,f.direction)),0,1),angle=Math.acos(c)*180/Math.PI;
 if(!best||angle<best.angle)best={...f,angle};
 }
 if(!best||(!lockedFamily&&best.angle>maxAngleDeg))return {end,assisted:false,family:null};
 const t=dot(v,best.direction),q={x:start.x+t*best.direction.x,y:start.y+t*best.direction.y};
 // Clip segment without altering its family direction.
 let k=1;for(const [a,d,max] of [[start.x,q.x-start.x,g.width],[start.y,q.y-start.y,g.height]]){if(d>0)k=Math.min(k,(max-a)/d);if(d<0)k=Math.min(k,-a/d);}
 k=clamp(k,0,1);
 return {end:{x:start.x+(q.x-start.x)*k,y:start.y+(q.y-start.y)*k},assisted:true,family:best.id};
}
export function guideLines(g,count=16){
 if(g.mode>3)return [];
 count=clamp(Math.round(count)||16,4,32);const out=[];
 for(let j=0;j<g.vps.length;j++){
  const vp=g.vps[j];for(let i=0;i<count;i++){
   const a=(i+.5)*Math.PI/count,d={x:Math.cos(a),y:Math.sin(a)};
   const pts=clipLine(vp,d,g.width,g.height);if(pts)out.push({family:'vp'+(j+1),points:pts});
  }
 }
 return out;
}
// Even guide net. A vanishing point outside the page gets lines at equal steps across the page's middle, starting from the
// horizon, so two families cross in regular cells; one inside the page gets equal angles. Every fourth line is a main line.
export function guideNet(g,count=26){
 if(g.mode>3)return [];
 count=clamp(Math.round(count)||26,6,240);const out=[],{width:w,height:h}=g;
 g.vps.forEach((vp,j)=>{
  const family='vp'+(j+1),add=(d,k)=>{const points=clipLine(vp,d,w,h);if(points)out.push({family,points,major:k%4===0});};
  if(vp.x>=-.05*w&&vp.x<=1.05*w&&vp.y>=-.05*h&&vp.y<=1.05*h){const n=4*Math.max(3,Math.round(count*.32));for(let k=0;k<n;k++){const a=k*Math.PI/n;if(j<2&&k===0)continue;add({x:Math.cos(a),y:Math.sin(a)},k);}return;}
  const upright=j===2,step=(upright?w:h)/count*(upright?1.7:1),reach=upright?4*w:4*h;
  for(let k=upright?0:1;k*step<reach;k++)for(const s of k?[-1,1]:[1]){
   const p=upright?{x:w/2+s*k*step,y:h/2}:{x:w/2,y:g.horizon+s*k*step};add({x:p.x-vp.x,y:p.y-vp.y},k);
  }
 });
 return out;
}
// Experimental curved projections; not yet a supported interactive guide mode.
// 4: cylindrical 360° panorama; +Z,+X,-Z,-X horizontal direction anchors, seam repeats -Z.
// 5: equidistant front hemisphere; radial angle / (pi/2); +/-X,+/-Y on rim,+Z center.
// Camera axes X right,Y up,Z forward. Radius in document units; no aspect distortion.
export function projectCurved(g,v){
 if(!v||![v.x,v.y,v.z].every(Number.isFinite)||Math.hypot(v.x,v.y,v.z)<1e-9)return null;
 const rho=Math.hypot(v.x,v.z);
 if(g.mode===4){if(rho<1e-9)return null;return {x:g.width*(.5+Math.atan2(v.x,v.z)/(2*Math.PI)),y:g.horizon-g.width/(2*Math.PI)*v.y/rho};}
 if(g.mode!==5||v.z<0)return null;
 const r=Math.hypot(v.x,v.y);if(r<1e-9)return {...g.center};
 const t=Math.atan2(r,v.z)/(Math.PI/2)*g.radius;
 return {x:g.center.x+t*v.x/r,y:g.center.y-t*v.y/r};
}
export function unprojectCurved(g,p){
 if(!finite(p))return null;
 if(g.mode===4){const a=(p.x/g.width-.5)*2*Math.PI,y=(g.horizon-p.y)*2*Math.PI/g.width,n=Math.hypot(1,y);return {x:Math.sin(a)/n,y:y/n,z:Math.cos(a)/n};}
 if(g.mode!==5)return null;const dx=p.x-g.center.x,dy=g.center.y-p.y,r=Math.hypot(dx,dy);
 if(r>g.radius+1e-8)return null;if(r<1e-9)return {x:0,y:0,z:1};
 const a=clamp(r/g.radius,0,1)*Math.PI/2;return {x:Math.sin(a)*dx/r,y:Math.sin(a)*dy/r,z:Math.cos(a)};
}
// Sample a world line for experimental visual review. Break at cylindrical seam/hidden hemisphere.
export function sampleCurvedLine(g,a,b,steps=96){
 if(![4,5].includes(g.mode)||!a||!b||![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite))return [];
 steps=clamp(Math.round(steps)||96,8,256);const paths=[];let path=[];
 for(let i=0;i<=steps;i++){const t=i/steps,p=projectCurved(g,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
 if(!p||!finite(p)||(path.length&&g.mode===4&&Math.abs(p.x-path.at(-1).x)>g.width/2)){if(path.length>1)paths.push(path);path=[];}
 if(p&&finite(p))path.push(p);
 }if(path.length>1)paths.push(path);return paths;
}
