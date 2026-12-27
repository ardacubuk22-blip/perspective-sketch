// Device input helpers. All dimensions are document units; never modify saved artwork.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function screenPageSize(w,h){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<80||h<80)return {width:1200,height:1600};
 const ratio=clamp(h/w,.42,3.2),width=ratio>=1?1200:Math.round(1200/ratio);
 return {width,height:Math.round(width*ratio)};
}
export function penPressure(event,last=.5,kind=event?.pointerType){
 const fallback=Number.isFinite(last)?clamp(last,0,1):.5;
 if(kind!=='pen')return .5;
 if(event?.type==='pointerup'||event?.type==='pointercancel')return fallback;
 return Number.isFinite(event?.pressure)?clamp(event.pressure,0,1):fallback;
}
export function pressureSensitivity(value,sense=50){
 const p=clamp(Number.isFinite(value)?value:.5,0,1),s=clamp(Number.isFinite(sense)?sense:50,0,100);
 return s<=50?.5+(p-.5)*s/50:Math.pow(p,1/(1+(s-50)/50));
}
export function samplesFor(event){
 let list=[];try{list=event.getCoalescedEvents?.()||[]}catch{}
 if(!list.length)return [event];
 const last=list.at(-1);
 return last.clientX===event.clientX&&last.clientY===event.clientY&&last.pressure===event.pressure?list:[...list,event];
}
export const sampleThreshold=(kind,zoom)=>(kind==='pen'?.45:1.25)/Math.max(1e-6,zoom);
