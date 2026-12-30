// One local raster reference per project. JPEG-only normalized asset, bounded memory
// and strict serializable metadata; user images never make a network request.
export const MAX_REFERENCE_BYTES=360000,MAX_REFERENCE_EDGE=1600,MAX_IMPORT_BYTES=15*1024*1024;
const maxData=23+4*Math.ceil(MAX_REFERENCE_BYTES/3);
const prefix='data:image/jpeg;base64,';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Validate the JPEG's actual declared dimensions before creating a decoded bitmap.
// Normalized browser JPEGs put a SOF header near the beginning.
export function jpegDimensions(data){
 try{
  const body=data.slice(prefix.length),bytes=atob(body.slice(0,Math.min(body.length,87380)));
  const at=i=>bytes.charCodeAt(i);if(at(0)!==255||at(1)!==216)return null;
  let i=2;
  while(i+4<bytes.length){
   if(at(i++)!==255)return null;
   while(at(i)===255)i++;
   const marker=at(i++);if(marker===217||marker===218)return null;
   if(marker===1||marker>=208&&marker<=215)continue;
   const len=at(i)*256+at(i+1);if(!Number.isFinite(len)||len<2||i+len>bytes.length)return null;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){
    if(len<8)return null;return {height:at(i+3)*256+at(i+4),width:at(i+5)*256+at(i+6)};
   }
   i+=len;
  }
 }catch{}return null;
}
export function validReference(r,page){
 if(!r||typeof r!=='object'||!page||![page.width,page.height].every(v=>Number.isFinite(v)&&v>0))return false;
 if(typeof r.data!=='string'||r.data.length>maxData||!r.data.startsWith(prefix+'/9j/')||!(/^[A-Za-z0-9+/]+={0,2}$/).test(r.data.slice(prefix.length))||r.data.slice(prefix.length).length%4!==0)return false;
 const actual=jpegDimensions(r.data);if(!actual||actual.width!==r.pixelWidth||actual.height!==r.pixelHeight)return false;
 return [r.pixelWidth,r.pixelHeight].every(v=>Number.isInteger(v)&&v>=1&&v<=MAX_REFERENCE_EDGE)&&
  Number.isFinite(r.cx)&&r.cx>=0&&r.cx<=page.width&&Number.isFinite(r.cy)&&r.cy>=0&&r.cy<=page.height&&
  Number.isFinite(r.scale)&&r.scale>=.25&&r.scale<=3&&[0,90,180,270].includes(r.rotation)&&
  Number.isFinite(r.opacity)&&r.opacity>=.05&&r.opacity<=1&&typeof r.visible==='boolean'&&typeof r.includeInExport==='boolean';
}
export const cleanReference=r=>({data:r.data,pixelWidth:r.pixelWidth,pixelHeight:r.pixelHeight,cx:r.cx,cy:r.cy,scale:r.scale,rotation:r.rotation,opacity:r.opacity,visible:r.visible,includeInExport:r.includeInExport});
export function initialReference(asset,page){const r={...asset,cx:page.width/2,cy:page.height/2,scale:1,rotation:0,opacity:.45,visible:true,includeInExport:false};return validReference(r,page)?cleanReference(r):null;}
export function referenceSize(ref,page){
 const quarter=ref.rotation%180!==0,w=quarter?ref.pixelHeight:ref.pixelWidth,h=quarter?ref.pixelWidth:ref.pixelHeight;
 const k=.92*Math.min(page.width/w,page.height/h)*ref.scale;
 return {w:ref.pixelWidth*k,h:ref.pixelHeight*k};
}
export function moveReference(ref,page,dx,dy){
 if(![dx,dy].every(Number.isFinite))return ref;
 return {...ref,cx:clamp(ref.cx+dx,0,page.width),cy:clamp(ref.cy+dy,0,page.height)};
}
export function paintReference(ctx,ref,page,X,image){
 if(!ref?.visible||!image)return false;
 const {w,h}=referenceSize(ref,page);
 ctx.save();ctx.transform(X.a,X.b,X.c,X.d,X.e,X.f);ctx.beginPath();ctx.rect(0,0,page.width,page.height);ctx.clip();
 ctx.globalAlpha=ref.opacity;ctx.translate(ref.cx,ref.cy);ctx.rotate(ref.rotation*Math.PI/180);
 ctx.drawImage(image,-w/2,-h/2,w,h);ctx.restore();return true;
}
function readDataURL(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read image'));r.readAsDataURL(blob);});}
function decodeURL(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not decode image'));img.src=url;});}
export async function decodeReference(ref){
 const img=await decodeURL(ref.data);
 if(img.naturalWidth!==ref.pixelWidth||img.naturalHeight!==ref.pixelHeight)throw Error('Image dimensions do not match');
 return img;
}
export async function normalizeReference(file){
 if(!file||!Number.isFinite(file.size)||file.size<12||file.size>MAX_IMPORT_BYTES)throw Error('Choose an image under 15 MB.');
 const h=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const jpeg=h[0]===255&&h[1]===216&&h[2]===255,png=[137,80,78,71,13,10,26,10].every((v,i)=>h[i]===v),webp=String.fromCharCode(...h.slice(0,4))==='RIFF'&&String.fromCharCode(...h.slice(8,12))==='WEBP';
 if(!jpeg&&!png&&!webp)throw Error('Choose a JPEG, PNG or WebP image.');
 const url=URL.createObjectURL(file);let image,canvas;
 try{
  // WebKit may deny object-URL image access in sandboxed contexts. A local
  // FileReader fallback still performs no network request.
  try{image=await decodeURL(url)}catch{image=await decodeURL(await readDataURL(file));}
  const iw=image.naturalWidth,ih=image.naturalHeight;
  if(!iw||!ih||iw*ih>30000000)throw Error('Use an image smaller than 30 megapixels.');
  let k=Math.min(1,MAX_REFERENCE_EDGE/Math.max(iw,ih));canvas=document.createElement('canvas');
  for(let attempt=0;attempt<7;attempt++){
   canvas.width=Math.max(1,Math.round(iw*k));canvas.height=Math.max(1,Math.round(ih*k));
   const c=canvas.getContext('2d');if(!c)throw Error('Image processing unavailable');
   c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(image,0,0,canvas.width,canvas.height);
   const quality=attempt===0?.88:attempt===1?.76:.7;
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
   if(blob?.size<=MAX_REFERENCE_BYTES)return {data:await readDataURL(blob),pixelWidth:canvas.width,pixelHeight:canvas.height};
   if(attempt>=1)k*=.78;
  }
  throw Error('Image is too complex for this drawing. Try a smaller image.');
 }finally{URL.revokeObjectURL(url);if(canvas)canvas.width=canvas.height=1;}
}
