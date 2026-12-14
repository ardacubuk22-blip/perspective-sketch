import {paintStroke,affine,makeCanvas} from '../../studio/studio-render.mjs';
import {stabilize} from '../../studio/studio-stabilize.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const presets=[['pencil','Graphite',3,100],['pen','Technical pen',2,100],['construction','Light pencil',1.5,50],['marker','Architect marker',18,45],['soft','Soft shading',30,65],['watercolor','Watercolor wash',25,60],['pastel','Dry pastel',18,80],['foliage','Foliage stamp',32,90],['ruler','Straight edge',2,100],['eraser','Eraser',24,100],['fill','Facade fill',1,85]];
export function hsvHex(h,s,v){h=(h%360+360)%360;s=clamp(s,0,1);v=clamp(v,0,1);const c=v*s,x=c*(1-Math.abs(h/60%2-1)),m=v-c,a=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return '#'+a.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('')}
export function hexHsv(hex){if(!/^#[0-9a-f]{6}$/i.test(hex))return null;const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),v=Math.max(r,g,b),d=v-Math.min(r,g,b);return{h:((d===0?0:v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4)*60+360)%360,s:v?d/v:0,v}}
export function contains(poly,p){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}return inside}
export function snapStroke(pts,vps){const a=pts[0],b=pts.at(-1),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<4)return pts;let best=null,error=1;for(const v of [{x:a.x,y:a.y+1},...vps]){const x=v.x-a.x,y=v.y-a.y,n=Math.hypot(x,y);if(!n)continue;const u=x/n,w=y/n,t=dx*u+dy*w,e=Math.abs(dx*w-dy*u)/len;if(e<error){error=e;best={x:a.x+t*u,y:a.y+t*w,pressure:b.pressure}}}return best&&error<.18?[a,best]:pts}
let softScratch;
const stampCache=new Map();
function stamp(color,kind){
 const key=color+kind;if(stampCache.has(key))return stampCache.get(key);
 const c=makeCanvas(96,96),g=c.getContext('2d'),im=g.createImageData(96,96);const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));let seed=18437;
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
 const u=(x-47.5)/47.5,v=(y-47.5)/47.5,r=Math.hypot(u,v);seed=seed*16807%2147483647;const noise=seed/2147483647;
 let a=0;if(kind==='watercolor'){const edge=.90+.055*Math.sin(Math.atan2(v,u)*7)+.035*Math.cos(Math.atan2(v,u)*11);if(r<edge)a=(.28+.38*Math.exp(-Math.pow((r-edge+.075)*13,2)))*(.72+.28*noise)*clamp((edge-r)*24,0,1)}
 else if(kind==='pastel'){if(r<1)a=Math.pow(1-r,.42)*(.10+.9*noise)}
 else if(kind==='foliage'){const lobes=.74+.15*Math.sin(Math.atan2(v,u)*5)+.07*Math.cos(Math.atan2(v,u)*8);if(r<lobes)a=(.55+.45*noise)*clamp((lobes-r)*15,0,1)}
 const k=(y*96+x)*4;im.data[k]=rgb[0];im.data[k+1]=rgb[1];im.data[k+2]=rgb[2];im.data[k+3]=Math.round(a*255);
 }g.putImageData(im,0,0);if(stampCache.size>=48)stampCache.delete(stampCache.keys().next().value);stampCache.set(key,c);return c
}
export function sampleStroke(pts,spacing){if(!pts.length)return [];const out=[pts[0]];let carry=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],len=Math.hypot(b.x-a.x,b.y-a.y);if(len<.001)continue;for(let d=spacing-carry;d<=len;d+=spacing){const t=d/len;out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,pressure:(a.pressure??.5)+((b.pressure??.5)-(a.pressure??.5))*t});if(out.length>=2500)return out}carry=(carry+len)%spacing}return out}
function textured(ctx,pts,kind,color,width,alpha){
 const tile=stamp(color,kind),samples=sampleStroke(pts,Math.max(1.5,width*(kind==='foliage'?.63:.23)));
 ctx.globalAlpha=alpha*(kind==='watercolor'?.42:kind==='pastel'?.8:1);
 samples.forEach((p,i)=>{const size=width*(.48+.9*p.pressure);ctx.save();ctx.translate(p.x,p.y);if(kind==='foliage')ctx.rotate(i*2.399963);ctx.drawImage(tile,-size/2,-size/2,size,size);ctx.restore()})
}
export function ink(ctx,pts,st,dpr){
 if(pts.length<2)return;
 const k=st.tool||'pencil',color=/^#[a-f0-9]{6}$/i.test(st.color||'')?st.color:'#343943',width=clamp(st.weight||2,1,80),alpha=clamp(st.opacity??1,0,1);
 pts=pts.map(p=>({...p,pressure:p.pressure??.5}));if(!['ruler','eraser','fill'].includes(k))pts=stabilize(pts,st.smoothing??.35,.25);
 ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.lineJoin='round';
 if(k==='fill'){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill()}
 else if(['watercolor','pastel','foliage'].includes(k)){textured(ctx,pts,k,color,width,alpha)}
 else if(['marker','eraser'].includes(k)){if(k==='eraser'){ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1}if(k==='marker')ctx.lineCap='square';ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length-1;i++){const p=pts[i],q=pts[i+1];ctx.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2)}ctx.lineTo(pts.at(-1).x,pts.at(-1).y);ctx.stroke();if(k==='watercolor'){ctx.lineWidth=width*.72;ctx.globalAlpha=alpha*.35;ctx.stroke()}}
 else{ctx.setTransform(1,0,0,1,0,0);const stroke={tool:k==='pencil'||k==='soft'?k:k==='ruler'?'line':'pen',points:pts,style:{width,color},alpha};if(k==='soft'){if(!softScratch||softScratch.width!==ctx.canvas.width||softScratch.height!==ctx.canvas.height)softScratch=makeCanvas(ctx.canvas.width,ctx.canvas.height);const sc=softScratch.getContext('2d');sc.setTransform(1,0,0,1,0,0);sc.clearRect(0,0,softScratch.width,softScratch.height);paintStroke(sc,stroke,affine(dpr));ctx.drawImage(softScratch,0,0)}else{ctx.globalAlpha=k==='pencil'?1:alpha;paintStroke(ctx,stroke,affine(dpr))}}
 ctx.restore()
}
