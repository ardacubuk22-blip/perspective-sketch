// Independent bounded scene document; no dog data or Studio storage is touched.
export const SHAPES=Object.freeze(['box','ellipsoid','cylinder','cone']);
export const LIMIT=32;
const vec=(v,a,b)=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&x>=a&&x<=b);
const hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
export function emptyScene(){return {format:'psst-object-scene-v1',nextId:1,objects:[]};}
export function validateScene(d){
 if(d?.format!=='psst-object-scene-v1'||!Number.isSafeInteger(d.nextId)||d.nextId<1||d.nextId>1000001||!Array.isArray(d.objects)||d.objects.length>LIMIT)throw Error('Invalid scene');
 const ids=new Set();
 const objects=d.objects.map(p=>{
  if(!p||typeof p.id!=='string'||!/^o[1-9][0-9]{0,6}$/.test(p.id)||Number(p.id.slice(1))>=d.nextId||ids.has(p.id)||!SHAPES.includes(p.shape)||typeof p.name!=='string'||!p.name.trim()||p.name.length>60||!vec(p.center,-20,20)||!vec(p.size,.04,4)||!vec(p.rotation,-Math.PI,Math.PI)||!hex(p.color))throw Error('Invalid object');
  ids.add(p.id);return {id:p.id,name:p.name,shape:p.shape,center:[...p.center],size:[...p.size],rotation:[...p.rotation],color:p.color.toLowerCase()};
 });return {format:d.format,nextId:d.nextId,objects};
}
const names={box:'Box',ellipsoid:'Sphere',cylinder:'Cylinder',cone:'Cone'};
export function addObject(d,shape){
 const s=validateScene(d);if(!SHAPES.includes(shape)||s.objects.length>=LIMIT||s.nextId>1000000)throw Error('Cannot add object');
 const id='o'+s.nextId++,n=s.objects.length;s.objects.push({id,name:names[shape]+' '+id.slice(1),shape,center:[Math.min(6,n*.55),.45,0],size:[.45,.45,.45],rotation:[0,0,0],color:'#c9b8a0'});return validateScene(s);
}
export function editObject(d,id,patch){
 const s=validateScene(d),p=s.objects.find(p=>p.id===id);
 if(!p||!patch||Object.keys(patch).some(k=>!['name','center','size','rotation','color'].includes(k)))throw Error('Invalid edit');
 Object.assign(p,patch);return validateScene(s);
}
export function duplicateObject(d,id){
 const s=validateScene(d),p=s.objects.find(p=>p.id===id);if(!p)throw Error('Unknown object');
 const out=addObject(s,p.shape),q=out.objects.at(-1);return editObject(out,q.id,{name:(p.name.slice(0,55)+' copy'),center:[Math.min(20,p.center[0]+.5),p.center[1],p.center[2]],size:p.size,rotation:p.rotation,color:p.color});
}
export function removeObject(d,id){const s=validateScene(d);if(!s.objects.some(p=>p.id===id))throw Error('Unknown object');s.objects=s.objects.filter(p=>p.id!==id);return s;}
const mul=(a,b)=>a.map(row=>b[0].map((_,i)=>row.reduce((s,v,j)=>s+v*b[j][i],0)));
export function sceneParts(d){return validateScene(d).objects.map(p=>{const [x,y,z]=p.rotation,c=Math.cos,s=Math.sin;
 return {...p,matrix:mul([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]],mul([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]],[[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]]))};});}
