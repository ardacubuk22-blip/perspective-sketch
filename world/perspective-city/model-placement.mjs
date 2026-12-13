// Independent, local-only model layer. It never writes chapter, artwork or Studio state.
import {validModel} from './architecture.mjs';
export const MODEL_KEY='ps-city-architecture-v1';
const idOK=id=>Number.isInteger(id)&&id>=0&&id<18;
const copy=m=>({width:m.width,depth:m.depth,height:m.height,floors:m.floors,windows:m.windows,material:m.material});
export function readModels(storage){
 try{const raw=storage.getItem(MODEL_KEY);if(raw===null)return {ok:true,raw,plots:{}};
 const s=JSON.parse(raw);if(s?.version!==1||!s.plots||typeof s.plots!=='object'||Array.isArray(s.plots))return {ok:false,plots:{}};
 const plots={};for(const [id,m] of Object.entries(s.plots)){if(!/^(?:[0-9]|1[0-7])$/.test(id)||!validModel(m))return {ok:false,plots:{}};plots[id]=copy(m);}
 return {ok:true,raw,plots};
 }catch{return {ok:false,plots:{}};}
}
export function writeModel(storage,snapshot,id,model,allowed){
 if(!snapshot?.ok||!idOK(id)||!allowed(id)||(model!==null&&!validModel(model)))return 'unavailable';
 try{if(storage.getItem(MODEL_KEY)!==snapshot.raw)return 'changed';
 const plots={...snapshot.plots};if(model===null)delete plots[id];else plots[id]=copy(model);
 storage.setItem(MODEL_KEY,JSON.stringify({version:1,plots}));return 'saved';
 }catch{return 'unavailable';}
}
