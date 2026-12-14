const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const endpointT=(w,axis,depth)=>w*axis/(depth+w*axis);
export const dimensionFromT=(t,axis,depth)=>depth*t/(axis*(1-t));
export function judgeHorizon(pts,w,y,tol){
 if(pts.length<2||w<=0)return null;const a=pts[0],b=pts.at(-1),span=Math.abs(b.x-a.x);if(span<w*.46||Math.abs(b.y-a.y)>tol*1.2)return null;
 let dev=0,len=0,back=0,sgn=Math.sign(b.x-a.x);for(let i=0;i<pts.length;i++){dev+=Math.abs(pts[i].y-y);if(i){len+=dist(pts[i],pts[i-1]);back+=Math.max(0,-sgn*(pts[i].x-pts[i-1].x))}}
 const mean=dev/pts.length;if(mean>tol||Math.abs(a.y-y)>tol*1.6||Math.abs(b.y-y)>tol*1.6||len>span*1.35||back>span*.12)return null;return{grade:clamp(1-mean/(tol*1.6)-back/span,0,1)}
}
export function judgeLine(pts,a,b,{tol=20,startTol=25,minT=0,maxT=1,variable=false}={}){
 const len=dist(a,b);if(pts.length<2||len<8)return null;
 if(!variable&&dist(pts[0],b)<dist(pts[0],a))pts=pts.slice().reverse();
 if(dist(pts[0],a)>startTol)return null;
 const dx=b.x-a.x,dy=b.y-a.y;let sum=0,travel=0,last=0,back=0,peak=0;
 for(let i=0;i<pts.length;i++){const p=pts[i],t=((p.x-a.x)*dx+(p.y-a.y)*dy)/(len*len),dev=Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)/len;sum+=dev;peak=Math.max(peak,t);if(i){travel+=dist(p,pts[i-1]);back+=Math.max(0,last-t)}last=t}
 const p=pts.at(-1),endDev=Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)/len,mean=sum/pts.length;
 if(variable){if(last<Math.max(.10,minT-.075)||last>maxT+.10||endDev>tol*1.2)return null}
 else if(dist(p,b)>Math.min(tol*1.35,len*.40+5)||last<.65||last>1.35)return null;
 if(mean>tol*.85||back>.20||travel>len*Math.max(.2,peak)*1.75+startTol)return null;
 return{t:last,grade:clamp(1-mean/tol*.5-endDev/tol*.25-back*.4,0,1)}
}
function segDist(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/l,0,1);return dist(p,{x:a.x+t*dx,y:a.y+t*dy})}
export function judgeLoop(pts,poly,tol=15){
 if(pts.length<5||poly.length!==4)return null;
 const a=pts[0],b=pts.at(-1);if(dist(a,b)>tol*1.5||Math.min(...poly.map(q=>dist(a,q)))>tol*1.5)return null;
 let length=0,sum=0,perimeter=0;const coverage=[];
 for(let j=0;j<4;j++){const p=poly[j],q=poly[(j+1)%4];perimeter+=dist(p,q);for(const t of [.2,.5,.8]){const target={x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};let d=Infinity;for(let i=1;i<pts.length;i++)d=Math.min(d,segDist(target,pts[i-1],pts[i]));coverage.push(d)}}
 for(let i=0;i<pts.length;i++){sum+=Math.min(...poly.map((p,j)=>segDist(pts[i],p,poly[(j+1)%4])));if(i)length+=dist(pts[i],pts[i-1])}
 const mean=sum/pts.length,covered=coverage.filter(d=>d<=tol).length/coverage.length;if(covered<.92||mean>tol*.85||length<perimeter*.65||length>perimeter*1.55)return null;
 return{grade:clamp(1-mean/tol*.55-(1-covered)*.4,0,1)}
}
