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

// Each preset is one planar silhouette per cell. Baluster is not a complete 3D railing.
const presets=Object.freeze({
 window:[[0,0],[1,0],[1,1],[0,1]],
 door:[[.08,1],[.08,.24],[.13,.12],[.27,.035],[.5,0],[.73,.035],[.87,.12],[.92,.24],[.92,1]],
 column:[[.12,0],[.88,0],[.72,.14],[.66,.84],[.96,1],[.04,1],[.34,.84],[.28,.14]],
 tile:[[0,0],[1,0],[1,1],[0,1]],
 baluster:[[.14,0],[.86,0],[.74,.16],[.61,.28],[.72,.45],[.68,.66],[.59,.8],[.87,1],[.13,1],[.41,.8],[.32,.66],[.28,.45],[.39,.28],[.26,.16]]
});
export const REPEAT_PRESETS=Object.freeze(Object.keys(presets));
export function facadeRepeat(q,columns,rows,inset=.18,preset='window',custom=null){
 if(!REPEAT_PRESETS.includes(preset)&&preset!=='custom')return null;
 if(preset==='custom'&&(!Array.isArray(custom)||custom.length<3||custom.length>64||!custom.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1))))return null;
 if(preset==='window')return facadeWindows(q,columns,rows,inset);
 if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1||columns>16||rows>16||columns*rows>256||!Number.isFinite(inset)||inset<.05||inset>.45)return null;
 const map=facadeMap(q);if(!map)return null;
 const shape=preset==='custom'?custom:presets[preset],span=1-2*inset,out=[];
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  out.push(shape.map(([x,y])=>map((i+inset+x*span)/columns,(j+inset+y*span)/rows)));
 }
 return out;
}

// Capture the latest artist-created filled polygon, normalized to its bounding box.
export function normalizeMotif(points){
 if(!Array.isArray(points)||points.length<3||points.length>64||!points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 if(w<=EPS||h<=EPS)return null;
 return points.map(p=>[(p.x-x)/w,(p.y-y)/h]);
}
