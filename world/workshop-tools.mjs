export const DESIGN_TOOLS=Object.freeze([
 ['free','Freehand'],['line','Straight line'],['rect','Rectangle'],['oval','Ellipse'],['erase','Stroke eraser']
]);
const clamp=n=>Math.max(0,Math.min(640,n));
export function toolPoints(tool,points){
 if(tool==='free')return points;
 if(tool==='erase'||points.length<2)return [];
 const [x,y]=points[0],[a,b]=points.at(-1);
 if(tool==='line')return [[x,y],[a,b]];
 if(Math.abs(x-a)<4||Math.abs(y-b)<4)return [];
 if(tool==='rect')return [[x,y],[a,y],[a,b],[x,b],[x,y]];
 if(tool==='oval'){
   const rx=(a-x)*.5,ry=(b-y)*.5;
   return Array.from({length:33},(_,i)=>[clamp(x+rx+rx*Math.cos(i*Math.PI/16)),clamp(y+ry+ry*Math.sin(i*Math.PI/16))]);
 }
 return [];
}
function distance(p,a,b){
 const x=b[0]-a[0],y=b[1]-a[1],len=x*x+y*y||1;
 const u=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/len));
 return Math.hypot(p[0]-a[0]-u*x,p[1]-a[1]-u*y);
}
export function eraseStroke(ink,points){
 let best=-1,closest=Infinity;
 for(let i=ink.length-1;i>=0;i--){
   const a=ink[i],threshold=10+a.width*.5;
   for(let j=1;j<a.points.length;j++)for(const p of points){
     const d=distance(p,a.points[j-1],a.points[j]);if(d<=threshold&&d<closest){closest=d;best=i;}
   }
 }
 return best<0?ink:ink.filter((_,i)=>i!==best);
}
export const newHistory=()=>({undo:[],redo:[]});
export function editHistory(h,before,after){
 if(after===before)return;
 if(h.undo.length===40)h.undo.shift();
 h.undo.push(before);h.redo.length=0;
}
export function stepHistory(h,dir,now){
 const back=dir==='undo',before=h[dir].pop();
 if(!before)return now;
 h[back?'redo':'undo'].push(now);return before;
}
