import asyncio, os
from playwright.async_api import async_playwright, expect

URL='http://127.0.0.1:8765/world/'
async def exercise(browser,engine):
 pg=await browser.new_page(viewport={'width':393,'height':760},has_touch=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 async def choose(i):
  await pg.locator('#city-plot-menu summary').click()
  await pg.locator(f'[data-plot-choice="{i}"]').click()
 await pg.goto(URL);await pg.locator('#expand').click()
 await expect(pg.locator('.metro-map [data-plot]')).to_have_count(18)
 await expect(pg.locator('[data-plot="6"]')).to_have_attribute('aria-disabled','true')
 await pg.screenshot(path=f'/tmp/world-metro-overview-{engine}.png')
 start=await pg.locator('.metro-map').get_attribute('viewBox')
 await pg.mouse.move(90,340);await pg.mouse.down();await pg.mouse.move(183,405,steps=6);await pg.mouse.up()
 assert start!=await pg.locator('.metro-map').get_attribute('viewBox')
 await pg.locator('#city-fit').click();assert start==await pg.locator('.metro-map').get_attribute('viewBox')
 if engine=='chromium':
  touch=await pg.context.new_cdp_session(pg)
  await touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':90,'y':310,'id':1},{'x':180,'y':370,'id':2}]})
  await touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':56,'y':277,'id':1},{'x':235,'y':420,'id':2}]})
  await touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  assert float((await pg.locator('.metro-map').get_attribute('viewBox')).split()[2])<float(start.split()[2])*.8
  await pg.locator('#city-fit').click()
 await choose(0);await pg.locator('#city-plot-studio').click()
 await pg.locator('[data-tool=pen]').click()
 r=await pg.locator('#view').bounding_box()
 # Small house centred on a large blank sheet, matching the reported bug shape.
 for pts in [[(.42,.52),(.50,.45),(.61,.50),(.61,.62),(.42,.62),(.42,.52)],[(.50,.45),(.54,.52),(.54,.62)],[(.46,.62),(.46,.55),(.50,.55),(.50,.62)]]:
  for i,(x,y) in enumerate(pts):
   await pg.mouse.move(r['x']+x*r['width'],r['y']+y*r['height'],steps=4)
   if not i: await pg.mouse.down()
  await pg.mouse.up()
 await pg.locator('#city-send-shortcut').click();await pg.locator('#build-name').fill('Test house')
 await pg.locator('#build-place').click();await pg.locator('[data-place-on="0"]').click()
 img=pg.locator('[data-plot="0"] [data-city-art] image')
 await expect(img).to_have_count(1)
 cut=await img.evaluate("""async el=>{const i=new Image();i.src=el.getAttribute('href');await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return [i.src.startsWith('data:image/png'),i.width,i.height,x.getImageData(0,0,1,1).data[3]]}""")
 assert cut[0] and 10<cut[1]<240 and 10<cut[2]<240 and cut[3]==0,cut
 await pg.locator('#city-fit-object').click()
 await pg.locator('[data-pose="scale"]').focus();await pg.keyboard.press('ArrowRight');await pg.keyboard.press('Shift+ArrowRight')
 await pg.locator('[data-pose="angle"]').focus();await pg.keyboard.press('ArrowRight')
 await pg.locator('[data-pose="lean"]').focus();await pg.keyboard.press('ArrowRight')
 await pg.locator('[data-pose="depth"]').focus();await pg.keyboard.press('ArrowLeft')
 await pg.screenshot(path=f'/tmp/world-metro-fit-{engine}.png')
 await pg.locator('#pose-save').click()
 read=lambda:pg.evaluate("JSON.parse(localStorage.getItem('ps-city-builder-v3')).plots[0]")
 before=await read();p=before['pose'];assert p==dict(scale=101,angle=1,lean=1,depth=99,x=3,y=0),p
 await pg.reload();await pg.locator('#expand').click();await choose(0)
 assert await read()==before
 await pg.locator('#city-fit-object').click();await pg.locator('#pose-reset').click();await pg.locator('#pose-cancel').click()
 assert await read()==before
 for w in [320,393,844]:
  await pg.set_viewport_size({'width':w,'height':393 if w==844 else 740})
  for selector in ['.map-rail','.city-plot-drawer','.city-district-tools']:
   b=await pg.locator(selector).bounding_box();assert b['x']>=0 and b['x']+b['width']<=w+1,(w,selector,b)
  assert await pg.evaluate('document.documentElement.scrollWidth===innerWidth')
 await pg.set_viewport_size({'width':393,'height':760})
 # Import a locally authored test image with a plain background and no network upload.
 await choose(1);await pg.locator('#city-import').click()
 data=await pg.evaluate("""async()=>{const c=document.createElement('canvas');c.width=200;c.height=150;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,200,150);g.fillStyle='#935a42';g.fillRect(78,50,65,64);return Array.from(new Uint8Array(await (await new Promise(r=>c.toBlob(r))).arrayBuffer()));}""")
 await pg.locator('#plot-file').set_input_files({'name':'Red house.png','mimeType':'image/png','buffer':bytes(data)})
 await pg.locator('#plot-paper').check();await pg.locator('#plot-use-file').click()
 await expect(pg.locator('#build-name')).to_have_value('Red house')
 await pg.locator('#build-place').click();await pg.locator('[data-place-on="1"]').click()
 await expect(pg.locator('[data-plot="1"] image')).to_have_count(1)
 assert not errors,errors
 await pg.close()

async def main():
 async with async_playwright() as p:
  for engine in os.environ.get('WORLD_ENGINES','chromium,webkit').split(','):
   browser=await (p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   try: await exercise(browser,engine)
   finally: await browser.close()
   print('Metro cutout, fitting and local import PASS',engine)
asyncio.run(main())
