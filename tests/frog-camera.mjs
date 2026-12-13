import {camera,toCamera,screen,clipNear,vanishing,horizon,visibleFaces,BLOCK} from '../shared-street/frog-camera/projection.mjs';
let count=0;const ok=(v,msg)=>{if(!v)throw Error(msg);count++};const eq=(a,b)=>Math.abs(a-b)<1e-7;
for(const [width,height] of [[320,600],[393,700],[768,750],[1280,720]]){
const c=camera({width,height});const dirs=[[1,0,0],[0,1,0],[0,0,1]];const v=dirs.map(d=>vanishing(c,d));ok(v.every(p=>p&&p.every(Number.isFinite)),'three finite VPs');ok(eq(v[0][1],horizon(c))&&eq(v[2][1],horizon(c)),'horizontal VPs on horizon');ok(v[1][1]<height/2,'vertical VP above center');
for(let i=0;i<3;i++){const d=dirs[i],p=toCamera(c,[3,3,8]),q=toCamera(c,[3+d[0]*3,3+d[1]*3,8+d[2]*3]);const a=screen(c,p),b=screen(c,q),u=v[i];ok(Math.abs((b[0]-a[0])*(u[1]-a[1])-(b[1]-a[1])*(u[0]-a[0]))<1e-6,'edge converges to analytic VP')}
ok(visibleFaces(c,BLOCK).every(f=>f.points.flat().every(Number.isFinite)),'finite faces');ok(visibleFaces(c,BLOCK).some(f=>f.id==='tower'),'tower visible');
}
const l=camera({pitch:0});ok(vanishing(l,[0,1,0])===null,'level vertical VP at infinity');ok(eq(horizon(l),l.height/2),'level horizon');
const poly=clipNear([[-1,0,-1],[1,0,1],[1,2,1],[-1,2,-1]],.1);ok(poly.length===4&&poly.every(p=>p[2]>=.1),'near clipping');ok(clipNear([[0,0,-1],[1,0,-1],[1,1,-1]],.1).length===0,'fully behind clipped');ok(BLOCK.length===3&&new Set(BLOCK.map(b=>b.id)).size===3,'stable IDs');let rejected=false;try{camera({width:0})}catch{rejected=true}ok(rejected,'invalid camera rejected');console.log('Frog camera: '+count+' assertions passed');
