// Screen-space input processing, independent of WebGL and input event frequency.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function samplesBetween(a,b,step=.8,cap=160){
 const n=Math.min(cap,Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/step)));
 return Array.from({length:n},(_,i)=>{const t=(i+1)/n;return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,p:a.p+(b.p-a.p)*t}})
}
export function smoothPoint(previous,next,strength,force=false){
 if(!previous||force)return {...next};
 const distance=Math.hypot(next.x-previous.x,next.y-previous.y);
 const s=clamp(strength,0,.95),gain=clamp(1-s*.90+distance*.045,.17,1);
 return{x:previous.x+(next.x-previous.x)*gain,y:previous.y+(next.y-previous.y)*gain,p:previous.p+(next.p-previous.p)*gain}
}

export const MAX_INK_POINTS=3600;
export function nextInkCapacity(current,required){return Math.min(MAX_INK_POINTS,Math.max(required,Math.max(128,current)*2))}
