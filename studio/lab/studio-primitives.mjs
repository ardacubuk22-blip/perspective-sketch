const norm=v=>{const l=Math.hypot(...v);return l>1e-12?v.map(x=>x/l):[0,1,0]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function primitive(shape){
 const out=[];
 const tri=(a,b,c)=>{const n=norm(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])out.push({v,n});};
 if(shape==='box'){
  for(const axis of [0,1,2])for(const sign of [-1,1]){
   const a=(axis+1)%3,b=(axis+2)%3,points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{const p=[0,0,0];p[axis]=sign;p[a]=x;p[b]=y;return p;});
   if(sign<0)points.reverse();tri(points[0],points[1],points[2]);tri(points[0],points[2],points[3]);
  }
 }else if(shape==='ellipsoid'){
  const point=(i,j)=>{const t=i*Math.PI/12,p=j*Math.PI/12;return [Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p)];};
  for(let i=0;i<12;i++)for(let j=0;j<24;j++){const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
   // Normals from unit sphere, not degenerate pole triangles.
   for(const v of [a,b,c,a,c,d])out.push({v,n:v});
  }
 }else if(shape==='cylinder'||shape==='cone'){
  const ring=(j,y,r=1)=>[r*Math.cos(j*Math.PI/12),y,r*Math.sin(j*Math.PI/12)];
  for(let j=0;j<24;j++){
   const a=ring(j,-1),b=ring(j+1,-1),c=ring(j+1,1,shape==='cone'?0:1),d=ring(j,1,shape==='cone'?0:1);
   tri(a,c,b);if(shape==='cylinder'){tri(a,d,c);tri([0,1,0],c,d);}tri([0,-1,0],a,b);
  }
 }else throw Error('Unknown primitive');
 return out;
}
