const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function cameraBox(camera,w,h){
 const ratio=w/Math.max(1,h), bw=Math.max(2090,1350*ratio)/camera.zoom,bh=bw/ratio;
 return [camera.x-bw/2,camera.y-bh/2,bw,bh];
}
// Pan and pinch affect only the map, leaving browser accessibility zoom on the surrounding UI.
export function wireCamera(el,camera,paint){
 const pointers=new Map();let start=null,suppress=false;
 const pos=e=>[e.clientX,e.clientY],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function begin(){
  const [a,b]=[...pointers.values()];
  start=a?{mid:b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a,spread:b?Math.max(10,dist(a,b)):0,...camera}:null;
 }
 function fromScreen(screen){
  const r=el.getBoundingClientRect(),[x,y,w,h]=cameraBox(camera,r.width,r.height);
  return [x+(screen[0]-r.left)*w/r.width,y+(screen[1]-r.top)*h/r.height];
 }
 const adjust=(factor,at)=>{
  const a=fromScreen(at);
  camera.zoom=clamp(camera.zoom*factor,.8,8);
  const b=fromScreen(at);
  camera.x=clamp(camera.x+a[0]-b[0],-220,2850);camera.y=clamp(camera.y+a[1]-b[1],-150,1850);paint();
 };
 el.addEventListener('wheel',e=>{e.preventDefault();adjust(Math.exp(-e.deltaY*.0017),pos(e));},{passive:false});
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointers.size>=2)return;
  if(!pointers.size)suppress=false;
  pointers.set(e.pointerId,pos(e));begin();
  if(pointers.size>1)suppress=true;
 });
 el.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!start)return;
  pointers.set(e.pointerId,pos(e));
  const [a,b]=[...pointers.values()],m=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a;
  if(!suppress&&dist(start.mid,m)<5)return;
  suppress=true;
  if(!el.hasPointerCapture(e.pointerId))el.setPointerCapture(e.pointerId);
  const box=cameraBox(start,el.clientWidth,el.clientHeight);
  camera.zoom=clamp(start.zoom*(b&&start.spread?dist(a,b)/start.spread:1),.8,8);
  // Preserve the point under the fingers as the map scales.
  const after=cameraBox({x:0,y:0,zoom:camera.zoom},el.clientWidth,el.clientHeight),r=el.getBoundingClientRect();
  camera.x=clamp(start.x+(start.mid[0]-r.left-r.width/2)*box[2]/r.width-(m[0]-r.left-r.width/2)*after[2]/r.width,-220,2850);
  camera.y=clamp(start.y+(start.mid[1]-r.top-r.height/2)*box[3]/r.height-(m[1]-r.top-r.height/2)*after[3]/r.height,-150,1850);
  paint();
 });
 const end=e=>{pointers.delete(e.pointerId);begin();};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
 el.addEventListener('click',e=>{if(suppress&&e.detail){e.preventDefault();e.stopPropagation();}},true);
}
