import asyncio,json,os
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   for w,h in [(393,851),(1280,800)]:
    c=await b.new_context(viewport={'width':w,'height':h},service_workers='block',reduced_motion='reduce');await c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:8765/') else r.abort())
    pg=await c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    await pg.goto('http://127.0.0.1:8765/');await pg.locator('.j14-play').wait_for();await pg.screenshot(path=f'/tmp/car-entry-{engine}-{w}.png')
    await pg.locator('.j14-play').click();await pg.locator('#guides path').wait_for()
    assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    await pg.screenshot(path=f'/tmp/car-mission-{engine}-{w}.png')
    async def trace():
     pts=await pg.evaluate("""async()=>{const m=await import('/car-mission/engine.mjs'),s=JSON.parse(localStorage.getItem(m.KEY))||m.fresh(),matrix=document.querySelector('#board').getScreenCTM();return m.targets[s.step][s.part].map(p=>{const q=m.project(p),d=new DOMPoint(q[0],q[1]).matrixTransform(matrix);return [d.x,d.y]})}""")
     await pg.mouse.move(*pts[0]);await pg.mouse.down()
     for pt in pts[1:]:await pg.mouse.move(*pt)
     await pg.mouse.up()
    await pg.locator('#board').scroll_into_view_if_needed()
    await pg.mouse.click(20,200);assert not await pg.evaluate("JSON.parse(localStorage.getItem('ps-car-mission-v1')||'null')")
    for step,n in enumerate([2,1,1,2]):
     for part in range(n):
      await trace();await pg.wait_for_function("(n)=>JSON.parse(localStorage.getItem('ps-car-mission-v1')).part===n",arg=part+1)
      if step==0 and part==0:await pg.reload();await pg.locator('#guides path').wait_for()
     await pg.locator('#next').click()
    await pg.locator('#swatches button').nth(1).click();await pg.locator('#rotate').click();await pg.locator('.design-options summary').click()
    before=await pg.locator('#reference').inner_html();await pg.locator('#rims').select_option('classic');assert before!=await pg.locator('#reference').inner_html()
    await pg.locator('#finish').select_option('matte');await pg.locator('#light').select_option('warm');await pg.locator('#view-sketch').click();assert await pg.locator('#ink path').count()==6;assert not await pg.locator('#reference path').count()
    await pg.locator('#free-brush').select_option('marker');await pg.locator('#board').scroll_into_view_if_needed();box=await pg.locator('#board').bounding_box();x=box['x']+box['width']*.45;y=box['y']+box['height']*.45
    await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+25,y+12,steps=10);await pg.mouse.up();assert await pg.locator('#ink path').count()==7
    assert await pg.evaluate("JSON.parse(localStorage.getItem('ps-car-free-details-v1')).length===1")
    await pg.screenshot(path=f'/tmp/car-original-sketch-{engine}-{w}.png',full_page=True)
    async with pg.expect_download() as dl:await pg.locator('#export').click()
    assert (await dl.value).suggested_filename=='my-car-sketch.svg'
    await pg.locator('#view-sketch').click();await pg.locator('#next').click()
    assert await pg.locator('#continue').is_visible()
    await pg.screenshot(path=f'/tmp/car-reveal-{engine}-{w}.png',full_page=True)
    await pg.reload();await pg.locator('#continue').wait_for()
    assert await pg.evaluate("JSON.parse(localStorage.getItem('ps-car-mission-v1')).done")
    assert await pg.locator('#rims').input_value()=='classic'
    assert not errors,errors
    await pg.locator('#continue').click();await pg.locator('.j14-play').wait_for();assert 'mission' in (await pg.locator('.j14-play').inner_text()).lower()
    await c.close();print('Car mission PASS',engine,w)
   await b.close()
asyncio.run(main())
