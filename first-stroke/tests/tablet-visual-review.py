"""Compare actual First Stroke screens and exported art on two pinned checkouts.
Runs only in fresh browser contexts on local test origins."""
import asyncio, sys, os, json, struct
from pathlib import Path
from playwright.async_api import async_playwright
OUT=Path(sys.argv[1]); OUT.mkdir(parents=True,exist_ok=True)
cases=[('phone',393,851),('tablet-landscape',1024,768),('tablet-portrait',768,1024)]
async def capture(browser, version, origin, name, w, h):
    ctx=await browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True,reduced_motion='reduce',accept_downloads=True)
    page=await ctx.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    await page.goto(origin+'/first-stroke/');await page.wait_for_function("window.FS && FS.snap.state==='S1'")
    prefix=OUT/f'{name}-{version}'
    async def shot(label):
        await page.screenshot(path=str(prefix)+'-'+label+'.png',animations='disabled')
    async def state(s):
        await page.wait_for_function("(s)=>FS.snap.state===s",arg=s)
    async def click(label):
        await page.get_by_role('button',name=label,exact=True).click()
    await shot('street')
    for next_state in ['S2','S3']:
        await click('Trace it for me');await state(next_state)
    for next_state in ['S4','S5','S6']:
        await click('Continue');await state(next_state)
    box=await page.locator('#frame').bounding_box()
    assert box and box['width']>0 and box['height']>0
    assert box['x']>=-1 and box['y']>=-1 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(name,version,box)
    await shot('exercise')
    # Draw actual unassisted road strokes through the normal pointer handler.
    for i,x in enumerate([180,570]):
        await page.mouse.move(box['x']+x/750*box['width'],box['y']+990/1000*box['height'])
        await page.mouse.down()
        await page.mouse.move(box['x']+(x+(375-x)*.93)/750*box['width'],box['y']+(990+(420-990)*.93)/1000*box['height'],steps=30)
        await page.mouse.up()
        await page.wait_for_function("(n)=>FS.snap.roads.length===n",arg=i+1)
    await page.wait_for_function("()=>document.querySelector('#ctl button')?.textContent==='Continue'")
    await page.wait_for_timeout(200)
    await shot('trees')
    assert await page.evaluate("FS.snap.roads.every(r=>!r.assisted)")
    await click('Continue');await state('S7');await shot('result')
    async with page.expect_download() as dl:
        await page.get_by_role('button',name='Save an image of the street and your drawing').click()
    png=Path(str(prefix)+'-export.png');await (await dl.value).save_as(str(png))
    assert struct.unpack('>II',png.read_bytes()[16:24])==(1600,1200)
    await click('Continue');await state('S8')
    assert not errors,errors
    await ctx.close()
    return {'version':version,'viewport':name,'exercise_frame':box,'state':'S8','unassisted_roads':2,'export':'1600x1200'}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
        rows=[]
        for name,w,h in cases:
            for v,origin in [('before','http://127.0.0.1:8764'),('after','http://127.0.0.1:8765')]:
                rows.append(await capture(b,v,origin,name,w,h))
        await b.close()
        (OUT/'report.json').write_text(json.dumps(rows,indent=2))
        print(json.dumps(rows,indent=2))
asyncio.run(main())
