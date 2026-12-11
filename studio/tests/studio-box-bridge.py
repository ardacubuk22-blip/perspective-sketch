import asyncio,sys,os,json
from pathlib import Path
from playwright.async_api import async_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/studio/'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for width,height in [(1024,768),(393,851)]:
   c=await b.new_context(viewport={'width':width,'height':height},accept_downloads=True,has_touch=width<500)
   pg=await c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('dialog',lambda d:d.accept())
   await pg.goto(BASE+'?test');await pg.wait_for_function('!!window.__studio')
   await pg.evaluate("""()=>{const s=__studio.studio;s.begin(9,{x:100,y:100,pressure:.5});s.end(9,{x:300,y:300,pressure:.5});s.save(localStorage)}""")
   snapshot=await pg.evaluate('JSON.stringify(__studio.studio.snapshot().project)')
   original=await pg.evaluate("localStorage.getItem('psst-project-v2')")
   await pg.click('[data-sheet=file]');await pg.click('#convert-3d')
   f=pg.frame_locator('#box-frame')
   try:
    await f.locator('#reference').wait_for(timeout=12000)
   except Exception:
    print('Handoff diagnostic:',await pg.locator('#hint').inner_text(),await pg.locator('#box-frame').get_attribute('src'),errors)
    raise
   assert await f.locator('#ref-image').evaluate('(i)=>i.complete && i.naturalWidth>0')
   await f.locator('#build').click();await f.locator('#lock').click()
   assert await f.locator('[data-rotate="1"]').is_disabled()
   await f.locator('#paint').click()
   await f.locator('#color').fill('#ab6543')
   face=f.locator('polygon[data-face]').first
   fid=await face.get_attribute('data-face')
   await face.click()
   assert await face.get_attribute('fill')=='#ab6543'
   await f.locator('#ink').click()
   await face.scroll_into_view_if_needed()
   coords=await face.evaluate("""el=>{const p=el.points,mat=el.getScreenCTM(),at=(u,v)=>{const q=new DOMPoint(p[0].x+u*(p[1].x-p[0].x)+v*(p[3].x-p[0].x),p[0].y+u*(p[1].y-p[0].y)+v*(p[3].y-p[0].y)).matrixTransform(mat);return [q.x,q.y]};return [at(.25,.25),at(.65,.65)]}""")
   frame_box=await pg.locator('#box-frame').bounding_box()
   pts=[(x+frame_box['x'],y+frame_box['y']) for x,y in coords]
   await pg.mouse.move(*pts[0]);await pg.mouse.down();await pg.mouse.move(*pts[1],steps=8);await pg.mouse.up()
   assert await f.locator('polyline').count()>0
   locked_points=await face.get_attribute('points')
   await f.locator('#undo').click()
   assert await f.locator('polyline').count()==0
   assert await face.get_attribute('points')==locked_points
   await f.locator('#undo').click()
   assert await face.get_attribute('fill')=='#ded9cd'
   await f.locator('#redo').click()
   assert await face.get_attribute('fill')=='#ab6543'
   await f.locator('#redo').click()
   assert await f.locator('polyline').count()>0
   assert await face.get_attribute('points')==locked_points
   await f.locator('#lock').click()
   before=await face.get_attribute('points');await f.locator('[data-rotate="1"]').click()
   assert await face.get_attribute('points')!=before
   async with pg.expect_download() as event: await f.locator('#export').click()
   download=await event.value;raw=Path(await download.path()).read_bytes();model=json.loads(raw)
   assert model['box']['faces'][fid]['color']=='#ab6543' and model['box']['faces'][fid]['ink']
   assert len(model['source']['digest'])==64 and 'raw' not in model['source']
   await f.locator('#file').set_input_files({'name':'model.json','mimeType':'application/json','buffer':raw})
   await f.get_by_text('3D model reopened. Original drawing unchanged.',exact=True).wait_for()
   await f.locator('#stage').scroll_into_view_if_needed()
   await pg.screenshot(path=f'/tmp/studio-box-{width}.png')
   await pg.locator('#box-close').click()
   assert await pg.evaluate('JSON.stringify(__studio.studio.snapshot().project)')==snapshot
   assert await pg.evaluate("localStorage.getItem('psst-project-v2')")==original
   assert not errors,errors
   await c.close();print('3D handoff, paint, UV ink, orbit, file reopen and unchanged drawing PASS',width)
  await b.close()
asyncio.run(main())
