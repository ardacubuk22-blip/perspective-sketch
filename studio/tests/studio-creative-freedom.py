import asyncio,os,io,json
from pathlib import Path
from PIL import Image,ImageChops
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for w,h in [(1024,768),(393,851)]:
   c=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True,has_touch=w<500)
   pg=await c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('dialog',lambda d:d.accept())
   await pg.goto('http://localhost:8765/studio/lab/artist.html')
   await pg.locator('#object option').first.wait_for(state='attached')
   canvas=pg.locator('#view')
   async def save():
    async with pg.expect_download() as event:await pg.locator('#save').click()
    return Path(await (await event.value).path()).read_bytes()
   async def image():
    await canvas.scroll_into_view_if_needed()
    return Image.open(io.BytesIO(await canvas.screenshot())).convert('RGB')
   async def stroke(x=.5,y=.5,dx=18,dy=8):
    await canvas.scroll_into_view_if_needed();box=await canvas.bounding_box();a=box['x']+box['width']*x;b=box['y']+box['height']*y
    await pg.mouse.move(a,b);await pg.mouse.down();await pg.mouse.move(a+dx,b+dy,steps=5);await pg.mouse.up()
   for shape in ['ellipsoid','cylinder','cone']:
    scene={'format':'psst-object-scene-v1','nextId':2,'objects':[{'id':'o1','name':shape,'shape':shape,'center':[0,.6,0],'size':[.6,.6,.6],'rotation':[0,0,0],'color':'#bdaf98'}]}
    await pg.locator('#file').set_input_files({'name':'scene.json','mimeType':'application/json','buffer':json.dumps(scene).encode()})
    await pg.wait_for_function("(shape)=>document.querySelector('#object option')?.textContent===shape",arg=shape)
    await pg.locator('#brush').click();await pg.locator('#brush-type').select_option('paint')
    before=await image();await stroke();after=await image()
    raw=await save();d=json.loads(raw);assert d['format']=='psst-artist-v2' and len(d['curved'])>0,(shape,d)
    assert ImageChops.difference(before,after).getbbox(),shape
    await pg.locator('#surface-layer').click();hidden=await image()
    assert ImageChops.difference(before,hidden).getbbox() is None,shape
    await pg.locator('#surface-layer').click();await pg.locator('#orbit').click();await stroke(dx=28,dy=10)
    await canvas.scroll_into_view_if_needed();await pg.screenshot(path=f'/tmp/creative-freedom-{shape}-{w}.png')
    assert json.loads(await save())['curved']==d['curved']
   await pg.locator('#preset').select_option('empty');await pg.locator('#load').click()
   await pg.locator('#sketch').click();await pg.locator('#plane').select_option('XY')
   before=await image();await stroke(dx=45,dy=-25);after=await image()
   raw=await save();d=json.loads(raw);assert len(d['sketch'])>0 and not d['scene']['objects']
   assert ImageChops.difference(before,after).getbbox()
   await pg.locator('#sketch-layer').click();assert ImageChops.difference(before,await image()).getbbox() is None
   await pg.locator('#sketch-layer').click();await pg.locator('#orbit').click();await stroke(dx=40,dy=10)
   await canvas.scroll_into_view_if_needed();await pg.screenshot(path=f'/tmp/creative-freedom-sketch-{w}.png')
   await pg.locator('#file').set_input_files({'name':'art.json','mimeType':'application/json','buffer':raw})
   await pg.wait_for_function("document.querySelector('#status')!==null")
   await pg.wait_for_timeout(150)
   assert await save()==raw
   assert await pg.evaluate('localStorage.length===0 && sessionStorage.length===0')
   assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert not errors,errors
   await c.close();print('Creative freedom browser PASS',w)
  await b.close()
asyncio.run(main())
