import assert from 'node:assert/strict';import './pen-motion.test.mjs';import {profileToLathe,validArt} from './surface-geometry.mjs';
const p=profileToLathe([{x:0,y:.1},{x:.4,y:.3},{x:.5,y:.5},{x:.3,y:.8},{x:0,y:.9}]);assert(p);assert.equal(p[0].x,0);assert.equal(p.at(-1).x,0);assert(p.every(v=>v.x<=1.2&&Math.abs(v.y)<=1.2));assert.equal(profileToLathe([{x:0,y:0}]),null);assert(validArt({shape:'sphere',strokes:[]}));assert(validArt({shape:'custom',profile:p,strokes:[]}));assert(!validArt({shape:'custom',strokes:[]}));const stroke={brush:'ink',color:'#343b35',size:8,opacity:1,points:[[0,0,1,0,0,1,.5]]};assert(validArt({shape:'sphere',strokes:[stroke]}));assert(!validArt({shape:'sphere',strokes:[{...stroke,points:[[0,0,1,0,0,0,.5]]}]}));console.log('Surface geometry checks passed');

assert(validArt({shape:'blank',strokes:[]}));

const long={...stroke,continuous:true,breaks:[],points:Array.from({length:3600},()=>[0,0,0,0,0,1,.5])};
assert(validArt({shape:'blank',strokes:[long]}));
assert(!validArt({shape:'blank',strokes:[{...long,points:[...long.points,long.points[0]]}]}));
assert(!validArt({shape:'blank',strokes:[{...long,continuous:undefined}]}));
