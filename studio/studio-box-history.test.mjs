import assert from 'node:assert/strict';
import {createBoxHistory} from './lab/box-history.mjs';
import {makeBox,paintFace,addInk} from './lab/box-surface.mjs';
const clone=x=>JSON.parse(JSON.stringify(x)),h=createBoxHistory(2),original=makeBox(),b=clone(original);
assert.equal(h.record(b,b),false);assert.equal(h.undo(b),null);
paintFace(b,'front','#ff0000');assert.equal(h.record(original,b),true);
const red=clone(b);addInk(b,'front',[[.1,.2],[.7,.8]],'#111111');h.record(red,b);
assert.deepEqual(h.undo(b),red);assert.deepEqual(h.undo(red),original);
assert.deepEqual(h.redo(original),red);assert.deepEqual(h.redo(red),b);
const green=clone(red);paintFace(green,'front','#00ff00');h.undo(b);h.record(red,green);
assert.equal(h.redo(green),null);assert.deepEqual(h.undo(green),red);
h.clear();assert.deepEqual(h.state(),{undo:0,redo:0});
let last=original;for(const c of ['#111111','#222222','#333333']){const next=clone(last);paintFace(next,'top',c);h.record(last,next);last=next;}
assert.equal(h.state().undo,2);const prev=h.undo(last);assert.equal(prev.faces.top.color,'#222222');prev.faces.top.color='#ffffff';assert.equal(h.undo(prev).faces.top.color,'#111111');assert.equal(h.undo(prev),null);
console.log('14 box history assertions passed');
