// A bounded, simple polygon. Points use document coordinates; no raster flood fill or layer scanning.
export const AREA_LIMIT=64;
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const E=1e-8;
const between=(a,b,c)=>c.x>=Math.min(a.x,b.x)-E&&c.x<=Math.max(a.x,b.x)+E&&c.y>=Math.min(a.y,b.y)-E&&c.y<=Math.max(a.y,b.y)+E;
function meets(a,b,c,d){
 const x=cross(a,b,c),y=cross(a,b,d),u=cross(c,d,a),v=cross(c,d,b);
 if(Math.abs(x)<=E&&between(a,b,c)||Math.abs(y)<=E&&between(a,b,d)||Math.abs(u)<=E&&between(c,d,a)||Math.abs(v)<=E&&between(c,d,b))return true;
 return Math.sign(x)!==Math.sign(y)&&Math.sign(u)!==Math.sign(v);
}
export function validArea(p,w,h){
 if(!Array.isArray(p)||p.length<3||p.length>AREA_LIMIT||!p.every(q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.x>=0&&q.y>=0&&q.x<=w&&q.y<=h))return false;
 if(new Set(p.map(q=>q.x+','+q.y)).size!==p.length)return false;
 let area=0;
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],prev=p[(i+p.length-1)%p.length];
  area+=a.x*b.y-a.y*b.x;
  if(Math.abs(cross(prev,a,b))<=E&&(prev.x-a.x)*(b.x-a.x)+(prev.y-a.y)*(b.y-a.y)>0)return false;
  for(let k=i+2;k<p.length;k++){
   if(i===0&&k===p.length-1)continue;
   if(meets(a,b,p[k],p[(k+1)%p.length]))return false;
  }
 }
 return Math.abs(area)>=8;
}
