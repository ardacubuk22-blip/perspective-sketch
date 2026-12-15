// Write connected ink directly into its destination vertex buffer.
// No per-vertex Vector3 allocations; the same geometry is used live and on reload.
export const INK_VERTICES=42;
const COS=Array.from({length:13},(_,i)=>Math.cos(i*Math.PI/6));
const SIN=Array.from({length:13},(_,i)=>Math.sin(i*Math.PI/6));
export function writeInkPatch(out,offset,prev,p,size,broken=false,lift=.009){
 const nn=Math.hypot(p[3],p[4],p[5])||1,nx=p[3]/nn,ny=p[4]/nn,nz=p[5]/nn;
 const cx=p[0]+nx*lift,cy=p[1]+ny*lift,cz=p[2]+nz*lift,r=size*.0045*(.55+.9*p[6])*.5;
 let ux,uy,uz;
 if(Math.abs(ny)<.9){ux=nz;uy=0;uz=-nx}else{ux=-ny;uy=nx;uz=0}
 const un=Math.hypot(ux,uy,uz)||1;ux/=un;uy/=un;uz/=un;
 const vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux;
 let j=offset;
 for(let i=0;i<12;i++){
  const a=r*COS[i],b=r*SIN[i],c=r*COS[i+1],d=r*SIN[i+1];
  out[j++]=cx;out[j++]=cy;out[j++]=cz;
  out[j++]=cx+ux*a+vx*b;out[j++]=cy+uy*a+vy*b;out[j++]=cz+uz*a+vz*b;
  out[j++]=cx+ux*c+vx*d;out[j++]=cy+uy*c+vy*d;out[j++]=cz+uz*c+vz*d;
 }
 if(prev&&!broken){
  const pn=Math.hypot(prev[3],prev[4],prev[5])||1,px=prev[3]/pn,py=prev[4]/pn,pz=prev[5]/pn;
  const x=prev[0]+px*lift,y=prev[1]+py*lift,z=prev[2]+pz*lift,dx=cx-x,dy=cy-y,dz=cz-z,len=Math.hypot(dx,dy,dz);
  if(len>1e-7&&len<=Math.max(.16,r*5)&&px*nx+py*ny+pz*nz>.5){
   let ax=py*dz-pz*dy,ay=pz*dx-px*dz,az=px*dy-py*dx,bx=ny*dz-nz*dy,by=nz*dx-nx*dz,bz=nx*dy-ny*dx;
   const an=Math.hypot(ax,ay,az),bn=Math.hypot(bx,by,bz);
   if(an>0&&bn>0){
    const r0=size*.0045*(.55+.9*prev[6])*.5;
    ax*=r0/an;ay*=r0/an;az*=r0/an;bx*=r/bn;by*=r/bn;bz*=r/bn;
    out[j++]=x+ax;out[j++]=y+ay;out[j++]=z+az;
    out[j++]=x-ax;out[j++]=y-ay;out[j++]=z-az;
    out[j++]=cx+bx;out[j++]=cy+by;out[j++]=cz+bz;
    out[j++]=x-ax;out[j++]=y-ay;out[j++]=z-az;
    out[j++]=cx-bx;out[j++]=cy-by;out[j++]=cz-bz;
    out[j++]=cx+bx;out[j++]=cy+by;out[j++]=cz+bz;
    return true;
   }
  }
 }
 for(let i=0;i<6;i++){out[j++]=cx;out[j++]=cy;out[j++]=cz}
 return false;
}
// Merge contiguous writes once per animation frame instead of one GPU range per point.
export function accumulateRange(range,offset,count){
 if(!range)return {start:offset,end:offset+count};
 range.start=Math.min(range.start,offset);range.end=Math.max(range.end,offset+count);return range
}
