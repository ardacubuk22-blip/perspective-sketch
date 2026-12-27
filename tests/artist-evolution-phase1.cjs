const assert=require('node:assert/strict'), fs=require('node:fs');
const window={};new Function('window',fs.readFileSync(require('node:path').join(__dirname,'../game-progress-v54.js'),'utf8'))(window);
const a=window.PS54, p=(s,r)=>a.progress(s,r), valid={stars:2,at:123,completed:true};
const checks=[
 ['road completion',()=>assert.equal(p({done:{road:true}}).lessonXP,20)],
 ['road across variants deduplicated',()=>assert.equal(p({done:{road:true,kroad:true}},{1:valid}).lessonXP,20)],
 ['standalone Road legacy format',()=>assert.equal(p({}, {1:{stars:1,at:1}}).lessonXP,20)],
 ['standalone level 2 recorded',()=>assert.equal(p({}, {2:valid}).lessonXP,20)],
 ['standalone level 20 recorded',()=>assert.equal(p({}, {20:valid}).lessonXP,20)],
 ['unknown lessons and levels ignored',()=>assert.equal(p({done:{madeup:true}}, {21:valid}).lessonXP,0)],
 ['invalid done evidence ignored',()=>assert.equal(p({done:{road:1,box1:'true',room:false}}).lessonXP,0)],
 ['invalid standalone data ignored',()=>assert.equal(p({}, {1:{stars:4,at:1},2:{stars:2,at:1},3:{stars:2,completed:true,at:0}}).lessonXP,0)],
 ['first completion only',()=>assert.equal(p({done:{box1:true},doneAt:{box1:'today'},xp:999}).xp,20)],
 ['lesson and academy tracked independently',()=>assert.equal(p({done:{road:true},academy:{line:{best:80,count:1}}}).xp,60)],
 ['rank two after five lessons',()=>assert.equal(p({done:{road:true,box1:true,room:true,stairs:true,box2:true}}).level,2)],
 ['lessons never imply skill mastery',()=>assert.equal(p({done:{road:true,box1:true}}).mastery,0)],
 ['legacy balances untouched',()=>{const s={done:{road:true},artistOwned:['pencil-h'],artistAvatar:{hat:1},gems:15,xp:220};const before=JSON.stringify(s);p(s);assert.equal(JSON.stringify(s),before)}],
 ['storage parse errors isolated',()=>assert.deepEqual(a.readPlay({getItem:k=>k==='ps-play-l1'?'bad':k==='ps-play-l2'?JSON.stringify(valid):null}),{2:valid})],
 ['blocked storage safe',()=>assert.deepEqual(a.readPlay({getItem(){throw Error('blocked')}}),{})],
 ['replay does not change earned XP',()=>assert.equal(p({}, {2:{...valid,stars:1}}).xp,p({}, {2:{...valid,stars:3,at:999}}).xp)],
 ['browser current uses stored road',()=>{window.localStorage={getItem:k=>k==='ps-play-l1'?JSON.stringify(valid):null};assert.equal(a.current({}).xp,20)}],
 ['profile uses same current progress',()=>assert.match(a.mini({},'<svg/>'),/20 XP/)]
];for(const [name,fn] of checks){fn();console.log('PASS '+name)}
