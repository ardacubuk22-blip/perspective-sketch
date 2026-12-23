// Execute the shipped home renderer against isolated storage and a minimal DOM.
// Full DOM, visual and link behaviour is exercised separately by home-door-path.py.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const code=fs.readFileSync(new URL('../visual-v2.js',import.meta.url),'utf8');
function render(initial={},session={}){
  const items=new Map(Object.entries(initial).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]));
  let writes=0,section;
  const node=()=>({style:{setProperty(){}},dataset:{},classList:{toggle(){}},querySelector(){return node()},addEventListener(){},setAttribute(){},isConnected:true});
  const old=node();
  old.before=n=>section=n;
  const app={querySelector(s){return s==='.cu-world,.legacy-lessons'?old:null}};
  const document={body:{classList:{toggle(){}},dataset:{}},getElementById(){return node()},createElement(){const x=node();x.querySelector=()=>node();return x}};
  const window={addEventListener(){},streetStudy:{paint(){},report(){return {}}}};
  const localStorage={getItem:k=>items.get(k)??null,setItem(){writes++},removeItem(){writes++}};
  const context={window,document,localStorage,sessionStorage:{getItem:k=>session[k]??null},URLSearchParams,location:{search:''},Promise,Date,console};
  vm.runInNewContext(code,context);
  window.PSV2.apply('universe',false,app);
  assert.equal(writes,0,'home must not modify saved progress');
  return section;
}
const op='ps.preview.op.', kd='ps.preview.kd.';
const key1=['horizon','road','volume','windows-doors','first-house'];
const key2=['depth-steps','room','street','stairs','bedroom','bookshelf','window-rhythm'];
const key3=['box','atelier','kiosk','gables'];
const completed=(keys,field,prefix=op)=>Object.fromEntries(keys.map(k=>[prefix+k,{[field]:true}]));
function check(state,chapter,key,link){
  const h=render(state);assert.equal(h.dataset.chapter,String(chapter));assert.equal(h.dataset.current,key);
  assert.ok(h.innerHTML.includes(link),link);return h.innerHTML;
}
check({},1,'horizon','href="./learn/horizon/"');
check({[op+'horizon.draft.v1']:{phase:2}},1,'horizon','Resume · 1.1');
check({[op+'horizon']:{done:true},[op+'last']:'volume',[op+'volume']:{n:2}},1,'volume','Resume · 1.3');
const first=completed(key1,'done'),second=completed(key2,'completed'),third=completed(key3,'completed');
check({...first},2,'depth-steps','./play/level-4/?from=street');
check({...first,[op+'room.draft']:{i:1}},2,'room','Resume · 2.2');
check({...first,...second},3,'box','spaces.html?lesson=box');
check({...first,...second,[op+'box']:{completed:true},[op+'atelier']:{completed:true},[op+'kiosk']:{completed:true}},3,'gables','./play/level-8/?from=street');
const freeFinished=render({...first,...second,...third});
assert.equal(freeFinished.dataset.current,undefined);
assert.ok(freeFinished.innerHTML.includes('Walk in the City'));
check({...first,...second,...third,'ps-proto-v1':{pro:true}},3,'house','spaces.html?lesson=house');
const kids=render({...first,...second,[kd+'horizon']:{done:true}},{'ps.horizon.kids':'1'});
assert.equal(kids.dataset.current,'road');assert.equal(kids.dataset.chapter,'1');
console.log('PASS: 10 isolated progression scenarios, direct links, Free/Pro, Kids separation and zero storage writes.');
