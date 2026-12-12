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
   canvas=pg.locator('#view');await canvas.scroll_into_view_if_needed()
   before=Image.open(io.BytesIO(await canvas.screenshot())).convert('RGB')
   assert len(before.getcolors(before.width*before.height))>10
   await pg.locator('#material').select_option('wood');await canvas.scroll_into_view_if_needed()
   after=Image.open(io.BytesIO(await canvas.screenshot())).convert('RGB')
   assert ImageChops.difference(before,after).getbbox(),'material must alter pixels'
   await pg.locator('#camera').select_option('ortho')
   await pg.locator('#grid').click()
   await pg.locator('#brush').click();await canvas.scroll_into_view_if_needed()
   img=Image.open(io.BytesIO(await canvas.screenshot())).convert('RGB');bg=img.getpixel((img.width//2,2));point=None
   for y in range(img.height//4,img.height*3//4,4):
    for x in range(img.width//4,img.width*3//4,4):
     if all(sum(abs(a-b) for a,b in zip(img.getpixel((x+dx,y+dy)),bg))>60 for dx in [-3,0,3] for dy in [-3,0,3]):point=(x,y);break
    if point:break
   assert point
   box=await canvas.bounding_box();x=box['x']+point[0];y=box['y']+point[1]
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+16,y+6,steps=5);await pg.mouse.up()
   async with pg.expect_download() as event:await pg.locator('#save').click()
   raw=Path(await (await event.value).path()).read_bytes();d=json.loads(raw)
   assert d['format']=='psst-artist-v1' and d['materials']['o2']=='wood' and len(d['marks'])>0,d
   await pg.locator('#undo').click()
   async with pg.expect_download() as event:await pg.locator('#save').click()
   assert not json.loads(Path(await (await event.value).path()).read_bytes())['marks']
   await pg.locator('#redo').click()
   async with pg.expect_download() as event:await pg.locator('#save').click()
   assert Path(await (await event.value).path()).read_bytes()==raw
   await pg.locator('#brush-type').select_option('eraser');await pg.locator('#radius').fill('.18');await canvas.scroll_into_view_if_needed()
   box=await canvas.bounding_box();x=box['x']+point[0];y=box['y']+point[1]
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+16,y+6,steps=5);await pg.mouse.up()
   async with pg.expect_download() as event:await pg.locator('#save').click()
   assert len(json.loads(Path(await (await event.value).path()).read_bytes())['marks'])<len(d['marks'])
   await pg.locator('#undo').click()
   await pg.locator('#light').select_option('warm')
   await pg.locator('#orbit').click();await canvas.scroll_into_view_if_needed()
   box=await canvas.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+35,y+10,steps=5);await pg.mouse.up()
   await pg.screenshot(path=f'/tmp/artist-atelier-{w}.png')
   await pg.locator('#file').set_input_files({'name':'art.json','mimeType':'application/json','buffer':raw})
   await pg.wait_for_function("document.querySelector('#light').value==='studio'")
   async with pg.expect_download() as event:await pg.locator('#save').click()
   assert Path(await (await event.value).path()).read_bytes()==raw
   assert await pg.evaluate('localStorage.length===0 && sessionStorage.length===0')
   assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert not errors,errors
   await c.close();print('Artist atelier browser PASS',w)
  await b.close()
asyncio.run(main())
