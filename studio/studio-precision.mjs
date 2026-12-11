// Precision geometry tools. Coordinates and lengths in document units, NOT physical mm.
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const positive=x=>Number.isFinite(x)&&x>0;
const radians=a=>a*Math.PI/180;
const pt=(x,y)=>({x,y});
const lerp=(a,b,t)=>pt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
export function measureLine(a,b,{unitsPerDocumentUnit=1,unit='du'}={}){
 if(!finite(a)||!finite(b)||!positive(unitsPerDocumentUnit)||typeof unit!=='string'||unit.length>12)return null;
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 return {documentLength:length,length:length*unitsPerDocumentUnit,unit,angleDeg:length===0?null:Math.atan2(-dy,dx)*180/Math.PI};
}
export function calibrateScale(a,b,knownLength,unit){
 const m=measureLine(a,b);if(!m||!positive(m.length)||!positive(knownLength)||typeof unit!=='string'||!unit.trim()||unit.length>12)return null;
 return {unitsPerDocumentUnit:knownLength/m.length,unit:unit.trim()};
}
export function rulerLine(start,end,{angleStepDeg=0,length=null,scale=null}={}){
 if(!finite(start)||!finite(end)||!Number.isFinite(angleStepDeg)||angleStepDeg<0||angleStepDeg>180)return null;
 const m=measureLine(start,end);if(!m.length)return null;
 const angle=angleStepDeg?Math.round(m.angleDeg/angleStepDeg)*angleStepDeg:m.angleDeg;
 const u=scale?.unitsPerDocumentUnit??1;if(!positive(u)||length!==null&&!positive(length))return null;
 const d=length===null?m.documentLength:length/u;
 return {points:[{...start},pt(start.x+d*Math.cos(radians(angle)),start.y-d*Math.sin(radians(angle)))],angleDeg:angle,documentLength:d};
}
export function divideLine(a,b,count){
 if(!finite(a)||!finite(b)||!Number.isInteger(count)||count<1||count>256)return [];
 return Array.from({length:count+1},(_,i)=>lerp(a,b,i/count));
}
export function rectangle(center,width,height,rotation=0){
 if(!finite(center)||!positive(width)||!positive(height)||!Number.isFinite(rotation))return [];
 const c=Math.cos(radians(rotation)),s=Math.sin(radians(rotation));
 return [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>pt(center.x+i*width/2*c+j*height/2*s,center.y-i*width/2*s+j*height/2*c));
}
export function ellipse(center,rx,ry,rotation=0,samples=96){
 if(!finite(center)||!positive(rx)||!positive(ry)||!Number.isFinite(rotation)||!Number.isFinite(samples))return [];
 samples=Math.max(24,Math.min(720,Math.round(samples)));const c=Math.cos(radians(rotation)),s=Math.sin(radians(rotation));
 const points=Array.from({length:samples},(_,i)=>{const t=i*2*Math.PI/samples,x=rx*Math.cos(t),y=ry*Math.sin(t);return pt(center.x+x*c+y*s,center.y-x*s+y*c);});
 return [...points,{...points[0]}];
}
export function circle(center,r,samples=96){return ellipse(center,r,r,0,samples);}
// Projective cuboid: 3 homogeneous axis increments. Independent artistic extent weights;
// NOT calibrated physical dimensions or proof of orthogonal camera. No hidden-line removal.
export function perspectiveBox(g,anchor,{x=.3,y=.2,z=.3}={}){
 if(!g||![1,2,3].includes(g.mode)||!finite(anchor)||![x,y,z].every(v=>positive(v)&&v<=2))return null;
 const infinity=(dx,dy)=>[dx,dy,0],vp=p=>[p.x,p.y,1];
 const axis=g.mode===1?[infinity(g.width,0),infinity(0,-g.height),vp(g.vps[0])]:[vp(g.vps[0]),g.mode===2?infinity(0,-g.height):vp(g.vps[2]),vp(g.vps[1])];
 const weights=[x,y,z],vertices=[];
 for(let i=0;i<8;i++){
  let h=[anchor.x,anchor.y,1];for(let j=0;j<3;j++)if(i&(1<<j))h=h.map((v,k)=>v+weights[j]*axis[j][k]);
  vertices.push(pt(h[0]/h[2],h[1]/h[2]));
 }
 const edges=[];for(let i=0;i<8;i++)for(let j=0;j<3;j++)if(!(i&(1<<j)))edges.push({family:['x','y','z'][j],indices:[i,i|(1<<j)],points:[vertices[i],vertices[i|(1<<j)]]});
 return {vertices,edges};
}
