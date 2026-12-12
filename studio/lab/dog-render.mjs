// Shared WebGL renderer: orthographic and optional finite perspective camera; depth-tested meshes and ID picking.
import {worldParts} from './dog-blockout.mjs';
import {sceneParts} from './object-scene.mjs';
import {gridSpec} from './visual-interaction.mjs';
import {markMesh,MATERIALS,LIGHTS} from './artist-artwork.mjs';
const matVec=(m,v)=>m.map(row=>row.reduce((s,x,i)=>s+x*v[i],0));
const norm=v=>{const l=Math.hypot(...v);return l>1e-12?v.map(x=>x/l):[0,1,0]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function primitive(shape){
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
   tri(a,c,b);if(shape==='cylinder'){tri(a,d,c);tri([0,1,0],c,d);}tri([0,-1,0],a,b);
  }
 }else throw Error('Unknown primitive');
 return out;
}
const meshes=Object.fromEntries(['box','ellipsoid','cylinder','cone'].map(s=>[s,primitive(s)]));
export function meshDog(d){
 return meshParts(worldParts(d));
}
export function meshScene(d){return meshParts(sceneParts(d));}
function meshParts(parts){
 const data=[],ranges=[],bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]];
 for(let i=0;i<parts.length;i++){
  const p=parts[i],start=data.length/10;const color=[1,3,5].map(k=>parseInt(p.color.slice(k,k+2),16)/255);
  for(const {v,n} of meshes[p.shape]){
   const pos=matVec(p.matrix,v.map((x,j)=>x*p.size[j])).map((x,j)=>x+p.center[j]),normal=norm(matVec(p.matrix,n.map((x,j)=>x/p.size[j])));
   pos.forEach((x,j)=>{bounds[0][j]=Math.min(bounds[0][j],x);bounds[1][j]=Math.max(bounds[1][j],x);});
   data.push(...pos,...normal,...color,i+1);
  }ranges.push({start,count:data.length/10-start});
 }
 if(!parts.length)return {data:new Float32Array(0),ids:[],parts:[],ranges:[],center:[0,.5,0],radius:1};
 return {data:new Float32Array(data),ids:parts.map(p=>p.id),parts,ranges,center:bounds[0].map((x,j)=>(x+bounds[1][j])/2),radius:Math.max(.1,Math.hypot(...sub(bounds[1],bounds[0]))/2)};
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
  const distance=extent[2]+Math.max(extent[0]/aspect,extent[1])/(.90*tangent)+.01;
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
export function adaptiveGround(mesh){
 const {cx,cz,step,half}=gridSpec(mesh),out=[],e=half*step;
 const line=(a,b,c)=>{for(const p of [a,b])out.push(...p,0,1,0,...c,0);};
 for(let i=-half;i<=half;i++){
  const x=cx+i*step,z=cz+i*step,c=i%5===0?[.65,.72,.68]:[.79,.83,.79];
  line([x,0,cz-e],[x,0,cz+e],c);line([cx-e,0,z],[cx+e,0,z],c);
 }return new Float32Array(out);
}
export function createDogRenderer(canvas,{studioVisual=false}={}){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL is unavailable. Try a WebGL-enabled browser.');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const vs=shader(gl.VERTEX_SHADER,`attribute vec3 pos,nor,col;attribute float id;uniform vec3 center,right,up,forward;uniform vec2 scale;uniform float depth;uniform mediump float visual,shadow;uniform vec3 perspective;uniform mediump vec3 artCenter,artX,artY,artZ;uniform mediump float artLight;varying mediump vec3 color,localArt,artNormal;varying mediump float part,height;void main(){vec3 offset=pos-artCenter;localArt=vec3(dot(offset,artX),dot(offset,artY),dot(offset,artZ));artNormal=nor;height=pos.y;vec3 world=pos;if(shadow>.5){world=vec3(pos.x-max(0.,pos.y)*.5,.003,pos.z-max(0.,pos.y)*.75);}vec3 p=world-center;float z=dot(p,forward);float w=1.0-z*perspective.x;float clipZ=perspective.x>0.0?perspective.y*w+perspective.z:-z*depth;gl_Position=vec4(dot(p,right)*scale.x,dot(p,up)*scale.y,clipZ,w);float light=.53+.47*max(0.,dot(normalize(nor),normalize(vec3(.4,.8,.6))));if(visual>.5){vec3 n=normalize(nor);light=.47+.43*max(0.,dot(n,normalize(vec3(.4,.8,.6))))+.10*max(0.,dot(n,normalize(vec3(-.8,.35,-.5))));}if(artLight>.5){vec3 key=artLight<1.5?vec3(.65,.8,.2):vec3(-.7,.6,.35);light=(artLight<1.5?.40:.23)+(artLight<1.5?.60:.77)*max(0.,dot(normalize(nor),normalize(key)));}color=col*(id<.5?1.:light);part=id;}`);
 const fs=shader(gl.FRAGMENT_SHADER,`precision mediump float;varying mediump vec3 color,localArt,artNormal;varying mediump float part,height;uniform float selected,picking;uniform mediump float shadow,visual,artMaterial,artLight;void main(){if(shadow>.5){if(height<0.)discard;gl_FragColor=vec4(.73,.77,.72,1.);return;}if(picking>0.5){gl_FragColor=vec4(part/255.,0.,0.,1.);return;}vec3 c=color; if(artMaterial>.5&&part>.5){vec3 p=localArt;float n=fract(sin(dot(floor(p*55.),vec3(12.9898,78.233,37.719)))*4375.85);if(artMaterial<1.5){float grain=sin(p.x*62.+sin(p.y*2.3+p.z*.7)*1.8+sin(p.x*17.+p.y*3.)*.65);float fine=sin(p.x*147.+p.z*12.+sin(p.y*4.)*1.3);c*=.91+.065*grain+.025*fine+.035*n;}else if(artMaterial<2.5)c*=.83+.16*n+.08*sin(p.x*22.+p.z*17.);else if(artMaterial<3.5)c=mix(c,vec3(.93,.94,.96),.12+.38*pow(max(0.,dot(normalize(artNormal),normalize(vec3(.4,.8,.6)))),8.));else c*=.91+.09*n;}if(artLight>.5&&artLight<1.5&&part>.5)c*=vec3(1.05,1.,.86);if(part>.5&&abs(part-selected)<.1)c=mix(c,vec3(.18,.67,.62),visual>.5?.24:.43);gl_FragColor=vec4(c,1.);}`);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 const buffer=gl.createBuffer(),gridBuffer=gl.createBuffer(),artBuffer=gl.createBuffer();let grid=groundLines();gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer);gl.bufferData(gl.ARRAY_BUFFER,grid,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const [name,n,offset] of [['pos',3,0],['nor',3,12],['col',3,24],['id',1,36]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,40,offset);}}bind(buffer);
 const u=Object.fromEntries(['center','right','up','forward','scale','depth','perspective','selected','picking','visual','shadow','artMaterial','artLight','artCenter','artX','artY','artZ'].map(x=>[x,gl.getUniformLocation(program,x)]));
 let mesh=null,last=null,art=null,artVertices=0;
 function setArtwork(next){art=next;const data=art?markMesh(art,mesh?.parts||[]):new Float32Array(0);artVertices=data.length/10;gl.bindBuffer(gl.ARRAY_BUFFER,artBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);}
 function setModel(d){mesh=d.format==='psst-object-scene-v1'?meshScene(d):meshDog(d);if(studioVisual){grid=adaptiveGround(mesh);gl.bindBuffer(gl.ARRAY_BUFFER,gridBuffer);gl.bufferData(gl.ARRAY_BUFFER,grid,gl.STATIC_DRAW);}gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);}
 function frame(view){if(!mesh)return null;const rect=canvas.getBoundingClientRect();return {center:[...mesh.center],basis:cameraBasis(view.yaw,view.pitch),fit:fitCamera(mesh,view,Math.max(1,rect.width)/Math.max(1,rect.height)),width:rect.width,height:rect.height};}
 function projectPoint(point,fr){if(!fr)return null;const d=point.map((v,i)=>v-fr.center[i]),dot=a=>a.reduce((s,v,i)=>s+v*d[i],0);const [x,y,,w]=projectClip(fr.basis.map(dot),fr.fit);return w>1e-8?[fr.width*(1+x/w)/2,fr.height*(1-y/w)/2]:null;}
 function draw(view,selected,picking=false,frozen=null){
  if(!mesh||gl.isContextLost())return;last={view:{...view},selected,frozen};
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const fr=frozen||frame(view),[r,a,f]=fr.basis,fit=fr.fit;
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);gl.disable(gl.BLEND);gl.clearColor(...(picking?[0,0,0,1]:(studioVisual?[.91,.93,.90,1]:[.94,.93,.90,1])));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3fv(u.center,fr.center);gl.uniform3fv(u.right,r);gl.uniform3fv(u.up,a);gl.uniform3fv(u.forward,f);
  gl.uniform2f(u.scale,fit.x,fit.y);gl.uniform1f(u.depth,fit.depth);gl.uniform3fv(u.perspective,fit.perspective||[0,0,0]);
  gl.uniform1f(u.artMaterial,0);gl.uniform1f(u.artLight,!picking&&art?LIGHTS.indexOf(art.light):0);gl.uniform1f(u.visual,studioVisual?1:0);gl.uniform1f(u.shadow,0);gl.uniform1f(u.selected,mesh.ids.indexOf(selected)+1);gl.uniform1f(u.picking,picking?1:0);if(!picking&&view.grid!==false){bind(gridBuffer);gl.drawArrays(gl.LINES,0,grid.length/10);if(studioVisual){bind(buffer);gl.uniform1f(u.shadow,1);gl.drawArrays(gl.TRIANGLES,0,mesh.data.length/10);gl.uniform1f(u.shadow,0);}}bind(buffer);if(!picking&&art){for(let i=0;i<mesh.parts.length;i++){const p=mesh.parts[i],range=mesh.ranges[i];gl.uniform1f(u.artMaterial,Math.max(0,MATERIALS.indexOf(art.materials[p.id]||'clay')));gl.uniform3fv(u.artCenter,p.center);for(const [j,key] of ['artX','artY','artZ'].entries())gl.uniform3fv(u[key],p.matrix.map(r=>r[j]));gl.drawArrays(gl.TRIANGLES,range.start,range.count);}if(artVertices){gl.uniform1f(u.artMaterial,0);gl.uniform1f(u.selected,0);bind(artBuffer);gl.depthFunc(gl.LEQUAL);gl.drawArrays(gl.TRIANGLES,0,artVertices);gl.depthFunc(gl.LESS);}}else gl.drawArrays(gl.TRIANGLES,0,mesh.data.length/10);
 }
 function pick(x,y){if(!last||!mesh||gl.isContextLost())return null;const {view,selected,frozen}=last,r=canvas.getBoundingClientRect();if(x<r.left||x>=r.right||y<r.top||y>=r.bottom)return null;
  draw(view,selected,true,frozen);const p=new Uint8Array(4);gl.readPixels(Math.min(canvas.width-1,Math.floor((x-r.left)/r.width*canvas.width)),Math.min(canvas.height-1,Math.floor((r.bottom-y)/r.height*canvas.height)),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);draw(view,selected,false,frozen);return mesh.ids[p[0]-1]||null;}
 return {setModel,setArtwork,draw,pick,frame,projectPoint};
}
