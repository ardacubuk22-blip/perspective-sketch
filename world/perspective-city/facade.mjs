// Facade details are defined on the physical face, before camera projection.
import {boxFaces} from './projection.mjs';
export function facePoint(face,u,v){const [a,b,,d]=face.points;return a.map((n,i)=>n+(b[i]-n)*u+(d[i]-n)*v)}
const quad=(f,u,v,U,V)=>[facePoint(f,u,v),facePoint(f,U,v),facePoint(f,U,V),facePoint(f,u,V)];
export function facade(b,tone,cameraPosition){
 const f=boxFaces(b).find(f=>f.tone===tone&&f.normal.reduce((s,n,i)=>s+n*(cameraPosition[i]-f.points[0][i]),0)>0);
 if(!f||tone===2)return [];
 const tower=b.id==='tower',cols=b.windows??(tower?6:4),rows=b.floors??(tower?10:Math.max(3,Math.round(b.h/2.7))),out=[];
 const wall=tower?(tone===0?'#527c94':'#365d77'):(tone===0?'#6f9299':'#587780');
 const base=tower?.12:.18;
 out.push({kind:'base',fill:tone===0?'#d5d1c4':'#b3b5ab',points:quad(f,0,0,1,base)});
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const u=(i+.16)/cols,U=(i+.84)/cols,v=base+(j+.15)*(1-base)/rows,V=base+(j+.84)*(1-base)/rows;
  out.push({kind:'window',fill:(i+j*3)%7===0?'#b8d2d7':(i+j)%5===0?'#8cb0c2':wall,points:quad(f,u,v,U,V)});
 }
 for(let i=0;i<Math.max(1,cols);i++)out.push({kind:'shop',fill:tone===0?'#78989c':'#57777d',points:quad(f,(i+.15)/Math.max(1,cols),.025,(i+.85)/Math.max(1,cols),base-.02)});
 if(tower)for(const v of [.40,.70])out.push({kind:'band',fill:tone===0?'#c5d5d9':'#99b4be',points:quad(f,0,v,1,v+.016)});
 return out;
}
export function frogOptions(width,height){
 const aspect=width/height;
 // Preserve a minimum horizontal field of view on tall, narrow screens.
 const fov=Math.min(112,Math.max(70,2*Math.atan(Math.tan(25*Math.PI/180)/aspect)*180/Math.PI));
 return {width,height,position:[-12,.25,-14],yaw:40,pitch:27,fov};
}
export const STATIONS=Object.freeze([
 Object.freeze({name:'West approach',x:-12,z:-14,yaw:40}),
 Object.freeze({name:'Central approach',x:-6,z:-14,yaw:28}),
 Object.freeze({name:'East approach',x:0,z:-14,yaw:12})
]);
export function cameraOptions(mode,width,height,station=0){
 if(!['street','frog'].includes(mode)||!Number.isInteger(station)||!STATIONS[station])throw new RangeError('Invalid view');
 const s=STATIONS[station],base=frogOptions(width,height);
 return {...base,position:[s.x,mode==='street'?1.6:.25,s.z],yaw:s.yaw,pitch:mode==='street'?0:27};
}
export const SITE=Object.freeze([
 {fill:'#c4c8bd',points:[[-30,0,-30],[30,0,-30],[30,0,30],[-30,0,30]]},
 {fill:'#777e80',points:[[-30,0,-8],[30,0,-8],[30,0,-2],[-30,0,-2]]},
 {fill:'#e1dbcc',points:[[-30,0,-2],[30,0,-2],[30,0,0],[-30,0,0]]},
 ...Array.from({length:9},(_,i)=>({fill:'#f0ede0',points:[[-20+i*5,0,-5.1],[-17+i*5,0,-5.1],[-17+i*5,0,-4.9],[-20+i*5,0,-4.9]]}))
]);
