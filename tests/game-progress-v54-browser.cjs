// Prepared, NOT executed. Serve repo at http://127.0.0.1:8765; install Playwright/Chromium.
const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{fs.mkdirSync('qa-output',{recursive:true});
for(const viewport of [{width:360,height:780},{width:844,height:390},{width:1280,height:800}]){
const ctx=await browser.newContext({viewport,serviceWorkers:'block',reducedMotion:'reduce'});
await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());
const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:8765/');
await p.evaluate(()=>{S.mode='adult';S.sfx=false;S.academy={};S.foundation={};S.spatialGames={};S.pw={};view={name:'games'};render(true)});
await p.locator('.v54-profile').waitFor();assert((await p.locator('.v54-profile').textContent()).includes('0 XP'));
await p.locator('.v54-profile').click();await p.locator('.v54-dressing').waitFor();
await p.locator('[data-act=artistavset][data-k=skin][data-i="2"]').click();assert.equal(await p.evaluate(()=>artAvatarState().skin),2);
await p.screenshot({path:'qa-output/v54-avatar-'+viewport.width+'.png'});
await p.locator('.v54-done[data-act=pwworld]').click();await p.locator('#ct-avatar').waitFor();assert((await p.locator('#ct-avatar').innerHTML()).includes('#A96D4D'));
await p.evaluate(()=>{view={name:'games'};render(true)});await p.locator('[data-act=v54mentor]').click();await p.locator('.dl-mission [data-act=dlstart]').click();await p.locator('#ac-pad').waitFor();
const before=await p.evaluate(()=>PS54.progress(S).xp);
await p.evaluate(()=>{const k=AC_SKILLS.find(k=>k.id===acSession.id);for(const path of k.paths){acSession.ink=path.map(v=>v.slice());acSession.result=acEvaluate(acSession.ink,path,1000);if(!acSession.result)throw Error('Stroke evaluator failed');acAction('acnext',{dataset:{}})}});
assert(await p.evaluate(()=>PS54.progress(S).xp)>before);await p.locator('.v54-reward').waitFor();
assert(await p.evaluate(()=>dlHistory().days.includes(today())));
await p.locator('[data-act=acexit]').last().click();await p.locator('.dl-mission').waitFor();
await p.evaluate(()=>{view={name:'world'};render(true)});await p.locator('[data-act=cdunlock][data-id=garden]').click();assert(await p.evaluate(()=>pwState().districts.garden));
await p.screenshot({path:'qa-output/v54-city-'+viewport.width+'.png'});assert.equal(errors.length,0,errors.join('\n'));await ctx.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});