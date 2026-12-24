export const KEY='ps-city-living-v1';
export const JOBS=[
 {id:'avenue',name:'The Avenue Café',artist:'Mira',role:'Café owner',site:'Artist Avenue',view:0,coins:45,brief:'Capture the rhythm of rooftops and the long perspective of our avenue.',tip:'Start with the horizon and one strong vanishing direction.'},
 {id:'corner',name:'A Corner in Color',artist:'Leo',role:'Gallery curator',site:'Old town',view:4,coins:65,brief:'Draw a street corner using two vanishing directions and a limited palette.',tip:'Keep verticals upright. Let both sets of horizontal edges converge.'},
 {id:'museum',name:'Museum Quarter',artist:'Elena',role:'Museum guide',site:'Museum square',view:5,coins:85,brief:'Create a study of architecture and the quiet space between the museums.',tip:'Sketch the big shapes before adding columns, windows and trees.'},
 {id:'river',name:'Light on the River',artist:'Noah',role:'Landscape painter',site:'Riverside',view:6,coins:75,brief:'Make a landscape study of the river, skyline and reflected light.',tip:'Use broad values first, then introduce color and detail.'}
];
export function clean(raw){const done=JOBS.map(j=>j.id).filter(id=>Array.isArray(raw?.done)&&raw.done.includes(id));return {done,active:JOBS.some(j=>j.id===raw?.active&&!done.includes(j.id))?raw.active:null};}
export function coins(raw){return clean(raw).done.reduce((s,id)=>s+JOBS.find(j=>j.id===id).coins,0);}
export function accept(raw,id){const s=clean(raw);if(!JOBS.some(j=>j.id===id)||s.done.includes(id))return s;return {...s,active:id};}
export function complete(raw,id,quality){const s=clean(raw);if(s.active!==id||!quality||s.done.includes(id))return s;return {done:[...s.done,id],active:null};}
export function phaseAt(seconds){const t=((Math.floor(seconds)%240)+240)%240;return t<150?'day':t<190?'sunset':'night';}
// Keep the original key and payload. An unreadable or unknown record must never
// be treated as a new player during a write, even if its safe read view is empty.
const known=id=>JOBS.some(j=>j.id===id);
function supported(raw){
  return raw!==null&&typeof raw==='object'&&!Array.isArray(raw)
    &&Object.keys(raw).every(k=>k==='done'||k==='active')
    &&Array.isArray(raw.done)&&raw.done.every(known)
    &&(raw.active===null||known(raw.active));
}
export function inspect(storage){
  let raw=null;
  try{
    raw=storage.getItem(KEY)??null;
    if(raw===null)return {status:'missing',raw,state:clean(null)};
    const parsed=JSON.parse(raw);
    return {status:supported(parsed)?'ready':'blocked',raw,state:clean(parsed)};
  }catch{return {status:'blocked',raw,state:clean(null)};}
}
export function read(storage){return inspect(storage).state;}
export function write(storage,s,expectedRaw){
  const before=inspect(storage);
  if(before.status==='blocked'||!supported(s))return false;
  if(arguments.length>=3&&before.raw!==expectedRaw)return false;
  const next=clean(s);
  // Completed jobs are permanent in v1. Reject a stale or destructive write.
  if(before.state.done.some(id=>!next.done.includes(id)))return false;
  try{storage.setItem(KEY,JSON.stringify(next));return true;}catch{return false;}
}
