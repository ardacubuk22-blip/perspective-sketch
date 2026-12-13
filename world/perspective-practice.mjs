// A transfer check: two unfamiliar one-point scenes, without the original dashed target.
const scene=(vp,start)=>Object.freeze({vp:Object.freeze(vp),start:Object.freeze(start)});
export const ROAD_CASES=Object.freeze([scene([362,132],[225,342]),scene([271,151],[417,347])]);
// Vary the answer's position between scenes, but keep choices left-to-right by screen position.
export const roadOptions=i=>{
 const {vp:[x,y]}=ROAD_CASES[i%ROAD_CASES.length];
 return (i%2?[x-144,x-78,x]:[x-94,x,x+92]).map((p,j)=>({label:'ABC'[j],point:[p,y],correct:p===x}));
};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=640&&p[1]>=0&&p[1]<=380;
export function checkRoadLine(points,{start,vp}){
 if(!Array.isArray(points)||points.length<3||points.length>256||!points.every(valid))return 'short';
 const p=dist(points[0],start)<=dist(points.at(-1),start)?points:[...points].reverse();
 if(dist(p[0],start)>24)return 'start';
 const dx=vp[0]-start[0],dy=vp[1]-start[1],len=Math.hypot(dx,dy);
 const along=q=>((q[0]-start[0])*dx+(q[1]-start[1])*dy)/len;
 const across=q=>Math.abs((q[0]-start[0])*dy-(q[1]-start[1])*dx)/len;
 const end=p.at(-1);
 if(along(end)<len-25&&across(end)<28)return 'short';
 if(dist(end,vp)>24)return across(end)>18?'aim':'end';
 let peak=0,back=0,walk=0,max=0;
 for(let i=0;i<p.length;i++){
  const q=p[i],a=along(q);
  peak=Math.max(peak,a);max=Math.max(max,across(q));
  if(i){walk+=dist(q,p[i-1]);back+=Math.max(0,along(p[i-1])-a);}
 }
 if(max>21||walk>len*1.38||back>len*.17||peak>len+32)return 'curve';
 return 'pass';
}
export const ROAD_FEEDBACK=Object.freeze({
 start:'Start at the ring near the bottom of the road.',
 short:'Your line stops too early. Keep going until you reach the point on the horizon.',
 aim:'Aim toward the point on the horizon. Look at the direction of both street edges.',
 end:'End at the marked point, not past it.',
 curve:'You found the point. Now try one straighter stroke from the ring to the horizon.',
 pass:'That line heads to the same point as the street edges.',
});
