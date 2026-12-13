// Existing pencil stroke format: a perfectly straight centreline, shaded with bounded graphite pressure.
export function graphiteSegment(a,b,pressure=.5){
 if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return [];
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(!Number.isFinite(len)||len<=0)return [];
 const p=Number.isFinite(pressure)?Math.max(0,Math.min(1,pressure)):.5;
 const n=Math.max(8,Math.min(72,Math.ceil(len/16))),fade=Math.min(.28,58/len);
 const phase=(a.x*.009+a.y*.017+b.x*.006+b.y*.011)%6.283185;
 const smooth=t=>t*t*(3-2*t);
 return Array.from({length:n+1},(_,i)=>{
  const t=i/n,ends=smooth(Math.min(1,t/fade,(1-t)/fade));
  const texture=.065*Math.sin(phase+len*t/37)+.037*Math.sin(phase*.73+len*t/14);
  const body=.43+.44*p+texture;
  return {x:i===n?b.x:a.x+dx*t,y:i===n?b.y:a.y+dy*t,pressure:Math.min(1,.075+ends*body)};
 });
}
