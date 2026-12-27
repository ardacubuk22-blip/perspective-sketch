const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const w={};new Function('window',fs.readFileSync(path.join(__dirname,'../game-progress-v54.js'),'utf8'))(w);const a=w.PS54;
const p=level=>({level,skills:[{id:'one',best:80}]});
const empty={gems:17,artistOwned:[],artistAvatar:{shirt:3},pw:{unrelated:'keep'}};
const st={built:true,interior:{items:[],wall:'#F0EBDF',art:'keep'}};
const checks=[
 ['rank reward below threshold rejected',()=>assert.equal(a.claimRank(empty,p(1),2),null)],
 ['unknown rank rejected',()=>assert.equal(a.claimRank(empty,p(5),99),null)],
 ['claim grants actual existing 2H',()=>assert.deepEqual(a.claimRank(empty,p(2),2).artistOwned,['ae-rank-2','pencil-h'])],
 ['claim preserves gems',()=>assert.equal(a.claimRank(empty,p(2),2).gems,17)],
 ['previous purchase preserved without duplicate',()=>assert.equal(a.claimRank({...empty,artistOwned:['pencil-h','paper-hot']},p(2),2).artistOwned.filter(x=>x==='pencil-h').length,1)],
 ['replay reward rejected',()=>assert.equal(a.claimRank(a.claimRank(empty,p(2),2),p(2),2),null)],
 ['old free apron remains free',()=>assert.equal(a.shirtAllowed(empty,3),true)],
 ['new apron locked without claim',()=>assert.equal(a.shirtAllowed(empty,4),false)],
 ['claimed apron persists even with lower rank evidence',()=>assert.equal(a.shirtAllowed(a.claimRank(empty,p(2),2),4),true)],
 ['invalid shirt rejected',()=>assert.equal(a.shirtAllowed(empty,-1),false)],
 ['furniture requires rank claim',()=>assert.equal(a.claimFurniture(empty,p(3),3,st),null)],
 ['furniture requires room built',()=>assert.equal(a.claimFurniture(a.claimRank(empty,p(3),3),p(3),3,{...st,built:false}),null)],
 ['full room is preserved',()=>assert.equal(a.claimFurniture(a.claimRank(empty,p(3),3),p(3),3,{...st,interior:{items:Array(12).fill({kind:'chair'})}}),null)],
 ['actual existing easel placed',()=>assert.equal(a.claimFurniture(a.claimRank(empty,p(3),3),p(3),3,st).pw.interior.items[0].kind,'easel')],
 ['room fields and unrelated pw preserved',()=>{const v=a.claimFurniture(a.claimRank(empty,p(3),3),p(3),3,st);assert.equal(v.pw.unrelated,'keep');assert.equal(v.pw.interior.art,'keep');assert.equal(st.interior.items.length,0)}],
 ['furniture never duplicates',()=>{const v=a.claimFurniture(a.claimRank(empty,p(3),3),p(3),3,st);assert.equal(a.claimFurniture(v,p(3),3,st),null)}],
 ['specialty selection saved',()=>assert.equal(a.specialty(a.chooseSpecialty(empty,'architecture')).id,'architecture')],
 ['specialty may change freely',()=>assert.equal(a.specialty(a.chooseSpecialty(a.chooseSpecialty(empty,'architecture'),'design')).id,'design')],
 ['unknown specialty rejected',()=>assert.equal(a.chooseSpecialty(empty,'unknown'),null)],
 ['next specialty practice uses existing skill',()=>assert.equal(a.nextSpecialtySkill({artistSpecialty:'architecture'},p(2)),'two')],
 ['world passport locked',()=>assert.equal(a.passAvailable(empty,p(1),5),false)],
 ['world passport unlocked',()=>assert.equal(a.passAvailable(empty,p(2),5),true)],
 ['unknown world rejected',()=>assert.equal(a.passAvailable(empty,p(5),999),false)],
 ['claim is non-mutating',()=>{const before=JSON.stringify(empty);a.claimRank(empty,p(5),5);assert.equal(JSON.stringify(empty),before)}],
 ['surface route connects the existing world door',()=>assert.match(fs.readFileSync(path.join(__dirname,'../play/surface/surface-city.mjs'),'utf8'),/showWorld\(artistWorld\)/)]
];for(const [n,f] of checks){f();console.log('PASS '+n)}
