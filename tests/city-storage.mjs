import assert from 'node:assert/strict';
import {openCityStorage} from '../world/city-storage.mjs';
import {KEY,LEGACY_KEY,placeInterior,place,fresh} from '../world/builder.mjs';
function fake(initial={}){
 const map=new Map(Object.entries(initial));
 return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,String(value)),map};
}
const outside=[{color:'#263d40',width:7,points:[[5,10],[60,60]]}];
const inside=[{color:'#a63f36',width:3,points:[[125,18],[33,99]]}];
const original=JSON.stringify(place(fresh(),0,'My house',outside));
const store=fake({[LEGACY_KEY]:original});
const first=openCityStorage(store);assert.deepEqual(first.state.plots[0].ink,outside);
assert.equal(store.getItem(KEY),null);
const combined=placeInterior(first.state,0,inside);assert.equal(first.write(combined),'saved');assert.equal(store.getItem(LEGACY_KEY),original);
// An old tab only writes the original v1 key; a new tab must still read the current plan.
store.setItem(LEGACY_KEY,JSON.stringify(place(fresh(),0,'Older tab',outside)));
assert.deepEqual(openCityStorage(store).state.plots[0].inside,inside);
const peer=openCityStorage(store);assert.equal(peer.write(placeInterior(peer.state,0,outside)),'saved');
assert.equal(first.write(combined),'changed');
const eager=fake({[LEGACY_KEY]:original});const migration=openCityStorage(eager);
eager.setItem(LEGACY_KEY,JSON.stringify(fresh()));assert.equal(migration.write(combined),'changed');assert.equal(eager.getItem(KEY),null);
const bad=fake({[KEY]:'{bad current', [LEGACY_KEY]:original});const repair=openCityStorage(bad);
assert.deepEqual(repair.state,fresh());assert.equal(repair.recovered,true);assert.equal(bad.getItem(KEY),'{bad current');
assert([...bad.map].some(([k,v])=>k.startsWith(KEY+'-recovery-')&&v==='{bad current'));
const full=fake({[LEGACY_KEY]:original});full.setItem=()=>{throw Error('quota')};assert.equal(openCityStorage(full).write(combined),'unavailable');assert.equal(full.getItem(LEGACY_KEY),original);
console.log('City storage isolation and stale-tab check PASS');
