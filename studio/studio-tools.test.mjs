import test from 'node:test';import assert from 'node:assert/strict';
import {createLayerStudio,STORAGE_KEY} from './studio-layers.mjs';
import {lassoPick,tapPick,matrix,transformSelection,recolour,pushStrokes,boxOf} from './studio-select.mjs';
import {ART_BRUSHES,ART_WIDTH,PAPER_IDS} from './studio-brushes.mjs';
const page={width:1200,height:1600},P=(x,y)=>({x,y,pressure:.5});
const draw=(s,tool,pts,style={width:10,color:'#336699'})=>{assert(s.setTool(tool),tool);assert(s.setStyle(style));assert(s.begin(1,P(...pts[0])));for(const p of pts.slice(1))s.sample(1,P(...p));assert(s.end(1));};
const strokes=s=>s.snapshot().project.layers.find(l=>l.id===s.selectedId()).strokes;
const reopen=s=>{const n=createLayerStudio(page),raw=JSON.stringify(s.snapshot().project),r=n.load({getItem:k=>k===STORAGE_KEY?raw:null});assert(r.ok,r.reason);assert.deepEqual(n.snapshot().project,s.snapshot().project);return n;};
test('art brushes, opacity, pattern and paper survive save and reopen',()=>{
 const s=createLayerStudio(page);for(const t of ART_BRUSHES)draw(s,t,[[100,100],[300,200],[500,150]],{width:ART_WIDTH[t],color:'#336699',opacity:.4,...(t==='chain'?{kind:'pearls'}:{})});
 for(const id of PAPER_IDS.slice(1))assert(s.setPaper(id));
 const n=reopen(s);assert.equal(strokes(n).length,ART_BRUSHES.length);assert.equal(strokes(n)[7].style.kind,'pearls');assert.equal(n.paper(),'night');
});
test('older drawings stay byte-identical: no new fields unless used',()=>{const s=createLayerStudio(page);draw(s,'pen',[[1,1],[50,90]]);const p=s.snapshot().project;assert(!('paper' in p));assert.deepEqual(Object.keys(strokes(s)[0].style),['width','color']);assert.deepEqual(Object.keys(strokes(s)[0]),['tool','raw','points','assisted','family','style']);});
test('mirror draws both halves in one undo step, shapes too',()=>{
 const s=createLayerStudio(page);s.setMirror(true);draw(s,'pen',[[100,100],[300,400]]);assert.equal(strokes(s).length,2);assert.equal(strokes(s)[1].points[0].x,1100);
 assert(s.commitShape({kind:'area',tool:'fill',layerId:s.selectedId(),geometryRevision:s.geometryRevision(),edges:[[P(10,10),P(90,10),P(50,90)]],style:{width:1,color:'#112233'}}).ok);
 assert.equal(strokes(s).length,4);s.undo();assert.equal(strokes(s).length,2);s.undo();assert.equal(strokes(s).length,0);reopen(s);
});
test('lasso and tap',()=>{
 const s=createLayerStudio(page);draw(s,'pen',[[100,100],[200,200]]);draw(s,'pen',[[800,800],[900,900]]);draw(s,'eraser',[[780,780],[920,920]],{width:80,color:'#000000'});
 const l=strokes(s);assert.deepEqual(lassoPick(l,[P(50,50),P(250,50),P(250,250),P(50,250)]),[0]);
 assert.deepEqual(lassoPick(l,[P(0,0),P(1200,0),P(1200,1600),P(0,1600)]),[0],'fully erased ink is not selectable');
 assert.equal(tapPick(l,P(150,155),10),0);assert.equal(tapPick(l,P(850,850),10),-1);
});
test('moved ink keeps its eraser holes, may hang off the page, and reopens',()=>{
 const s=createLayerStudio(page);draw(s,'pen',[[100,500],[700,500]]);draw(s,'eraser',[[400,400],[400,600]],{width:40,color:'#000000'});
 const r=transformSelection(strokes(s),[0],matrix(0,0,1,0,800,50),page);assert(s.editStrokes(s.selectedId(),r.strokes).ok);
 const m=strokes(s)[r.picked[0]];assert.equal(m.moved,true);assert.equal(m.cuts.length,1);assert.equal(m.cuts[0].points[0].x,1200);assert.equal(strokes(s)[0].tool,'eraser');reopen(s);
 const back=transformSelection(strokes(s),r.picked,matrix(0,0,1,0,-800,0),page);assert(s.editStrokes(s.selectedId(),back.strokes).ok);assert(!strokes(s)[back.picked[0]].moved);assert.equal(strokes(s)[back.picked[0]].cuts.length,1,'holes are not added twice');
 s.undo();s.undo();assert.equal(strokes(s)[0].points[0].x,100);
});
test('fills move, turn and scale; far away is refused without change',()=>{
 const s=createLayerStudio(page);s.commitShape({kind:'area',tool:'fill',layerId:s.selectedId(),geometryRevision:0,edges:[[P(100,100),P(300,100),P(200,300)]],style:{width:1,color:'#112233'}});
 let r=transformSelection(strokes(s),[0],matrix(200,200,2,Math.PI/2,-300,0),page);assert(s.editStrokes(s.selectedId(),r.strokes).ok);reopen(s);
 const before=JSON.stringify(strokes(s));r=transformSelection(strokes(s),[0],matrix(0,0,1,0,9000,0),page);assert(!s.editStrokes(s.selectedId(),r.strokes).ok);assert.equal(JSON.stringify(strokes(s)),before);
});
test('copy, recolour, locked layer',()=>{
 const s=createLayerStudio(page);draw(s,'pen',[[100,100],[200,200]]);const r=transformSelection(strokes(s),[0],matrix(0,0,1,0,20,20),page,{copy:true});assert.deepEqual(r.picked,[1]);assert(s.editStrokes(s.selectedId(),recolour(r.strokes,[1],'#FF0000')).ok);
 assert.equal(strokes(s)[0].style.color,'#336699');assert.equal(strokes(s)[1].style.color,'#FF0000');assert.equal(boxOf(strokes(s)).x1,225);
 s.updateLayer(s.selectedId(),{locked:true});assert.equal(s.editStrokes(s.selectedId(),[]).reason,'layer-unavailable');
});
test('liquify bends lines and fills, stays on the page, keeps the original on no-op',()=>{
 const s=createLayerStudio(page);draw(s,'line',[[10,500],[1100,500]]);s.commitShape({kind:'area',tool:'fill',layerId:s.selectedId(),geometryRevision:0,edges:[[P(300,300),P(700,300),P(700,700),P(300,700)]],style:{width:1,color:'#112233'}});
 assert.equal(pushStrokes(strokes(s),600,1400,10,10,80,page),null);
 const n=pushStrokes(strokes(s),600,500,0,-60,150,page);assert.equal(n[0].tool,'pen');assert(Math.min(...n[0].points.map(p=>p.y))<450);assert(s.editStrokes(s.selectedId(),n).ok);
 const e=pushStrokes(strokes(s),20,500,-400,0,150,page);assert(e[0].points.every(p=>p.x>=0));assert(s.editStrokes(s.selectedId(),e).ok);reopen(s);
});
test('damaged extras are refused',()=>{
 const s=createLayerStudio(page);draw(s,'pen',[[100,100],[200,200]]);const base=strokes(s)[0];
 for(const bad of [{...base,points:[P(-5,0),P(9,9)]},{...base,style:{...base.style,opacity:2}},{...base,style:{...base.style,kind:'<b>'}},{...base,cuts:[{width:9,points:[{x:NaN,y:1},{x:2,y:2}]}]}])assert(!s.editStrokes(s.selectedId(),[bad]).ok);
});
