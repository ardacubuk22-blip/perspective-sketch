import {createGeometry,projectCurved,unprojectCurved} from './studio-geometry.mjs';
import {curvedAnchors,curvedGuides,curvedGuideThrough,constrainCurve} from './studio-curved-guides.mjs';
import {measureLine,calibrateScale,rulerLine,divideLine,rectangle,ellipse,circle,perspectiveBox} from './studio-precision.mjs';
let n=0;const check=(ok,m)=>{if(!ok)throw Error(m);n++};
const near=(a,b,e=1e-7)=>Math.abs(a-b)<e,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const axes={x:{x:1,y:0,z:0},y:{x:0,y:1,z:0},z:{x:0,y:0,z:1}};
for(const mode of [4,5])for(const [width,height] of [[1200,1600],[1600,900],[800,800]]){
 const g=createGeometry({width,height,mode});const anchors=curvedAnchors(g);
 check(anchors.length===5,'anchors incl seam repeat');check(anchors.every(p=>p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height),'anchors bounds');
 const start={x:width*.59,y:height*.46};
 for(const family of ['x','y','z']){
  const u=unprojectCurved(g,start),normal=cross(u,axes[family]);const parts=curvedGuideThrough(g,start,family);
  check(parts.length>0,'guide exists');check(parts.flat().some(p=>dist(p,start)<1e-7),'guide through start');
  for(const path of parts){
   check(path.every(p=>p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height),'clipped bounds');
   check(path.every(p=>Math.abs(dot(unprojectCurved(g,p),normal))<1e-7),'great circle plane');
   check(mode!==4||path.every((p,i)=>!i||Math.abs(p.x-path[i-1].x)<=width/2),'no seam chord');
  }
  const v={x:u.x+.1*axes[family].x,y:u.y+.1*axes[family].y,z:u.z+.1*axes[family].z};
  const target=projectCurved(g,v);
  if(target&&target.x>=0&&target.x<=width&&target.y>=0&&target.y<=height){
   const r=constrainCurve(g,start,target,{assist:true,lockedFamily:family});
   check(r.assisted&&r.family===family,'locked curved assist');
   check(dist(r.points[0],start)<1e-10&&dist(r.points.at(-1),target)<1e-6,'endpoints');
   check(r.points.every(p=>Math.abs(dot(unprojectCurved(g,p),normal))<1e-7),'assist plane samples');
   check(!constrainCurve(g,start,target,{assist:false}).assisted,'assist off');
  }
 }
 const guides=curvedGuides(g);check(guides.length>3&&guides.every(l=>l.points.length>1),'grid');
}
const g5=createGeometry({mode:5}),p5={x:g5.center.x+g5.radius+1,y:g5.center.y};
check(curvedGuideThrough(g5,p5,'x').length===0,'outside fish eye');
check(!constrainCurve(g5,p5,g5.center,{assist:true}).assisted,'outside free');
const g4=createGeometry({mode:4}),a4={x:10,y:g4.horizon-20},b4={x:g4.width-10,y:g4.horizon-20};
check(!constrainCurve(g4,a4,b4,{assist:true,lockedFamily:'x'}).assisted,'seam reject');
const p={x:20,y:30},q={x:23,y:26};const m=measureLine(p,q);
check(near(m.length,5)&&near(m.angleDeg,53.13010235415598),'ruler distance angle');
const scale=calibrateScale(p,q,50,'mm');check(scale.unitsPerDocumentUnit===10&&measureLine(p,q,scale).length===50,'calibration');
check(calibrateScale(p,p,5,'mm')===null,'zero calibration');
const r=rulerLine(p,q,{angleStepDeg:15,length:100,scale});check(r.angleDeg===60&&near(dist(...r.points),10),'angle length lock');
const ticks=divideLine(p,q,5);check(ticks.length===6&&ticks.every((p,i)=>!i||near(dist(p,ticks[i-1]),1)),'equal division');
check(divideLine(p,q,0).length===0,'invalid division');
for(const rotation of [0,15,45,90,183]){
 const rect=rectangle(p,20,10,rotation);check(rect.length===5&&dist(rect[0],rect[4])===0,'rectangle closed');
 check(near(dist(rect[0],rect[1]),20)&&near(dist(rect[1],rect[2]),10),'rectangle dimensions');
 const e=ellipse(p,30,10,rotation);check(e.length===97&&dist(e[0],e.at(-1))===0,'ellipse closed');
 const a=rotation*Math.PI/180;check(e.every(v=>{const x=v.x-p.x,y=v.y-p.y;return near(((x*Math.cos(a)-y*Math.sin(a))/30)**2+((x*Math.sin(a)+y*Math.cos(a))/10)**2,1);}), 'ellipse equation');
}
check(circle(p,20).every(v=>near(dist(v,p),20)),'circle radius');
for(const mode of [1,2,3]){
 const g=createGeometry({mode}),box=perspectiveBox(g,{x:500,y:950});
 check(box.vertices.length===8&&box.edges.length===12,'cuboid topology');
 for(const {family,points:[a,b]} of box.edges){
  const vp=mode===1?(family==='z'?g.vps[0]:null):family==='x'?g.vps[0]:family==='z'?g.vps[1]:mode===3?g.vps[2]:null;
  if(vp)check(near((b.x-a.x)*(vp.y-a.y)-(b.y-a.y)*(vp.x-a.x),0,1e-6),'box convergence');
  else check(family==='x'?near(a.y,b.y):near(a.x,b.x),'box parallel');
 }
}
console.log(n+' precision and curved guide assertions passed');