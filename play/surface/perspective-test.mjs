import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {guides} from './perspective.mjs';
let checks=0;
for(const [w,h] of [[360,740],[740,360],[1280,860]]) {
  const camera=new T.PerspectiveCamera(38,w/h,.05,500);
  for(const yaw of [0,.42,Math.PI/4,Math.PI/2,2.85,-1.1])
  for(const pitch of [0,.24,-.3,1.46,-1.46]){
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(14);
    camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
    const {points,horizon}=guides(camera,w,h);
    const project=p=>{const q=p.clone().project(camera);return [(q.x+1)*w/2,(1-q.y)*h/2]};
    const a=new T.Vector3(.2,.3,-.7),[u,v]=project(a);
    for(let i=0;i<3;i++){
      const point=points[i],dir=new T.Vector3().setComponent(i,1);
      const [x,y]=project(a.clone().add(dir));
      if(!point){assert(Math.abs(dir.dot(camera.getWorldDirection(new T.Vector3())))<1e-7);continue}
      const error=Math.abs((x-u)*(point.y-v)-(y-v)*(point.x-u))/Math.hypot(x-u,y-v);
      assert(error<1e-6);
      if(i!==1)assert(Math.abs(point.y-horizon(point.x))<1e-6);
    }
    checks++;
  }
}
console.log(checks,'camera projections passed');
