// Authored by ChatGPT (Technical Director). Source: perspective-sketch-beta@c4182dc first-stroke/first-stroke-guided.mjs. Copied unchanged below this line.
// Proposed guided-only assessment; no UI, DOM or network dependencies.
export function assessGuided({viewport,guide,pointerType,points}) {
  const eps=1e-9, xy=p=>[p.x*viewport.widthCss,p.y*viewport.heightCss];
  const [a,b]=guide.map(xy), dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
  if(!Number.isFinite(L)||L<=eps) throw new Error("Invalid guide");
  const project=p=>{const [x,y]=xy(p);return [((x-a[0])*dx+(y-a[1])*dy)/L, (-(x-a[0])*dy+(y-a[1])*dx)/L]};
  const w=pointerType==="touch"?Math.max(.05*L,Math.min(14,.15*L)):.05*L;
  const raw=points.map(project), intervals=[];let total=0,mx=0,my=0,mxx=0,myy=0,mxy=0,distinct=false;
  for(let i=1;i<raw.length;i++){
    const [x,y]=raw[i-1],u=raw[i][0]-x,v=raw[i][1]-y;
    const len=Math.hypot(u,v);if(len<=eps)continue;distinct=true;
    let lo=0,hi=1;
    for(const [p,q] of [[-u,x],[u,L-x],[-v,y+w],[v,w-y]]){
      if(Math.abs(p)<eps){if(q<0){lo=1;hi=0;break;}}
      else if(p<0)lo=Math.max(lo,q/p);else hi=Math.min(hi,q/p);
    }
    if(hi-lo<=eps)continue;
    const X=x+u*lo,Y=y+v*lo,U=x+u*hi,V=y+v*hi,weight=len*(hi-lo);
    if(Math.abs(U-X)>eps) intervals.push([Math.min(X,U)/L,Math.max(X,U)/L]);
    total+=weight;mx+=weight*(X+U)/2;my+=weight*(Y+V)/2;
    mxx+=weight*(X*X+X*U+U*U)/3;myy+=weight*(Y*Y+Y*V+V*V)/3;
    mxy+=weight*(2*X*Y+X*V+U*Y+2*U*V)/6;
  }
  intervals.sort((a,b)=>a[0]-b[0]);const merged=[];
  for(const [l,h] of intervals){const last=merged[merged.length-1];if(last&&l<=last[1]+eps)last[1]=Math.max(last[1],h);else merged.push([l,h]);}
  const coverage=Math.min(1,merged.reduce((s,[l,h])=>s+h-l,0));
  if(!distinct||coverage+eps<.7)return {verdict:"hint",coverage,angleDeg:null,reason:distinct?"coverage":"short",coveredIntervals:merged};
  const xx=mxx/total-(mx/total)**2,yy=myy/total-(my/total)**2,xyc=mxy/total-mx*my/(total*total);
  const angleDeg=Math.abs(.5*Math.atan2(2*xyc,xx-yy)*180/Math.PI);
  return {verdict:"pass",coverage,angleDeg,reason:"none",coveredIntervals:merged};
}
