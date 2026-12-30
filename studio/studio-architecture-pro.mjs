import {facadeMap} from './studio-perspective-repeat.mjs?v=productivity-1';
// Architecture rendering presets. Document-space, deterministic, resolution-independent.
// No image downloads, random global state, or raster data in project files.
export const MATERIALS = {
  concrete: {name:'Concrete',color:'#B1B0A8'},
  timber: {name:'Timber',color:'#A98257'},
  glazing: {name:'Glass',color:'#638590'},
  metal: {name:'Brushed metal',color:'#86939B'},
  stone: {name:'Stone panels',color:'#D4C5AB'},
  shade: {name:'Soft surface shadow',color:'#536476'},
  reflection: {name:'Soft reflection',color:'#D8E9E9'}
};
export const ARCH_PRESETS = {
  'detail-ink':{name:'Detail ink',tool:'pen',width:2,color:'#293039',opacity:100},
  'contour-ink':{name:'Contour ink',tool:'pen',width:7,color:'#202B31',opacity:100},
  'construction':{name:'Construction',tool:'pencil',width:3,color:'#798C94',opacity:55},
  'graphite-tone':{name:'Graphite tone',tool:'pencil',width:34,color:'#454A52',opacity:38},
  'architect-marker':{name:'Architect marker',tool:'marker',width:30,color:'#A99C86',opacity:45},
  'glass-wash':{name:'Glass wash',tool:'wash',width:64,color:'#628999',opacity:45},
  'ambient-shadow':{name:'Ambient shadow',tool:'soft',width:120,color:'#405765',opacity:28}
};
const fonts={sans:'system-ui, sans-serif',serif:'Georgia, serif',mono:'ui-monospace, monospace'};
export const validLabel = (text,font) => typeof text==='string' && text.trim().length>0 && text.length<=80 && !/[\u0000-\u001f\u007f]/.test(text) && Object.hasOwn(fonts,font);
export function labelBox(p,size,text,page,measure) {
  if(!validLabel(text,'sans')||!Number.isFinite(size)||size<8||size>160) return null;
  const w=Math.max(size*.3,Math.min(page.width-p.x,Number(measure)+size*.12)),h=size*1.28;
  if(!Number.isFinite(w)||w<size*.3||p.x<0||p.y<0||p.y+h>page.height||p.x+w>page.width)return null;
  return [{x:p.x,y:p.y},{x:p.x+w,y:p.y},{x:p.x+w,y:p.y+h},{x:p.x,y:p.y+h}];
}
export const fontFor=(font,size)=>'600 '+size+'px '+(fonts[font]||fonts.sans);
const rgba=(color,a)=>'rgba('+[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)).join(',')+','+a+')';
const polygon=(ctx,ps)=>{ctx.beginPath();ps.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath()};
const seed=(n)=>{let x=n|0;return()=>{x=Math.imul(x,1664525)+1013904223|0;return(x>>>0)/4294967296}};
const extent=ps=>({x0:Math.min(...ps.map(p=>p.x)),x1:Math.max(...ps.map(p=>p.x)),y0:Math.min(...ps.map(p=>p.y)),y1:Math.max(...ps.map(p=>p.y))});
function line(c,x1,y1,x2,y2){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
export function paintArchitectureFill(c,st,X){
 const k=st.style?.kind,ps=st.points,color=st.style?.color;
 if(k!=='sheet-text'&&!Object.hasOwn(MATERIALS,k))return false;
 c.save();c.transform(X.a,X.b,X.c,X.d,X.e,X.f);
 if(k==='sheet-text'){
   if(ps.length!==4||!validLabel(st.style.text,st.style.font)){c.restore();return true}
   const [a,b,,d]=ps,w=Math.hypot(b.x-a.x,b.y-a.y),h=Math.hypot(d.x-a.x,d.y-a.y);
   if(w>.01&&h>.01){c.transform((b.x-a.x)/w,(b.y-a.y)/w,(d.x-a.x)/h,(d.y-a.y)/h,a.x,a.y);c.fillStyle=color;c.textBaseline='top';c.font=fontFor(st.style.font,h/1.28);c.fillText(st.style.text,h*.035,h*.045,w-h*.035)}
   c.restore();return true;
 }
 const {x0,x1,y0,y1}=extent(ps),w=x1-x0,h=y1-y0;
 if(w<=0||h<=0){c.restore();return true}
 polygon(c,ps);c.clip();
 const g=c.createLinearGradient(x0,y0,x1,y1);
 if(k==='shade'||k==='reflection'){
   g.addColorStop(0,rgba(color,k==='shade'?.84:.88));g.addColorStop(1,rgba(color,0));
   c.fillStyle=g;c.fillRect(x0,y0,w,h);c.restore();return true;
 }
 c.fillStyle=color;c.fillRect(x0,y0,w,h);
 const lighting=c.createLinearGradient(x0,y0,x1,y1);
 lighting.addColorStop(0,'rgba(255,255,255,.22)');lighting.addColorStop(.55,'rgba(255,255,255,0)');lighting.addColorStop(1,'rgba(10,20,30,.20)');
 c.fillStyle=lighting;c.fillRect(x0,y0,w,h);
 const random=seed(Math.round(w*17+h*13)); // stable at different viewport transforms
 const q=Math.max(6,Math.min(w,h)/45),step=Math.max(q,w/180,h/180),map=facadeMap(ps);
 const uvLine=(u,v,U,V)=>{const a=map(u,v),b=map(U,V);line(c,a.x,a.y,b.x,b.y)};
 if(k==='concrete'){
   const n=Math.min(1800,Math.max(50,Math.round(w*h/(step*step)*.8)));
   for(let i=0;i<n;i++){const x=x0+random()*w,y=y0+random()*h,r=step*(.08+random()*.24);c.fillStyle=i%3?'rgba(20,26,24,.065)':'rgba(255,255,255,.21)';c.fillRect(x,y,r,r)}
 }
 if(k==='timber'){
   c.lineWidth=Math.max(.6,q*.10);
   for(let i=x0;i<x1;i+=step*.72){c.strokeStyle=random()<.5?'rgba(60,29,9,.19)':'rgba(255,233,186,.22)';c.beginPath();c.moveTo(i,y0);c.bezierCurveTo(i+q*(random()-.5),y0+h*.3,i-q*(random()-.5),y0+h*.7,i,y1);c.stroke()}
   c.strokeStyle='rgba(45,30,16,.28)';c.lineWidth=q*.14;
   if(map){for(let u=0;u<1;u+=.10)uvLine(u,0,u,1)}else for(let x=x0;x<x1;x+=step*6)line(c,x,y0,x,y1);
 }
 if(k==='glazing'){
   const sky=c.createLinearGradient(x0,y0,x0,y1);sky.addColorStop(0,'rgba(217,240,249,.38)');sky.addColorStop(.62,'rgba(26,56,71,.25)');sky.addColorStop(1,'rgba(185,214,213,.16)');c.fillStyle=sky;c.fillRect(x0,y0,w,h);
   c.strokeStyle='rgba(238,251,255,.25)';c.lineWidth=q*.55;
   if(map){for(let u=0;u<1;u+=.18)uvLine(u,1,Math.min(1,u+.38),0)}else for(let x=x0-h*.65;x<x1;x+=step*9)line(c,x,y1,x+h*.65,y0);
 }
 if(k==='metal'){
   c.lineWidth=Math.max(.55,q*.06);for(let y=y0;y<y1;y+=step*.28){c.strokeStyle=random()<.45?'rgba(255,255,255,.16)':'rgba(10,25,40,.12)';line(c,x0,y,x1,y)}
   const glint=c.createLinearGradient(x0,y0,x1,y0);glint.addColorStop(0,'rgba(255,255,255,0)');glint.addColorStop(.48,'rgba(255,255,255,.24)');glint.addColorStop(.7,'rgba(255,255,255,0)');glint.addColorStop(1,'rgba(0,0,0,.15)');c.fillStyle=glint;c.fillRect(x0,y0,w,h)
 }
 if(k==='stone'){
   const tile=Math.max(35,q*7);c.strokeStyle='rgba(58,48,35,.22)';c.lineWidth=Math.max(.7,q*.11);
   if(map){const rows=8,cols=7;for(let r=0;r<rows;r++){const v=r/rows;uvLine(0,v,1,v);for(let u=(r%2)*.5/cols;u<1;u+=1/cols)uvLine(u,v,u,(r+1)/rows)}}else for(let y=y0,i=0;y<y1;y+=tile*.64,i++){line(c,x0,y,x1,y);for(let x=x0+(i%2)*tile*.5;x<x1;x+=tile)line(c,x,y,x,y+tile*.64)}
 }
 c.restore();return true;
}
