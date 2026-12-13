import {KEY,LEGACY_KEY,validate,dropped} from './builder.mjs';
import {readStored,protect} from './recovery.mjs';

export function openCityStorage(storage){
 const current=readStored(storage,KEY);
 // Never fall back on an invalid or unreadable V2 that may contain newer work.
 const inherits=current.raw===null&&!current.unreadable;
 const source=inherits?readStored(storage,LEGACY_KEY):current;
 const state=validate(source.parsed);
 const damaged=source.unreadable||(source.raw!==null&&dropped(source.parsed,state));
 // The old bundle only writes LEGACY_KEY. Keep that original unchanged.
 const guard=inherits?{ok:!source.unreadable||source.raw!==null}:protect(storage,KEY,current,damaged);
 let expected=current.raw,checkLegacy=inherits;
 function write(next){
   if(!guard.ok)return 'unavailable';
   try{
     if(storage.getItem(KEY)!==expected||(checkLegacy&&storage.getItem(LEGACY_KEY)!==source.raw))return 'changed';
     const encoded=JSON.stringify(next);
     storage.setItem(KEY,encoded);expected=encoded;checkLegacy=false;return 'saved';
   }catch{return 'unavailable'}
 }
 return {state,recovered:!!guard.backupKey||(inherits&&damaged&&source.raw!==null),write};
}
