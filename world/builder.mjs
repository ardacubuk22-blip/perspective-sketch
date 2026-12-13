import {pose,objectTransform} from './city-object.mjs';
import {imageOK,artImageOK,validProject} from './studio-bridge.mjs?v=city-object-1';
export const KEY='ps-city-builder-v2', LEGACY_KEY='ps-city-builder-v1', DISTRICTS=['Garden Quarter','Design Avenue','Creative Heights'], COLORS=['#263d40','#a63f36','#456f83','#66836b','#bd9051','#744c7c','#d9c6a3'];
const validId=id=>Number.isInteger(id)&&id>=0&&id<18;
const point=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=640);
export const length=p=>p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
export function validStroke(a){return !!a&&COLORS.includes(a.color)&&[3,7,16].includes(a.width)&&Array.isArray(a.points)&&a.points.length>=2&&a.points.length<=128&&a.points.every(point)&&length(a.points)>=6;}
export const fresh=()=>({version:1,plots:{}});
const validInk=ink=>Array.isArray(ink)&&ink.length>=1&&ink.length<=40&&ink.every(validStroke);
const copyInk=ink=>ink.map(a=>({color:a.color,width:a.width,points:a.points.map(q=>[...q])}));
export function validate(raw){
 const s=fresh();if(raw?.version!==1||!raw.plots||typeof raw.plots!=='object')return s;
 for(let id=0;id<18;id++){
  const p=raw.plots[id];if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>48)continue;
  const outside=artImageOK(p.image)?{image:p.image,...(validProject(p.project)?{project:p.project}:{})}:validInk(p.ink)?{ink:copyInk(p.ink)}:null;
  if(outside)s.plots[id]={name:p.name.trim(),...outside,...(p.pose&&typeof p.pose==='object'?{pose:pose(p.pose)}:{}),...(validInk(p.inside)?{inside:copyInk(p.inside)}:{})};
 }
 return s;
}
// Do not overwrite a save if a damaged exterior or interior was rejected on read.
export function dropped(raw,s){
 if(!raw||typeof raw!=='object'||raw.version!==1||!raw.plots||typeof raw.plots!=='object')return true;
 return Object.keys(raw.plots).some(id=>raw.plots[id]&&(!s.plots[id]||(Object.hasOwn(raw.plots[id],'inside')&&!s.plots[id].inside)));
}
export function built(s,d){return Object.keys(s.plots).filter(id=>Math.floor(Number(id)/6)===d).length;}
export function unlocked(s,d){return Number.isInteger(d)&&d>=0&&d<3&&(d===0||Array.from({length:d},(_,i)=>built(s,i)>=4).every(Boolean));}
export function add(ink,a){return ink.length<40&&validStroke(a)?[...ink,{color:a.color,width:a.width,points:a.points.map(q=>[...q])}]:ink;}
export function place(s,id,name,ink){if(!validId(id)||!unlocked(s,Math.floor(id/6))||typeof name!=='string'||!name.trim()||name.trim().length>48||!Array.isArray(ink)||!ink.length||ink.length>40||!ink.every(validStroke))return s;return validate({version:1,plots:{...s.plots,[id]:{name:name.trim(),ink,pose:s.plots[id]?.pose,inside:s.plots[id]?.inside}}});}
export function placeImage(s,id,name,image,project=null){if(!validId(id)||!unlocked(s,Math.floor(id/6))||typeof name!=='string'||!name.trim()||name.trim().length>48||!artImageOK(image))return s;return validate({version:1,plots:{...s.plots,[id]:{name:name.trim(),image,project,pose:s.plots[id]?.pose,inside:s.plots[id]?.inside}}});}
export function placeInterior(s,id,ink){
 if(!validId(id)||!s.plots[id]||!unlocked(s,Math.floor(id/6))||!validInk(ink))return s;
 return {...s,plots:{...s.plots,[id]:{...s.plots[id],inside:copyInk(ink)}}};
}
export function move(s,from,to){if(!validId(from)||!validId(to)||!s.plots[from]||s.plots[to]||Math.floor(from/6)!==Math.floor(to/6)||!unlocked(s,Math.floor(to/6)))return s;const plots={...s.plots,[to]:s.plots[from]};delete plots[from];return {...s,plots};}
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function inkSVG(ink){return ink.map(a=>'<path d="M'+a.points.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L')+'" fill="none" stroke="'+a.color+'" stroke-width="'+a.width+'" stroke-linecap="round" stroke-linejoin="round"/>').join('');}
export function setPose(s,id,value){
 if(!validId(id)||!s.plots[id]||!unlocked(s,Math.floor(id/6)))return s;
 return {...s,plots:{...s.plots,[id]:{...s.plots[id],pose:pose(value)}}};
}
export function cityObject(p,x,y){
 if(p.image)return '<g data-city-art="true" transform="'+objectTransform(x,y,p.pose)+'"><image href="'+p.image+'" '+(imageOK(p.image)?'data-legacy-paper ':'')+'x="-62" y="-108" width="124" height="108" preserveAspectRatio="xMidYMax meet"/></g>';
 const pts=p.ink.flatMap(a=>a.points),xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
 const margin=Math.max(...p.ink.map(a=>a.width))/2,k=Math.min(124/Math.max(20,r-l+2*margin),108/Math.max(20,b-t+2*margin),2);
 return '<g data-city-art="true" transform="'+objectTransform(x,y,p.pose)+'"><g transform="scale('+k+') translate('+(-(l+r)/2)+' '+(-b-margin)+')">'+inkSVG(p.ink)+'</g></g>';
}
export function plotCenter(id){const i=id%6,row=Math.floor(i/2),col=i%2;return [230+col*218-row*42,145+row*128+col*31];}
export function mapSVG(s,d,moving=null,embedded=false){const cells=Array.from({length:6},(_,i)=>{const id=d*6+i,[x,y]=plotCenter(id);return {id,x,y};}).sort((a,b)=>a.y-b.y);
return '<svg class="expansion-map" viewBox="0 0 660 510" role="group" aria-label="Choose a city plot">'+(embedded?'':'<defs><linearGradient id="exp-sky" x2="0" y2="1"><stop stop-color="#416b79"/><stop offset="1" stop-color="#c8cdb1"/></linearGradient></defs><rect width="660" height="510" rx="10" fill="url(#exp-sky)"/><path d="M0 180L100 75 209 155 330 80 460 140 565 90 660 178V510H0Z" fill="#63877d"/>')+'<path d="M25 250L352 69 638 222 310 481Z" fill="#9eaf88" stroke="#526d61" stroke-width="3"/><path d="M60 394L396 112 434 130 98 413Z" fill="#687d7b"/>'+cells.map(({id,x,y})=>{const p=s.plots[id],disabled=moving!==null&&!!p;return '<g class="city-plot '+(p?'occupied':'vacant')+(disabled?' unavailable':'')+'" data-plot="'+id+'" role="button" tabindex="'+(disabled?'-1':'0')+'" aria-disabled="'+disabled+'" aria-label="'+esc(p?'Edit '+p.name:'Build on plot '+(id%6+1))+'"><path d="M'+(x-82)+' '+y+'l82 -40 82 40 -82 40Z" fill="'+(p?'#e2d0a8':'#c1d1a6')+'" stroke="#415c55" stroke-width="2"/><path d="M'+(x-82)+' '+y+'l82 40 82 -40v7l-82 40 -82 -40Z" fill="#718d76"/>'+(p?cityObject(p,x,y):'<circle cx="'+x+'" cy="'+y+'" r="18" fill="#f2e5bb" stroke="#59766b"/><path d="M'+(x-8)+' '+y+'h16m-8 -8v16" stroke="#3f625a" stroke-width="2.5"/>')+'<text x="'+x+'" y="'+(y+25)+'" text-anchor="middle" font-size="12" fill="#263d40">'+esc(p?p.name.slice(0,15):'Plot '+(id%6+1))+'</text><path class="plot-hit" d="M'+(x-82)+' '+y+'l82 -40 82 40 -82 40Z" fill="transparent"/></g>';}).join('')+'</svg>';}
