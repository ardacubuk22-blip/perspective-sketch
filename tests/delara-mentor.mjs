import assert from 'node:assert/strict';
import {mentorAdvice} from '../learning/delara-mentor.mjs';
const base={"mode":"adult","requested":true,"result":{"valid":true,"coverage":0.9,"offTarget":0.1,"perRay":[0.9,0.95,1]}};
const cases=[[{},"second-layout"],[{"requested":false},null],[{"mode":"kid"},null],[{"result":null},null],[{"result":{"valid":true,"coverage":null,"offTarget":0.1,"perRay":[0.9,0.95,1]}},null],[{"result":{"valid":true,"coverage":0.9,"offTarget":0.1,"perRay":[1,1,1]}},null],[{"result":{"valid":true,"coverage":0.5,"offTarget":0.1,"perRay":[0.5,1,1]}},"coverage"],[{"result":{"valid":true,"coverage":0.9,"offTarget":0.5,"perRay":[0.9,0.95,1]}},"direction"],[{"recommendation":{"action":"studio","reason":"free-choice"}},"second-layout"],[{"recommendation":{"action":"studio","reason":"two-independent-checks"}},"creative-transfer"],[{"result":{"valid":true,"coverage":0.7,"offTarget":0.1,"perRay":[0.7,0.9,1]}},"refine"]];
for(const [extra,id] of cases)assert.equal(mentorAdvice({...base,...extra})?.id??null,id);
assert.equal(mentorAdvice(),null);
assert.equal(mentorAdvice({...base,result:{...base.result,assisted:true},recommendation:{action:'studio',reason:'two-independent-checks'}}).id,'guided');
console.log('Delara mentor: 13 checks passed');
