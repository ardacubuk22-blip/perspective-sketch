// Parametric volume brush, not mesh sculpting. Only selected part radii change.
import {editPart} from './dog-blockout.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function brushPressure(type,p){return type==='pen'&&Number.isFinite(p)?clamp(p,0,1):1;}
export function brushAmount(distance,pressure,strength,sign){
 if(![distance,pressure,strength].every(Number.isFinite)||distance<0||![-1,1].includes(sign))throw Error('Invalid brush input');
 return sign*clamp(distance,0,200)*clamp(pressure,0,1)*clamp(strength,.1,2)/180;
}
export function brushVolume(model,id,amount,mirror=false){
 if(!Number.isFinite(amount))throw Error('Invalid brush amount');
 const p=model.parts.find(p=>p.id===id);if(!p)throw Error('Unknown part');
 // Log-space scaling preserves proportions until one axis reaches a safety bound.
 const factor=Math.exp(clamp(amount,-3,3));
 return editPart(model,id,{size:p.size.map(x=>clamp(x*factor,.04,4))},{mirror});
}
