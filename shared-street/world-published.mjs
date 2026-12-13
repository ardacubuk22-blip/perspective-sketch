// Public display snapshot only. No auth, ownership, source projects or writes.
import {cutoutOK} from '../world/studio-bridge.mjs';
export function parsePublishedGarden(rows){
 if(!Array.isArray(rows)||rows.length>6)throw Error('Invalid public map');
 const result=new Map(),seen=new Set();
 for(const row of rows){
  if(!Number.isInteger(row?.plot)||row.plot<0||row.plot>5||seen.has(row.plot))throw Error('Invalid plot listing');
  seen.add(row.plot);
  if(!cutoutOK(row.art)||typeof row.title!=='string'||row.title.length<1||row.title.length>48||typeof row.artist!=='string'||row.artist.length<1||row.artist.length>80)throw Error('Invalid public artwork');
  result.set('garden-street:'+row.plot,Object.freeze({id:'garden-street:'+row.plot,index:row.plot,art:row.art,title:row.title,artist:row.artist}));
 }
 return result;
}
export const plotQuery=s=>typeof s==='string'&&/^[0-5]$/.test(s)?Number(s):null;
