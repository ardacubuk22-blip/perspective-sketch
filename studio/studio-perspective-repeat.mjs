// Map a regular rectangular grid into a convex four-corner facade using a homography.
// Corners must be in perimeter order, starting at the top-left of the chosen face.
const EPS=1e-9;
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
export function facadeMap(q){
 if(!Array.isArray(q)||q.length!==4||!q.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 const signs=q.map((p,i)=>cross(p,q[(i+1)%4],q[(i+2)%4]));
 if(!signs.every(v=>v>EPS)&&!signs.every(v=>v< -EPS))return null;
 const [a,b,c,d]=q;
 const dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x;
 const dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;
 const det=dx1*dy2-dx2*dy1;if(Math.abs(det)<EPS)return null;
 const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
 if([1,1+g,1+h,1+g+h].some(v=>!Number.isFinite(v)||v<=EPS))return null;
 const ax=b.x-a.x+g*b.x,bx=d.x-a.x+h*d.x,ay=b.y-a.y+g*b.y,by=d.y-a.y+h*d.y;
 return (u,v)=>{const w=1+g*u+h*v;return {x:(a.x+ax*u+bx*v)/w,y:(a.y+ay*u+by*v)/w};};
}
export function facadeWindows(q,columns,rows,inset=.18){
 if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1||columns>16||rows>16||columns*rows>256||!Number.isFinite(inset)||inset<.05||inset>.45)return null;
 const map=facadeMap(q);if(!map)return null;
 const out=[];
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  const u=(i+inset)/columns,v=(j+inset)/rows,U=(i+1-inset)/columns,V=(j+1-inset)/rows;
  out.push([map(u,v),map(U,v),map(U,V),map(u,V)]);
 }
 return out;
}
