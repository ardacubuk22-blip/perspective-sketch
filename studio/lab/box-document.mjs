import {FACES,makeBox,addInk,paintFace,makeView} from './box-surface.mjs';
// A derivative never contains or modifies the original drawing.
export function sourceDescriptor(s){
 if(!s||s.kind!=='studio-sketch'||typeof s.digest!=='string'||!/^([0-9a-f]{64})$/.test(s.digest)||typeof s.title!=='string'||s.title.length>80||!Number.isInteger(s.width)||!Number.isInteger(s.height)||s.width<1||s.height<1||s.width>8192||s.height>8192)throw Error('Invalid sketch reference');
 return {kind:s.kind,digest:s.digest,title:s.title,width:s.width,height:s.height};
}
export function readModel(raw){
 if(typeof raw!=='string'||raw.length>2000000)throw Error('Model file too large');
 const d=JSON.parse(raw);
 if(!d||d.format!=='psst-box-v1')throw Error('Not a Studio 3D box file');
 const source=sourceDescriptor(d.source),b=d.box,v=d.view;
 if(!b||b.version!==1||!Array.isArray(b.dimensions)||b.dimensions.length!==3)throw Error('Invalid box');
 const box=makeBox(...b.dimensions);
 if(!b.faces||Object.keys(b.faces).length!==6)throw Error('Invalid faces');
 for(const id of FACES){
  const f=b.faces[id];
  if(!f||!Array.isArray(f.ink)||!paintFace(box,id,f.color))throw Error('Invalid material');
  for(const s of f.ink)if(!s||!addInk(box,id,s.points,s.color))throw Error('Invalid or excessive face ink');
 }
 if(!v||typeof v.locked!=='boolean'||!Number.isFinite(v.yaw)||Math.abs(v.yaw)>7||!Number.isFinite(v.pitch)||Math.abs(v.pitch)>1.56)throw Error('Invalid camera');
 return {format:'psst-box-v1',source,box,view:{yaw:v.yaw,pitch:v.pitch,locked:v.locked}};
}
export function writeModel(source,box,view=makeView()){
 return JSON.stringify(readModel(JSON.stringify({format:'psst-box-v1',source,box,view})));
}
