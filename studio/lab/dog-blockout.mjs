// Canine mannequin R&D: hierarchical, dimensionless artist-adjustable primitive volumes.
const defs=[
 ['thorax',null,'ellipsoid',[0,1.2,0],[.84,.64,.45]],
 ['pelvis','thorax','ellipsoid',[-.65,-.03,0],[.46,.48,.42]],
 ['neck','thorax','ellipsoid',[.53,.34,0],[.42,.50,.32]],
 ['head','neck','ellipsoid',[.28,.32,0],[.40,.40,.34]],
 ['muzzle','head','box',[.34,-.10,0],[.38,.22,.23]],
 ['ear-L','head','ellipsoid',[-.06,.32,.20],[.15,.35,.10]],
 ['ear-R','head','ellipsoid',[-.06,.32,-.20],[.15,.35,.10]],
 ['tail-base','pelvis','ellipsoid',[-.40,.22,0],[.40,.13,.13]],
 ['tail-tip','tail-base','ellipsoid',[-.34,.12,0],[.34,.09,.09]],
 ...['L','R'].flatMap((side,i)=>{
  const z=i?-.27:.27;return [
  ['front-upper-'+side,'thorax','ellipsoid',[.42,-.37,z],[.18,.44,.18]],
  ['front-lower-'+side,'front-upper-'+side,'ellipsoid',[.02,-.43,0],[.12,.42,.12]],
  ['front-paw-'+side,'front-lower-'+side,'box',[.07,-.34,0],[.24,.13,.17]],
  ['hind-upper-'+side,'pelvis','ellipsoid',[-.03,-.25,z],[.28,.39,.20]],
  ['hind-lower-'+side,'hind-upper-'+side,'ellipsoid',[-.18,-.34,0],[.16,.35,.13]],
  ['hind-hock-'+side,'hind-lower-'+side,'ellipsoid',[.12,-.23,0],[.11,.27,.11]],
  ['hind-paw-'+side,'hind-hock-'+side,'box',[.08,-.22,0],[.24,.13,.16]]
 ];})
];
const ids=new Set(defs.map(x=>x[0])),finite=Number.isFinite,vec=(v,a,b)=>Array.isArray(v)&&v.length===3&&v.every(x=>finite(x)&&x>=a&&x<=b),hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
export function makeDog(){return {format:'psst-dog-blockout-v1',parts:defs.map(([id,parent,shape,offset,size])=>({id,parent,shape,offset:[...offset],size:[...size],rotation:[0,0,0],color:'#c9b8a0'}))};}
export function validateDog(d){
 if(d?.format!=='psst-dog-blockout-v1'||!Array.isArray(d.parts)||d.parts.length!==defs.length)throw Error('Invalid mannequin');
 return {format:d.format,parts:defs.map(([id,parent,shape])=>{
  const matches=d.parts.filter(p=>p?.id===id),p=matches[0];
  if(matches.length!==1||p.parent!==parent||!(p.shape===shape||(shape==='box'&&p.shape==='ellipsoid'))||!vec(p.offset,-4,4)||!vec(p.size,.04,4)||!vec(p.rotation,-Math.PI,Math.PI)||!hex(p.color))throw Error('Invalid part '+id);
  return {id,parent,shape:p.shape,offset:[...p.offset],size:[...p.size],rotation:[...p.rotation],color:p.color.toLowerCase()};
 })};
}
export function editPart(d,id,patch,{mirror=false}={}){
 if(!ids.has(id)||!patch||Object.keys(patch).some(k=>!['offset','size','rotation','color'].includes(k)))throw Error('Invalid edit');
 const out=validateDog(d),p=out.parts.find(p=>p.id===id);Object.assign(p,patch);
 const other=id.endsWith('-L')?id.slice(0,-2)+'-R':id.endsWith('-R')?id.slice(0,-2)+'-L':null;
 if(mirror&&other&&ids.has(other)){
  const q=out.parts.find(p=>p.id===other);
  for(const k of ['size','color'])if(k in patch)q[k]=patch[k];
  if('offset'in patch){if(!vec(patch.offset,-4,4))throw Error('Invalid offset');q.offset=[patch.offset[0],patch.offset[1],-patch.offset[2]];}
  if('rotation'in patch){if(!vec(patch.rotation,-Math.PI,Math.PI))throw Error('Invalid rotation');q.rotation=[-patch.rotation[0],-patch.rotation[1],patch.rotation[2]];}
 }
 return validateDog(out);
}
const mul=(a,b)=>a.map(row=>b[0].map((_,i)=>row.reduce((s,v,j)=>s+v*b[j][i],0)));
const mv=(a,v)=>a.map(row=>row.reduce((s,n,i)=>s+n*v[i],0));
function rot([x,y,z]){const c=Math.cos,s=Math.sin;return mul([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]],mul([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]],[[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]]));}
export function worldParts(d){
 const out=new Map();for(const p of validateDog(d).parts){const par=out.get(p.parent),r=rot(p.rotation),t=par?mv(par.matrix,p.offset).map((v,i)=>v+par.center[i]):p.offset;
 out.set(p.id,{...p,center:t,matrix:par?mul(par.matrix,r):r});}return [...out.values()];
}

// New standing study preset. Legacy files retain their original box/ellipsoid shape and coordinates.
export function makeStudyDog(){
 const d=makeDog(),parts=d.parts;
 const set=(id,offset,size,shape)=>{const p=parts.find(x=>x.id===id);p.offset=offset;p.size=size;if(shape)p.shape=shape;};
 set('thorax',[0,1.48,0],[.78,.53,.36]);
 set('pelvis',[-.72,-.02,0],[.46,.38,.34]);
 set('neck',[.54,.33,0],[.35,.49,.28]);
 set('head',[.24,.32,0],[.29,.30,.25]);
 set('muzzle',[.33,-.10,0],[.35,.16,.18],'ellipsoid');
 set('ear-L',[-.09,.24,.18],[.10,.23,.075]);
 set('ear-R',[-.09,.24,-.18],[.10,.23,.075]);
 set('tail-base',[-.44,.12,0],[.38,.085,.085]);
 set('tail-tip',[-.36,-.05,0],[.32,.06,.06]);
 for(const side of ['L','R']){
  const z=side==='L'?.25:-.25;
  set('front-upper-'+side,[.42,-.35,z],[.155,.43,.14]);
  set('front-lower-'+side,[.01,-.57,0],[.09,.37,.09]);
  set('front-paw-'+side,[.07,-.44,0],[.19,.12,.125],'ellipsoid');
  set('hind-upper-'+side,[-.04,-.32,z],[.23,.36,.15]);
  set('hind-lower-'+side,[.14,-.43,0],[.15,.29,.11]);
  set('hind-hock-'+side,[-.17,-.34,0],[.085,.23,.085]);
  set('hind-paw-'+side,[.09,-.25,0],[.19,.12,.125],'ellipsoid');
 }
 return validateDog(d);
}
