const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function camera({position=[-12,.25,-14],yaw=40,pitch=27,fov=70,width=800,height=700,near=.1}={}){
 if(!Array.isArray(position)||position.length!==3||![...position,yaw,pitch,fov,width,height,near].every(Number.isFinite)||width<=0||height<=0||near<=0||fov<=0||fov>=179||Math.abs(pitch)>=90)throw new RangeError('Invalid camera');
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180;
 return {position:[...position],right:[Math.cos(a),0,-Math.sin(a)],up:[-Math.sin(a)*Math.sin(b),Math.cos(b),-Math.cos(a)*Math.sin(b)],forward:[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)],width,height,near,f:height/(2*Math.tan(fov*Math.PI/360))};
}
const vector=(c,v)=>[dot(v,c.right),dot(v,c.up),dot(v,c.forward)];
export const toCamera=(c,p)=>vector(c,sub(p,c.position));
export const screen=(c,p)=>[c.width/2+c.f*p[0]/p[2],c.height/2-c.f*p[1]/p[2]];
export function clipNear(poly,near){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ai=a[2]>=near,bi=b[2]>=near;if(ai)out.push(a);if(ai!==bi){const t=(near-a[2])/(b[2]-a[2]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),near])}}return out}
export function projectPolygon(c,poly){const p=clipNear(poly.map(v=>toCamera(c,v)),c.near);return p.length>=3?p.map(v=>screen(c,v)):[]}
export function vanishing(c,d){const v=vector(c,d);return Math.abs(v[2])<1e-10?null:screen(c,v)}
export const horizon=c=>c.height/2+c.f*c.forward[1]/c.up[1];
export function boxFaces(b){const {x,z,w,d,h}=b,X=x+w,Z=z+d;return [
 {normal:[0,0,-1],points:[[x,0,z],[X,0,z],[X,h,z],[x,h,z]],tone:0},
 {normal:[0,0,1],points:[[X,0,Z],[x,0,Z],[x,h,Z],[X,h,Z]],tone:0},
 {normal:[-1,0,0],points:[[x,0,Z],[x,0,z],[x,h,z],[x,h,Z]],tone:1},
 {normal:[1,0,0],points:[[X,0,z],[X,0,Z],[X,h,Z],[X,h,z]],tone:1},
 {normal:[0,1,0],points:[[x,h,z],[X,h,z],[X,h,Z],[x,h,Z]],tone:2}
 ]}
export function visibleFaces(c,buildings){return buildings.flatMap(b=>boxFaces(b).filter(f=>dot(f.normal,sub(c.position,f.points[0]))>0).map(f=>({id:b.id,tone:f.tone,points:projectPolygon(c,f.points),depth:f.points.reduce((s,p)=>s+toCamera(c,p)[2],0)/4}))).filter(f=>f.points.length>=3).sort((a,b)=>b.depth-a.depth)}
export const BLOCK=Object.freeze([{id:"west",name:"West House",x:-10,z:1,w:6,d:7,h:9,colors:["#bf9984","#a77b69","#e1c4ab"]},{id:"tower",name:"Artist Tower",x:0,z:0,w:7,d:7,h:19,colors:["#a2c4d5","#719cad","#c9dce1"]},{id:"east",name:"East Studio",x:10,z:5,w:6,d:7,h:12,colors:["#aeb9a1","#899b81","#d3d8c3"]}].map(b=>Object.freeze({...b,colors:Object.freeze(b.colors)})));
