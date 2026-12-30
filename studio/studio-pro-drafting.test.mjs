import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calibrate,validScale,measurement,formatLength,exactLine,dimensionQuad,validSymbol,SYMBOLS,symbolQuad,paintDimension,paintSymbol} from './studio-pro-drafting.mjs';
import {createLayerStudio,STORAGE_KEY} from './studio-layers.mjs';
import {validStyle} from './studio-state.mjs';
import {validArea} from './studio-area.mjs';
import {matrix,transformStroke,pushStrokes} from './studio-select.mjs';
import {sheetPDF,sheetLayout} from './studio-sheet-pdf.mjs';
const p=(x,y)=>({x,y}),a=p(100,100),b=p(300,100),scale=calibrate(a,b,5,'m');
const page={width:1200,height:1600};
const style={kind:'dimension',width:2,color:'#334455',scale};
const store=()=>{let value=null;return{getItem:k=>k===STORAGE_KEY?value:null,setItem:(k,v)=>{value=v},data:()=>JSON.parse(value)}};
const shape=(engine,points,style)=>engine.commitShape({kind:'area',tool:'fill',layerId:engine.selectedId(),geometryRevision:engine.geometryRevision(),edges:[points],style});
test('calibrated planar lengths are exact, independent of screen and in allowed units',()=>{
 assert.deepEqual(scale,{unitsPerDocumentUnit:.025,unit:'m'});assert.equal(measurement(a,b,scale).length,5);
 assert.equal(formatLength(2.3456,'m'),'2.3456 m');assert.equal(calibrate(a,a,5,'m'),null);assert.equal(calibrate(a,b,0,'m'),null);assert.equal(calibrate(a,b,5,'invalid'),null);assert(!validScale({unit:'m',unitsPerDocumentUnit:Infinity}));
 const line=exactLine(a,p(210,128),scale,2,90);assert.equal(line.documentLength,80);assert.equal(line.points[1].x,180);assert.equal(line.points[1].y,100);
 assert.equal(exactLine(a,a,scale,2),null);
});
test('calibration is project-local, undoable, preserved in backups, and old files still load',()=>{
 const e=createLayerStudio(page),s=store();assert.equal(e.snapshot().project.drawingScale,undefined);
 assert(e.setDrawingScale(scale));assert.deepEqual(e.snapshot().project.drawingScale,scale);assert(e.undo());assert.equal(e.snapshot().project.drawingScale,undefined);assert(e.redo());
 assert(e.save(s).ok);const copy=createLayerStudio(page);assert(copy.load(s).ok);assert.deepEqual(copy.snapshot().project.drawingScale,scale);
 assert(copy.setDrawingScale(null));assert.equal(copy.snapshot().project.drawingScale,undefined);assert(!copy.setDrawingScale({unit:'m',unitsPerDocumentUnit:-1}));
 const saved=s.data();delete saved.drawingScale;s.setItem(STORAGE_KEY,JSON.stringify(saved));assert(createLayerStudio(page).load(s).ok);
 saved.drawingScale={unit:'bad',unitsPerDocumentUnit:1};s.setItem(STORAGE_KEY,JSON.stringify(saved));assert.equal(createLayerStudio(page).load(s).reason,'invalid-scale');
});
test('dimension persists and responds to selection transforms without changing calibration',()=>{
 const e=createLayerStudio(page),q=dimensionQuad(a,b);assert(validArea(q,page.width,page.height));assert(validArea(dimensionQuad(a,b,-1),page.width,page.height));
 assert(shape(e,q,style).ok);assert(e.undo());assert(e.redo());
 const stroke=e.snapshot().project.layers[0].strokes[0],twice=transformStroke(stroke,matrix(100,100,2),page);
 assert.equal(measurement(twice.points[0],twice.points[1],twice.style.scale).length,10);
 assert.equal(pushStrokes([stroke],100,100,25,25,70,page),null);
 const s=store();assert(e.save(s).ok);const c=createLayerStudio(page);assert(c.load(s).ok);assert.deepEqual(c.snapshot().project.layers[0].strokes[0].style,style);
 assert(!validStyle({...style,scale:{unit:'m',unitsPerDocumentUnit:0}}));assert(!shape(e,q.slice(0,3),style).ok);e.setMirror(true);assert(!shape(e,q,style).ok);
});
test('all six original symbols are selectable objects, bounded and valid',()=>{
 const e=createLayerStudio(page),q=symbolQuad(p(200,200),p(600,500));assert.equal(q[1].x-q[0].x,q[3].y-q[0].y);
 assert.equal(symbolQuad(a,b),null);assert.equal(Object.keys(SYMBOLS).length,6);
 for(const symbol of Object.keys(SYMBOLS)){assert(validSymbol(symbol));const st={kind:'arch-symbol',symbol,width:2,color:'#223344'};assert(validStyle(st));assert(shape(e,q,st).ok);}
 const s=store();assert(e.save(s).ok);assert(createLayerStudio(page).load(s).ok);assert(!validStyle({kind:'arch-symbol',symbol:'unknown',width:2,color:'#223344'}));
});
test('dimension and symbols produce actual renderer strokes and text',()=>{
 let strokes=0,labels=[];const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes++},translate(){},rotate(){},fillText(t){labels.push(t)}};
 paintDimension(ctx,dimensionQuad(a,b),style);assert(strokes>=5);assert.deepEqual(labels,['5 m']);
 for(const symbol of Object.keys(SYMBOLS))paintSymbol(ctx,symbolQuad(p(100,100),p(300,300)),{symbol,color:'#000000',width:2});assert(strokes>30);
});
test('PDF fit-to-page layout, binary stream and xref offsets are correct',async()=>{
 const layout=sheetLayout('A3',2);assert(layout.w>layout.h);assert(layout.x>0&&layout.y>0);assert.equal(layout.iw/layout.ih,2);
 const blob=sheetPDF(Uint8Array.of(255,216,255,217),200,100,'A4'),raw=new Uint8Array(await blob.arrayBuffer()),s=new TextDecoder('latin1').decode(raw);
 assert.equal(blob.type,'application/pdf');assert(s.startsWith('%PDF-1.4'));assert(s.endsWith('%%EOF\n'));
 const start=Number(s.match(/startxref\n(\d+)/)[1]);assert.equal(s.slice(start,start+4),'xref');
 const rows=s.slice(start).split('\n').slice(3,8);for(let i=0;i<rows.length;i++){const n=Number(rows[i].slice(0,10));assert.equal(s.slice(n,n+7),i+1+' 0 obj');}
 assert.throws(()=>sheetPDF(Uint8Array.of(1,2,3,4),200,100));
});
