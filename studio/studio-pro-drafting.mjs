// Original architectural drafting geometry. Scale is for a flat orthographic sheet,
// not a camera-depth measurement. The calibration travels with the drawing.
import {calibrateScale,measureLine,rulerLine} from './studio-precision.mjs';
export const UNITS=['mm','cm','m','in','ft'];
const positive=n=>Number.isFinite(n)&&n>0;
export const validScale=s=>!!s&&typeof s==='object'&&UNITS.includes(s.unit)&&Number.isFinite(s.unitsPerDocumentUnit)&&s.unitsPerDocumentUnit>=1e-6&&s.unitsPerDocumentUnit<=1e6;
export function calibrate(a,b,length,unit){
 const s=calibrateScale(a,b,length,unit);
 return validScale(s)?s:null;
}
export function measurement(a,b,scale){
 if(!validScale(scale))return null;
 return measureLine(a,b,scale);
}
export const formatLength=(n,unit)=>Number.isFinite(n)?(n>=10000||n>0&&n<.001?n.toExponential(2):String(Number(n.toPrecision(5))))+' '+unit:'—';
export function exactLine(a,b,scale,length,angleStepDeg=0){
 if(!validScale(scale)||!positive(length))return null;
 return rulerLine(a,b,{scale,length,angleStepDeg});
}
const point=(x,y)=>({x,y});
const lerp=(a,b,t)=>point(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
export function dimensionQuad(a,b,side=1){
 const l=Math.hypot(b.x-a.x,b.y-a.y);
 if(!Number.isFinite(l)||l<8)return null;
 const h=Math.max(14,Math.min(70,l*.22)),nx=-(b.y-a.y)/l*h*(side<0?-1:1),ny=(b.x-a.x)/l*h*(side<0?-1:1);
 return [a,b,point(b.x+nx,b.y+ny),point(a.x+nx,a.y+ny)];
}
const trace=(ctx,ps)=>{ctx.beginPath();ps.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();};
export function paintDimension(ctx,points,style){
 if(points.length!==4||!validScale(style.scale))return;
 const [a,b,c,d]=points,L=Math.hypot(b.x-a.x,b.y-a.y),H=Math.hypot(d.x-a.x,d.y-a.y);
 if(L<.01||H<.01)return;
 const ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,nx=(d.x-a.x)/H,ny=(d.y-a.y)/H;
 const q=(x,y)=>point(a.x+ux*x+nx*y,a.y+uy*x+ny*y);
 const y=H*.68,tick=Math.min(H*.13,L*.07);
 ctx.save();ctx.strokeStyle=ctx.fillStyle=style.color;ctx.lineWidth=Math.max(.7,Math.min(4,style.width));ctx.lineCap='round';
 for(const x of [0,L]){trace(ctx,[q(x,0),q(x,H*.86)]);trace(ctx,[q(x-tick,y-tick),q(x+tick,y+tick)])}
 trace(ctx,[q(0,y),q(L,y)]);
 const label=formatLength(measurement(a,b,style.scale).length,style.scale.unit),f=Math.max(5,Math.min(32,H*.34,L/Math.max(4,label.length*.68)));
 const m=q(L/2,H*.30);
 ctx.translate(m.x,m.y);let angle=Math.atan2(uy,ux);if(angle>Math.PI/2)angle-=Math.PI;if(angle< -Math.PI/2)angle+=Math.PI;ctx.rotate(angle);
 ctx.font='600 '+f+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,0,0,L*.95);ctx.restore();
}
// Original vector line art, normalized to a 100×100 frame. All symbols remain
// individual selectable objects, not bitmaps or protected third-party artwork.
const ring=(cx,cy,rx,ry=rx,n=32)=>Array.from({length:n+1},(_,i)=>[cx+rx*Math.cos(i*2*Math.PI/n),cy+ry*Math.sin(i*2*Math.PI/n)]);
export const SYMBOLS={
 'person':{name:'Person elevation',paths:[ring(50,10,8),[[50,19],[37,25],[32,49],[38,51],[42,34],[42,57],[38,91],[46,91],[50,62],[55,91],[63,91],[58,57],[58,34],[64,51],[70,48],[63,25],[50,19]]]},
 'tree':{name:'Tree plan',paths:[ring(50,50,43,40,20),ring(50,50,6),...Array.from({length:9},(_,i)=>{let a=i*2*Math.PI/9;return [[50+6*Math.cos(a),50+6*Math.sin(a)],[50+34*Math.cos(a),50+32*Math.sin(a)]]})]},
 'door':{name:'Door swing plan',paths:[[[15,86],[15,16],[22,16],[22,86]],[[15,86],[87,86]],Array.from({length:25},(_,i)=>[15+72*Math.cos(i*Math.PI/48),86-72*Math.sin(i*Math.PI/48)])]},
 'stairs':{name:'Stair plan',paths:[[[18,8],[82,8],[82,92],[18,92],[18,8]],...Array.from({length:8},(_,i)=>[[18,17+i*10],[82,17+i*10]]),[[50,83],[50,17],[39,29],[50,17],[61,29]]]},
 'north':{name:'North arrow',paths:[[[50,9],[29,62],[50,51],[71,62],[50,9]],[[50,51],[50,82]],[[42,96],[42,85],[58,96],[58,85]]]},
 'chair':{name:'Chair plan',paths:[[[18,15],[82,15],[82,87],[18,87],[18,15]],[[26,23],[74,23],[74,70],[26,70],[26,23]],[[18,76],[82,76]],[[18,15],[26,23]],[[82,15],[74,23]]]}
};
export const validSymbol=k=>typeof k==='string'&&Object.hasOwn(SYMBOLS,k);
export function symbolQuad(a,b){
 if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return null;
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(a.x-b.x),h=Math.abs(a.y-b.y),s=Math.min(w,h);
 if(s<12)return null;
 const X=x+(w-s)/2,Y=y+(h-s)/2;return [point(X,Y),point(X+s,Y),point(X+s,Y+s),point(X,Y+s)];
}
export function paintSymbol(ctx,points,style){
 if(points.length!==4||!validSymbol(style.symbol))return;
 const [a,b,,d]=points,w=Math.hypot(b.x-a.x,b.y-a.y),h=Math.hypot(d.x-a.x,d.y-a.y);
 if(w<.01||h<.01)return;
 ctx.save();ctx.strokeStyle=style.color;ctx.lineJoin=ctx.lineCap='round';ctx.lineWidth=style.width;
 for(const path of SYMBOLS[style.symbol].paths)trace(ctx,path.map(([x,y])=>point(a.x+(b.x-a.x)*x/100+(d.x-a.x)*y/100,a.y+(b.y-a.y)*x/100+(d.y-a.y)*y/100)));
 ctx.restore();
}
