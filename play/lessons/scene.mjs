// Shared scene helpers for kit levels.
import {THREE} from './kit.mjs';
export function lights(api,{sky='#dfe8ff',ground='#7d6e5c',hemi=1.4,sun=2.8,sunPos=[10,16,4],target=[0,0,-12],size=18,color='#ffe6c4',shadow=true}={}){
 const {scene}=api;const h=new THREE.HemisphereLight(sky,ground,hemi);scene.add(h);
 const s=new THREE.DirectionalLight(color,sun);s.position.set(...sunPos);s.target.position.set(...target);
 if(shadow){s.castShadow=true;s.shadow.mapSize.set(1024,1024);Object.assign(s.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:1,far:120});s.shadow.bias=-.0004}
 scene.add(s,s.target);return{hemi:h,sun:s}}
export function ground(api,{base='#9a9a72',speck=[[90,110,60]],repeat=40,size=220,z=-80,cells=0,tint=.35}={}){
 const {scene,tex,rand}=api;const t=tex(256,256,(g)=>{g.fillStyle=base;g.fillRect(0,0,256,256);
  if(cells){const n=256/cells;for(let y=0;y<cells;y++)for(let x=0;x<cells;x++){const v=rand()*18-9;g.fillStyle=shade(base,v);g.fillRect(x*n+2,y*n+2,n-4,n-4)}}
  else for(let i=0;i<2600;i++){const c=speck[i%speck.length],v=rand();g.fillStyle=`rgba(${c[0]+v*50|0},${c[1]+v*50|0},${c[2]+v*40|0},${tint})`;g.fillRect(rand()*256,rand()*256,1+rand()*2,2+rand()*4)}});
 t.repeat.set(repeat,repeat);const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshStandardMaterial({map:t,roughness:.97}));m.rotation.x=-Math.PI/2;m.position.z=z;m.receiveShadow=true;scene.add(m);return m}
export function shade(hex,d){const c=new THREE.Color(hex);c.offsetHSL(0,0,d/255);return '#'+c.getHexString()}
export function strip(api,{x=0,w=3,len=200,z=-100,color='#8f8a84',y=.01}={}){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,len),api.mat(color));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;api.scene.add(m);return m}
const LEAF=new THREE.IcosahedronGeometry(1,1);
export function tree(api,x,z,s=1,color='#6a8a40',y=0){const {scene,mat}=api;const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(.11*s,.15*s,1.9*s,6),mat('#5d4632'));t.position.y=.95*s;const l=new THREE.Mesh(LEAF,mat('leaf'+color,{color,roughness:.9,flatShading:true}));l.scale.set(1.3*s,1.5*s,1.3*s);l.position.y=2.6*s;g.add(t,l);g.position.set(x,y,z);g.traverse(o=>{if(o.isMesh){o.castShadow=true}});scene.add(g);return g}
export function box(api,{x0,x1,y0=0,y1,z0,z1,color='#d9c4a6',rough=.95,mat}){const m=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1-x0),y1-y0,Math.abs(z1-z0)),mat||api.mat('b'+color,{color,roughness:rough}));m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.castShadow=m.receiveShadow=true;api.scene.add(m);return m}
export function windowPane(api,{x,y,z,w=.8,h=1,face='+x',lit=false}){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lit?new THREE.MeshStandardMaterial({color:'#ffd9a0',emissive:'#ffad55',emissiveIntensity:1.2}):api.mat('#6f8fa8'));
 if(face==='+x')m.rotation.y=Math.PI/2;else if(face==='-x')m.rotation.y=-Math.PI/2;else if(face==='-z')m.rotation.y=Math.PI;m.position.set(x,y,z);api.scene.add(m);return m}
export function grow(obj,k,from,dur=.25){const t=Math.min(1,Math.max(0,(k-from)/dur)),e=t<1?1-Math.pow(1-t,3):1;obj.scale.y=Math.max(.0001,e);return e}
export function pop(obj,k,from,dur=.2){const t=Math.min(1,Math.max(0,(k-from)/dur)),e=t<1?1-Math.pow(1-t,3):1;obj.scale.setScalar(Math.max(.0001,e));return e}
export function dolly(cam,k,{from=[0,1.6,0],to,look0=[0,1.6,-100],look1,start=.3}){const m=Math.min(1,Math.max(0,(k-start)/(1-start))),s=m*m*(3-2*m);cam.clearViewOffset();cam.updateProjectionMatrix();
 cam.position.set(from[0]+(to[0]-from[0])*s,from[1]+(to[1]-from[1])*s,from[2]+(to[2]-from[2])*s);cam.lookAt(new THREE.Vector3(...look0).lerp(new THREE.Vector3(...look1),s));cam.updateMatrixWorld(true)}
export function hide(o){o.scale.y=.0001;return o}
export function hideAll(o){o.scale.setScalar(.0001);return o}
