import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLayerStudio,STORAGE_KEY} from './studio-layers.mjs';
import {validReference,initialReference,referenceSize,moveReference,cleanReference,paintReference,jpegDimensions,MAX_REFERENCE_BYTES} from './studio-reference.mjs';
// Minimal valid SOF0 header for geometry-validation unit tests. Browser e2e uses a fully decodable actual PNG/JPEG.
const header=(w,h)=>'data:image/jpeg;base64,'+Buffer.from([255,216,255,192,0,17,8,h>>8,h&255,w>>8,w&255,3,1,17,0,2,17,0,3,17,0,255,217]).toString('base64');
const page={width:1200,height:1600},asset={data:header(800,400),pixelWidth:800,pixelHeight:400};
const reference=initialReference(asset,page);
const storage=()=>{let raw=null;return {getItem:k=>k===STORAGE_KEY?raw:null,setItem:(k,v)=>{raw=v},raw:()=>JSON.parse(raw)}};
test('reference asset and image metadata are validated and bounded',()=>{
 assert.deepEqual(jpegDimensions(asset.data),{width:800,height:400});assert(reference&&validReference(reference,page));
 assert(!reference.includeInExport);assert.equal(reference.opacity,.45);assert.equal(reference.cx,600);assert.equal(reference.cy,800);
 for(const patch of [{data:'https://example.com/image.jpg'},{data:'data:image/svg+xml;base64,abcd'},{pixelWidth:1601},{pixelHeight:399},{cx:-1},{cy:1601},{rotation:30},{scale:4},{opacity:0},{includeInExport:'yes'},{data:'data:image/jpeg;base64,'+'A'.repeat(MAX_REFERENCE_BYTES*2)}])assert(!validReference({...reference,...patch},page));
 assert(!('unknown' in cleanReference({...reference,unknown:42})));assert.equal(initialReference({...asset,pixelWidth:900},page),null);
});
test('fit preserves aspect and rotation; moves clamp center but preserve asset',()=>{
 const size=referenceSize(reference,page);assert.equal(size.w/size.h,2);assert(Math.abs(size.w-1104)<1e-8);
 const rotated=referenceSize({...reference,rotation:90},page);assert.equal(rotated.w/rotated.h,2);assert(rotated.w<=1600&&rotated.h<=1200);
 const moved=moveReference(reference,page,120,-90);assert.equal(moved.cx,720);assert.equal(moved.cy,710);assert.equal(moved.data,reference.data);
 assert.equal(moveReference(reference,page,10000,-10000).cx,1200);assert.equal(moveReference(reference,page,10000,-10000).cy,0);
});
test('reference changes are atomic, do not modify ink or scale, survive backup and old files',()=>{
 const e=createLayerStudio(page),s=storage();assert.equal(e.snapshot().project.reference,undefined);
 assert(e.setDrawingScale({unit:'m',unitsPerDocumentUnit:.01}));assert(e.setReference(reference));assert(e.setReference({...reference,opacity:.7}));assert.equal(e.snapshot().project.reference.opacity,.7);
 assert(e.undo());assert.equal(e.snapshot().project.reference.opacity,.45);assert(e.redo());
 assert(e.setReference(null));assert.equal(e.snapshot().project.reference,undefined);assert(e.undo());
 assert(e.save(s).ok);const r=createLayerStudio(page);assert(r.load(s).ok);assert.deepEqual(r.snapshot().project.reference,{...reference,opacity:.7});assert.deepEqual(r.snapshot().project.drawingScale,{unit:'m',unitsPerDocumentUnit:.01});
 assert.equal(r.snapshot().project.layers[0].strokes.length,0);
 const d=s.raw();delete d.reference;s.setItem(STORAGE_KEY,JSON.stringify(d));assert(createLayerStudio(page).load(s).ok);
 d.reference={...reference,data:'https://example.com'};s.setItem(STORAGE_KEY,JSON.stringify(d));assert.equal(createLayerStudio(page).load(s).reason,'invalid-reference');
});
test('reference painter is clipped to the sheet and independent from the ink renderer',()=>{
 let saved=0,restored=0,draws=0,clips=0,rect=null;
 const ctx={save(){saved++},restore(){restored++},transform(){},beginPath(){},rect(...a){rect=a},clip(){clips++},translate(){},rotate(){},drawImage(){draws++}};
 assert(paintReference(ctx,reference,page,{a:1,b:0,c:0,d:1,e:0,f:0},{}));assert.deepEqual(rect,[0,0,1200,1600]);assert.equal(clips,1);assert.equal(saved,restored);assert.equal(draws,1);
 assert.equal(paintReference(ctx,{...reference,visible:false},page,{a:1,b:0,c:0,d:1,e:0,f:0},{}),false);assert.equal(draws,1);
});
