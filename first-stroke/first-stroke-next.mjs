// Integrated from ChatGPT (Technical Director): perspective-sketch-beta@a3fa6a3 first-stroke/first-stroke-next.mjs. Copied unchanged below this line.
// Proposed S8 handoff resolver. Pure, read-only, no navigation or storage mutation.
export function resolveFirstStrokeNext({choice,mode,lessons=[],library=[]}={}){
 const plans={rooms:{id:"room",source:"lessons",label:"Your first room"},streets:{id:"street",source:"library",label:"City street"},vehicles:{id:"box2",source:"lessons",label:"Build a box in two-point perspective",note:"Vehicle foundation, not a vehicle-specific lesson"}};
 if(typeof choice!=="string"||!Object.hasOwn(plans,choice))return {status:"ignore"};
 if(mode!=="adult")return {status:mode==="kid"?"ignore":"defer"};
 const plan=plans[choice],list=plan.source==="library"?library:lessons;
 const index=Array.isArray(list)?list.findIndex(l=>l&&l.id===plan.id&&!l.pro):-1;
 if(index<0)return {status:"fallback",choice};
 return {status:"ready",choice,id:plan.id,lib:plan.source==="library",index,label:plan.label,...(plan.note?{note:plan.note}:{})};
}
