// node play/surface/surface-city-room-test.mjs
import assert from 'node:assert/strict';
import { balance, buy, hang, load, wallet, inspectRoom, ROOM } from './surface-city-room-core.mjs';
const s = { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = v; } };
assert.equal(balance(s), 0); assert.equal(buy(s, 'frame'), 'short');
s.s['ps-city-living-v1'] = JSON.stringify({ done: ['avenue'] });
assert.equal(buy(s, 'frame'), 'ok'); assert.equal(buy(s, 'frame'), 'owned'); assert.equal(buy(s, 'plant'), 'ok'); assert.equal(balance(s), 10);
assert.equal(buy(s, 'desk'), 'short'); assert.equal(buy(s, 'x'), 'unknown'); assert.equal(balance(s), 10);
hang(s, 'a'); hang(s, 'b'); assert.deepEqual(load(s).hung, ['b'], 'one place without the gallery wall');
assert.equal(buy({ getItem: (k) => s.getItem(k), setItem() { throw 1; } }, 'paint'), 'short');
const prior = s.s[ROOM];
for (const raw of ['broken','null','{}',JSON.stringify({owned:['frame','future'],hung:[]}),JSON.stringify({owned:['frame'],hung:[],v:2})]) {
  s.s[ROOM] = raw; assert.equal(inspectRoom(s).status,'blocked'); assert.equal(wallet(s).credits,null);
  assert.equal(buy(s,'frame'),'blocked'); assert.equal(hang(s,'art'),false); assert.equal(s.s[ROOM],raw);
}
s.s[ROOM] = prior;
assert.equal(balance(s),10); assert.equal(buy(s,'plant'),'owned');
const commission = s.s['ps-city-living-v1']; s.s['ps-city-living-v1'] = 'broken';
assert.equal(wallet(s).credits,null); assert.equal(buy(s,'paint'),'blocked'); assert.equal(s.s[ROOM],prior);
assert.equal(hang(s,'c'),true,'valid room can still display artwork when commission data is blocked');
s.s['ps-city-living-v1'] = commission; assert.equal(wallet(s).credits,10);
assert.equal(hang(s,''),false);

console.log('atelier ledger: ok');
