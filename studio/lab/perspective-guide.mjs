// Educational world-axis and selected-object construction guides. No scene or camera mutation.
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=p=>{const n=Math.hypot(...p);return n>1e-12?p.map(x=>x/n):null;};
export function vanishingPoint(direction,fr){
 if(!fr?.fit?.perspective||fr.width<=0||fr.height<=0)return null;
 const [x,y,z]=fr.basis.map(a=>dot(a,direction)),w=-z*fr.fit.perspective[0];
 return unit([fr.width*(w+x*fr.fit.x)/2,fr.height*(w-y*fr.fit.y)/2,w]);
}
export function screenPoint(point,fr){
 const d=point.map((x,i)=>x-fr.center[i]),[x,y,z]=fr.basis.map(a=>dot(a,d));
 const w=1-z*fr.fit.perspective[0];
 if(w<=1e-8)return null;
 return [fr.width*(w+x*fr.fit.x)/2,fr.height*(w-y*fr.fit.y)/2,w];
}
export function clipLine(line,w,h){
 if(!line||!line.every(Number.isFinite)||w<=0||h<=0)return null;
 const [a,b,c]=line,n=Math.hypot(a,b);if(n<1e-12)return null;
 const A=a/n,B=b/n,C=c/n,pts=[];
 const push=(x,y)=>{if(Number.isFinite(x)&&Number.isFinite(y)&&x>=-1e-7&&x<=w+1e-7&&y>=-1e-7&&y<=h+1e-7&&!pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<1e-6))pts.push([Math.max(0,Math.min(w,x)),Math.max(0,Math.min(h,y))]);};
 if(Math.abs(B)>1e-12){push(0,-C/B);push(w,-(A*w+C)/B);}
 if(Math.abs(A)>1e-12){push(-C/A,0);push(-(B*h+C)/A,h);}
 return pts.length>=2?pts.slice(0,2):null;
}
export function buildGuides(fr,part=null){
 if(!fr?.fit?.perspective||fr.width<=0||fr.height<=0)return null;
 const world=[[1,0,0],[0,1,0],[0,0,1]],wp=world.map(v=>vanishingPoint(v,fr));
 const horizon=clipLine(cross(wp[0],wp[2]),fr.width,fr.height);
 const axes=part?world.map((_,i)=>part.matrix.map(row=>row[i])):world;
 const points=axes.map((v,i)=>{
  const p=vanishingPoint(v,fr),parallel=Math.abs(p[2])<1e-9;
  const xy=parallel?null:[p[0]/p[2],p[1]/p[2]];
  const visible=!!xy&&xy[0]>=8&&xy[0]<=fr.width-8&&xy[1]>=8&&xy[1]<=fr.height-8;
  const lines=[];
  if(part?.shape==='box'){
   const j=(i+1)%3,k=(i+2)%3;
   for(const sign of [-1,1]){
    const anchor=part.center.map((x,n)=>x+sign*axes[j][n]*part.size[j]+sign*axes[k][n]*part.size[k]-axes[i][n]*part.size[i]);
    const q=screenPoint(anchor,fr),l=q&&clipLine(cross(q,p),fr.width,fr.height);
    if(l)lines.push(l);
   }
  }else{
   // A reference line through the selected center, not a claimed curved surface edge.
   const q=screenPoint(part?.center||fr.center,fr),l=q&&clipLine(cross(q,p),fr.width,fr.height);
   if(l)lines.push(l);
  }
  return {axis:'XYZ'[i],parallel,xy,visible,lines};
 });
 return {horizon,points,local:!!part};
}
