import {sunDirection,groundShadow,shadowHull,constructShadow} from './studio-shadow.mjs';
let n=0;function ck(v,label){n++;if(!v)throw Error(label+' at '+n)}function eq(a,b){return Math.abs(a-b)<1e-7}
const verts=[];for(const x of [-1,1])for(const y of [0,3])for(const z of [-1,1])verts.push({x,y,z});
for(let az=0;az<360;az+=15)for(const el of [5,15,30,45,60,75,90]){
 const s=sunDirection(az,el);ck(eq(Math.hypot(s.x,s.y,s.z),1),'unit');ck(s.y>0,'above ground');
 for(const p of verts){const q=groundShadow(p,s);ck(q.y===0,'plane');ck(eq(q.x,p.x-p.y*s.x/s.y),'ray x');ck(eq(q.z,p.z-p.y*s.z/s.y),'ray z');}
 const hull=shadowHull(verts,s);ck(hull&&hull.length>=4&&hull.length<=8,'hull');
 for(const p of verts.map(p=>groundShadow(p,s)))for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length];ck((b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)>=-1e-7,'contain '+az+'/'+el);}
}
ck(sunDirection(0,0)===null,'invalid elevation');ck(groundShadow({x:0,y:-1,z:0},{x:1,y:1,z:0})===null,'below ground');
ck(eq(constructShadow({x:0,y:0},{x:0,y:4},{kind:'parallel',x:1,y:1},{kind:'parallel',x:1,y:0}).x,4),'parallel VP');
ck(eq(constructShadow({x:0,y:0},{x:0,y:4},{kind:'point',x:4,y:4},{kind:'point',x:8,y:4}).x,4),'finite VP');
ck(constructShadow({x:0,y:0},{x:0,y:4},{kind:'parallel',x:1,y:0},{kind:'parallel',x:1,y:0})===null,'parallel lines');
console.log(n+' shadow geometry assertions passed');
