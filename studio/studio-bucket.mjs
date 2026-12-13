// Bounded 4-connected color fill. Return one exact pixel-boundary polygon or refuse.
// No raster data is persisted; holes and complex contours are deliberately rejected.
export function bucketPolygon(data,w,h,x,y,tolerance=24){
 const fail=reason=>({ok:false,reason});
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>2400000||!data||data.length!==w*h*4||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=w||y>=h||!Number.isFinite(tolerance)||tolerance<0||tolerance>64)return fail('invalid-input');
 const n=w*h,seed=y*w+x,offset=seed*4,visited=new Uint8Array(n),queue=new Int32Array(n);
 const matches=i=>{const k=i*4;return Math.max(Math.abs(data[k]-data[offset]),Math.abs(data[k+1]-data[offset+1]),Math.abs(data[k+2]-data[offset+2]),Math.abs(data[k+3]-data[offset+3]))<=tolerance;};
 let head=0,tail=1;queue[0]=seed;visited[seed]=1;
 function add(i){if(!visited[i]&&matches(i)){visited[i]=1;queue[tail++]=i;}}
 while(head<tail){const i=queue[head++],px=i%w,py=Math.floor(i/w);
  if(px===0||py===0||px===w-1||py===h-1)return fail('open-region');
  add(i-1);add(i+1);add(i-w);add(i+w);
 }
 if(tail<4)return fail('tiny-region');
 const stride=w+1,edges=new Map();let ambiguous=false;
 function edge(a,b){if(edges.has(a))ambiguous=true;edges.set(a,b);}
 for(let j=0;j<tail;j++){
  const i=queue[j],px=i%w,py=Math.floor(i/w),a=py*stride+px,b=a+1,c=b+stride,d=a+stride;
  if(!visited[i-w])edge(a,b);if(!visited[i+1])edge(b,c);if(!visited[i+w])edge(c,d);if(!visited[i-1])edge(d,a);
  if(ambiguous||edges.size>16000)return fail('complex-region');
 }
 const start=edges.keys().next().value,points=[];let cur=start;
 do{if(!edges.has(cur))return fail('complex-region');points.push({x:cur%stride,y:Math.floor(cur/stride)});const next=edges.get(cur);edges.delete(cur);cur=next;}while(cur!==start);
 if(edges.size)return fail('region-has-holes');
 const corners=points.filter((p,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];return (p.x-a.x)*(b.y-p.y)!==(p.y-a.y)*(b.x-p.x);});
 if(corners.length<3||corners.length>64)return fail('complex-region');
 return {ok:true,points:corners,pixels:tail};
}
