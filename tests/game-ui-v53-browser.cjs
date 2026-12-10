// Prepared acceptance script — NOT run in connector session.
// Start local server on port 8765 and install Playwright/Chromium first.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{fs.mkdirSync('qa-output',{recursive:true});
for(const viewport of [{width:360,height:780},{width:844,height:390},{width:1280,height:800}]){
 const context=await browser.newContext({viewport,serviceWorkers:'block',reducedMotion:'reduce'});
 await context.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:8765/')?route.continue():route.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{S.mode='adult';view={name:'games'};render(true)});
 await page.locator('.v53-tile[data-act=vpstart]').click();
 await page.locator('.game-art').waitFor();
 assert(await page.locator('#tabs').isHidden());
 await page.screenshot({path:'qa-output/v53-round-'+viewport.width+'.png'});
 await page.evaluate(()=>{acOpen('learn')});
 await page.locator('.v53-tile[data-act=acstart][data-id=line]').click();
 const pad=page.locator('#ac-pad');await pad.waitFor();const box=await pad.boundingBox();
 assert(box.width>=viewport.width*.95&&box.height>=viewport.height*.90,'Canvas viewport coverage');
 const [p,q]=await page.evaluate(()=>{const k=AC_SKILLS.find(k=>k.id===acSession.id),m=document.getElementById('ac-pad').getScreenCTM();return k.paths[0].slice(0,2).map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(m);return [p.x,p.y]})});
 await page.mouse.move(...p);await page.mouse.down();await page.mouse.move(...q,{steps:25});await page.mouse.up();
 await page.locator('[data-act=acnext]').waitFor();await page.screenshot({path:'qa-output/v53-practice-'+viewport.width+'.png'});
 await page.locator('[data-act=acnext]').click();
 await page.evaluate(()=>{view={name:'draw'};render(true)});
 assert(await page.locator('.v53-tile[data-act=lib]').count()>0);
 await page.screenshot({path:'qa-output/v53-tutorials-'+viewport.width+'.png'});
 await page.locator('.v53-tile[data-act=pstudio]').click();
 await page.locator('#pssvg').waitFor();await page.locator('.v53-studio-menu').click();
 assert.equal(await page.locator('body').getAttribute('data-v53-clean'),'true');
 await page.screenshot({path:'qa-output/v53-focus-'+viewport.width+'.png'});
 await page.locator('.v53-studio-menu').click();assert.equal(await page.locator('body').getAttribute('data-v53-clean'),'false');
 await page.evaluate(()=>{view={name:'foundation',step:1,line:0,solved:false,wrong:false};render(true)});
 await page.locator('#fd-board').waitFor();
 await page.screenshot({path:'qa-output/v53-foundation-'+viewport.width+'.png'});
 assert.equal(errors.length,0,errors.join('\n'));await context.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});