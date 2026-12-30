// Bounded, opt-in capture of real drawing stages, not a reconstruction.
// Captures composited artwork, independent of zoom, scrolling and menus.
export function makeTimelapse({render,status,key=()=>null,limit=100,maxSide=960}){
 let on=false,encoding=false,frames=[],pending=Promise.resolve(),timer=0,epoch=0,lastKey=null;
 const capture=()=>{
   if(!on||encoding)return pending;
   const token=epoch;
   pending=pending.catch(()=>{}).then(async()=>{
     if(!on||token!==epoch)return;
     const nextKey=key();if(nextKey!==null&&lastKey===nextKey)return;
     let src,canvas;
     try{src=render(maxSide);canvas=document.createElement('canvas');canvas.width=src.width;canvas.height=src.height;
       canvas.getContext('2d').drawImage(src,0,0);
       const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.83));
       if(blob&&token===epoch&&on){if(frames.length>=limit)frames=[frames[0],...frames.slice(1).filter((_,i)=>i%2===1)];frames.push(blob);lastKey=nextKey;status(frames.length+' stages captured');}
     }catch{status('Capture skipped — drawing is safe.');}
     finally{if(src)src.width=src.height=1;if(canvas)canvas.width=canvas.height=1;}
   });
   return pending;
 };
 const changed=()=>{if(on&&!encoding){clearTimeout(timer);timer=setTimeout(capture,350)}};
 const supported=()=>typeof MediaRecorder!=='undefined'&&typeof HTMLCanvasElement.prototype.captureStream==='function';
 function start(){if(!supported()||encoding)return false;clearTimeout(timer);epoch++;frames=[];lastKey=null;on=true;status('Recording stages…');capture();return true}
 function reset(){if(encoding)return;clearTimeout(timer);epoch++;on=false;frames=[];lastKey=null;status('Ready to record');}
 async function finish(){
   if(!on||encoding)return null;
   clearTimeout(timer);const finalCapture=capture();encoding=true;await finalCapture;on=false;
   let canvas,stream,rec;
   try{
     if(frames.length<2)throw Error('Draw at least one new mark.');
     const choices=['video/mp4;codecs=avc1.42001E','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
     const mime=choices.find(t=>MediaRecorder.isTypeSupported(t));
     canvas=document.createElement('canvas');
     const first=await createImageBitmap(frames[0]);canvas.width=first.width+(first.width%2);canvas.height=first.height+(first.height%2);first.close();
     const ctx=canvas.getContext('2d');stream=canvas.captureStream(12);rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:1800000}:{videoBitsPerSecond:1800000});
     const chunks=[],done=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>resolve(new Blob(chunks,{type:rec.mimeType||mime||'video/webm'}));rec.onerror=()=>reject(Error('Video encoding failed.'))});
     rec.start();
     for(let i=0;i<frames.length;i++){const bitmap=await createImageBitmap(frames[i]);ctx.fillStyle='#F7F4EC';ctx.fillRect(0,0,canvas.width,canvas.height);const s=Math.min(canvas.width/bitmap.width,canvas.height/bitmap.height);ctx.drawImage(bitmap,(canvas.width-bitmap.width*s)/2,(canvas.height-bitmap.height*s)/2,bitmap.width*s,bitmap.height*s);bitmap.close();status('Encoding '+(i+1)+' / '+frames.length);await new Promise(r=>setTimeout(r,i===frames.length-1?1000:125))}
     rec.stop();const blob=await done;if(!blob.size)throw Error('Empty video.');
     status('Video ready');frames=[];return {blob,extension:blob.type.includes('mp4')?'mp4':'webm'};
   }catch(e){status(e.message||'Video unavailable.');on=true;return null}
   finally{encoding=false;if(rec?.state==='recording')rec.stop();stream?.getTracks().forEach(t=>t.stop());if(canvas)canvas.width=canvas.height=1}
 }
 return {start,reset,changed,finish,supported,active:()=>on,busy:()=>encoding,count:()=>frames.length};
}
