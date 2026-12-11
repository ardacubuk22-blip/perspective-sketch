import {editPart,worldParts} from './dog-blockout.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function partAxes(model,id,mode){
 const parts=worldParts(model),p=parts.find(p=>p.id===id);if(!p)throw Error('Unknown part');
 const parent=parts.find(q=>q.id===p.parent),identity=[[1,0,0],[0,1,0],[0,0,1]];
 const matrix=mode==='offset'?(parent?.matrix||identity):p.matrix;
 return {center:p.center,axes:[0,1,2].map(j=>matrix.map(row=>row[j]))};
}
export function dragPart(model,id,mode,axis,amount,mirror=false){
 if(!['size','offset','rotation'].includes(mode)||!Number.isInteger(axis)||axis<0||axis>2||!Number.isFinite(amount))throw Error('Invalid manipulation');
 const p=model.parts.find(p=>p.id===id);if(!p)throw Error('Unknown part');
 const value=[...p[mode]],limits=mode==='size'?[.04,4]:mode==='offset'?[-4,4]:[-Math.PI,Math.PI];
 value[axis]=clamp(value[axis]+amount,...limits);
 return editPart(model,id,{[mode]:value},{mirror});
}
export function screenDelta(dx,dy,axis,mode){
 if(![dx,dy,...axis].every(Number.isFinite))return 0;
 const length=Math.hypot(...axis);if(length<8)return 0;
 const along=(dx*axis[0]+dy*axis[1])/length;
 // Move and scale in model units; rotation in radians per 100 CSS pixels.
 return mode==='rotation'?along/100:along/length;
}
