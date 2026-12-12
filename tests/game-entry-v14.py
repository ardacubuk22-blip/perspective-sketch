import asyncio,json,os
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   for w,h in [(393,851),(1280,800),(844,390)]:
    c=await b.new_context(viewport={'width':w,'height':h},service_workers='block',reduced_motion='reduce')
    await c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:8765/') else r.abort())
    pg=await c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    await pg.goto('http://127.0.0.1:8765/?foundation=1');await pg.locator('.j14-play').wait_for()
    assert await pg.locator('.j14-play').count()==1
    box=await pg.locator('.j14-play').bounding_box();assert box['height']>=44 and box['y']+box['height']<=h+1,(engine,w,h,box)
    assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    await pg.screenshot(path=f'/tmp/game-entry-{engine}-{w}.png')
    await pg.locator('.j14-play').click()
    await pg.locator('[data-act=fdobserve]').click()
    await pg.locator('#fd-board.traceable').wait_for()
    pts=await pg.evaluate("""()=>{const l=FD_STEPS[1].lines[0],m=document.getElementById('fd-board').getScreenCTM();return [[l[0],l[1]],[l[2],l[3]]].map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(m);return [q.x,q.y]})}""")
    await pg.mouse.move(*pts[0]);await pg.mouse.down();await pg.mouse.move(*pts[1],steps=24);await pg.mouse.up()
    await pg.wait_for_function('view.line===1')
    await pg.screenshot(path=f'/tmp/game-first-stroke-{engine}-{w}.png')
    await pg.reload();await pg.locator('.j14-play').wait_for()
    assert 'Continue mission' in await pg.locator('.j14-play').inner_text()
    await pg.locator('.j14-play').click();await pg.locator('#fd-board.traceable').wait_for()
    await pg.goto('http://127.0.0.1:8765/?setup=1');await pg.locator('.setup-flow').wait_for()
    assert not errors,errors
    await c.close()
    print('Game entry PASS',engine,w,h)
   await b.close()
asyncio.run(main())
