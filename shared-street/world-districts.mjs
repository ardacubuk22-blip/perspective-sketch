// Versioned, read-only world registry. Not an authorization or publishing API.
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v};
export const WORLD=freeze({id:'artist-world',version:1,bounds:[0,0,1200,640],districts:[
 {id:'garden-street',name:'Garden Street',state:'invited-pilot',bounds:[70,150,460,370],theme:'Garden homes and greenery',charter:{version:1,declaredFloorCap:null,footprint:null,enforcement:'existing-pilot'},route:'./index.html',plots:Array.from({length:6},(_,i)=>({id:'garden-street:'+i,legacyPlot:i}))},
 {id:'modern-district',name:'Modern District',state:'planned',bounds:[670,150,460,370],theme:'Contemporary architecture and public courtyards',charter:{version:1,declaredFloorCap:12,footprint:[78,46],enforcement:'proposal-only'},route:null,plots:Array.from({length:6},(_,i)=>({id:'modern-district:'+i,legacyPlot:null}))}
],routes:[{id:'central-avenue',from:'garden-street',to:'modern-district',points:[[530,335],[600,335],[670,335]]}]});
export const district=id=>WORLD.districts.find(d=>d.id===id)||null;
export function districtView(id){const d=district(id);if(!d)return [...WORLD.bounds];const [x,y,w,h]=d.bounds;return [x-40,y-40,w+80,h+80]}
export function plotLocation(id,index){const d=district(id);if(!d||!Number.isInteger(index)||index<0||index>=d.plots.length)return null;const [x,y]=d.bounds;return {id:d.plots[index].id,x:x+52+(index%3)*125,y:y+76+Math.floor(index/3)*154,w:106,h:92}}
export function checkProposal(id,{floors,width,depth}={}){
 const d=district(id);
 if(!d||d.charter.enforcement!=='proposal-only')return {ok:false,reason:'not-a-proposal-district'};
 const c=d.charter;
 if(!Number.isInteger(floors)||floors<1||floors>c.declaredFloorCap)return {ok:false,reason:'declared-floors'};
 if(![width,depth].every(v=>Number.isFinite(v)&&v>0)||width>c.footprint[0]||depth>c.footprint[1])return {ok:false,reason:'declared-footprint'};
 return {ok:true,reason:'proposal-fits'};
}
