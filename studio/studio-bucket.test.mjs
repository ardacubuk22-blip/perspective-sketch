import assert from 'node:assert/strict';
import {bucketPolygon} from './studio-bucket.mjs';
import {validArea} from './studio-area.mjs';
let checks=0;const ck=v=>{assert.ok(v);checks++;};
for(let w=12;w<=40;w+=4)for(let h=12;h<=40;h+=4){
 const pixels=new Uint8ClampedArray(w*h*4).fill(255);
 const black=(x,y)=>{const i=(y*w+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=0;};
 for(let x=2;x<w-2;x++){black(x,2);black(x,h-3);}
 for(let y=2;y<h-2;y++){black(2,y);black(w-3,y);}
 const r=bucketPolygon(pixels,w,h,4,4);
 ck(r.ok);ck(r.pixels===(w-6)*(h-6));ck(r.points.length===4);ck(validArea(r.points,w,h));
 ck(bucketPolygon(pixels,w,h,0,0).reason==='open-region');
 black(5,5);ck(bucketPolygon(pixels,w,h,4,4).reason==='region-has-holes');
 pixels[(2*w+4)*4]=pixels[(2*w+4)*4+1]=pixels[(2*w+4)*4+2]=255;
 ck(bucketPolygon(pixels,w,h,4,4).reason==='open-region');
}
console.log(checks+' bucket geometry assertions passed');
