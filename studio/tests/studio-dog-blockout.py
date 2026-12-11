import asyncio,sys,os,json,io
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/studio/lab/dog.html'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for width,height in [(1024,768),(393,851)]:
   c=await b.new_context(viewport={'width':width,'height':height},accept_downloads=True,has_touch=width<500)
   pg=await c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('dialog',lambda d:d.accept())
   # Launch from the actual Studio, preserve the original tab and drawing data.
   studio_context=await b.new_context(viewport={'width':width,'height':height})
   studio=await studio_context.new_page()
   await studio.goto(BASE.rsplit('/lab/',1)[0]+'/?test')
   await studio.wait_for_function('!!window.__studio')
   before=await studio.evaluate('JSON.stringify(__studio.studio.snapshot().project)')
   await studio.click('[data-sheet=file]')
   async with studio.expect_popup() as popup:await studio.locator('#dog-lab-link').click()
   opened=await popup.value
   await opened.wait_for_load_state('domcontentloaded')
   assert opened.url.endswith('/lab/dog.html')
   assert await studio.evaluate('JSON.stringify(__studio.studio.snapshot().project)')==before
   await opened.close();await studio_context.close()
   await pg.goto(BASE);await pg.wait_for_function("document.querySelector('#part').options.length===23")
   await pg.locator('[data-view=side]').click()
   canvas=pg.locator('#view')
   await pg.locator('#grid').click()
   assert await pg.locator('#grid').get_attribute('aria-pressed')=='false'
   before=await canvas.screenshot();image=Image.open(io.BytesIO(before)).convert('RGB')
   assert len(image.getcolors(image.width*image.height))>20,'rendered mesh missing'
   # Pick an actual colored foreground pixel, not an arbitrary screen coordinate.
   bg=image.getpixel((0,0));point=None
   for y in range(image.height//4,image.height*3//4,3):
    for x in range(image.width//4,image.width*3//4,3):
     px=image.getpixel((x,y))
     if sum(abs(px[i]-bg[i]) for i in range(3))>65:point=(x,y);break
    if point:break
   assert point
   await canvas.click(position={'x':point[0],'y':point[1]})
   assert (await pg.locator('#status').inner_text()).startswith('Selected ')
   await pg.locator('#grid').click()
   assert await pg.locator('#grid').get_attribute('aria-pressed')=='true'
   assert await canvas.screenshot()!=before
   await pg.locator('#part').select_option('front-upper-L')
   await pg.locator('[data-prop=rotation]').filter(has_text='Rotate').click()
   assert await pg.locator('#rotation2').is_visible()
   assert not await pg.locator('#size0').is_visible()
   await pg.locator('#edit-tabs [data-prop=size]').click()
   await pg.locator('#size0').fill('0.25')
   await pg.locator('#color').fill('#446655')
   await pg.locator('#apply').click()
   await pg.locator('#part').select_option('front-upper-R')
   assert float(await pg.locator('#size0').input_value())==.25
   assert await pg.locator('#color').input_value()=='#446655'
   await pg.locator('#undo').click()
   assert float(await pg.locator('#size0').input_value())==.155
   await pg.locator('#redo').click()
   assert float(await pg.locator('#size0').input_value())==.25
   await pg.locator('#fit').click()
   fit_image=await canvas.screenshot()
   await pg.locator('#zoom-in').click()
   assert await canvas.screenshot()!=fit_image
   await pg.locator('#fit').click()
   assert await canvas.screenshot()==fit_image
   await pg.locator('#lock').click()
   assert await pg.locator('#right').is_disabled()
   assert await pg.locator('#zoom-in').is_disabled()
   await pg.locator('#lock').click()
   await pg.locator('[data-view=side]').click()
   await canvas.screenshot(path=f'/tmp/dog-side-{width}.png')
   await pg.locator('[data-view=front]').click()
   await canvas.screenshot(path=f'/tmp/dog-front-{width}.png')
   await pg.locator('[data-view=three]').click()
   await canvas.scroll_into_view_if_needed()
   await pg.screenshot(path=f'/tmp/dog-blockout-{width}.png')
   await canvas.screenshot(path=f'/tmp/dog-model-{width}.png')
   # Direct manipulation: one drag, one history entry, exact cancel and keyboard editing.
   await pg.locator('#part').select_option('thorax')
   await pg.locator('[data-view=side]').click()
   await pg.locator('#direct').click()
   axis=pg.locator('#handles [data-axis="0"]')
   await axis.scroll_into_view_if_needed()
   start=float(await pg.locator('#size0').input_value())
   pos=await axis.bounding_box()
   assert pos and await axis.is_enabled()
   x=pos['x']+pos['width']/2;y=pos['y']+pos['height']/2
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+28,y,steps=6);await pg.mouse.up()
   after=float(await pg.locator('#size0').input_value())
   assert after>start
   await pg.locator('#undo').click()
   assert float(await pg.locator('#size0').input_value())==start
   await pg.locator('#redo').click()
   assert float(await pg.locator('#size0').input_value())==after
   await axis.scroll_into_view_if_needed()
   pos=await axis.bounding_box();x=pos['x']+pos['width']/2;y=pos['y']+pos['height']/2
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+20,y,steps=4);await pg.keyboard.press('Escape');await pg.mouse.up()
   assert float(await pg.locator('#size0').input_value())==after
   await axis.focus();await pg.keyboard.press('ArrowRight')
   assert abs(float(await pg.locator('#size0').input_value())-after-.025)<1e-8
   await pg.locator('[data-view=three]').click()
   await canvas.scroll_into_view_if_needed()
   await pg.screenshot(path=f'/tmp/dog-direct-{width}.png')
   await pg.locator('#direct').click()
   # Brush starts on a real foreground pixel and modifies only the picked volume.
   await pg.locator('[data-view=side]').click()
   if await pg.locator('#grid').get_attribute('aria-pressed')=='true':await pg.locator('#grid').click()
   await pg.locator('#brush').click()
   await canvas.scroll_into_view_if_needed()
   image=Image.open(io.BytesIO(await canvas.screenshot())).convert('RGB')
   bg=image.getpixel((0,0));point=None
   for y in range(image.height//3,image.height*2//3,3):
    for x in range(image.width//3,image.width*2//3,3):
     px=image.getpixel((x,y))
     if sum(abs(px[i]-bg[i]) for i in range(3))>65:point=(x,y);break
    if point:break
   assert point
   pos=await canvas.bounding_box();x=pos['x']+point[0];y=pos['y']+point[1]
   await pg.mouse.move(x,y);await pg.mouse.down()
   start=float(await pg.locator('#size0').input_value())
   await pg.mouse.move(x+24,y,steps=6);await pg.mouse.up()
   after=float(await pg.locator('#size0').input_value());assert after>start
   await pg.locator('#undo').click();assert float(await pg.locator('#size0').input_value())==start
   await pg.locator('#redo').click();assert float(await pg.locator('#size0').input_value())==after
   await pg.locator('#brush').click()
   await pg.locator('[data-view=three]').click()
   await canvas.scroll_into_view_if_needed()
   await pg.screenshot(path=f'/tmp/dog-brush-{width}.png')
   async with pg.expect_download() as event:await pg.locator('#save').click()
   raw=Path(await (await event.value).path()).read_bytes();d=json.loads(raw)
   assert len(d['parts'])==23
   assert next(x for x in d['parts'] if x['id']=='front-upper-R')['color']=='#446655'
   await pg.locator('#file').set_input_files({'name':'dog.json','mimeType':'application/json','buffer':raw})
   await pg.get_by_text('Model reopened.',exact=True).wait_for()
   assert await pg.locator('#undo').is_disabled()
   assert await pg.evaluate('localStorage.length===0 && sessionStorage.length===0')
   assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert not errors,errors
   await c.close();print('Dog rendering, picking, mirror, undo/redo, lock, file roundtrip PASS',width)
  await b.close()
asyncio.run(main())
