// Analytic inverse of a projected axis through the selected center, in CSS pixels.
// Frozen camera during gesture; singular/behind-camera targets are bounded.
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export function perspectiveDrag(fr,center,axis,dx,dy){
 if(!fr?.fit?.perspective||![...center,...axis,dx,dy].every(Number.isFinite))return 0;
 const q=center.map((x,i)=>x-fr.center[i]),[x,y,z]=fr.basis.map(a=>dot(a,q)),[ax,ay,az]=fr.basis.map(a=>dot(a,axis)),inv=fr.fit.perspective[0],w=1-z*inv,k=-az*inv;
 if(w<=1e-8)return 0;
 const u=x*fr.fit.x*fr.width/2,v=-y*fr.fit.y*fr.height/2,du=ax*fr.fit.x*fr.width/2,dv=-ay*fr.fit.y*fr.height/2;
 const tx=(du*w-u*k)/(w*w),ty=(dv*w-v*k)/(w*w),len=Math.hypot(tx,ty);
 if(len<8)return 0;
 const pixels=(dx*tx+dy*ty)/len;
 const denom=len-pixels*k/w;
 if(denom<=len*.05)return 0;
 const d=pixels/denom;
 return Number.isFinite(d)&&w+k*d>w*.05?Math.max(-40,Math.min(40,d)):0;
}
// Grid extent follows model bounds; step is 1/2/5 × powers of ten, bounded vertex count.
export function gridSpec(mesh){
 const r=Math.max(.5,Math.min(80,mesh.radius||1)),raw=r/7,p=10**Math.floor(Math.log10(raw)),n=raw/p,step=p*(n<=1?1:n<=2?2:n<=5?5:10);
 const cx=Math.round(mesh.center[0]/step)*step,cz=Math.round(mesh.center[2]/step)*step,half=Math.min(30,Math.ceil(r*1.35/step)+2);
 return {cx,cz,step,half};
}
