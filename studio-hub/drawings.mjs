// The Studio page shows the drawings themselves. Read only: opening one hands its id to Studio, nothing is changed here.
import {openLibrary} from '../studio/studio-library.mjs';
import {createLayerStudio,STORAGE_KEY} from '../studio/studio-layers.mjs?v=tools-1';
import {renderDocument} from '../studio/studio-render.mjs?v=tools-3';
const SESSION='psst-library-active-v1',grid=document.getElementById('grid'),mine=document.getElementById('mine');
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
try{const s=JSON.parse(read('ps-proto-v1'));if(s?.mode==='kid')document.querySelector('a.big').href='/learn/horizon/?from=home#studio'}catch{}
const mark=raw=>{let a=0;for(let i=0;i<raw.length;i++)a=Math.imul(a,31)+raw.charCodeAt(i)|0;return raw.length+':'+a};
function open(id){try{id?sessionStorage.setItem(SESSION,id):sessionStorage.removeItem(SESSION)}catch{}location.href='/studio/?resume=1'}
function card(title,id){const b=document.createElement('button'),p=document.createElement('div'),t=document.createElement('span');b.type='button';p.className='ph';t.textContent=title;b.append(p,t);b.onclick=()=>open(id);grid.append(b);mine.hidden=false;return p}
function thumb(slot,raw){
 const d=JSON.parse(raw),size={width:d.width,height:d.height},e=createLayerStudio({...size,largeProject:true});
 if(!e.load({getItem:k=>k===STORAGE_KEY?raw:null}).ok)return;
 const r=renderDocument(e.snapshot().project,260/Math.max(size.width,size.height),size),c=document.createElement('canvas');c.width=r.width;c.height=r.height;c.getContext('2d').drawImage(r,0,0);r.width=r.height=1;slot.replaceWith(c);
}
const step=()=>new Promise(r=>setTimeout(r,0));
// The page last left open is not in the library yet: offer it first.
const auto=read('psst-project-v2-area-v1')??read('psst-project-v2');
try{if(auto&&JSON.parse(auto).layers.some(l=>l.strokes.length)&&read('psst-kept-v1')!==mark(auto)){const s=card('Last drawing',null);await step();thumb(s,auto)}}catch{}
try{
 const lib=await openLibrary(),rows=await lib.list();let from=0;
 const more=document.createElement('button');more.type='button';more.style.cssText='min-height:64px;padding:0 12px;text-align:center';
 const page=async()=>{more.remove();const part=rows.slice(from,from+8);from+=8;const slots=part.map(r=>[r,card(r.title,r.id)]);if(from<rows.length){more.textContent='Show more ('+(rows.length-from)+')';grid.append(more)}
  for(const [r,s] of slots){await step();try{const x=await lib.read(r.id);if(x&&x.raw.length<1500000)thumb(s,x.raw)}catch{}}};
 more.onclick=page;if(rows.length)await page();
}catch{}
