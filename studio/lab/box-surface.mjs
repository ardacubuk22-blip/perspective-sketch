// Isolated pilot: artist-confirmed cuboid; orthographic view, independent face materials and UV ink.
export const FACES=['front','back','right','left','top','bottom'];
const bases={front:[[0,0,1],[1,0,0],[0,1,0]],back:[[0,0,-1],[-1,0,0],[0,1,0]],right:[[1,0,0],[0,0,-1],[0,1,0]],left:[[-1,0,0],[0,0,1],[0,1,0]],top:[[0,1,0],[1,0,0],[0,0,-1]],bottom:[[0,-1,0],[1,0,0],[0,0,1]]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c),finite=Number.isFinite;
export function makeBox(width=1,height=1,depth=1){
 if(![width,height,depth].every(v=>finite(v)&&v>=.25&&v<=4))throw Error('Invalid confirmed proportions');
 return {version:1,dimensions:[width,height,depth],faces:Object.fromEntries(FACES.map(id=>[id,{color:'#ded9cd',ink:[]}]))};
}
export function makeView(){return {yaw:-.65,pitch:.48,locked:false};}
export function orbit(view,dx,dy){if(view.locked||![dx,dy].every(finite))return {...view};return {...view,yaw:((view.yaw+dx)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),pitch:clamp(view.pitch+dy,-1.56,1.56)};}
export function lockView(view,locked){return {...view,locked:!!locked};}
function rotate([x,y,z],view){const c=Math.cos(view.yaw),s=Math.sin(view.yaw),a=Math.cos(view.pitch),b=Math.sin(view.pitch),X=x*c+z*s,Z=-x*s+z*c;return [X,y*a-Z*b,y*b+Z*a];}
export function facePoint(box,id,u,v){if(!FACES.includes(id)||![u,v].every(finite))return null;const [n,A,B]=bases[id];return n.map((k,i)=>box.dimensions[i]*(k*.5+A[i]*(u-.5)+B[i]*(v-.5)));}
export function project(box,view,size=320){const scale=size*.68/Math.hypot(...box.dimensions);const map=p=>{const [x,y,z]=rotate(p,view);return [size/2+x*scale,size/2-y*scale,z]};return FACES.filter(id=>rotate(bases[id][0],view)[2]>1e-7).map(id=>({id,points:[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>map(facePoint(box,id,u,v)))}));}
export function faceUV(face,x,y){if(!face||![x,y].every(finite))return null;const [a,b,,d]=face.points,ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1],det=ux*vy-uy*vx;if(Math.abs(det)<1e-8)return null;const X=x-a[0],Y=y-a[1],u=(X*vy-Y*vx)/det,v=(ux*Y-uy*X)/det;return u>=-1e-8&&u<=1+1e-8&&v>=-1e-8&&v<=1+1e-8?[clamp(u,0,1),clamp(v,0,1)]:null;}
export function hitFace(faces,x,y){for(const face of faces){const uv=faceUV(face,x,y);if(uv)return {id:face.id,uv};}return null;}
export function paintFace(box,id,color){if(!FACES.includes(id)||!hex(color))return false;box.faces[id].color=color.toLowerCase();return true;}
export function addInk(box,id,points,color){if(!FACES.includes(id)||!hex(color)||!Array.isArray(points)||points.length<2||points.length>1024||!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>finite(v)&&v>=0&&v<=1)))return false;const all=Object.values(box.faces).flatMap(f=>f.ink);if(all.length>=256||all.reduce((n,s)=>n+s.points.length,0)+points.length>16000)return false;box.faces[id].ink.push({color:color.toLowerCase(),points:points.map(p=>p.slice())});return true;}
export function uvToScreen(face,[u,v]){const [a,b,,d]=face.points;return [a[0]+u*(b[0]-a[0])+v*(d[0]-a[0]),a[1]+u*(b[1]-a[1])+v*(d[1]-a[1])];}
