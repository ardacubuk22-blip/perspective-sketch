import {BLOCK} from './projection.mjs';
export const MATERIALS=Object.freeze({glass:Object.freeze(['#a2c4d5','#719cad','#c9dce1']),brick:Object.freeze(['#c49c83','#946653','#e0c2aa']),stone:Object.freeze(['#d6d2bf','#aaa995','#eee9d9']),wood:Object.freeze(['#b3a184','#85775c','#dfd0b5'])});
export const DEFAULT=Object.freeze({width:7,depth:7,height:12,floors:4,windows:4,material:'glass'});
const range=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
export function validModel(m){return !!m&&range(m.width,3,8)&&range(m.depth,3,10)&&range(m.height,3,30)&&range(m.floors,1,12)&&m.height/m.floors>=2&&range(m.windows,0,6)&&Object.hasOwn(MATERIALS,m.material);}
export function modelBlock(m){if(!validModel(m))throw RangeError('Invalid architecture');return BLOCK.map(b=>b.id==='tower'?{...b,name:'My model',w:m.width,d:m.depth,h:m.height,colors:MATERIALS[m.material],floors:m.floors,windows:m.windows}:b);}
export function modelJSON(m){if(!validModel(m))throw RangeError('Invalid architecture');return JSON.stringify({version:1,kind:'artist-world-manual-building',width:m.width,depth:m.depth,height:m.height,floors:m.floors,windows:m.windows,material:m.material},null,2);}
