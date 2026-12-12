import asyncio,os,sys,json,io
from pathlib import Path
from PIL import Image,ImageChops
from playwright.async_api import async_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/studio/lab/objects.html'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for w,h in [(1024,768),(393,851)]:
   c=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True,has_touch=w<500)
   pg=await c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('dialog',lambda d:d.accept())
   hub=await c.new_page();await hub.goto(BASE.rsplit('/',1)[0]+'/workspace.html')
   assert await hub.locator('#object-tool').get_attribute('href')=='objects.html'
   assert await hub.locator('#dog-tool').get_attribute('href')=='dog.html'
   await hub.close()
   await pg.goto(BASE);await pg.locator('#size0').wait_for(state='attached')
   assert await pg.locator('#count').inner_text()=='0 / 32'
   for shape in ['box','ellipsoid','cylinder','cone']:await pg.locator('[data-add='+shape+']').click()
   assert await pg.locator('#count').inner_text()=='4 / 32'
   await pg.locator('#objects').select_option('o1');await pg.locator('#name').fill('Tower');await pg.locator('#size1').fill('1.2');await pg.locator('#apply').click()
   await pg.locator('#duplicate').click();assert await pg.locator('#count').inner_text()=='5 / 32'
   await pg.locator('#remove').click();assert await pg.locator('#count').inner_text()=='4 / 32'
   await pg.locator('#undo').click();assert await pg.locator('#count').inner_text()=='5 / 32'
   await pg.locator('#redo').click();assert await pg.locator('#count').inner_text()=='4 / 32'
   await pg.locator('[data-view=side]').click();await pg.locator('#grid').click()
   canvas=pg.locator('#view');await canvas.scroll_into_view_if_needed()
   image=Image.open(io.BytesIO(await canvas.screenshot())).convert('RGB')
   assert len(image.getcolors(image.width*image.height))>10
   bg=image.getpixel((image.width//2,2));point=None
   await canvas.screenshot(path=f'/tmp/object-builder-pick-{w}.png')
   for y in range(10,image.height-10,4):
    for x in range(10,image.width-10,4):
     if all(sum(abs(a-b) for a,b in zip(image.getpixel((x+dx,y+dy)),bg))>65 for dx in [-3,0,3] for dy in [-3,0,3]):
      point=(x,y);break
    if point:break
   assert point,'No solid foreground interior'
   await canvas.click(position={'x':point[0],'y':point[1]})
   assert await pg.locator('#status').inner_text()=='Object selected.',(point,image.size,bg,await pg.locator('#status').inner_text())
   await pg.locator('#grid').click();await pg.locator('[data-view=three]').click()
   await canvas.scroll_into_view_if_needed();await pg.screenshot(path=f'/tmp/object-builder-{w}.png')
   async with pg.expect_download() as event:await pg.locator('#save').click()
   raw=Path(await (await event.value).path()).read_bytes();d=json.loads(raw)
   assert d['format']=='psst-object-scene-v1' and len(d['objects'])==4
   assert d['objects'][0]['name']=='Tower' and d['objects'][0]['size'][1]==1.2
   await pg.locator('#file').set_input_files({'name':'scene.json','mimeType':'application/json','buffer':raw})
   await pg.get_by_text('Scene reopened.',exact=True).wait_for()
   assert await pg.locator('#undo').is_disabled()
   await pg.locator('#preset').select_option('house');await pg.locator('#load-preset').click()
   assert await pg.locator('#count').inner_text()=='6 / 32'
   await pg.locator('#undo').click();assert await pg.locator('#count').inner_text()=='4 / 32'
   await pg.locator('#redo').click();assert await pg.locator('#count').inner_text()=='6 / 32'
   await pg.locator('#objects').select_option('o2')
   await pg.locator('[data-view=side]').click();await pg.locator('#direct').click()
   axis=pg.locator('#handles [data-axis="0"]')
   await axis.scroll_into_view_if_needed()
   old=float(await pg.locator('#size0').input_value())
   pos=await axis.bounding_box();assert pos and await axis.is_enabled()
   x=pos['x']+pos['width']/2;y=pos['y']+pos['height']/2
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+20,y,steps=5);await pg.mouse.up()
   after=float(await pg.locator('#size0').input_value());assert after>old
   await pg.locator('#undo').click();assert float(await pg.locator('#size0').input_value())==old
   await pg.locator('#redo').click();assert float(await pg.locator('#size0').input_value())==after
   await pg.locator('[data-view=three]').click();await canvas.scroll_into_view_if_needed()
   await pg.screenshot(path=f'/tmp/universal-studio-{w}.png')
   # Perspective uses the same depth-tested renderer and picking; projection never changes scene JSON.
   async with pg.expect_download() as event:await pg.locator('#save').click()
   before=Path(await (await event.value).path()).read_bytes()
   for projection in ['one','two','three']:
    await pg.locator('#projection').select_option(projection)
    assert await pg.locator('#direct').is_enabled()
    assert await pg.locator('#handles').is_hidden()
    assert await pg.locator('#fov').is_enabled()
    await canvas.scroll_into_view_if_needed()
    image=Image.open(io.BytesIO(await canvas.screenshot())).convert('RGB')
    assert len(image.getcolors(image.width*image.height))>10
    await pg.screenshot(path=f'/tmp/universal-studio-perspective-{projection}-{w}.png')
   # Guide and grid independence; guides must not mutate scene or block picking.
   for projection in ['one','two','three']:
    await pg.locator('#projection').select_option(projection)
    await canvas.scroll_into_view_if_needed()
    viewport=pg.locator('.viewport');raw_off=await viewport.screenshot()
    await pg.locator('#guide').click()
    assert await pg.locator('#guide').get_attribute('aria-pressed')=='true'
    assert await pg.locator('#guide-overlay line').count()>0
    assert 'VP' in await pg.locator('#guide-key').inner_text()
    await viewport.scroll_into_view_if_needed()
    raw_on=await viewport.screenshot(path=f'/tmp/universal-studio-guide-overlay-{projection}-{w}.png')
    off=Image.open(io.BytesIO(raw_off)).convert('RGB');on=Image.open(io.BytesIO(raw_on)).convert('RGB')
    diff=ImageChops.difference(off,on)
    assert diff.getbbox() is not None and sum(n for i,n in enumerate(diff.convert('L').histogram()) if i>12)>30,await pg.locator('#guide-overlay').evaluate('(e)=>({rect:e.getBoundingClientRect().toJSON(),display:getComputedStyle(e).display,visibility:getComputedStyle(e).visibility,svg:e.outerHTML.slice(0,1800)})')
    grid=await pg.locator('#grid').get_attribute('aria-pressed')
    await pg.locator('#grid').click()
    assert await pg.locator('#guide').get_attribute('aria-pressed')=='true'
    await pg.locator('#grid').click()
    assert await pg.locator('#grid').get_attribute('aria-pressed')==grid
    await canvas.scroll_into_view_if_needed()
    await pg.screenshot(path=f'/tmp/universal-studio-guide-{projection}-{w}.png')
    await pg.locator('#guide').click()
    assert await pg.locator('#guide-overlay').is_hidden()
   await pg.locator('#grid').click();await canvas.scroll_into_view_if_needed()
   image=Image.open(io.BytesIO(await canvas.screenshot())).convert('RGB')
   bg=image.getpixel((0,0));point=None
   # Pick a solid interior pixel, not a rasterized silhouette edge or rounded CSS corner.
   bg=image.getpixel((image.width//2,2))
   for y in range(10,image.height-10,4):
    for x in range(10,image.width-10,4):
     if all(sum(abs(a-b) for a,b in zip(image.getpixel((x+dx,y+dy)),bg))>80 for dx in [-3,0,3] for dy in [-3,0,3]):
      point=(x,y);break
    if point:break
   assert point,'No solid visible object interior'
   await canvas.click(position={'x':point[0],'y':point[1]})
   assert await pg.locator('#status').inner_text()=='Object selected.',(point,image.size,await pg.locator('#status').inner_text())
   # Perspective direct move, then undo: preserve the exact previous document.
   await pg.locator('#projection').select_option('two')
   await pg.locator('#objects').select_option('o2')
   await pg.locator('#tabs button[data-prop=center]').click()
   await pg.locator('#direct').click()
   axis=pg.locator('#handles [data-axis="0"]')
   await axis.scroll_into_view_if_needed()
   old=float(await pg.locator('#center0').input_value())
   pos=await axis.bounding_box();assert pos and await axis.is_enabled()
   x=pos['x']+pos['width']/2;y=pos['y']+pos['height']/2
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+20,y,steps=5);await pg.mouse.up()
   assert abs(float(await pg.locator('#center0').input_value())-old)>0.001
   await pg.locator('#undo').click()
   assert float(await pg.locator('#center0').input_value())==old
   await pg.locator('#direct').click()
   await pg.locator('#fov').select_option('70')
   await pg.locator('#lock').click()
   assert await pg.locator('#projection').is_disabled() and await pg.locator('#fov').is_disabled()
   await pg.locator('#lock').click();await pg.locator('#projection').select_option('ortho')
   assert await pg.locator('#direct').is_enabled()
   async with pg.expect_download() as event:await pg.locator('#save').click()
   assert Path(await (await event.value).path()).read_bytes()==before
   assert await pg.evaluate('localStorage.length===0 && sessionStorage.length===0')
   assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert not errors,errors
   await c.close();print('Independent object scene browser PASS',w)
  await b.close()
asyncio.run(main())
