// Browser acceptance script, NOT executed in the V52 connector session.
// Run with the repository served on http://127.0.0.1:8765 and Playwright installed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
fs.mkdirSync('qa-output',{recursive:true});
for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
const ctx=await browser.newContext({viewport,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
await ctx.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:8765/')?route.continue():route.abort());
const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:8765/gallery-demo-v52.html');
for(const count of ['0','1','8']){
await p.locator('#count').selectOption(count);await p.locator('#open').click();
const root=p.locator('#room');assert.equal(await root.getAttribute('data-gallery-version'),'52');
if(count==='0'){assert((await root.locator('.ig-status').textContent()).includes('No artwork'));continue}
await root.locator('canvas').waitFor({timeout:15000});
assert.equal(await root.locator('.ig-count').textContent(),'1 / '+count);
await root.getByRole('button',{name:'2D catalogue',exact:true}).click();assert(await root.locator('.ig-catalogue').isVisible());
assert.equal(await root.locator('.ig-catalogue-item').count(),Number(count));
await root.getByRole('button',{name:'3D gallery',exact:true}).click();assert(await root.locator('canvas').isVisible());
await root.getByRole('button',{name:'Study artwork',exact:true}).click();assert(await root.locator('.ig-study-image').isVisible());
await root.getByRole('button',{name:'Close study',exact:true}).click();assert(!(await root.locator('.ig-study').isVisible()));
await root.getByRole('button',{name:'Explore room',exact:true}).click();assert(await root.locator('.ig-walk').isVisible());
await root.getByRole('button',{name:'Forward ↑',exact:true}).click();await root.getByRole('button',{name:'Turn →',exact:true}).click();
await root.getByRole('button',{name:'Return to artwork',exact:true}).click();
await root.locator('.ig-light-label select').selectOption('day');
await root.locator('.ig-light-label select').selectOption('evening');
await root.locator('.ig-light-label select').selectOption('museum');
await root.getByRole('button',{name:'Cinema view',exact:true}).click();
assert.equal(await root.getAttribute('data-cinema'),'true');
await p.screenshot({path:'qa-output/gallery-v52-cinema-'+viewport.width+'-'+count+'.png'});
await root.getByRole('button',{name:'Exit cinema',exact:true}).click();
assert.equal(await root.getAttribute('data-cinema'),'false');
await root.getByRole('button',{name:'Spatial sound: on',exact:true}).click();
assert.equal(await root.getByRole('button',{name:'Spatial sound: off',exact:true}).getAttribute('aria-pressed'),'false');
await root.getByRole('button',{name:'Spatial sound: off',exact:true}).click();
await root.getByRole('button',{name:'Graphics: Auto',exact:true}).click();assert(await root.getByRole('button',{name:'Graphics: Economy',exact:true}).isVisible());
assert(await root.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'No gallery horizontal overflow');
await p.screenshot({path:'qa-output/gallery-v52-'+viewport.width+'-'+count+'.png'});
}
await p.locator('#count').selectOption('1');await p.locator('#broken').check();await p.locator('#open').click();
await p.locator('.ig-status').filter({hasText:'Artwork texture unavailable'}).waitFor({timeout:15000});
await p.locator('#broken').uncheck();await p.locator('#open').click();await p.locator('#room canvas').waitFor({timeout:15000});
const glLost=await p.locator('#room canvas').evaluate(canvas=>{const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');const ext=gl?.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true});
if(glLost)await p.locator('.ig-status').filter({hasText:'3D graphics interrupted'}).waitFor({timeout:15000});
else console.log('WebGL context loss extension unavailable; check not executed');
assert.equal(errors.length,0,errors.join('\n'));await ctx.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
