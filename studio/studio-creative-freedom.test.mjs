import assert from 'node:assert/strict';
import {makeArt,validateArt,cameraRay,markMesh} from './lab/artist-artwork.mjs';
import {emptyScene,addObject,sceneParts} from './lab/object-scene.mjs';
import {hitCurved,curvedCenter,planeHit,eraseCurved,eraseSketch,upgradeArt,NEW_LIMIT} from './lab/creative-freedom.mjs';
let count=0;const check=(x)=>{assert.ok(x);count++};
for(const shape of ['ellipsoid','cylinder','cone']){
 const scene=addObject(emptyScene(),shape),p=sceneParts(scene)[0],fr={center:p.center,basis:[[1,0,0],[0,1,0],[0,0,1]],width:400,height:400,fit:{x:1,y:1,depth:.5}};
 for(const x of [180,195,210]){const h=hitCurved(p,cameraRay(fr,x,200));check(h&&h.id===p.id);const {t,...m}=h,mark={...m,radius:.09,color:'#ff0044'};const art=validateArt({...upgradeArt(makeArt(scene)),curved:[mark]});const data=markMesh(art);check(data.length>0&&data.every(Number.isFinite));check(curvedCenter(shape,mark).every(Number.isFinite));check(eraseCurved([mark],h,.05,shape).length===0);assert.deepEqual(validateArt(JSON.parse(JSON.stringify(art))),art);count++;}
}
const scene=emptyScene(),old=makeArt(scene),a=upgradeArt(old),h=planeHit({origin:[0,0,4],dir:[0,0,-4]},'XY',0);assert.deepEqual(h,{plane:'XY',pos:[0,0,0]});count++;
const mark={...h,radius:.05,color:'#aa2244'},b=validateArt({...a,sketch:[mark]});check(markMesh(b).length===300);check(markMesh({...b,layers:{surface:true,sketch:false}}).length===0);check(eraseSketch([mark],h,.05).length===0);check(planeHit({origin:[0,0,4],dir:[1,0,0]},'XY',0)===null);assert.deepEqual(validateArt(old),old);count++;
assert.throws(()=>validateArt({...b,sketch:Array(NEW_LIMIT+1).fill(mark)}));assert.throws(()=>validateArt({...b,sketch:[{...mark,pos:[Infinity,0,0]}]}));count+=2;
console.log('Creative freedom geometry and compatibility PASS',count);
