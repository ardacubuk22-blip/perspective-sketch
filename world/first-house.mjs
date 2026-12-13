import {TARGETS} from './engine.mjs';
import {COLORS,unlocked,validStroke} from './builder.mjs';

// Copy only the learner's accepted lines, never the displayed lesson guide.
// An affine fit preserves alignment and leaves room above the house for a roof.
export function houseLessonInk(lines){
 if(!Array.isArray(lines)||lines.length!==TARGETS.house.length)return null;
 const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=640&&p[1]>=0&&p[1]<=380;
 if(!lines.every(l=>Array.isArray(l)&&l.length>=4&&l.length<=256&&l.every(valid)))return null;
 let left=640,right=0,top=380,bottom=0;
 for(const line of lines)for(const [x,y] of line){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 if(right-left<20||bottom-top<20)return null;
 const k=Math.min(438/(right-left),327/(bottom-top)), cx=(left+right)/2;
 const out=lines.map(line=>{
  const n=Math.min(128,line.length);
  const points=Array.from({length:n},(_,i)=>{
   const [x,y]=line[Math.round(i*(line.length-1)/(n-1))];
   return [+(320+(x-cx)*k).toFixed(3),+(480+(y-bottom)*k).toFixed(3)];
  });
  return {points,width:3,color:COLORS[0]};
 });
 return out.every(validStroke)?out:null;
}
export function firstVacantHousePlot(city){
 for(let d=0;d<3;d++)if(unlocked(city,d))
  for(let i=d*6;i<d*6+6;i++)if(!Object.hasOwn(city.plots,i))return i;
 return null;
}
