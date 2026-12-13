// Studio foliage v1. Document-space stamps, repeatable in live preview and PNG.
export const FOLIAGE_WIDTH=42, FOLIAGE_DENSITY=55;
export const validDensity=n=>Number.isInteger(n)&&n>=15&&n<=100;
const mix=(v,k)=>Math.round(v+(k<0?v:255-v)*k);
const SHADES=[-.24,-.12,-.03,.08,.19,.29];
function rng(s){return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);}
export function leafStamps(points,width,density,visit){
 if(!points?.length)return 0;
 let distance=0;
 for(let i=1;i<points.length;i++)distance+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);
 const spacing=Math.max(width*(.62-density*.0045),distance/899), first=points[0];
 const random=rng((Math.imul(0x45d9f3b,Math.round(first.x*32))^Math.imul(0x27d4eb2d,Math.round(first.y*32)))>>>0);
 let remaining=spacing, dabCount=0;
 function dab(x,y,p){
  const span=width*(.45+.55*p);
  const count=3+Math.floor(density/25);
  const offset=random()*6.283185;
  for(let k=0;k<count;k++){
   const a=offset+k*2.39996;
   const r=Math.sqrt((k+random())/count)*span*.46;
   const len=span*(.085+random()*.15);
   const theta=random()*Math.PI*2;
   const shade=Math.floor(random()*SHADES.length);
   visit(x+Math.cos(a)*r,y+Math.sin(a)*r,len,len*(.32+random()*.38),theta,shade);
  }
  dabCount++;
 }
 dab(first.x,first.y,first.pressure);
 for(let i=1;i<points.length&&dabCount<900;i++){
  const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(!d)continue;
  while(remaining<=d+1e-7&&dabCount<900){
   const t=Math.min(1,remaining/d);
   dab(a.x+dx*t,a.y+dy*t,a.pressure+(b.pressure-a.pressure)*t);
   remaining+=spacing;
  }
  remaining=Math.max(1e-7,remaining-d);
 }
 return dabCount;
}
export function paintFoliage(ctx,st,X){
 const width=st.style?.width??FOLIAGE_WIDTH,density=st.style?.density??FOLIAGE_DENSITY;
 // Six batched fills instead of a fill call for every leaf.
 const paths=SHADES.map(()=>new Path2D());
 leafStamps(st.points,width,density,(x,y,l,w,theta,k)=>{
  const co=Math.cos(theta),si=Math.sin(theta);
  const pts=[[-l*.65,0],[-l*.3,-w*.74],[l*.17,-w],[l*.67,-w*.26],[l*.83,0],[l*.18,w],[-l*.43,w*.55]];
  const path=paths[k];
  for(let i=0;i<pts.length;i++){
   const [u,v]=pts[i],a=x+co*u-si*v,b=y+si*u+co*v;
   const px=X.a*a+X.c*b+X.e,py=X.b*a+X.d*b+X.f;
   i?path.lineTo(px,py):path.moveTo(px,py);
  }
  path.closePath();
 });
 const color=st.style?.color??'#517846', rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 for(let k=0;k<paths.length;k++){
  ctx.fillStyle='#'+rgb.map(v=>mix(v,SHADES[k]).toString(16).padStart(2,'0')).join('');
  ctx.fill(paths[k]);
 }
}
