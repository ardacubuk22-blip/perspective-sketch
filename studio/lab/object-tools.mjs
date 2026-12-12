import {emptyScene,addObject,editObject,sceneParts} from './object-scene.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function objectAxes(scene,id,mode){
 const p=sceneParts(scene).find(x=>x.id===id);if(!p)throw Error('Unknown object');
 const m=mode==='center'?[[1,0,0],[0,1,0],[0,0,1]]:p.matrix;
 return {center:p.center,axes:[0,1,2].map(i=>m.map(r=>r[i]))};
}
export function dragObject(scene,id,mode,axis,delta){
 if(!['center','size','rotation'].includes(mode)||!Number.isInteger(axis)||axis<0||axis>2||!Number.isFinite(delta))throw Error('Invalid edit');
 const p=scene.objects.find(p=>p.id===id);if(!p)throw Error('Unknown object');
 const v=[...p[mode]],bounds=mode==='size'?[.04,4]:mode==='center'?[-20,20]:[-Math.PI,Math.PI];
 v[axis]=clamp(v[axis]+delta,...bounds);return editObject(scene,id,{[mode]:v});
}
const presets={
 house:[['box','Foundation',[0,.1,0],[1.35,.1,1.1],'#a5b5b0'],['box','Walls',[0,.8,0],[1.05,.6,.85],'#e6d7be'],['box','Flat roof',[0,1.5,0],[1.18,.1,.98],'#607c70'],['box','Door',[0,.53,.87],[.22,.43,.04],'#805c42'],['box','Window L',[-.65,.96,.87],[.22,.24,.04],'#83aab5'],['box','Window R',[.65,.96,.87],[.22,.24,.04],'#83aab5']],
 chair:[['box','Seat',[0,.88,0],[.65,.09,.58],'#b69267'],['box','Back',[0,1.44,-.49],[.65,.5,.08],'#b69267'],...[-1,1].flatMap(x=>[-1,1].map(z=>['box','Leg '+x+' '+z,[x*.51,.395,z*.44],[.075,.395,.075],'#50675d']))],
 still:[['box','Plinth',[0,.08,0],[1.5,.08,.85],'#c9c2af'],['ellipsoid','Sphere',[-.85,.66,0],[.5,.5,.5],'#c59062'],['cylinder','Cylinder',[.2,.76,0],[.42,.6,.42],'#769e92'],['cone','Cone',[1,.66,0],[.42,.5,.42],'#b2a2bf']]
};
export function makePreset(key){
 if(key==='empty')return emptyScene();if(!Object.hasOwn(presets,key))throw Error('Unknown preset');
 let scene=emptyScene();for(const [shape,name,center,size,color] of presets[key]){scene=addObject(scene,shape);scene=editObject(scene,scene.objects.at(-1).id,{name,center,size,color});}return scene;
}

// Invert the projected movement of a world axis at the selected point.
// The camera frame is frozen during a gesture; avoid the eye plane and vanishing singularity.
export function perspectiveAxisDelta(center,axis,fr,dx,dy){
 if(!fr?.fit?.perspective||![dx,dy,...center,...axis].every(Number.isFinite))return 0;
 const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),q=center.map((v,i)=>v-fr.center[i]),[x,y,z]=fr.basis.map(a=>dot(a,q)),[ax,ay,az]=fr.basis.map(a=>dot(a,axis));
 const inv=fr.fit.perspective[0],w=1-z*inv,dw=-az*inv;
 if(w<.001)return 0;
 const sx=fr.width*.5*fr.fit.x,sy=-fr.height*.5*fr.fit.y;
 const derivative=[sx*(ax*w-x*dw)/(w*w),sy*(ay*w-y*dw)/(w*w)];
 const length=Math.hypot(...derivative);if(length<1e-4)return 0;
 const along=(dx*derivative[0]+dy*derivative[1])/length;
 // Bound movement to the portion of the axis with positive depth and within document scale.
 const lo=dw>0?Math.max(-40,-.9*w/dw):-40,hi=dw<0?Math.min(40,-.9*w/dw):40;
 const project=t=>length*t*w/(w+t*dw);
 const distance=clamp(along,project(lo),project(hi)),den=length*w-distance*dw;
 return den>1e-10?clamp(distance*w/den,lo,hi):0;
}
