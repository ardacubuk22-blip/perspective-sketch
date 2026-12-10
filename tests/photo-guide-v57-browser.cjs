// Real Chromium file upload and rendering regression using synthetic geometric PNGs.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{fs.mkdirSync('qa-output',{recursive:true});
for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
const context=await browser.newContext({viewport,serviceWorkers:'block',reducedMotion:'reduce'});
await context.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
await page.evaluate(()=>{S.mode='adult';S.pro=true;psOpen(false)});
async function image(name,families){const base64=await page.evaluate(families=>{const cv=document.createElement('canvas');cv.width=480;cv.height=320;const c=cv.getContext('2d');c.fillStyle='#f0f0f0';c.fillRect(0,0,480,320);c.strokeStyle='#141414';c.lineWidth=3;c.lineCap='round';for(const [v,ends] of families)for(const p of ends){c.beginPath();c.moveTo(v[0]+(p[0]-v[0])*.25,v[1]+(p[1]-v[1])*.25);c.lineTo(...p);c.stroke()}return cv.toDataURL('image/png').split(',')[1]},families);return {name:name+'.png',mimeType:'image/png',buffer:Buffer.from(base64,'base64')}}
async function until(predicate,arg){for(let i=0;i<150;i++){if(await page.evaluate(predicate,arg))return;await new Promise(resolve=>setTimeout(resolve,100))}throw Error('Photo analysis did not complete')}
async function upload(name,families){const old=await page.evaluate(()=>ps.photo?.data||'');const file=await image(name,families);const chooser=page.waitForEvent('filechooser');await page.locator('[data-act=psphoto]:visible').last().click();await (await chooser).setFiles(file);await until(old=>ps.photo?.data&&ps.photo.data!==old,old);return await page.evaluate(()=>({mode:ps.photo.analysisMode,vps:ps.vps,lines:ps.photo.lines.length,guide:ps.guides,rect:ps.photo.imageRect,support:ps.photo.support,shown:!!document.querySelector('#psphimg'),guideLines:document.querySelectorAll('#psg line').length}))}
const left=await upload('left',[[[100,115],[[0,0],[0,310],[440,0],[440,300],[460,165]]]]);
assert.equal(left.mode,1);assert(left.lines>2&&left.guide&&left.shown&&left.guideLines>1);assert(Math.abs(left.vps[0][0]-(left.rect.x+left.rect.w*100/480))<8);
const right=await upload('right',[[[360,190],[[0,0],[0,310],[470,0],[470,310],[25,140]]]]);
assert.equal(right.mode,1);assert(right.vps[0][0]-left.vps[0][0]>180);
const two=await upload('two',[[[-140,110],[[460,20],[460,70],[460,210],[460,300]]],[[620,115],[[20,30],[20,70],[20,230],[20,300]]]]);
assert.equal(two.mode,2);assert(two.vps[0][0]<two.rect.x&&two.vps[1][0]>two.rect.x+two.rect.w);assert(two.guideLines>2);
await page.screenshot({path:'qa-output/photo-v57-two-'+viewport.width+'.png'});
await page.evaluate(()=>{window.__qaPhotoBefore=ps.photo});await page.locator('[data-act=psreanalyze]').click();await until(()=>ps.photo!==window.__qaPhotoBefore&&ps.photo?.analysisMode===2&&ps.photo?.lines?.length>2);
const blank=await upload('blank',[]);assert.equal(blank.mode,0);assert.equal(blank.guide,false);assert.equal(blank.guideLines,0);
assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,left,right,two,blank,errors}));await context.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});