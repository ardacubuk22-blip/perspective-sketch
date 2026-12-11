import {createLayerStudio} from './studio-layers.mjs';
import {perspectiveBox} from './studio-precision.mjs';
let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++};
const s=createLayerStudio();s.setPressureCurve([[0,0],[.5,.8],[1,1]]);
for(const pointerType of ['pen','touch','mouse','unspecified']){
 check(s.begin(1,{x:10,y:10,pressure:.5},{pointerType}),'begin '+pointerType);
 check(s.sample(1,{x:20,y:20,pressure:.9}),'sample');
 const points=s.preview().points,even=['mouse','touch'].includes(pointerType);
 check(Math.abs(points[0].pressure-(even?.5:.8))<1e-10,'preview pressure');
 check(s.end(1),'end');
 const st=s.snapshot().project.layers[0].strokes.at(-1);
 check(st.raw[1].pressure===.9,'raw preserved');
 check(Math.abs(st.points[1].pressure-(even?.5:.96))<1e-10,'commit pressure');
}
check(!s.begin(1,{x:10,y:10,pressure:.5},{pointerType:'invalid'}),'reject unknown explicit type');
s.setMode(2);const box=perspectiveBox(s.snapshot().project.geometry,{x:500,y:950});
const spec={kind:'cuboid',layerId:s.selectedId(),geometryRevision:s.geometryRevision(),edges:box.edges};
check(s.commitShape(spec).ok,'exact box');
const jittered=box.edges.map((e,i)=>({points:e.points.map((p,j)=>({x:p.x+(i*2+j)*1e-6,y:p.y}))}));
check(s.commitShape({...spec,edges:jittered}).ok,'tolerant box');
const last=s.snapshot().project.layers[0].strokes.at(-1);
check(last.points[1].x===jittered.at(-1).points[1].x,'no coordinate rewriting');
const bad=JSON.parse(JSON.stringify(jittered));bad[0].points[0].x+=.001;
const count=s.selectedLayerMeta().strokeCount;
check(!s.commitShape({...spec,edges:bad}).ok&&s.selectedLayerMeta().strokeCount===count,'outside tolerance atomic reject');
check(s.undo()&&s.selectedLayerMeta().strokeCount===count-12,'atomic undo');
console.log(n+' v0.4.1 contract assertions passed');
