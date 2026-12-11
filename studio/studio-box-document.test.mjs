import assert from 'node:assert/strict';
import './lab/box-surface.test.mjs';
import {makeBox,makeView,paintFace,addInk,lockView,orbit} from './lab/box-surface.mjs';
import {sourceDescriptor,readModel,writeModel} from './lab/box-document.mjs';
const s={kind:'studio-sketch',digest:'a'.repeat(64),title:'Study',width:1200,height:1600};
const b=makeBox(1.4,1,.8),v=lockView(makeView(),true);
paintFace(b,'front','#abcdef');paintFace(b,'top','#123456');addInk(b,'front',[[.1,.2],[.7,.8]],'#000000');
const raw=writeModel(s,b,v),d=readModel(raw);
assert.deepEqual(d.box,b);assert.deepEqual(d.view,v);assert.deepEqual(d.source,s);
assert.equal(writeModel(d.source,d.box,d.view),raw);
assert.deepEqual(orbit(d.view,1,1),v);
assert.deepEqual(sourceDescriptor({...s,raw:'private artwork'}),s);
for(const mutate of [x=>x.source.digest='invalid',x=>x.box.dimensions[0]=0,x=>delete x.box.faces.top,x=>x.box.faces.front.color='red',x=>x.box.faces.front.ink[0].points[0][0]=2,x=>x.view.pitch=100,x=>x.view.locked='true']){
 const x=JSON.parse(raw);mutate(x);assert.throws(()=>readModel(JSON.stringify(x)));
}
assert.throws(()=>readModel('x'.repeat(2000001)));
console.log('14 derivative document assertions passed');
