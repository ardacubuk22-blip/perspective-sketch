// Bounded artwork document. The original scene format and storage are unchanged.
import {validateScene,sceneParts} from './object-scene.mjs';
import {CURVED,PLANES,NEW_LIMIT,triangleCount,curvedCenter,creativeMesh} from './creative-freedom.mjs';
export const MATERIALS=Object.freeze(['clay','wood','stone','metal','paper']);
export const LIGHTS=Object.freeze(['studio','warm','dramatic']);
export const MARK_LIMIT=2048;
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function makeArt(scene){return validateArt({format:'psst-artist-v1',scene,materials:{},light:'studio',marks:[]});}
export function validateArt(d){
 if(!['psst-artist-v1','psst-artist-v2'].includes(d?.format)||!LIGHTS.includes(d.light)||!d.materials||Array.isArray(d.materials)||typeof d.materials!=='object'||!Array.isArray(d.marks)||d.marks.length>MARK_LIMIT)throw Error('Invalid artwork');
 const scene=validateScene(d.scene),parts=new Map(scene.objects.map(p=>[p.id,p])),materials={};
 for(const [id,mat] of Object.entries(d.materials)){if(!parts.has(id)||!MATERIALS.includes(mat))throw Error('Invalid material');materials[id]=mat;}
 const marks=d.marks.map(m=>{if(!m||parts.get(m.id)?.shape!=='box'||!Number.isInteger(m.axis)||m.axis<0||m.axis>2||![-1,1].includes(m.sign)||!Array.isArray(m.uv)||m.uv.length!==2||!m.uv.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)||!Number.isFinite(m.radius)||m.radius<.01||m.radius>.3||!hex(m.color))throw Error('Invalid brush mark');return {id:m.id,axis:m.axis,sign:m.sign,uv:[...m.uv],radius:m.radius,color:m.color.toLowerCase()};});
 const basic={format:d.format,scene,materials,light:d.light,marks};
 if(d.format==='psst-artist-v1')return basic;
 if(!Array.isArray(d.curved)||!Array.isArray(d.sketch)||d.curved.length+d.sketch.length>NEW_LIMIT||typeof d.layers?.surface!=='boolean'||typeof d.layers?.sketch!=='boolean')throw Error('Invalid creative layers');
 const brush=m=>m&&Number.isFinite(m.radius)&&m.radius>=.01&&m.radius<=.3&&hex(m.color);
 const curved=d.curved.map(m=>{const shape=parts.get(m?.id)?.shape;if(!brush(m)||!CURVED.includes(shape)||!Number.isInteger(m.triangle)||m.triangle<0||m.triangle>=triangleCount(shape)||!Array.isArray(m.bary)||m.bary.length!==2||!m.bary.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||m.bary[0]+m.bary[1]>1.00000001||!curvedCenter(shape,m))throw Error('Invalid curved mark');return {id:m.id,triangle:m.triangle,bary:[...m.bary],radius:m.radius,color:m.color.toLowerCase()};});
 const sketch=d.sketch.map(m=>{if(!brush(m)||!PLANES.includes(m.plane)||!Array.isArray(m.pos)||m.pos.length!==3||!m.pos.every(x=>Number.isFinite(x)&&Math.abs(x)<=20))throw Error('Invalid sketch mark');return {plane:m.plane,pos:[...m.pos],radius:m.radius,color:m.color.toLowerCase()};});
 return {...basic,curved,sketch,layers:{surface:d.layers.surface,sketch:d.layers.sketch}};
}
export function cameraRay(fr,x,y){
 if(!fr||fr.width<=0||fr.height<=0||![x,y].every(Number.isFinite))return null;
 const [r,u,f]=fr.basis,fit=fr.fit,nx=(2*x/fr.width-1)/fit.x,ny=(1-2*y/fr.height)/fit.y;
 const p=fit.perspective,dist=p?1/p[0]:1.1/fit.depth;
 const origin=fr.center.map((v,i)=>v+dist*f[i]+(p?0:nx*r[i]+ny*u[i]));
 const dir=f.map((v,i)=>-dist*v+(p?nx*r[i]+ny*u[i]:0));
 return {origin,dir};
}
export function hitBox(part,ray){
 if(!part||part.shape!=='box'||!ray)return null;
 const axes=[0,1,2].map(i=>part.matrix.map(r=>r[i])),o=axes.map((a,i)=>dot(a,ray.origin.map((v,j)=>v-part.center[j]))/part.size[i]),d=axes.map((a,i)=>dot(a,ray.dir)/part.size[i]);
 let near=-Infinity,far=Infinity,axis=-1,sign=0;
 for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-10){if(Math.abs(o[i])>1)return null;continue;}let a=(-1-o[i])/d[i],b=(1-o[i])/d[i],s=-1;if(a>b){[a,b]=[b,a];s=1;}if(a>near){near=a;axis=i;sign=s;}far=Math.min(far,b);if(near>far)return null;}
 if(near<0||axis<0||!Number.isFinite(near))return null;
 const uv=[(axis+1)%3,(axis+2)%3].map(i=>clamp(o[i]+near*d[i],-1,1));
 return {id:part.id,axis,sign,uv,t:near};
}
// Dabs are clipped to their own face, not floating screen strokes. Coordinates survive camera changes.
export function markMesh(art,parts=sceneParts(art.scene)){
 const map=new Map(parts.map((p,i)=>[p.id,[p,i+1]])),out=[];
 for(const m of art.layers?.surface===false?[]:art.marks){const entry=map.get(m.id);if(!entry)continue;const [p,id]=entry,a=(m.axis+1)%3,b=(m.axis+2)%3,normal=p.matrix.map(r=>r[m.axis]*m.sign),color=[1,3,5].map(k=>parseInt(m.color.slice(k,k+2),16)/255);
 const point=(u,v)=>{const local=[0,0,0];local[m.axis]=m.sign*(p.size[m.axis]+.0008);local[a]=clamp(u,-1,1)*p.size[a];local[b]=clamp(v,-1,1)*p.size[b];return p.matrix.map((r,i)=>dot(r,local)+p.center[i]);};
 const c=point(...m.uv);
 for(let i=0;i<10;i++){const ring=j=>point(m.uv[0]+m.radius*Math.cos(j*Math.PI/5),m.uv[1]+m.radius*Math.sin(j*Math.PI/5));for(const v of [c,ring(i),ring(i+1)])out.push(...v,...normal,...color,id);}
 }const extra=creativeMesh(art,parts),combined=new Float32Array(out.length+extra.length);combined.set(out);combined.set(extra,out.length);return combined;
}

// Eraser removes only dabs intersecting its face-local footprint; scene remains untouched.
export function eraseMarks(marks,hit,radius){return marks.filter(m=>m.id!==hit.id||m.axis!==hit.axis||m.sign!==hit.sign||Math.hypot(m.uv[0]-hit.uv[0],m.uv[1]-hit.uv[1])>m.radius+radius);}
