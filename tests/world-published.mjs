import assert from 'node:assert/strict';import {parsePublishedGarden,plotQuery} from '../shared-street/world-published.mjs';
const row={plot:2,title:'A',artist:'B',art:'data:image/png;base64,iVBORw0KGgoAAAAB',privateProject:'never'};
assert.equal(parsePublishedGarden([]).size,0);const a=parsePublishedGarden([row]).get('garden-street:2');assert.deepEqual(Object.keys(a),['id','index','art','title','artist']);assert.equal(a.index,2);
for(const v of [null,[{...row,plot:6}],[{...row,art:'https://evil.test/a'}],[row,row],[{...row,title:'x'.repeat(49)}]])assert.throws(()=>parsePublishedGarden(v));
for(const s of ['0','5'])assert.equal(plotQuery(s),Number(s));for(const s of ['-1','6','02','0x1','',null])assert.equal(plotQuery(s),null);console.log('Public snapshot and plot identity PASS');