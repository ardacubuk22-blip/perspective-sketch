import {faceMesh,MAX_FACES} from './planar-face.mjs';
import {validLoft,loftMesh,MAX_LOFTS} from './freeform-loft.mjs';
import {validAnchor,resolveAnchor} from './loft-ink.mjs';
function validAttachments(d){const meshes=(d.lofts||[]).map(loftMesh);return d.strokes.every(s=>{if(s.anchors===undefined&&s.loftIndex===undefined)return true;if(d.shape!=='blank'||!Number.isInteger(s.loftIndex)||!meshes[s.loftIndex]||!Array.isArray(s.anchors)||s.anchors.length!==s.points.length||!s.points.length)return false;const mesh=meshes[s.loftIndex];return s.anchors.every((a,i)=>{if(!validAnchor(a))return false;const p=resolveAnchor(mesh,a,s.points[i][6]);return !!p&&Math.hypot(p[0]-s.points[i][0],p[1]-s.points[i][1],p[2]-s.points[i][2])<.002})})}
export function profileToLathe(points){
 if(!Array.isArray(points)||points.length<4||points.length>1500)return null;
 const p=points.filter(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)).map(v=>({x:Math.max(0,v.x),y:v.y}));if(p.length<4)return null;
 const maxR=Math.max(...p.map(v=>v.x)),lo=Math.min(...p.map(v=>v.y)),hi=Math.max(...p.map(v=>v.y)),span=hi-lo;if(maxR<.03||span<.05)return null;
 const scale=2.4/Math.max(maxR*2,span),closed=Math.hypot(p[0].x-p.at(-1).x,p[0].y-p.at(-1).y)<Math.max(.025,span*.08);
 let out=p.map(v=>({x:v.x*scale,y:((lo+hi)/2-v.y)*scale}));if(closed)out[out.length-1]={...out[0]};else{if(out[0].y>out.at(-1).y)out.reverse();out.unshift({x:0,y:out[0].y});out.push({x:0,y:out.at(-1).y})}
 return out
}
export function validArt(d){
 return !!d&&(d.faces===undefined||Array.isArray(d.faces)&&(d.shape==='blank'||d.faces.length===0)&&d.faces.length<=MAX_FACES&&d.faces.every(f=>!!faceMesh(f)))&&(d.lofts===undefined||Array.isArray(d.lofts)&&d.lofts.length<=MAX_LOFTS&&d.lofts.every(l=>validLoft(l)&&!!loftMesh(l)))&&['blank','sphere','box','cone','torus','cylinder','plane','tree','house','custom'].includes(d.shape)&&Array.isArray(d.strokes)&&d.strokes.length<=220&&d.strokes.every(s=>['ink','graphite','wash','leaf','bark'].includes(s.brush)&&/^#[0-9a-f]{6}$/i.test(s.color)&&Number.isFinite(s.size)&&s.size>=1&&s.size<=100&&(s.inkScale===undefined||s.brush==='ink'&&Number.isFinite(s.inkScale)&&s.inkScale>=1/1024&&s.inkScale<=1)&&Number.isFinite(s.opacity)&&s.opacity>=.1&&s.opacity<=1&&(s.continuous===undefined||s.continuous===true&&s.brush==='ink'&&Array.isArray(s.breaks)&&Array.isArray(s.points)&&s.breaks.length<=s.points.length&&s.breaks.every((b,i)=>Number.isInteger(b)&&b>0&&b<s.points.length&&(i===0||b>s.breaks[i-1])))&&Array.isArray(s.points)&&s.points.length<=(s.continuous===true?3600:900)&&s.points.every(p=>Array.isArray(p)&&p.length===7&&p.every(Number.isFinite)&&p.slice(0,3).every(v=>Math.abs(v)<=48)&&Math.abs(Math.hypot(...p.slice(3,6))-1)<.05&&p[6]>=0&&p[6]<=1))&&validAttachments(d)&&(d.shape!=='custom'||Array.isArray(d.profile)&&d.profile.length>=4&&d.profile.length<=1502&&d.profile.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1.21&&Math.abs(p.y)<=1.21))
}
