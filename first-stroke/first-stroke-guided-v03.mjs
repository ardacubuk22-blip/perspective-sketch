// Authored by ChatGPT (Technical Director). Source: perspective-sketch-beta@c4182dc first-stroke/first-stroke-guided-v03.mjs. Copied unchanged below this line.
// Proposed v0.3 wrapper; preserve v0.2 untouched until independent review.
import { assessGuided as base } from './first-stroke-guided.mjs';
function guardGuided(input,result) {
 if(result.verdict!=="pass")return result;
 const {viewport,guide,points,pointerType}=input;
 const xy=p=>[p.x*viewport.widthCss,p.y*viewport.heightCss], [a,b]=guide.map(xy),dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
 const w=pointerType==="touch"?Math.max(.05*L,Math.min(14,.15*L)):.05*L;
 const project=p=>{const [x,y]=xy(p);return [((x-a[0])*dx+(y-a[1])*dy)/L, (-(x-a[0])*dy+(y-a[1])*dx)/L]};
 let total=0,inside=0;const raw=points.map(project);
 for(let i=1;i<raw.length;i++){
 const [x,y]=raw[i-1],u=raw[i][0]-x,v=raw[i][1]-y,l=Math.hypot(u,v);total+=l;
 let lo=0,hi=1;
 for(const [p,q] of [[-u,x],[u,L-x],[-v,y+w],[v,w-y]]){
 if(Math.abs(p)<1e-9){if(q<0){lo=1;hi=0;break;}}
 else if(p<0)lo=Math.max(lo,q/p);else hi=Math.min(hi,q/p);
 }
 inside+=l*Math.max(0,hi-lo);
 }
 const covered=result.coverage*L,eff=covered/inside,whole=covered/total,longest=Math.max(0,...result.coveredIntervals.map(([a,b])=>b-a));
 if(!Number.isFinite(eff)||eff<.5-1e-9||whole<.35-1e-9||longest<.55-1e-9)return {...result,verdict:"hint",reason:"coverage"};
 return result;
}
export function assessGuided(input){return guardGuided(input,base(input));}
