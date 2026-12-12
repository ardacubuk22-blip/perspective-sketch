// Shared WebGL renderer: orthographic and optional finite perspective camera; depth-tested meshes and ID picking.
import {worldParts} from './dog-blockout.mjs';
import {sceneParts} from './object-scene.mjs';
const matVec=(m,v)=>m.map(row=>row.reduce((s,x,i)=>s+x*v[i],0));
const norm=v=>{const l=Math.hypot(...v);return l>1e-12?v.map(x=>x/l):[0,1,0]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function primitive(shape,smooth=false){
 const out=[];
 const tri=(a,b,c)=>{const n=norm(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])out.push({v,n});};
 if(shape==='box'){
  for(const axis of [0,1,2])for(const sign of [-1,1]){
   const a=(axis+1)%3,b=(axis+2)%3,points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{const p=[0,0,0];p[axis]=sign;p[a]=x;p[b]=y;return p;});
   if(sign<0)points.reverse();tri(points[0],points[1],points[2]);tri(points[0],points[2],points[3]);
  }
 }else if(shape==='ellipsoid'){
  const point=(i,j)=>{const t=i*Math.PI/12,p=j*Math.PI/12;return [Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p)];};
  for(let i=0;i<12;i++)for(let j=0;j<24;j++){const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
   // Normals from unit sphere, not degenerate pole triangles.
   for(const v of [a,b,c,a,c,d])out.push({v,n:v});
  }
 }else if(shape==='cylinder'||shape==='cone'){
  const ring=(j,y,r=1)=>[r*Math.cos(j*Math.PI/12),y,r*Math.sin(j*Math.PI/12)];
  for(let j=0;j<24;j++){
   const a=ring(j,-1),b=ring(j+1,-1),c=ring(j+1,1,shape==='cone'?0:1),d=ring(j,1,shape==='cone'?0:1);
   if(smooth){
    const n=v=>norm([v[0],shape==='cone'?.5:0,v[2]]),na=n(a),nb=n(b);
    for(const [v,n] of [[a,na],[c,shape==='cone'?norm(na.map((x,i)=>x+nb[i])):nb],[b,nb]])out.push({v,n});
    if(shape==='cylinder'){for(const [v,n] of [[a,na],[d,na],[c,nb]])out.push({v,n});tri([0,1,0],c,d);}
   }else{tri(a,c,b);if(shape==='cylinder'){tri(a,d,c);tri([0,1,0],c,d);}}
   tri([0,-1,0],a,b);
  }
 }else throw Error('Unknown primitive');
 return out;
}
const meshes=Object.fromEntries(['box','ellipsoid','cylinder','cone'].map(s=>[s,primitive(s)]));
export function meshDog(d){
 return meshParts(worldParts(d));
}
const studioMeshes={...meshes,cylinder:primitive('cylinder',true),cone:primitive('cone',true)};
export function meshScene(d){return meshParts(sceneParts(d),studioMeshes);}
function meshParts(parts,source=meshes){
 const data=[],bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]];
 for(let i=0;i<parts.length;i++){
  const p=parts[i];const color=[1,3,5].map(k=>parseInt(p.color.slice(k,k+2),16)/255);
  for(const {v,n} of source[p.shape]){
   const pos=matVec(p.matrix,v.map((x,j)=>x*p.size[j])).map((x,j)=>x+p.center[j]),normal=norm(matVec(p.matrix,n.map((x,j)=>x/p.size[j])));
   pos.forEach((x,j)=>{bounds[0][j]=Math.min(bounds[0][j],x);bounds[1][j]=Math.max(bounds[1][j],x);});
   data.push(...pos,...normal,...color,i+1);
  }
 }
 if(!parts.length)return {data:new Float32Array(0),ids:[],parts:[],center:[0,.5,0],radius:1};
 return {data:new Float32Array(data),ids:parts.map(p=>p.id),parts,center:bounds[0].map((x,j)=>(x+bounds[1][j])/2),radius:Math.max(.1,Math.hypot(...sub(bounds[1],bounds[0]))/2)};
}
export function cameraBasis(yaw,pitch){const c=Math.cos,s=Math.sin;return [[c(yaw),0,s(yaw)],[-s(yaw)*s(pitch),c(pitch),c(yaw)*s(pitch)],[-s(yaw)*c(pitch),-s(pitch),c(yaw)*c(pitch)]];}
// Exact support of each convex primitive along the camera axes; no per-frame vertex scan.
export function fitCamera(mesh,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid viewport aspect');
 const basis=cameraBasis(view.yaw,view.pitch), extent=basis.map(axis=>{
  let e=mesh.parts.length?.001:1;
  for(const p of mesh.parts){
   const delta=p.center.map((v,i)=>v-mesh.center[i]);
   const offset=Math.abs(delta.reduce((sum,v,i)=>sum+v*axis[i],0));
   const components=p.size.map((v,j)=>v*axis.reduce((sum,a,i)=>sum+a*p.matrix[i][j],0));
   const support=p.shape==='box'?components.reduce((sum,v)=>sum+Math.abs(v),0):p.shape==='cylinder'||p.shape==='cone'?Math.abs(components[1])+Math.hypot(components[0],components[2]):Math.hypot(...components);
   e=Math.max(e,offset+support);
  }return e;
 });
 const zoom=Number.isFinite(view.zoom)?Math.max(.65,Math.min(2.25,view.zoom)):1;
 if(view.projection==='perspective'){
  const fov=Number.isFinite(view.fov)?Math.max(25,Math.min(80,view.fov)):50;
  const tangent=Math.tan(fov*Math.PI/360);
  // Fit the four frustum planes independently; unlike the old bounding slab,
  // this does not add the nearest depth to the widest point when they differ.
  const support=axis=>Math.max(mesh.parts.length?0:1,...mesh.parts.map(p=>{
   const offset=p.center.reduce((sum,x,i)=>sum+(x-mesh.center[i])*axis[i],0);
   const c=p.size.map((v,j)=>v*axis.reduce((sum,a,i)=>sum+a*p.matrix[i][j],0));
   const radius=p.shape==='box'?c.reduce((sum,v)=>sum+Math.abs(v),0):p.shape==='cylinder'||p.shape==='cone'?Math.abs(c[1])+Math.hypot(c[0],c[2]):Math.hypot(...c);
   return offset+radius;
  }));
  const planes=[0,1].flatMap(i=>[-1,1].map(sign=>basis[2].map((v,j)=>v+sign*basis[i][j]/(.90*tangent*(i===0?aspect:1)))));
  const distance=Math.max(extent[2]+.05,...planes.map(support))+.01;
  const near=Math.min(distance*.01,(distance-extent[2])*.5),far=distance+Math.max(distance,extent[2]*2);
  return {x:zoom/(distance*tangent*aspect),y:zoom/(distance*tangent),depth:0,
   perspective:[1/distance,(far+near)/(far-near),-2*far*near/((far-near)*distance)]};
 }
 const s=.90*Math.min(aspect/extent[0],1/extent[1])*zoom;
 return {x:s/aspect,y:s,depth:.95/extent[2]};
}
// CPU and GPU use identical homogeneous projection. Positive camera depth is toward the viewer.
export function projectClip(p,fit){
 const [x,y,z]=p;
 if(!fit.perspective)return [x*fit.x,y*fit.y,-z*fit.depth,1];
 const [inverse,a,b]=fit.perspective,w=1-z*inverse;
 return [x*fit.x,y*fit.y,a*w+b,w];
}
export function groundLines(){
 const out=[],line=(a,b,c)=>{for(const p of [a,b])out.push(...p,0,1,0,...c,0);};
 for(let i=-8;i<=8;i++){
  const x=i*.25,c=i===0?[.52,.58,.53]:[.78,.78,.73];
  line([x,0,-2],[x,0,2],c);line([-2,0,x],[2,0,x],c);
 }
 return new Float32Array(out);
}
// Object-scene grid follows the world-space footprint; line count remains bounded.
export function studioGround(parts){
 const bounds=[[-2,2],[-2,2]];
 for(const p of parts)for(const [j,a] of [0,2].entries()){
  const radius=p.size.reduce((sum,x,k)=>sum+Math.abs(x*p.matrix[a][k]),0);
  bounds[j][0]=Math.min(bounds[j][0],p.center[a]-radius-.5);
  bounds[j][1]=Math.max(bounds[j][1],p.center[a]+radius+.5);
 }
 const span=Math.max(...bounds.map(b=>b[1]-b[0])),step=span<=8?.25:span<=16?.5:span<=32?1:2;
 const limits=bounds.map(([lo,hi])=>[Math.floor(lo/step)*step,Math.ceil(hi/step)*step]);
 const out=[],line=(a,b,c)=>{for(const p of [a,b])out.push(...p,0,1,0,...c,0);};
 for(let axis=0;axis<2;axis++)for(let i=Math.round(limits[axis][0]/step);i<=Math.round(limits[axis][1]/step);i++){
  const x=i*step,c=i===0?[.50,.57,.54]:i%4===0?[.68,.71,.67]:[.81,.82,.78];
  const [a,b]=limits[1-axis];line(axis===0?[x,0,a]:[a,0,x],axis===0?[x,0,b]:[b,0,x],c);
 }
 return new Float32Array(out);
}
// Soft contact cue only, not ray-traced or directional cast shadows. No pick IDs.
export function contactShadows(parts){
 const out=[],vertex=(x,z,alpha)=>out.push(x,.002,z,0,1,0,.24,.28,.25,-alpha);
 for(const p of parts){
  const ext=p.matrix.map(row=>row.reduce((s,x,i)=>s+Math.abs(x*p.size[i]),0));
  const gap=p.center[1]-ext[1];if(gap<-.10||gap>1)continue;
  const alpha=.20*(1-Math.max(0,gap)),rx=Math.max(.08,ext[0]*1.15),rz=Math.max(.08,ext[2]*1.15),[x,,z]=p.center;
  for(let i=0;i<32;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16;vertex(x,z,alpha);vertex(x+Math.cos(a)*rx,z+Math.sin(a)*rz,0);vertex(x+Math.cos(b)*rx,z+Math.sin(b)*rz,0);}
 }
 return new Float32Array(out);
}
export function createDogRenderer(canvas,{studio=false}={}){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL is unavailable. Try a WebGL-enabled browser.');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const vs=shader(gl.VERTEX_SHADER,`attribute vec3 pos,nor,col;attribute float id;uniform vec3 center,right,up,forward;uniform vec2 scale;uniform float depth;uniform vec3 perspective;varying vec3 color,normal;varying float part;void main(){vec3 p=pos-center;float z=dot(p,forward);float w=1.0-z*perspective.x;float clipZ=perspective.x>0.0?perspective.y*w+perspective.z:-z*depth;gl_Position=vec4(dot(p,right)*scale.x,dot(p,up)*scale.y,clipZ,w);float light=.53+.47*max(0.,dot(normalize(nor),normalize(vec3(.4,.8,.6))));color=col;normal=nor;part=id;}`);
 const fs=shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 color,normal;varying float part;uniform float selected,picking,studio;void main(){if(picking>0.5){gl_FragColor=vec4(part/255.,0.,0.,1.);return;}if(part<0.0){gl_FragColor=vec4(color,-part);return;}vec3 n=normalize(normal);float key=max(0.,dot(n,normalize(vec3(.4,.8,.6))));float fill=max(0.,dot(n,normalize(vec3(-.7,.3,-.4))));float light=studio>.5?.40+.48*key+.12*fill:.53+.47*key;vec3 c=color*(part<.5?1.:light);if(part>.5&&abs(part-selected)<.1)c=mix(c,vec3(.18,.67,.62),.32);gl_FragColor=vec4(c,1.);}`);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 const buffer=gl.createBuffer(),gridBuffer=gl.createBuffer(),shadowBuffer=gl.createBuffer();let grid=groundLines(),shadows=new Float32Array(0);gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer);gl.bufferData(gl.ARRAY_BUFFER,grid,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const [name,n,offset] of [['pos',3,0],['nor',3,12],['col',3,24],['id',1,36]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,40,offset);}}bind(buffer);
 const u=Object.fromEntries(['center','right','up','forward','scale','depth','perspective','selected','picking','studio'].map(x=>[x,gl.getUniformLocation(program,x)]));
 let mesh=null,last=null;
 function setModel(d){mesh=d.format==='psst-object-scene-v1'?meshScene(d):meshDog(d);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);if(studio){grid=studioGround(mesh.parts);shadows=contactShadows(mesh.parts);gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer);gl.bufferData(gl.ARRAY_BUFFER,grid,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,shadowBuffer);gl.bufferData(gl.ARRAY_BUFFER,shadows,gl.STATIC_DRAW);}}
 function frame(view){if(!mesh)return null;const rect=canvas.getBoundingClientRect();return {center:[...mesh.center],basis:cameraBasis(view.yaw,view.pitch),fit:fitCamera(mesh,view,Math.max(1,rect.width)/Math.max(1,rect.height)),width:rect.width,height:rect.height};}
 function projectPoint(point,fr){if(!fr)return null;const d=point.map((v,i)=>v-fr.center[i]),dot=a=>a.reduce((s,v,i)=>s+v*d[i],0);const [x,y,,w]=projectClip(fr.basis.map(dot),fr.fit);return w>1e-8?[fr.width*(1+x/w)/2,fr.height*(1-y/w)/2]:null;}
 function draw(view,selected,picking=false,frozen=null){
  if(!mesh||gl.isContextLost())return;last={view:{...view},selected,frozen};
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const fr=frozen||frame(view),[r,a,f]=fr.basis,fit=fr.fit;
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);gl.disable(gl.BLEND);gl.clearColor(...(picking?[0,0,0,1]:[.94,.93,.90,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3fv(u.center,fr.center);gl.uniform3fv(u.right,r);gl.uniform3fv(u.up,a);gl.uniform3fv(u.forward,f);
  gl.uniform2f(u.scale,fit.x,fit.y);gl.uniform1f(u.depth,fit.depth);gl.uniform3fv(u.perspective,fit.perspective||[0,0,0]);
  gl.uniform1f(u.selected,mesh.ids.indexOf(selected)+1);gl.uniform1f(u.picking,picking?1:0);gl.uniform1f(u.studio,studio?1:0);if(!picking&&view.grid!==false){bind(gridBuffer);gl.drawArrays(gl.LINES,0,grid.length/10);}if(!picking&&studio&&shadows.length){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);bind(shadowBuffer);gl.drawArrays(gl.TRIANGLES,0,shadows.length/10);gl.depthMask(true);gl.disable(gl.BLEND);}bind(buffer);gl.drawArrays(gl.TRIANGLES,0,mesh.data.length/10);
 }
 function pick(x,y){if(!last||!mesh||gl.isContextLost())return null;const {view,selected,frozen}=last,r=canvas.getBoundingClientRect();if(x<r.left||x>=r.right||y<r.top||y>=r.bottom)return null;
  draw(view,selected,true,frozen);const p=new Uint8Array(4);gl.readPixels(Math.min(canvas.width-1,Math.floor((x-r.left)/r.width*canvas.width)),Math.min(canvas.height-1,Math.floor((r.bottom-y)/r.height*canvas.height)),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);draw(view,selected,false,frozen);return mesh.ids[p[0]-1]||null;}
 return {setModel,draw,pick,frame,projectPoint};
}
