// Same-tab, explicit, bounded preview transfer. Never changes the source studio document.
export const TRANSFER='ps-city-studio-transfer-v1';
export const validPlot=id=>Number.isInteger(id)&&id>=0&&id<18;
export const imageOK=v=>typeof v==='string'&&v.length<=100000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v);
export const cutoutOK=v=>typeof v==='string'&&v.length<=100000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(v);
export const artImageOK=v=>imageOK(v)||cutoutOK(v);
export const validProject=id=>typeof id==='string'&&/^p-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
export function studioAvailable(storage){
 try{
  const raw=storage.getItem('ps-proto-v1');
  if(raw===null)return true;
  const s=JSON.parse(raw);
  return !!s&&typeof s==='object'&&!Array.isArray(s)&&(s.mode==null||s.mode==='adult');
 }catch{return false;}
}
export function transfer(raw,id){
 if(!validPlot(id)||![2,3].includes(raw?.version)||raw.plot!==id||!(raw.version===3?cutoutOK(raw.image):imageOK(raw.image))||!validProject(raw.project)||typeof raw.update!=='boolean')return null;
 return {version:raw.version,plot:id,image:raw.image,project:raw.project,update:raw.update};
}
