// Prepared, not run. Serve checkout at http://127.0.0.1:8765; install Playwright.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox']});try{fs.mkdirSync('qa-output',{recursive:true});for(const viewport of [{width:360,height:780},{width:844,height:390},{width:1280,height:800}]){
const c=await b.newContext({viewport,serviceWorkers:'block',reducedMotion:'reduce'});await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/');
await p.evaluate(()=>{S.mode='adult';view={name:'world'};render(true)});await p.locator('.v55-world').waitFor();
const box=await p.locator('#ct-map').boundingBox();assert(box.width>=viewport.width*.95&&box.height>=viewport.height*.95);assert(await p.locator('#tabs').isHidden());
await p.locator('[data-act=v55light]').click();assert.equal(await p.locator('.v55-world').getAttribute('data-evening'),'true');
await p.screenshot({path:'qa-output/v55-evening-'+viewport.width+'.png'});
await p.locator('[data-act=v55follow]').click();assert.equal(await p.locator('[data-act=v55follow]').getAttribute('aria-pressed'),'true');
await p.locator('#ct-select').selectOption('academy');if(await p.locator('[data-act=ctwalk]').isEnabled())await p.locator('[data-act=ctwalk]').click();await p.locator('#ct-status').filter({hasText:'Arrived'}).waitFor();
await p.locator('[data-act=ctenter]').click();await p.locator('[data-act=ctexit]').waitFor();assert(await p.locator('.v56-venue-art').isVisible());await p.locator('[data-act=ctexit]').click();
await p.locator('.v55-hud [data-act=v55menu]').click();assert(await p.locator('.v55-drawer').isVisible());await p.locator('[data-act=v56motion]').click();assert.equal(await p.locator('.v55-world').getAttribute('data-ambient-motion'),'false');await p.locator('[data-act=v56motion]').click();assert(await p.locator('#v55-audio-slot #ws-bar').count()===1);
await p.locator('.v55-drawer [data-act=v55menu]').click();assert(await p.locator('.v55-drawer').isHidden());
await p.screenshot({path:'qa-output/v55-city-'+viewport.width+'.png'});assert.equal(errors.length,0,errors.join('\n'));await c.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});