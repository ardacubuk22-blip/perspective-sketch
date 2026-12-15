import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLoft,loftMesh,validLoft,LOFT_SAMPLES,MAX_LOFTS,nearestRailHandle,deformLoft} from './freeform-loft.mjs';
import {validArt} from './surface-geometry.mjs';
const stroke=points=>({points,breaks:[]});
const a=stroke([[0,0,0],[.5,.4,0],[1,0,0]]);
const b=stroke([[1,0,1],[.5,.8,1],[0,0,1]]);
const color='#78984a';
const s=buildLoft(a,b,color);
test('curved rails build a bounded, indexed surface',()=>{assert.ok(s);const g=loftMesh(s);assert.equal(g.positions.length,LOFT_SAMPLES*5*3);assert.equal(g.indices.length,768);assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3));});
test('reverse rail direction aligns endpoints and preserves world depth',()=>{assert.equal(s.rails[1][0][0],0);assert.equal(s.rails[1][16][2],1);});
test('coincident, broken, closed, invalid and nonfinite curves are rejected',()=>{assert.equal(buildLoft(a,a,color),null);assert.equal(buildLoft({...a,breaks:[1]},b,color),null);assert.equal(buildLoft(stroke([[0,0,0],[1,0,0],[0,0,0]]),b,color),null);assert.equal(buildLoft(a,b,'red'),null);assert.equal(buildLoft(stroke([[0,0,0],[NaN,0,0],[1,0,0]]),b,color),null);});
test('legacy and new backup format, bounded surface count and coordinates',()=>{const art={shape:'blank',strokes:[]};assert.ok(validArt(art));assert.ok(validArt(JSON.parse(JSON.stringify({...art,lofts:[s]}))));assert.ok(validLoft(s));assert.equal(validArt({...art,lofts:Array(MAX_LOFTS+1).fill(s)}),false);assert.equal(validArt({...art,lofts:[{...s,rails:[s.rails[0],Array(LOFT_SAMPLES).fill([9,0,0])]}]}),false);});

const flat={color:'#89aa77',paintLocked:false,rails:[0,1].map(z=>Array.from({length:LOFT_SAMPLES},(_,i)=>[i/(LOFT_SAMPLES-1),0,z]))};
test('local shaping moves only the chosen rail with smooth falloff',()=>{
 const h=nearestRailHandle(flat,[.5,0,1]);assert.deepEqual(h,{rail:1,i:16});
 const next=deformLoft(flat,h,[0,.5,0]);assert.ok(next);
 assert.equal(next.rails[1][16][1],.5);assert.deepEqual(next.rails[0],flat.rails[0]);
 assert.equal(next.rails[1][0][1],0);assert.equal(flat.rails[1][16][1],0);
 assert.ok(next.rails[1][19][1]>0&&next.rails[1][19][1]<.5);
 assert.equal(loftMesh(next).indices.length,loftMesh(flat).indices.length);
 assert.ok(validArt({shape:'blank',strokes:[],lofts:[next]}));
});
test('painted and unknown legacy surfaces cannot be reshaped',()=>{
 const h={rail:1,i:16};
 assert.equal(deformLoft({...flat,paintLocked:true},h,[0,.5,0]),null);
 assert.equal(deformLoft({...flat,paintLocked:undefined},h,[0,.5,0]),null);
 assert.equal(deformLoft(flat,h,[0,Infinity,0]),null);
 assert.equal(deformLoft({...flat,rails:flat.rails.map(r=>r.map(p=>[p[0],2.9,p[2]]))},h,[0,.5,0]),null);
 assert.equal(validLoft({...flat,paintLocked:'false'}),false);
});

import {makeAnchor,resolveAnchor,validAnchor} from './loft-ink.mjs';
test('ink attachment follows reshaping without changing pressure or face identity',()=>{
 const mesh=loftMesh(flat), face=120, ids=mesh.indices.slice(face*3,face*3+3);
 const pts=ids.map(i=>mesh.positions.slice(i*3,i*3+3));
 const xyz=pts[0].map((v,i)=>.2*v+.3*pts[1][i]+.5*pts[2][i]);
 const anchor=makeAnchor(mesh,face,xyz,[0,1,0]);assert.ok(validAnchor(anchor));
 const before=resolveAnchor(mesh,anchor,.73);assert.ok(before);
 const next=deformLoft(flat,{rail:1,i:15},[0,.4,0]);assert.ok(next);
 const changed=loftMesh(next);assert.deepEqual(changed.indices,mesh.indices);
 const after=resolveAnchor(changed,anchor,.73);assert.ok(after[1]>before[1]);assert.equal(after[6],.73);
 assert.ok(Math.abs(Math.hypot(...after.slice(3,6))-1)<1e-8);
 assert.deepEqual(resolveAnchor(mesh,anchor,.73),before);
 const art={shape:'blank',lofts:[next],strokes:[{brush:'ink',color:'#222222',size:3,opacity:1,continuous:true,breaks:[],points:[after],anchors:[anchor],loftIndex:0}]};
 assert.ok(validArt(JSON.parse(JSON.stringify(art))));
 assert.equal(validArt({...art,strokes:[{...art.strokes[0],loftIndex:99}]}),false);
 assert.equal(validArt({...art,strokes:[{...art.strokes[0],anchors:[]}]}),false);
 assert.equal(validArt({...art,strokes:[{...art.strokes[0],points:[[0,0,0,0,1,0,.73]]}]}),false);
});
test('invalid surface anchor weights and face indices are rejected',()=>{
 assert.equal(validAnchor([0,.8,.8,0,1]),false);
 assert.equal(validAnchor([256,.3,.3,.4,1]),false);
 assert.equal(resolveAnchor(loftMesh(flat),[255,.3,.3,.4,1],2),null);
});
