import {KEY,LEGACY_KEY,validate,dropped} from './builder.mjs?v=city-object-1';
import {cutoutOK} from './studio-bridge.mjs?v=city-object-1';
import {readStored,protect} from './recovery.mjs';
export const OBJECT_KEY='ps-city-builder-v3';

export function openCityStorage(storage){
 const newer=readStored(storage,OBJECT_KEY);
 const hasNew=newer.raw!==null||newer.unreadable;
 const current=hasNew?newer:readStored(storage,KEY);
 const inherits=!hasNew&&current.raw===null&&!current.unreadable;
 const source=inherits?readStored(storage,LEGACY_KEY):current;
 const state=validate(source.parsed);
 const damaged=source.unreadable||(source.raw!==null&&dropped(source.parsed,state));
 const guard=inherits?{ok:!source.unreadable||source.raw!==null}:protect(storage,hasNew?OBJECT_KEY:KEY,current,damaged);
 let expected=current.raw,advanced=hasNew,checkLegacy=inherits;
 function write(next){
   if(!guard.ok)return 'unavailable';
   try{
     const key=advanced?OBJECT_KEY:KEY;
     if(storage.getItem(key)!==expected||(!advanced&&storage.getItem(OBJECT_KEY)!==null)||(checkLegacy&&storage.getItem(LEGACY_KEY)!==source.raw))return 'changed';
     const nextAdvanced=advanced||Object.values(next.plots).some(p=>p.pose||cutoutOK(p.image));
     const encoded=JSON.stringify(next);
     storage.setItem(nextAdvanced?OBJECT_KEY:KEY,encoded);advanced=nextAdvanced;expected=encoded;checkLegacy=false;return 'saved';
   }catch{return 'unavailable'}
 }
 return {state,recovered:!!guard.backupKey||(inherits&&damaged&&source.raw!==null),write};
}
