// Same-tab, explicit, bounded preview transfer. Never changes the source studio document.
export const TRANSFER='ps-city-studio-transfer-v1';
export const validPlot=id=>Number.isInteger(id)&&id>=0&&id<18;
export const imageOK=v=>typeof v==='string'&&v.length<=100000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v);
export function transfer(raw,id){return validPlot(id)&&raw?.version===1&&raw.plot===id&&imageOK(raw.image)?{version:1,plot:id,image:raw.image}:null;}
