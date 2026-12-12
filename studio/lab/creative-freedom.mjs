// Surface marks follow the exact rendered triangulation. No texture uploads or external resources.
import {primitive} from './studio-primitives.mjs';
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const n=Math.hypot(...v);return n>1e-10?mul(v,1/n):null;};
export const CURVED=['ellipsoid','cylinder','cone'];
export const PLANES=['XY','XZ','YZ'];
export const NEW_LIMIT=1024;
const triangles=Object.fromEntries(CURVED.map(shape=>{const m=primitive(shape),list=[];for(let i=0;i<m.length;i+=3){const v=m.slice(i,i+3).map(q=>q.v),n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0]))),c=mul(add(add(v[0],v[1]),v[2]),1/3);list.push({v,n:n&&dot(n,c)<0?mul(n,-1):n});}return [shape,list];}));
export function triangleCount(shape){return triangles[shape]?.length||0;}
function localRay(p,ray){const axes=[0,1,2].map(i=>p.matrix.map(r=>r[i]));return {o:axes.map((a,i)=>dot(a,sub(ray.origin,p.center))/p.size[i]),d:axes.map((a,i)=>dot(a,ray.dir)/p.size[i])};}
export function hitCurved(p,ray){
 if(!ray||!CURVED.includes(p.shape))return null;const {o,d}=localRay(p,ray);let best=null;
 for(const [i,tri] of triangles[p.shape].entries()){if(!tri.n)continue;const [a,b,c]=tri.v,e1=sub(b,a),e2=sub(c,a),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-10)continue;const s=sub(o,a),u=dot(s,h)/det;if(u<0||u>1)continue;const q=cross(s,e1),v=dot(d,q)/det;if(v<0||u+v>1)continue;const t=dot(e2,q)/det;if(t<0||!Number.isFinite(t)||best&&best.t<=t)continue;best={id:p.id,triangle:i,bary:[u,v],t};}return best;
}
export function curvedCenter(shape,m){const t=triangles[shape]?.[m.triangle];if(!t?.n)return null;const [a,b,c]=t.v,[u,v]=m.bary;return add(a,add(mul(sub(b,a),u),mul(sub(c,a),v)));}
export function planeHit(ray,plane,offset){if(!ray||!PLANES.includes(plane)||!Number.isFinite(offset))return null;const axis={XY:2,XZ:1,YZ:0}[plane];if(Math.abs(ray.dir[axis])<1e-9)return null;const t=(offset-ray.origin[axis])/ray.dir[axis];if(t<0)return null;const pos=add(ray.origin,mul(ray.dir,t));return pos.every(x=>Number.isFinite(x)&&Math.abs(x)<=20)?{plane,pos}:null;}
const cache=new WeakMap();
function clip(poly,normal,origin,r){const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=dot(sub(a,origin),normal)-r,db=dot(sub(b,origin),normal)-r;if(da<=0)result.push(a);if((da<=0)!==(db<=0))result.push(add(a,mul(sub(b,a),da/(da-db))));}return result;}
function localPatch(shape,m){const saved=cache.get(m);if(saved?.shape===shape)return saved.data;const tri=triangles[shape][m.triangle],c=curvedCenter(shape,m);if(!c||!tri.n)return [];const n=tri.n,u=unit(cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0])),v=cross(n,u),out=[],radius=m.radius;
 const dirs=Array.from({length:8},(_,i)=>add(mul(u,Math.cos(i*Math.PI/4)),mul(v,Math.sin(i*Math.PI/4))));
 for(const t of triangles[shape]){if(!t.n||dot(t.n,n)<.45)continue;if(t.v.some((_,axis)=>Math.min(...t.v.map(q=>q[axis]))>c[axis]+radius*2||Math.max(...t.v.map(q=>q[axis]))<c[axis]-radius*2))continue;
 let poly=t.v;for(const d of dirs){poly=clip(poly,d,c,radius);if(poly.length<3)break;}if(poly.length<3)continue;poly=clip(poly,n,c,radius*.75);poly=clip(poly,mul(n,-1),c,radius*.75);for(let j=1;j<poly.length-1;j++)for(const q of [poly[0],poly[j],poly[j+1]])out.push({p:q,n:t.n});}
 cache.set(m,{shape,data:out});return out;
}
const rgb=c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)/255);
export function creativeMesh(art,parts){
 const out=[],map=new Map(parts.map((p,i)=>[p.id,[p,i+1]]));
 if(art.layers?.surface!==false)for(const m of art.curved||[]){const entry=map.get(m.id);if(!entry)continue;const [p,id]=entry,color=rgb(m.color);for(const q of localPatch(p.shape,m)){const pos=p.matrix.map((r,i)=>dot(r,q.p.map((x,j)=>x*p.size[j]))+p.center[i]),normal=unit(p.matrix.map(r=>dot(r,q.n.map((x,j)=>x/p.size[j]))));if(!normal)continue;out.push(...add(pos,mul(normal,.0008)),...normal,...color,id);}}
 if(art.layers?.sketch!==false)for(const m of art.sketch||[]){const axis={XY:2,XZ:1,YZ:0}[m.plane],a=(axis+1)%3,b=(axis+2)%3,n=[0,0,0];n[axis]=1;const color=rgb(m.color),ring=j=>m.pos.map((x,i)=>x+(i===a?m.radius*Math.cos(j*Math.PI/5):i===b?m.radius*Math.sin(j*Math.PI/5):0));for(let i=0;i<10;i++)for(const q of [m.pos,ring(i),ring(i+1)])out.push(...q,...n,...color,0);}
 return new Float32Array(out);
}
export function eraseCurved(marks,hit,radius,shape){const c=curvedCenter(shape,hit);return marks.filter(m=>m.id!==hit.id||!c||Math.hypot(...sub(curvedCenter(shape,m)||[99,99,99],c))>m.radius+radius);}
export function eraseSketch(marks,hit,radius){return marks.filter(m=>m.plane!==hit.plane||Math.hypot(...sub(m.pos,hit.pos))>m.radius+radius);}
export function upgradeArt(art){return art.format==='psst-artist-v2'?art:{...art,format:'psst-artist-v2',curved:[],sketch:[],layers:{surface:true,sketch:true}};}
