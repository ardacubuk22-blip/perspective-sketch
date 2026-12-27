const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const w={};new Function('window',fs.readFileSync(path.join(__dirname,'../game-progress-v54.js'),'utf8'))(w);const a=w.PS54;
const day='2026-12-27',week='2026-12-21',prior='2026-12-14';
const s={gems:10,dilara:{days:['2026-12-21','2026-12-23','2026-12-25','2026-12-25','2026-12-14','2026-12-15','2026-12-16','2026-12-28','2026-02-30']},artistOwned:['pencil-h'],done:{road:true}};
const tests=[
 ['Monday local-date boundary',()=>assert.equal(a.monday(day),week)],
 ['Monday starts a new week',()=>assert.equal(a.monday('2026-12-28'),'2026-12-28')],
 ['Year boundary',()=>assert.equal(a.monday('2027-01-01'),'2026-12-28')],
 ['Invalid date rejected',()=>assert.equal(a.dateKey('2026-02-30'),null)],
 ['Leap date accepted',()=>assert.equal(a.dateKey('2028-02-29'),'2028-02-29')],
 ['Distinct verified mentor days only',()=>assert.equal(a.weeklyGoal(s,day).count,3)],
 ['Future date ignored',()=>assert.equal(a.weeklyGoal(s,'2026-12-23').count,2)],
 ['Prior week eligible',()=>assert.equal(a.weeklyGoal(s,day,prior).ready,true)],
 ['Older week rejected',()=>assert.equal(a.weeklyGoal(s,day,'2026-12-07'),null)],
 ['Invalid week rejected',()=>assert.equal(a.weeklyGoal(s,day,'2026-12-22'),null)],
 ['One study day insufficient',()=>assert.equal(a.claimWeek({gems:10,dilara:{days:[day]}},day,week),null)],
 ['Duplicate dates insufficient',()=>assert.equal(a.claimWeek({dilara:{days:[day,day,day]}},day,week),null)],
 ['Award existing gems',()=>assert.equal(a.claimWeek(s,day,week).gems,13)],
 ['No duplicate weekly payout',()=>assert.equal(a.claimWeek(a.claimWeek(s,day,week),day,week),null)],
 ['Current and prior separately claimable',()=>assert.equal(a.claimWeek(a.claimWeek(s,day,week),day,prior).gems,16)],
 ['No interference with existing XP',()=>assert.equal(a.progress(a.claimWeek(s,day,week)).xp,a.progress(s).xp)],
 ['Preserve existing inventory and progress',()=>assert.deepEqual(a.claimWeek(s,day,week).artistOwned,s.artistOwned)],
 ['Does not mutate state',()=>{const before=JSON.stringify(s);a.claimWeek(s,day,week);assert.equal(JSON.stringify(s),before)}],
 ['Missing state safe',()=>assert.equal(a.weeklyGoal({},day).count,0)],
 ['Malformed history safe',()=>assert.equal(a.weeklyGoal({dilara:{days:'bad'}},day).count,0)],
 ['Expired week no longer claimable',()=>assert.equal(a.claimWeek(s,'2027-01-04',week),null)],
 ['Claim on Monday for previous week',()=>assert.equal(a.claimWeek(s,'2026-12-28',week).gems,13)],
 ['Future week rejected',()=>assert.equal(a.claimWeek(s,day,'2026-12-28'),null)],
 ['Creative challenge still uses existing gated route',()=>assert.match(fs.readFileSync(path.join(__dirname,'../game-progress-v54.js'),'utf8'),/data-act="questday"/)],
 ['Creative challenge enforces free/Pro gate on completion',()=>assert.match(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),/selDay!==d\|\|d>30\|\|\(d>FREE_DAYS&&!isPro\(\)\)/)]
];for(const [name,fn] of tests){fn();console.log('PASS '+name)}
