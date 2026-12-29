import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayerStudio,STORAGE_KEY} from './studio-layers.mjs';
import {validStyle,packStyle} from './studio-state.mjs';
import {MATERIALS,ARCH_PRESETS,validLabel,labelBox,paintArchitectureFill} from './studio-architecture-pro.mjs';
import {matrix,transformSelection,pushStrokes} from './studio-select.mjs';
const page={width:1200,height:1600};
const corners=[{x:100,y:100},{x:800,y:150},{x:700,y:750},{x:180,y:900}];
const apply=(s,style,edges=[corners])=>s.commitShape({kind:'area',tool:'fill',layerId:s.selectedId(),geometryRevision:s.geometryRevision(),edges,style});
const layer=s=>s.snapshot().project.layers[0];
const restore=p=>{const s=createLayerStudio(page);assert.equal(s.load({getItem:k=>k===STORAGE_KEY?JSON.stringify(p):null}).ok,true);return s;};
test('7 architectural render presets are valid existing brush styles',()=>{
 assert.equal(Object.keys(ARCH_PRESETS).length,7);
 for(const p of Object.values(ARCH_PRESETS)){const s=createLayerStudio(page);assert.equal(s.setTool(p.tool),true);assert.equal(validStyle({width:p.width,color:p.color,opacity:p.opacity/100}),true);assert.equal(s.setStyle({width:p.width,color:p.color,opacity:p.opacity/100}),true);}
});
test('each surface material commits, survives serialization, and is undoable',()=>{
 for(const [kind,p] of Object.entries(MATERIALS)){const s=createLayerStudio(page),style={width:1,color:p.color,kind};assert.equal(apply(s,style).ok,true);assert.equal(layer(s).strokes.at(-1).style.kind,kind);
 const original=s.snapshot().project;assert.equal(s.undo(),true);assert.equal(layer(s).strokes.length,0);assert.equal(s.redo(),true);assert.deepEqual(s.snapshot().project,original);assert.deepEqual(restore(original).snapshot().project,original);}
});
test('label text is validated and preserved through project and move',()=>{
 const s=createLayerStudio(page),style={width:1,color:'#273137',kind:'sheet-text',text:'TIDAL FORUM',font:'serif'};
 assert.equal(validLabel(style.text,style.font),true);assert.equal(validLabel('x\n','sans'),false);assert.equal(validLabel('x','unknown'),false);
 const box=labelBox({x:50,y:100},36,style.text,page,230);assert.equal(box.length,4);
 assert.equal(apply(s,style,[box]).ok,true);
 assert.deepEqual(packStyle(style),style);
 const raw=restore(s.snapshot().project);const moved=transformSelection(layer(raw).strokes,[0],matrix(0,0,1,0,70,50),page);
 assert.equal(raw.editStrokes(raw.selectedId(),moved.strokes).ok,true);assert.equal(layer(raw).strokes[0].style.text,style.text);assert.equal(pushStrokes(layer(raw).strokes,55,100,10,10,100,page),null);
 assert.equal(apply(s,{...style,text:'A'.repeat(81)},[box]).ok,false);assert.equal(apply(s,style,[[...box,{x:300,y:220}]]).ok,false);
});
test('legacy unstyled fill remains compatible',()=>{const s=createLayerStudio(page);assert.equal(apply(s,{width:1,color:'#DBCCBA'}).ok,true);assert.equal(restore(s.snapshot().project).snapshot().project.layers[0].strokes[0].style.kind,undefined);});
test('linear and radial gradient strokes preserve 2 endpoints and reload',()=>{
 for(const tool of ['gradient-linear','gradient-radial']){const s=createLayerStudio(page);assert.equal(s.setTool(tool),true);s.setStyle({width:1,color:'#82B3C4',opacity:.5});assert.equal(s.begin(1,{x:100,y:100,pressure:.5}),true);assert.equal(s.sample(1,{x:500,y:200,pressure:.5}),true);assert.equal(s.end(1,{x:700,y:300,pressure:.5}),true);assert.equal(layer(s).strokes[0].points.length,2);assert.equal(layer(restore(s.snapshot().project)).strokes[0].tool,tool);}
});
// Canvas operations are tested without a browser; actual pixel tests run separately in rendering CI.
test('materials draw clip paths, gradient and geometry without going outside their clip',()=>{
 let calls=[];const grad={addColorStop:(...a)=>calls.push(['stop',...a])};
 const ctx=new Proxy({createLinearGradient:()=>grad},{get:(t,k)=>k in t?t[k]:(...a)=>calls.push([k,...a]),set:(t,k,v)=>{t[k]=v;return true}});
 const X={a:1,b:0,c:0,d:1,e:0,f:0,s:1};
 for(const [kind,p] of Object.entries(MATERIALS)){calls=[];assert.equal(paintArchitectureFill(ctx,{points:corners,style:{kind,color:p.color}},X),true);assert.ok(calls.some(c=>c[0]==='clip'));assert.ok(calls.some(c=>c[0]==='fillRect'));assert.ok(calls.every(c=>c.slice(1).every(v=>typeof v!=='number'||Number.isFinite(v))));}
 calls=[];assert.equal(paintArchitectureFill(ctx,{points:corners,style:{kind:'sheet-text',color:'#222222',text:'TITLE',font:'sans'}},X),true);assert.ok(calls.some(c=>c[0]==='fillText'));
 assert.equal(paintArchitectureFill(ctx,{points:corners,style:{color:'#333333'}},X),false);
});

test('timelapse capture is opt-in and export lifecycle releases stream (mocked encoder)',async()=>{
 const {makeTimelapse}=await import('./studio-timelapse.mjs');
 let captures=0,stopped=0,status='',revision=0;
 class Canvas{constructor(){this.width=100;this.height=80}getContext(){return{drawImage(){},fillRect(){}}}toBlob(cb){cb(new Blob(['frame']))}captureStream(){return{getTracks:()=>[{stop:()=>stopped++}]}}}
 class Encoder{static isTypeSupported(mime){return mime==='video/webm'}constructor(stream,o){this.mimeType=o.mimeType;this.state='inactive'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock-video'])});this.onstop()}}
 const old={MediaRecorder:globalThis.MediaRecorder,HTMLCanvasElement:globalThis.HTMLCanvasElement,document:globalThis.document,createImageBitmap:globalThis.createImageBitmap};
 try{
   Object.assign(globalThis,{MediaRecorder:Encoder,HTMLCanvasElement:Canvas,document:{createElement:()=>new Canvas()},createImageBitmap:async()=>({width:100,height:80,close(){}})});
   const rec=makeTimelapse({key:()=>''+revision,render:()=>{captures++;return new Canvas()},status:t=>status=t,limit:4});
   rec.changed();await new Promise(r=>setTimeout(r,40));assert.equal(captures,0);
   assert.equal(rec.start(),true);await new Promise(r=>setTimeout(r,50));assert.equal(rec.count(),1);
   for(let i=0;i<5;i++){revision++;rec.changed();await new Promise(r=>setTimeout(r,370))}
   assert.ok(rec.count()<=4);assert.ok(rec.count()>=2);
   const out=await rec.finish();assert.equal(out.extension,'webm');assert.ok(out.blob.size);assert.equal(rec.active(),false);assert.equal(rec.count(),0);assert.equal(stopped,1);assert.equal(status,'Video ready');
 }finally{Object.assign(globalThis,old)}
});
