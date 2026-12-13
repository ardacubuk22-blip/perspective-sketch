// Keep fills out of the key an older open Studio tab can overwrite.
// New tabs protect each other's snapshots. The old key stays as a rollback copy.
export const AREA_KEY='psst-project-v2-area-v1';
const V2='psst-project-v2',V1='psst-project-v1';
export function areaStorage(storage){
 let snapshot=null,lastError=null;
 function remember(){return [storage.getItem(AREA_KEY),storage.getItem(V2),storage.getItem(V1)];}
 return {
  getItem(k){
   if(k!==V2&&k!==V1)return storage.getItem(k);
   snapshot??=remember();return k===V2?snapshot[0]??snapshot[1]:snapshot[2];
  },
  setItem(k,raw){
   lastError=null;
   if(k!==V2)throw Error('unexpected-key');
   const now=remember();snapshot??=now;
   // Once there is a protected version, legacy writes can never affect it.
   const same=snapshot[0]!==null?snapshot[0]===now[0]:snapshot.every((v,i)=>v===now[i]);
   if(!same){lastError='stale';throw Error('drawing-changed');}
   const hasFill=JSON.parse(raw).layers.some(l=>l.strokes.some(s=>['fill','soft','gradient-linear','gradient-radial'].includes(s.tool)));
   const key=hasFill||snapshot[0]!==null?AREA_KEY:V2;
   storage.setItem(key,raw);snapshot=[...now];snapshot[key===AREA_KEY?0:1]=raw;
  },
  lastError:()=>lastError,
 };
}
