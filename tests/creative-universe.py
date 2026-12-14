import asyncio, json
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8765/'
async def main():
 async with async_playwright() as p:
  for browser in [p.chromium,p.webkit]:
   b=await browser.launch()
   for w,h in [(393,851),(768,1024),(1440,900)]:
    for mode in ['fresh','adult','kid']:
     ctx=await b.new_context(viewport={'width':w,'height':h},service_workers='block',reduced_motion='reduce')
     await ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
     if mode!='fresh':
      await ctx.add_init_script("if (!localStorage.getItem('ps-proto-v1')) localStorage.setItem('ps-proto-v1',"+json.dumps(json.dumps({'mode':mode,'gemsInit':True}))+");")
     page=await ctx.new_page()
     errors=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     await page.goto(BASE)
     if mode=='kid':
      await page.wait_for_function("document.body.classList.contains('kid')")
      assert await page.locator('.cu-portal').count()==0
     else:
      await page.locator('.cu-world').wait_for()
      assert await page.locator('.cu-portal').count()==6
      assert await page.locator('#tabs').is_hidden()
      assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
      await page.screenshot(path=f'/tmp/cu-{browser.name}-{mode}-{w}.png',full_page=True)
      if mode=='fresh':
       await page.locator('[data-route=start]').click()
       await page.locator('.setup-choice').first.wait_for()
       assert await page.evaluate("!JSON.parse(localStorage.getItem('ps-proto-v1')||'{}').mode")
      else:
       for route,screen in [('learn','learn'),('gallery','pwgallery'),('play','games'),('profile','profile')]:
        await page.locator('.cu-portal[data-route='+route+']').click()
        await page.wait_for_function("(s)=>document.body.dataset.screen===s",arg=screen)
        await page.goto(BASE)
        await page.locator('.cu-world').wait_for()
       await page.locator('[data-route=start]').click()
       await page.wait_for_function("document.body.dataset.screen==='foundation'")
       await page.goto(BASE)
       await page.locator('.cu-portal[data-route=city]').click()
       await page.wait_for_url('**/world/')
       await page.locator('#world-missions').wait_for()
       await page.goto(BASE)
       await page.locator('[data-route=spatial-preview]').click()
       await page.wait_for_url('**/play/surface/?v=15-spatial')
       await page.goto(BASE)
       await page.locator('.cu-portal[data-route=studio]').click()
       await page.wait_for_url('**/create/')
       assert await page.locator('.studio').count()==3
       assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
       await page.locator('#studio-architecture .primary').click()
       await page.wait_for_function("document.body.dataset.screen==='psprojects'")
       await page.goto(BASE+'create/')
       await page.locator('#studio-2d .primary').click()
       await page.wait_for_url('**/studio/')
     assert not errors, errors
     await ctx.close()
     print('Creative Universe PASS',browser.name,w,mode)
   await b.close()
asyncio.run(main())
