const ns='http://www.w3.org/2000/svg';
const node=(tag,attrs)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
export const streetPoint=(u,v)=>[650+u-.56*v,140+.30*u+.54*v];
const orbit=(x,y,a)=>{const v=a*Math.PI/180;return [x*Math.cos(v)-y*Math.sin(v),x*Math.sin(v)+y*Math.cos(v)]};
const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
export const start=streetPoint(205,398);
export const stops=[
 [205,390],[205,432],[205,488],[205,544],[238,569],[325,569],[410,569],
 [443,544],[443,488],[443,432],[443,390],[411,364],[325,364],[240,364]
].map(x=>streetPoint(...x));
export const doorStop=i=>[1,9,2,8,3,7][i];
export const cameraView=({x,y,z})=>[x-192/z,y-132/z,384/z,264/z];
function polygon(points,attrs={}){
 return node('polygon',{points:points.map(([u,v])=>streetPoint(u,v).join(',')).join(' '),...attrs});
}
export function streetDecor(svg,zones={}){
 const flowers={sage:['#7b9366','#b5b786','#cfd7a6'],wildflowers:['#a26a6e','#d8ab45','#efccde'],roses:['#ad6471','#cd6879','#efb6b1']}[zones.flowers]||['#7b9366','#b5b786','#cfd7a6'];
 const pavers={stone:['#c2b79a','#a69a82'],brick:['#b7846c','#e4b49d'],gravel:['#c7beab','#a89c86']}[zones.paving]||['#c2b79a','#a69a82'];
 const g=node('g',{'pointer-events':'none','aria-hidden':'true'});
 g.append(polygon([[212,562],[430,562],[430,572],[212,572]],{fill:pavers[0],'stroke-width':'1',stroke:pavers[1]}));
 for(let i=0;i<15;i++){const a=216+i*14;g.append(polygon([[a,563],[a+1,563],[a+1,571],[a,571]],{fill:pavers[1]}))}
 for(const side of [0,1]){
  const u=side?427:209;
  g.append(polygon([[u-6,381],[u+3,381],[u+3,453],[u-6,453]],{fill:'#778568',stroke:'#ede3bb','stroke-width':'0.8'}));
  for(let i=0;i<13;i++){
   const [x,y]=streetPoint(u-2+(i%2)*3,383+i*5.1);
   g.append(node('circle',{cx:x,cy:y,r:2.65,fill:flowers[i%3]}));
  }
 }
 svg.append(g);return g;
}
export function explore(host,center,announce=()=>{}){
 let x=center[0],y=center[1],z=1,a=0,mode='map',stop=0,body=null,svg=null,dot=null;
 const ptr=new Map();let gesture=null,skipClick=false;
 function apply(){
  if(!svg)return;
  svg.setAttribute('viewBox',cameraView({x,y,z}).join(' '));
  body.setAttribute('transform','rotate('+a+' '+x+' '+y+')');
  const [px,py]=stops[stop];
  dot.setAttribute('transform','translate('+px+' '+py+') scale('+(1/Math.max(1,z*.6))+')');
  dot.toggleAttribute('hidden',mode!=='walk');
 }
 function install(next,zones){
  svg=next;const extras=[...svg.children].filter(el=>!['defs','title','desc'].includes(el.localName));
  body=node('g',{'data-street-scene':'true'});extras.forEach(el=>body.append(el));
  const decor=streetDecor(svg,zones);body.append(decor);
  dot=node('g',{'data-visitor':'true','pointer-events':'none','aria-hidden':'true'});
  dot.append(node('circle',{cy:4,r:6.5,fill:'#233c37',opacity:.2}),node('circle',{r:6.8,fill:'#f9df95',stroke:'#203b37','stroke-width':1.7}),node('circle',{r:2.7,fill:'#33524c'}));
  body.append(dot);svg.append(body);apply();
 }
 function move(nx,ny){x=limit(nx,center[0]-350,center[0]+350);y=limit(ny,center[1]-280,center[1]+280);apply()}
 function zoom(f){z=limit(z*f,.85,5);apply()}
 function reset(){mode='map';x=center[0];y=center[1];z=1;a=0;apply();announce('Overview restored.')}
 function rotate(d){a=(a+d+360)%360;apply();announce('Map bearing '+a+' degrees.')}
 function walk(i,announceStep=true){
  if(!stops[i])return;
  mode='walk';stop=i;z=Math.max(2.05,z);move(...stops[i]);
  if(announceStep)announce('Walking stop '+(i+1)+' of '+stops.length+'.');
 }
 function step(n){walk((stop+n+stops.length)%stops.length)}
 function stroll(i,building){
  const target=doorStop(i);if(target===undefined)return;
  walk(target,false);
  if(building){const at=stops[target];z=1.9;move((at[0]+building[0])/2,(at[1]+building[1])/2-45);}
  announce('At the entrance to plot '+(i+1)+'.');
 }
 const position=()=>{const r=svg?.getBoundingClientRect();return Math.min((r?.width||1)/384,(r?.height||1)/264)*z||1};
 const point=e=>[e.clientX,e.clientY];
 function begin(){
  const [p,q]=[...ptr.values()];
  gesture=p?{mid:q?[(p[0]+q[0])/2,(p[1]+q[1])/2]:p,span:q?Math.max(10,Math.hypot(p[0]-q[0],p[1]-q[1])):0,x,y,z,s:position()}:null;
 }
 host.addEventListener('pointerdown',e=>{if(e.button!==0||ptr.size>=2)return;if(!ptr.size)skipClick=false;ptr.set(e.pointerId,point(e));begin();if(ptr.size>1){skipClick=true;}});
 host.addEventListener('pointermove',e=>{
  if(!ptr.has(e.pointerId)||!gesture)return;
  if(e.pointerType!=='touch'&&e.buttons===0){done(e);return;}
  ptr.set(e.pointerId,point(e));const [p,q]=[...ptr.values()],m=q?[(p[0]+q[0])/2,(p[1]+q[1])/2]:p;
  const delta=m.map((v,i)=>v-gesture.mid[i]);
  if(!skipClick&&Math.hypot(...delta)<5)return;
  skipClick=true;if(!host.hasPointerCapture(e.pointerId))host.setPointerCapture(e.pointerId);
  if(q&&gesture.span)z=limit(gesture.z*Math.hypot(p[0]-q[0],p[1]-q[1])/gesture.span,.85,5);
  const t=orbit(...delta.map(v=>v/gesture.s),-a);move(gesture.x-t[0],gesture.y-t[1]);
 });
 const done=e=>{ptr.delete(e.pointerId);begin()};
 for(const e of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(e,done);
 for(const e of ['pointerup','pointercancel'])window.addEventListener(e,done,true);
 host.addEventListener('click',e=>{if(skipClick&&e.detail){e.stopImmediatePropagation();e.preventDefault();skipClick=false}},true);
 host.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0016))},{passive:false});
 host.addEventListener('keydown',e=>{
  const d={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];
  if(!d)return;e.preventDefault();
  if(mode==='walk'){step(d.some(v=>v>0)?1:-1);return;}
  const t=orbit(...d.map(v=>v/z),-a);move(x+t[0],y+t[1]);
 });
 return {install,zoom,reset,rotate,step,stroll,walkMode:()=>{walk(stop)},get mode(){return mode}};
}
