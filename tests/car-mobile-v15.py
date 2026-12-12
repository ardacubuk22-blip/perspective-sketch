import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   page=await b.new_page(viewport={'width':393,'height':851})
   await page.goto('http://127.0.0.1:8765/car-mission/?world=1')
   await page.locator('#zoom-guide').wait_for()
   assert 'Wheel 1 of 2' in await page.locator('#guide-progress').inner_text()
   box=await page.locator('#board').bounding_box()
   assert box['height']>=400,box
   zoom=await page.locator('#board').evaluate('(e)=>e.getScreenCTM().a')
   await page.locator('#zoom-guide').click()
   full=await page.locator('#board').evaluate('(e)=>e.getScreenCTM().a')
   assert zoom>full*1.5,(zoom,full)
   await page.locator('#zoom-guide').click()
   await page.screenshot(path=f'/tmp/world-car-focus-{engine}.png')
   for step in range(4):
    targets=await page.evaluate("async step=>{const m=await import('/car-mission/engine.mjs');return m.targets[step].map(t=>t.map(q=>m.project(q).slice(0,2)))}",step)
    for part,t in enumerate(targets):
     await page.locator('#board').scroll_into_view_if_needed()
     pts=await page.evaluate("""t=>{const b=document.querySelector('#board'),m=b.getScreenCTM(),r=b.getBoundingClientRect();return t.map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(m);if(p.x<r.left+2||p.x>r.right-2||p.y<r.top+2||p.y>r.bottom-2)throw Error('guide clipped');return [p.x,p.y]})}""",t)
     await page.mouse.move(*pts[0]);await page.mouse.down()
     for q in pts[1:]:await page.mouse.move(*q)
     await page.mouse.up()
     assert await page.evaluate("JSON.parse(localStorage.getItem('ps-car-mission-v1')).part")==part+1
     if step==0 and part==0:assert 'Wheel 2 of 2' in await page.locator('#guide-progress').inner_text()
    await page.locator('#next').click()
   assert '05 / 05' in await page.locator('#count').inner_text()
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   await b.close()
   print('Car mobile focus PASS',engine)
asyncio.run(main())
