import {validScale,validSymbol} from './studio-pro-drafting.mjs?v=architecture-pro-2';
import {validLabel} from './studio-architecture-pro.mjs';
import {validArea} from './studio-area.mjs';
import {createGeometry,moveVP,constrainLine} from './studio-geometry.mjs';
export const STORAGE_KEY='psst-project-v1';
const ART=['marker','wash','glow','ribbon','halftone','rainbow','foliage','chain','stamp'];
const TOOLS=['pencil','pen','line','eraser','soft','gradient-linear','gradient-radial',...ART];
const needsStyle=t=>t==='soft'||gradient(t)||ART.includes(t);
const gradient=t=>t==='gradient-linear'||t==='gradient-radial';
const copy=x=>JSON.parse(JSON.stringify(x));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Optional per-stroke style (Claude, pending ChatGPT review): width in document units, colour as #rrggbb.
// Optional extras: opacity below 1, and kind (which chain or stamp). Both are left out of the file when not used.
export const validStyle=st=>st==null||(typeof st==='object'&&Number.isFinite(st.width)&&st.width>=.5&&st.width<=200&&typeof st.color==='string'&&/^#[0-9a-fA-F]{6}$/.test(st.color)&&(st.opacity===undefined||Number.isFinite(st.opacity)&&st.opacity>=.05&&st.opacity<=1)&&(st.kind===undefined||typeof st.kind==='string'&&/^[a-z-]{2,24}$/.test(st.kind))&&(st.kind==='sheet-text'?validLabel(st.text,st.font):st.text===undefined&&st.font===undefined)&&(st.kind==='dimension'?validScale(st.scale):st.scale===undefined)&&(st.kind==='arch-symbol'?validSymbol(st.symbol):st.symbol===undefined));
export const packStyle=st=>({width:st.width,color:st.color,...(st.opacity!==undefined&&st.opacity<1?{opacity:st.opacity}:{}),...(st.kind?{kind:st.kind}:{}),...(st.kind==='sheet-text'?{text:st.text,font:st.font}:{}),...(st.kind==='dimension'?{scale:{...st.scale}}:{}),...(st.kind==='arch-symbol'?{symbol:st.symbol}:{})});
// Strokes that were moved with Select may hang over the page edge (marked "moved") and carry their eraser holes ("cuts").
const near=(p,w,h)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=-w&&p.y>=-h&&p.x<=2*w&&p.y<=2*h;
const validMoved=(p,w,h)=>near(p,w,h)&&Number.isFinite(p.pressure)&&p.pressure>=0&&p.pressure<=1;
const validCuts=(c,w,h)=>c===undefined||(Array.isArray(c)&&c.length<=200&&c.every(k=>k&&Number.isFinite(k.width)&&k.width>=.5&&k.width<=400&&Array.isArray(k.points)&&k.points.length>=2&&k.points.length<=20000&&k.points.every(p=>near(p,2*w,2*h))));
const validPoint=(p,w,h)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.y>=0&&p.x<=w&&p.y<=h&&Number.isFinite(p.pressure)&&p.pressure>=0&&p.pressure<=1;
export function pagePoint(event,rect,page){
 if(!event||!rect||!page||![event.clientX,event.clientY,rect.left,rect.top,rect.width,rect.height,page.width,page.height].every(Number.isFinite)||Math.min(rect.width,rect.height,page.width,page.height)<=0)return null;
 const s=Math.min(rect.width/page.width,rect.height/page.height),ox=rect.left+(rect.width-page.width*s)/2,oy=rect.top+(rect.height-page.height*s)/2;
 return {x:clamp((event.clientX-ox)/s,0,page.width),y:clamp((event.clientY-oy)/s,0,page.height),pressure:event.pointerType==='pen'&&Number.isFinite(event.pressure)?clamp(event.pressure,0,1):.5};
}
export function createStudio({width=1200,height=1600,largeProject=false}={}){
 const maxBytes=largeProject===true?6000000:3000000,maxPoints=largeProject===true?200000:100000,maxStrokes=largeProject===true?4000:2000;
 let style=null;
 let project={version:1,width,height,geometry:createGeometry({width,height}),grid:false,guide:true,assist:false,strokes:[]},redo=[],active=null,tool='pencil',dirty=false;
 const snap=()=>({project:copy(project),tool,active:active?copy(active):null,canUndo:project.strokes.length>0&&!active,canRedo:redo.length>0&&!active,dirty});
 function begin(id,point){
  if(active||(needsStyle(tool)&&!style)||!Number.isInteger(id)||!validPoint(point,width,height)||project.strokes.length>=maxStrokes)return false;
  active={id,tool,style:style?{...style}:null,raw:[copy(point)],points:[copy(point)],assisted:false,family:null,geometry:copy(project.geometry),assist:project.assist};return true;
 }
 function sample(id,point){
  if(!active||active.id!==id||!validPoint(point,width,height)||active.raw.length>=20000)return false;
  const s=active,last=s.raw.at(-1);if(last.x===point.x&&last.y===point.y&&last.pressure===point.pressure)return false;
  if(gradient(s.tool))s.raw=[s.raw[0],copy(point)];else s.raw.push(copy(point));
  if(s.tool==='line'){
   const start=s.raw[0],r=constrainLine(s.geometry,start,point,{assist:s.assist,lockedFamily:s.family});
   s.family=r.family;s.assisted=r.assisted;s.points=[copy(start),{...r.end,pressure:point.pressure}];
  }else if(gradient(s.tool))s.points=[copy(s.raw[0]),copy(point)];
  else s.points.push(copy(point));
  return true;
 }
 function end(id,point){
  if(!active||active.id!==id)return false;if(point)sample(id,point);
  const s=active;active=null;
  if(s.points.length<2||!s.points.some(p=>p.x!==s.points[0].x||p.y!==s.points[0].y))return false;
  const {tool,raw,points,assisted,family}=s;
  project.strokes.push(s.style?{tool,raw,points,assisted,family,style:s.style}:{tool,raw,points,assisted,family});redo=[];dirty=true;return true;
 }
 function cancel(id){if(!active||active.id!==id)return false;active=null;return true;}
 function setStyle(st){if(active||!validStyle(st))return false;style=st?packStyle(st):null;return true;}
 function setTool(t){if(active||!TOOLS.includes(t))return false;tool=t;return true;}
 function setToggle(k,v){if(active||!['grid','guide','assist'].includes(k)||typeof v!=='boolean')return false;project[k]=v;dirty=true;return true;}
 function setMode(mode){if(active||![1,2,3,4,5].includes(mode))return false;project.geometry=createGeometry({width,height,mode});dirty=true;return true;}
 function setVP(i,p){if(active)return false;const next=moveVP(project.geometry,i,p);if(next===project.geometry)return false;project.geometry=next;dirty=true;return true;}
 function undo(){if(active||!project.strokes.length)return false;redo.push(project.strokes.pop());dirty=true;return true;}
 function reapply(){if(active||!redo.length)return false;project.strokes.push(redo.pop());dirty=true;return true;}
 function save(storage){
  if(active)return {ok:false,reason:'active-stroke'};
  try{const raw=JSON.stringify(project);if(raw.length>maxBytes||project.strokes.reduce((n,s)=>n+s.raw.length+s.points.length,0)>maxPoints)return {ok:false,reason:'size-limit'};storage.setItem(STORAGE_KEY,raw);dirty=false;return {ok:true};}catch(e){return {ok:false,reason:'storage-unavailable'};}
 }
 function load(storage){
  if(active)return {ok:false,reason:'active-stroke'};
  try{const raw=storage.getItem(STORAGE_KEY);if(raw==null)return {ok:false,reason:'missing'};if(raw.length>maxBytes)return {ok:false,reason:'size-limit'};const d=JSON.parse(raw);
   if(d.version!==1||d.width!==width||d.height!==height||!d.geometry||![1,2,3,4,5].includes(d.geometry.mode)||!['grid','guide','assist'].every(k=>typeof d[k]==='boolean')||!Array.isArray(d.strokes)||d.strokes.length>maxStrokes)return {ok:false,reason:'invalid'};
   const g=createGeometry({width,height,mode:d.geometry.mode});
   if(!Array.isArray(d.geometry.vps)||d.geometry.vps.length!==g.vps.length||!Number.isFinite(d.geometry.horizon)||!d.geometry.vps.every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=-8*width&&v.x<=9*width&&v.y>=-8*height&&v.y<=9*height)||d.geometry.vps.slice(0,2).some(v=>v.y!==d.geometry.horizon)||d.geometry.horizon< -2*height||d.geometry.horizon>3*height|| (g.mode>=2&&g.mode<=3&&d.geometry.vps[1].x-d.geometry.vps[0].x<.08*width-1e-7)||(g.mode===3&&Math.abs(d.geometry.vps[2].y-d.geometry.horizon)<.1*height-1e-7))return {ok:false,reason:'invalid-geometry'};
   if(g.mode>=4&&(d.geometry.projection!==g.projection||d.geometry.horizon!==g.horizon||d.geometry.center?.x!==g.center.x||d.geometry.center?.y!==g.center.y||d.geometry.radius!==g.radius||d.geometry.width!==width||d.geometry.height!==height))return {ok:false,reason:'invalid-projection'};
   let total=0;
   const clean=[];for(const s of d.strokes){
    if(!s||!(TOOLS.includes(s.tool)||s.tool==='fill')||typeof s.assisted!=='boolean'||![null,'vp1','vp2','vp3','horizontal','vertical','x','y','z'].includes(s.family)||!Array.isArray(s.raw)||!Array.isArray(s.points)||s.raw.length<2||s.points.length<2||s.raw.length>20000||s.points.length>20000||!s.raw.every(p=>(s.moved===true?validMoved:validPoint)(p,width,height))||!s.points.every(p=>(s.moved===true?validMoved:validPoint)(p,width,height))||!validStyle(s.style)||!validCuts(s.cuts,width,height))return {ok:false,reason:'invalid-stroke'};
    if(needsStyle(s.tool)&&(!s.style||s.assisted||s.family!==null))return {ok:false,reason:'invalid-art-stroke'};
    if(gradient(s.tool)&&(s.points.length!==2||s.points[0].x!==s.raw[0].x||s.points[0].y!==s.raw[0].y||s.points[1].x!==s.raw.at(-1).x||s.points[1].y!==s.raw.at(-1).y||(s.points[0].x===s.points[1].x&&s.points[0].y===s.points[1].y)))return {ok:false,reason:'invalid-gradient'};
    if(['sheet-text','dimension','arch-symbol'].includes(s.style?.kind)&&(s.tool!=='fill'||s.points.length!==4))return {ok:false,reason:'invalid-label'};
     if(s.tool==='fill'&&(!s.style||s.assisted||s.family!==null||!(s.moved===true?validArea(s.points.map(p=>({x:p.x+width,y:p.y+height})),3*width,3*height):validArea(s.points,width,height))||s.raw.length!==s.points.length||s.raw.some((p,i)=>p.x!==s.points[i].x||p.y!==s.points[i].y)))return {ok:false,reason:'invalid-area'};
    total+=s.raw.length+s.points.length+(s.cuts||[]).reduce((n,c)=>n+c.points.length,0);if(total>maxPoints)return {ok:false,reason:'size-limit'};
    clean.push({tool:s.tool,raw:s.raw.map(({x,y,pressure})=>({x,y,pressure})),points:s.points.map(({x,y,pressure})=>({x,y,pressure})),assisted:s.assisted,family:s.family,...(s.style?{style:packStyle(s.style)}:{}),...(s.moved===true?{moved:true}:{}),...(s.cuts?.length?{cuts:s.cuts.map(c=>({width:c.width,points:c.points.map(({x,y})=>({x,y}))}))}:{})});
   }
   project={version:1,width,height,geometry:{...g,vps:d.geometry.vps.map(({x,y})=>({x,y})),horizon:d.geometry.horizon},grid:d.grid,guide:d.guide,assist:d.assist,strokes:clean};redo=[];dirty=false;return {ok:true};
  }catch(e){return {ok:false,reason:'storage-or-parse-error'};}
 }
 return {snapshot:snap,tool:()=>tool,style:()=>style?{...style}:null,activeTip:()=>active?{id:active.id,tool:active.tool,style:active.style?{...active.style}:null,assisted:active.assisted,family:active.family,points:(active.tool==='line'||gradient(active.tool))?active.points.map(p=>({...p})):null}:null,setStyle,begin,sample,end,cancel,setTool,setToggle,setMode,setVP,undo,redo:reapply,save,load};
}

