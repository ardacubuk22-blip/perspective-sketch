import {createGeometry,moveVP,clipLine,familiesAt,constrainLine,guideLines,projectCurved,unprojectCurved,sampleCurvedLine} from './studio-geometry.mjs';
import {createStudio,pagePoint,STORAGE_KEY} from './studio-state.mjs';
let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++};const near=(a,b,e=1e-7)=>Math.abs(a-b)<e;
for(const mode of [1,2,3]){
 let g=createGeometry({mode});const a={x:400,y:800};
 for(const f of familiesAt(g,a)){
  for(const sign of [-1,1]){
   const d=f.direction,b={x:a.x+sign*100*d.x+2*d.y,y:a.y+sign*100*d.y-2*d.x};
   const r=constrainLine(g,a,b,{assist:true,lockedFamily:f.id});
   check(r.assisted&&r.family===f.id,'family');
   check(near((r.end.x-a.x)*d.y-(r.end.y-a.y)*d.x,0),'start-anchored');
   check(constrainLine(g,a,b,{assist:false}).end===b,'off unchanged');
  }
 }
 for(const l of guideLines(g)){const vp=g.vps[+l.family.slice(2)-1];const [u,v]=l.points;check([u,v].every(p=>p.x>=0&&p.x<=g.width&&p.y>=0&&p.y<=g.height),'clip');check(near((v.x-u.x)*(vp.y-u.y)-(v.y-u.y)*(vp.x-u.x),0,1e-6),'convergence');}
 g=moveVP(g,0,{x:200,y:600});check(g.vps.slice(0,2).every(v=>v.y===600),'shared horizon');
}
check(clipLine({x:-1,y:50},{x:0,y:1},100,100)===null,'outside');
for(const mode of [4,5]){
 const g=createGeometry({mode});for(const x of [-2,-1,0,1,2])for(const y of [-1,0,1])for(const z of (mode===4?[-2,-1,1,2]:[0,1,2])){
  const v={x,y,z},p=projectCurved(g,v);if(!p)continue;const r=unprojectCurved(g,p),len=Math.hypot(x,y,z);
  check(!!r&&near(r.x,x/len)&&near(r.y,y/len)&&near(r.z,z/len),'projection inverse');
 }
 const paths=sampleCurvedLine(g,{x:-1,y:1,z:2},{x:1,y:1,z:2});check(paths.length===1&&paths[0].length===97,'curve sampling');check(!near(paths[0][0].y,paths[0][48].y),'nonlinear');
}
const G=createGeometry({mode:5});check(near(projectCurved(G,{x:1,y:0,z:0}).x,G.center.x+G.radius),'rim');check(projectCurved(G,{x:0,y:0,z:-1})===null,'hidden');
const st=createStudio(),p=(x,y)=>({x,y,pressure:.5});
check(st.begin(1,p(100,100)),'begin');check(!st.begin(2,p(1,1)),'secondary');check(!st.cancel(2),'foreign cancel');check(st.end(1,p(200,200)),'final sample committed');check(st.undo(),'undo');check(st.begin(3,p(3,3))&&st.cancel(3)&&st.redo(),'cancel preserves redo');
check(st.setTool('line')&&st.setToggle('assist',true),'line assist');
check(st.begin(4,p(100,300))&&st.sample(4,p(500,303))&&st.end(4),'line commit');
let z=st.snapshot();check(z.project.strokes.at(-1).assisted&&z.project.strokes.at(-1).points.at(-1).y===300&&z.project.strokes.at(-1).raw.at(-1).y===303,'raw vs assisted');
for(let mask=0;mask<8;mask++){for(const [i,k] of ['grid','guide','assist'].entries())st.setToggle(k,!!(mask&(1<<i)));z=st.snapshot();check(['grid','guide','assist'].every((k,i)=>z.project[k]===!!(mask&(1<<i))),'independent toggles');}
const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
check(st.save(storage).ok,'save');const st2=createStudio();check(st2.load(storage).ok&&JSON.stringify(st2.snapshot().project)===JSON.stringify(st.snapshot().project),'reload');
mem.set(STORAGE_KEY,'{bad');check(!st2.load(storage).ok&&st2.snapshot().project.strokes.length===2,'corrupt retains');
check(!st.save({setItem(){throw Error('quota')}}).ok,'quota');
check(near(pagePoint({clientX:300,clientY:400,pointerType:'pen',pressure:.8},{left:0,top:0,width:600,height:800},{width:1200,height:1600}).x,600),'pointer scale');
check(near(pagePoint({clientX:400,clientY:400,pointerType:'mouse'},{left:0,top:0,width:800,height:800},{width:1200,height:1600}).x,600),'letterbox');
console.log(n+' assertions passed');