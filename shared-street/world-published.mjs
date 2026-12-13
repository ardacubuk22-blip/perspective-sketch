// Public display snapshot only. No auth, ownership, source projects or writes.
import {cutoutOK} from '../world/studio-bridge.mjs';
export function parsePublishedGarden(rows){
 if(!Array.isArray(rows)||rows.length>6)throw Error('Invalid public map');
 const result=new Map(),seen=new Set();
 for(const row of rows){
  if(!Number.isInteger(row?.plot)||row.plot<0||row.plot>5||seen.has(row.plot))throw Error('Invalid plot listing');
  seen.add(row.plot);
  if(!cutoutOK(row.art)||typeof row.title!=='string'||row.title.length<1||row.title.length>48||typeof row.artist!=='string'||row.artist.length<1||row.artist.length>80)throw Error('Invalid public artwork');
  result.set('garden-street:'+row.plot,Object.freeze({id:'garden-street:'+row.plot,index:row.plot,art:row.art,title:row.title,artist:row.artist,handle:typeof row.handle==='string'&&/^[a-z][a-z0-9_]{2,23}$/.test(row.handle)?row.handle:null}));
 }
 return result;
}
export const plotQuery=s=>typeof s==='string'&&/^[0-5]$/.test(s)?Number(s):null;

// Discovery is a local projection of the same validated public snapshot, not a user directory.
export function discoverPublished(snapshot,query=''){
 const q=typeof query==='string'?query.slice(0,80).trim().normalize('NFKC').toLocaleLowerCase('en'):'';
 const match=s=>s.normalize('NFKC').toLocaleLowerCase('en').includes(q);
 return [...snapshot.values()].filter(a=>!q||match(a.title)||match(a.artist)||(a.handle&&match('@'+a.handle))).sort((a,b)=>a.index-b.index);
}

// Credit comes only from published artwork. No lookup by private account identifier.
export function artistPortfolio(snapshot,index){
 const selected=snapshot.get('garden-street:'+index);if(!selected)return null;
 const same=selected.handle?[...snapshot.values()].filter(a=>a.handle===selected.handle):[selected];
 const consistent=same.every(a=>a.artist===selected.artist);
 return Object.freeze({name:selected.artist,handle:consistent?selected.handle:null,works:Object.freeze((consistent?same:[selected]).sort((a,b)=>a.index-b.index))});
}
