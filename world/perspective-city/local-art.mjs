// Read-only view of one saved local plot; never repairs, writes or publishes.
import {KEY,LEGACY_KEY,validate,unlocked} from '../builder.mjs?v=city-object-1';
import {OBJECT_KEY} from '../city-storage.mjs?v=city-object-1';
import {readStored} from '../recovery.mjs';
export function plotId(value){return typeof value==='string'&&/^(?:[0-9]|1[0-7])$/.test(value)?Number(value):null;}
export function localState(storage){
 let source=readStored(storage,OBJECT_KEY);
 if(source.raw===null&&!source.unreadable)source=readStored(storage,KEY);
 if(source.raw===null&&!source.unreadable)source=readStored(storage,LEGACY_KEY);
 if(source.unreadable)return null;
 return validate(source.parsed);
}
export function availablePlots(storage){const state=localState(storage);return state?Array.from({length:18},(_,id)=>id).filter(id=>unlocked(state,Math.floor(id/6))):[];}
export function localPlot(storage,id){
 if(!Number.isInteger(id)||id<0||id>=18)return null;
 const state=localState(storage);
 if(!state||!unlocked(state,Math.floor(id/6))||!state.plots[id])return null;
 const p=state.plots[id];
 return {id,name:p.name,...(p.image?{image:p.image}:{ink:p.ink})};
}
export function drawPlot(svg,art){
 const ns='http://www.w3.org/2000/svg',make=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
 svg.replaceChildren();
 svg.setAttribute('viewBox','0 0 640 640');
 svg.append(make('rect',{width:640,height:640,fill:'#fffdf6'}));
 if(art.image){svg.append(make('image',{href:art.image,width:640,height:640,preserveAspectRatio:'xMidYMid meet'}));return;}
 for(const s of art.ink)svg.append(make('path',{d:'M'+s.points.map(p=>p.join(' ')).join('L'),stroke:s.color,'stroke-width':s.width,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'}));
}
