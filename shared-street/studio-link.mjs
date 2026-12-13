const noncePattern=/^[a-f0-9-]{36}$/i;
export function bridgeNonce(value,path,framed){
 return framed&&typeof value==='string'&&noncePattern.test(value)&&/\/shared-street\/(?:index\.html)?$/.test(path)?value:null;
}
export function bridgeMessage(e,origin,source,nonce,idx){
 if(e.origin!==origin||e.source!==source)return null;
 const d=e.data;
 if(!d||d.type!=='ps-street-studio-v1'||d.nonce!==nonce||d.plot!==idx)return null;
 return d;
}
