import assert from 'node:assert/strict';
import {start,streetPoint,stops,doorStop,cameraView} from '../shared-street/explore.mjs';
assert.deepEqual(start,streetPoint(205,398));
assert.deepEqual(cameraView({x:500,y:400,z:2}),[404,334,192,132]);
assert.equal(stops.length,14);
assert.equal(new Set([0,1,2,3,4,5].map(doorStop)).size,6);
assert(stops.every(p=>p.length===2&&p.every(Number.isFinite)));
console.log('Garden camera and sidewalk waypoint geometry pass.');
