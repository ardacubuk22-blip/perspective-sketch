import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   pg=await b.new_page(viewport={'width':393,'height':851});errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   await pg.goto('http://127.0.0.1:8765/world/')
   await pg.evaluate("""async()=>{const m=await import('/world/engine.mjs');let s=m.fresh();for(const t of m.TARGETS.road)s=m.trace(s,'road',t);localStorage.setItem(m.KEY,JSON.stringify(s))}""")
   await pg.reload();await pg.locator('#expand').click();await pg.locator('[data-plot-choice="0"]').click();await pg.locator('#build-studio').click()
   assert 'cityPlot=0' in pg.url
   await pg.goto('http://127.0.0.1:8765/studio/?cityPlot=0&test')
   await pg.wait_for_function('!!window.__studio')
   await pg.evaluate("""()=>{const s=window.__studio.studio;s.begin(11,{x:200,y:300,pressure:.5});s.sample(11,{x:500,y:700,pressure:.5});s.end(11,{x:800,y:400,pressure:.5})}""")
   # Open the real export panel and transfer the rendered source drawing.
   await pg.locator('[data-sheet="file"]').first.click()
   await pg.locator('#city-send').click()
   await pg.locator('#build-name').fill('Studio artwork');await pg.locator('#build-place').click();await pg.locator('[data-place-on="0"]').click()
   assert await pg.locator('[data-plot="0"] image').count()==1
   assert await pg.evaluate("""async()=>{const src=document.querySelector('[data-plot=\\"0\\"] image').getAttribute('href'),im=new Image();im.src=src;await im.decode();return im.naturalWidth>0&&im.naturalHeight>0}""")
   assert await pg.evaluate("!!localStorage.getItem('psst-project-v2')")
   await pg.screenshot(path=f'/tmp/world-studio-{engine}.png')
   await pg.reload();await pg.locator('#expand').click();assert await pg.locator('[data-plot="0"] image').count()==1
   await pg.locator('[data-plot-choice="0"]').click();await pg.locator('#build-move').click();await pg.locator('[data-place-on="5"]').click()
   assert await pg.locator('[data-plot="5"] image').count()==1
   assert not errors,errors
   await b.close();print('Studio city browser PASS',engine)
asyncio.run(main())
