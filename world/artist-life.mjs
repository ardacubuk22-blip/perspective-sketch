// Artist Life: local character and private curation. Never uploads artwork.
import {DB_NAME} from '../studio/studio-library.mjs';
import {drawingPreview} from '../living-universe.mjs';
export const EXHIBITION_KEY='ps-artist-life-exhibition-v1';
const validId=id=>typeof id==='string'&&/^p-[0-9a-f-]{16,64}$/i.test(id);
const skins=['#F4D2B2','#DCA27D','#A96D4D','#704936'],hairs=['#302A2A','#79513C','#C19A59','#B85E45'],shirts=['#76958A','#C58A73','#667FAD','#D9AC53'];
export function artistProfile(storage){
 try{const p=JSON.parse(storage.getItem('ps-proto-v1')||'null'),a=p?.artistAvatar||{},idx=(k,n)=>Number.isInteger(a[k])&&a[k]>=0&&a[k]<n?a[k]:0;
  return {adult:p?.mode==='adult',skin:skins[idx('skin',4)],hair:hairs[idx('hair',4)],shirt:shirts[idx('shirt',4)],style:idx('style',3),hat:idx('hat',2)};
 }catch{return {adult:false,skin:skins[0],hair:hairs[0],shirt:shirts[0],style:0,hat:0}}
}
export function artistFigure(p,x=0,y=0,scale=1){
 const hair=['M-13 -75Q-16 -96 0 -96Q17 -95 14 -74L5 -85 -4 -82 -11 -74Z','M-15 -65V-82Q-17 -98 0 -98Q18 -98 16 -80V-65L10 -69V-83Q0 -93 -10 -83V-67Z','M-13 -77Q-16 -97 1 -96Q17 -98 15 -76L7 -86 -4 -83Z'][p.style]||'';
 return '<g class="life-figure" data-artist-avatar="true" transform="translate('+x+' '+y+') scale('+scale+')" aria-hidden="true"><ellipse rx="21" ry="7" fill="#213d3c" opacity=".3"/><path d="M-10 -34L-10 -5M10 -34L10 -5" stroke="#354c55" stroke-width="10" stroke-linecap="round"/><path d="M-13 -4H-5M6 -4H15" stroke="#25343b" stroke-width="7" stroke-linecap="round"/><path d="M-19 -58L-26 -34M19 -58L25 -34" stroke="'+p.shirt+'" stroke-width="9" stroke-linecap="round"/><rect x="-19" y="-64" width="38" height="35" rx="10" fill="'+p.shirt+'"/><path d="M-8 -61V-36H8V-61" fill="#efe3c4" opacity=".9"/><rect x="-5" y="-69" width="10" height="11" rx="3" fill="'+p.skin+'"/><ellipse cy="-80" rx="14" ry="16" fill="'+p.skin+'"/><path d="'+hair+'" fill="'+p.hair+'"/>'+(p.style===2?'<circle cx="11" cy="-96" r="6" fill="'+p.hair+'"/>':'')+(p.hat?'<path d="M-16 -91Q-18 -104 2 -102Q19 -102 17 -90Z" fill="'+p.shirt+'"/>':'')+'<circle cx="-5" cy="-80" r="1.5" fill="#302a2a"/><circle cx="5" cy="-80" r="1.5" fill="#302a2a"/><path d="M-3 -73Q0 -71 3 -73" fill="none" stroke="#734e43" stroke-width="1.3"/><path d="M24 -33L31 -52" stroke="#e6be78" stroke-width="3" stroke-linecap="round"/></g>';
}
export function readExhibition(storage){
 try{const raw=storage.getItem(EXHIBITION_KEY);if(raw===null)return {raw,title:'My exhibition',ids:[],ok:true};
  const d=JSON.parse(raw);if(d?.version!==1||typeof d.title!=='string'||!d.title.trim()||d.title.length>64||!Array.isArray(d.ids)||d.ids.length>6||!d.ids.every(validId)||new Set(d.ids).size!==d.ids.length)throw Error('invalid');
  return {raw,title:d.title,ids:d.ids,ok:true};
 }catch{return {raw:null,title:'My exhibition',ids:[],ok:false}}
}
export function saveExhibition(storage,prior,title,ids,available){
 if(!artistProfile(storage).adult||!prior?.ok)return false;
 if(typeof title!=='string'||!title.trim()||title.trim().length>64||!Array.isArray(ids)||ids.length<1||ids.length>6||new Set(ids).size!==ids.length||!ids.every(id=>validId(id)&&available.has(id)))return false;
 try{if(storage.getItem(EXHIBITION_KEY)!==prior.raw)return false;storage.setItem(EXHIBITION_KEY,JSON.stringify({version:1,title:title.trim(),ids}));return true}catch{return false}
}
export function exhibitionDrawings(storage, factory=globalThis.indexedDB,selected=[]){
 if(!artistProfile(storage).adult||!factory)return Promise.resolve([]);
 return new Promise(resolve=>{
  let db=null,finished=false;const end=rows=>{if(finished)return;finished=true;clearTimeout(timer);db?.close();resolve(rows)};
  const timer=setTimeout(()=>end([]),3000);
  try{const req=factory.open(DB_NAME);req.onupgradeneeded=()=>{req.transaction.abort();end([])};req.onerror=req.onblocked=()=>end([]);
   req.onsuccess=()=>{db=req.result;if(finished){db.close();return}
    try{const tx=db.transaction('projects','readonly'),q=tx.objectStore('projects').openCursor();let rows=[];
     tx.onabort=tx.onerror=()=>end([]);
     q.onsuccess=()=>{const c=q.result;if(!c){end(rows);return}const r=c.value;
      if(validId(r?.id)&&typeof r.title==='string'&&Number.isFinite(r.updated)&&typeof r.raw==='string'){
       rows.push({id:r.id,title:r.title.slice(0,80),updated:r.updated,raw:r.raw.length<=800000?r.raw:null});
       rows.sort((a,b)=>Number(selected.includes(b.id))-Number(selected.includes(a.id))||b.updated-a.updated);rows=rows.slice(0,12);
      }c.continue();
     };
    }catch{end([])}
   };
  }catch{end([])}
 });
}
export {drawingPreview};
