// Bounds are deliberately small: the full-resolution layered original stays in Studio.
export const POSE=Object.freeze({scale:100,angle:0,lean:0,depth:100,x:0,y:0});
const ranges={scale:[35,230],angle:[-45,45],lean:[-32,32],depth:[55,145],x:[-54,54],y:[-25,25]};
export function pose(input={}){
 return Object.fromEntries(Object.entries(ranges).map(([k,[lo,hi]])=>[k,
  Number.isFinite(input?.[k])?Math.max(lo,Math.min(hi,Math.round(input[k]))):POSE[k]]));
}
export function objectTransform(x,y,input){
 const p=pose(input);
 return `translate(${x+p.x} ${y+p.y}) rotate(${p.angle}) skewX(${p.lean}) scale(${p.scale/100} ${p.scale*p.depth/10000})`;
}
export function alphaBounds(data,w,h){
 let l=w,r=-1,t=h,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>5){
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
 }
 if(r<0)return null;
 l=Math.max(0,l-2);r=Math.min(w-1,r+2);t=Math.max(0,t-2);b=Math.min(h-1,b+2);
 return [l,t,r-l+1,b-t+1];
}
export function croppedPNG(canvas){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const b=alphaBounds(ctx.getImageData(0,0,w,h).data,w,h);
 if(!b)return null;
 const out=document.createElement('canvas');
 try{
  for(let k of [1,.76,.55,.4,.28]){
   out.width=Math.max(1,Math.round(b[2]*k));out.height=Math.max(1,Math.round(b[3]*k));
   out.getContext('2d').drawImage(canvas,...b,0,0,out.width,out.height);
   const image=out.toDataURL('image/png');
   if(image.length<=100000)return image;
  }
  return null;
 }finally{out.width=out.height=1;}
}
// Earlier transfer flattened ink over a known Studio paper colour. Recover a
// display-only cutout; keep the old bytes and editable project intact.
const seen=new Map();
function legacyCutout(url){
 if(seen.has(url))return seen.get(url);
 const promise=new Promise(resolve=>{
  const img=new Image();
  img.onerror=()=>resolve(null);
  img.onload=()=>{
   const c=document.createElement('canvas');
   try{
    const k=Math.min(1,480/Math.max(img.naturalWidth,img.naturalHeight));
    c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
    const d=ctx.getImageData(0,0,c.width,c.height);const bg=[247,244,236];
    for(let i=0;i<d.data.length;i+=4){
     const v=d.data;
     const diff=Math.max(...bg.map((n,j)=>Math.abs(n-v[i+j])));
     const a=Math.max(0,Math.min(1,(diff-8)/55));
     for(let j=0;j<3;j++)if(a)v[i+j]=(v[i+j]-(1-a)*bg[j])/a;
     v[i+3]=255*a;
    }
    ctx.putImageData(d,0,0);resolve(croppedPNG(c));
   }catch{resolve(null);}
   finally{c.width=c.height=1;}
  };
  img.src=url;
 });
 if(seen.size>=24)seen.delete(seen.keys().next().value);
 seen.set(url,promise);return promise;
}
export function cutLegacyImages(root){
 for(const el of root.querySelectorAll('image[data-legacy-paper]')){
  const src=el.getAttribute('href');
  legacyCutout(src).then(out=>{
   if(!el.isConnected||el.getAttribute('href')!==src)return;
   if(out)el.setAttribute('href',out);
   el.removeAttribute('data-legacy-paper');
  });
 }
}

// Only erase a matching light edge connected to the perimeter, not light
// windows or indoor surfaces surrounded by ink. Nonuniform edges stay intact.
export function clearLightBackground(data,w,h){
 const sample=[0,w-1,(h-1)*w,w*h-1].map(i=>Array.from(data.slice(i*4,i*4+4)));
 const bg=[0,1,2].map(j=>sample.reduce((a,q)=>a+q[j],0)/4);
 if(bg.some(v=>v<185)||sample.some(q=>q[3]<250||q.slice(0,3).some((v,j)=>Math.abs(v-bg[j])>29)))return false;
 const seen=new Uint8Array(w*h), queue=new Uint32Array(w*h);
 let head=0,end=0;
 function add(i){
  if(seen[i])return;seen[i]=1;
  if(bg.some((v,j)=>Math.abs(v-data[i*4+j])>24))return;
  queue[end++]=i;
 }
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x);}
 for(let y=0;y<h;y++){add(y*w);add(y*w+w-1);}
 while(head<end){
  const i=queue[head++];data[i*4+3]=0;
  if(i%w)add(i-1);if(i%w!==w-1)add(i+1);
  if(i>=w)add(i-w);if(i+w<w*h)add(i+w);
 }
 return end>0;
}
export async function localBuildingImage(file,removePaper){
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Choose a PNG, JPEG or WebP up to 5 MB.');
 // Read dimensions via the browser, resizing during decode on compatible devices.
 const img=await createImageBitmap(file);
 const c=document.createElement('canvas');
 try{
  const k=Math.min(1,480/Math.max(img.width,img.height));
  c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));
  const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
  if(removePaper){
   const d=ctx.getImageData(0,0,c.width,c.height);
   if(clearLightBackground(d.data,c.width,c.height))ctx.putImageData(d,0,0);
  }
  const image=croppedPNG(c);
  if(!image)throw Error('No visible building was found. Try again without removing the paper.');
  return image;
 }finally{img.close();c.width=c.height=1;}
}
