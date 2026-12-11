// Bounded independent model history. Camera state deliberately not included.
export function createBoxHistory(limit=24){
 if(!Number.isInteger(limit)||limit<1||limit>48)throw Error('Invalid history limit');
 let past=[],future=[];
 const copy=b=>JSON.parse(JSON.stringify(b));
 return {
  record(before,after){if(JSON.stringify(before)===JSON.stringify(after))return false;past.push(copy(before));if(past.length>limit)past.shift();future=[];return true;},
  undo(current){if(!past.length)return null;future.push(copy(current));return copy(past.pop());},
  redo(current){if(!future.length)return null;past.push(copy(current));return copy(future.pop());},
  clear(){past=[];future=[];},
  state(){return {undo:past.length,redo:future.length};}
 };
}
