// Transfer only completed lesson ink. No template strokes and no chapter mutation.
import {completed,TARGETS,validate} from './engine.mjs';
import {validStroke,unlocked} from './builder.mjs?v=city-object-1';
export const LESSON_CITY_NAMES=Object.freeze({road:'My first road',house:'My first house'});
export function lessonInk(chapter,id){
 if(!Object.hasOwn(LESSON_CITY_NAMES,id))return null;
 const s=validate(chapter);
 if(!completed(s,id)||s[id].length!==TARGETS[id].length)return null;
 const ink=s[id].map(line=>{
  // The chapter uses 640 x 380; the city uses 640 x 640.
  // Keep the actual geometry, centered vertically. Downsample only when over the city stroke limit.
  const points=Array.from({length:Math.min(128,line.length)},(_,i)=>{
   const q=line[Math.round(i*(line.length-1)/(Math.min(128,line.length)-1))];
   return [q[0],q[1]+130];
  });
  return {color:'#263d40',width:3,points};
 });
 return ink.every(validStroke)?ink:null;
}
export function lessonPlot(city,preferred=0){
 const districts=[preferred,0,1,2].filter((d,i,a)=>a.indexOf(d)===i&&unlocked(city,d));
 for(const d of districts)for(let id=d*6;id<d*6+6;id++)if(!Object.hasOwn(city.plots,id))return id;
 return null;
}
