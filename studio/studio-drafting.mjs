import {facadeMap} from './studio-perspective-repeat.mjs?v=productivity-1';

// Map the unit square to a face. Equal steps are taken before projection.
export function faceEdges(corners,kind,n=5){
  const map=facadeMap(corners);
  if(!map||!Number.isInteger(n)||n<2||n>16)return null;
  if(kind==='oval'){
    const ring=Array.from({length:96},(_,i)=>{
      const a=i*Math.PI/48;
      return map(.5+.5*Math.cos(a),.5+.5*Math.sin(a));
    });
    return [[...ring,ring[0]]];
  }
  if(kind==='cross')return [[map(0,0),map(1,1)],[map(1,0),map(0,1)]];
  if(kind!=='mesh')return null;
  const edges=[];
  for(let i=0;i<=n;i++){
    edges.push([map(i/n,0),map(i/n,1)],[map(0,i/n),map(1,i/n)]);
  }
  return edges;
}

// Orthogonal pointer projection, clipped parametrically to preserve convergence.
export function directedEdge(a,p,target,width,height){
  const dx=target.x-a.x,dy=target.y-a.y,len=dx*dx+dy*dy;
  if(len<1e-8)return [];
  let t=((p.x-a.x)*dx+(p.y-a.y)*dy)/len;
  for(const [v,d,max] of [[a.x,dx,width],[a.y,dy,height]]){
    if(!d)continue;
    const limit=((d*t>0?max:0)-v)/d;
    if(Math.abs(limit)<Math.abs(t))t=limit;
  }
  const b={x:Math.max(0,Math.min(width,a.x+t*dx)),y:Math.max(0,Math.min(height,a.y+t*dy))};
  return Math.hypot(b.x-a.x,b.y-a.y)<.5?[]:[[a,b]];
}
