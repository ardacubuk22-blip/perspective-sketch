import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   pg=await b.new_page(viewport={'width':393,'height':851});errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   async def choose_plot(id):
    await pg.locator('#city-plot-menu summary').click()
    await pg.locator(f'[data-plot-choice="{id}"]').click()
   await pg.goto('http://127.0.0.1:8765/world/')
   await pg.locator('#expand').click();await choose_plot(0)
   assert await pg.locator('#board').count()==0
   assert await pg.locator('#city-plot-studio').is_visible()
   await pg.screenshot(path=f'/tmp/world-studio-entry-{engine}.png')
   await pg.locator('#city-plot-studio').click()
   assert 'cityPlot=0' in pg.url
   view=pg.locator('#view');await view.wait_for()
   await pg.locator('#city-send-shortcut').wait_for()
   assert 'plot 1' in await pg.locator('#city-send-shortcut').inner_text()
   await pg.locator('button[data-tool="pen"]').click()
   r=await view.bounding_box()
   x,y=r['x']+r['width']*.26,r['y']+r['height']*.43
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+65,y+80,steps=12);await pg.mouse.up()
   await pg.locator('#undo').wait_for()
   assert await pg.locator('#undo').is_enabled()
   await pg.screenshot(path=f'/tmp/world-studio-canvas-{engine}.png')
   await pg.locator('#city-send-shortcut').click()
   await pg.locator('#build-name').fill('Studio artwork');await pg.locator('#build-place').click();await pg.locator('[data-place-on="0"]').click()
   assert await pg.locator('[data-plot="0"] image').count()==1
   assert await pg.evaluate("""async()=>{const src=document.querySelector('[data-plot=\\"0\\"] image').getAttribute('href'),im=new Image();im.src=src;await im.decode();return im.naturalWidth>0&&im.naturalHeight>0}""")
   assert await pg.evaluate("!!localStorage.getItem('psst-project-v2')")
   toast=await pg.locator('.map-toast').bounding_box()
   tabs=await pg.locator('.city-district-tools').bounding_box()
   assert toast['y']>=tabs['y']+tabs['height'],(toast,tabs)
   await pg.screenshot(path=f'/tmp/world-studio-{engine}.png')
   await pg.reload();await pg.locator('#expand').click();assert await pg.locator('[data-plot="0"] image').count()==1
   await choose_plot(0);await pg.locator('#city-plot-edit').click();await pg.locator('#build-move').click();await pg.locator('[data-place-on="5"]').click()
   assert await pg.locator('[data-plot="5"] image').count()==1
   assert not errors,errors
   await pg.evaluate("localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'kid'}))")
   await pg.goto('http://127.0.0.1:8765/world/');await pg.locator('#expand').click();await choose_plot(1)
   assert await pg.locator('#city-plot-studio').is_hidden()
   assert await pg.locator('#city-plot-edit').is_visible()
   await b.close();print('Studio city browser PASS',engine)
asyncio.run(main())
