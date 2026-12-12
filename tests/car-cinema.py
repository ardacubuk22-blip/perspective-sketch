import asyncio,io
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for w,h in [(1280,800),(393,851)]:
   c=await b.new_context(viewport={'width':w,'height':h},service_workers='block')
   pg=await c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   await pg.goto('http://127.0.0.1:8765/car-mission/')
   await pg.evaluate("""async()=>{const m=await import('./engine.mjs');let s=m.fresh();for(const group of m.targets){for(const t of group)s=m.advance(s,t.map(p=>m.project(p).slice(0,2)));s=m.next(s)}localStorage.setItem(m.KEY,JSON.stringify(s))}""")
   await pg.reload();await pg.locator('#cinema[data-rendered=yes] canvas').wait_for(timeout=30000)
   canvas=pg.locator('#cinema canvas');assert await canvas.is_visible()
   assert not await pg.locator('#board').is_visible() and await pg.locator('#board').get_attribute('hidden') is not None
   assert await pg.evaluate("document.querySelector('#board').getBoundingClientRect().height===0")
   before=await canvas.screenshot();await pg.locator('#rotate').click();after=await canvas.screenshot();assert before!=after
   await pg.locator('.design-options summary').click();await pg.locator('#shape-roof').fill('1.2')
   assert await pg.evaluate("JSON.parse(localStorage.getItem('ps-car-shape-v1')).roof===1.2")
   await pg.locator('#light').select_option('night');await canvas.scroll_into_view_if_needed();await pg.screenshot(path=f'/tmp/car-cinema-night-{w}.png',full_page=True)
   await pg.locator('#light').select_option('studio');await pg.locator('#fit-car').click();await canvas.scroll_into_view_if_needed();await pg.screenshot(path=f'/tmp/car-cinema-studio-{w}.png',full_page=True)
   await pg.locator('#view-sketch').click();assert await pg.locator('#board').is_visible() and await pg.locator('#ink path').count()==6 and not await canvas.is_visible()
   await pg.locator('#view-sketch').click();await pg.locator('#cinema-mode').click();assert await pg.locator('#board').is_visible() and not await canvas.is_visible()
   await pg.locator('#cinema-mode').click();assert await canvas.is_visible() and not await pg.locator('#board').is_visible()
   await pg.reload();await pg.locator('#cinema[data-rendered=yes] canvas').wait_for();assert await pg.locator('#shape-roof').input_value()=='1.2'
   assert not await pg.locator('#board').is_visible()
   await pg.route('**/lib/three-r128.min.js',lambda route:route.abort());await pg.reload();await pg.wait_for_function("document.querySelector('#feedback').textContent.includes('3D unavailable')")
   assert await pg.locator('#board').is_visible() and not await pg.locator('#cinema').is_visible()
   await pg.screenshot(path=f'/tmp/car-cinema-fallback-{w}.png',full_page=True)
   assert not errors,errors
   await c.close();print('Cinematic WebGL PASS',w)
  await b.close()
asyncio.run(main())
