import asyncio
from playwright.async_api import async_playwright, expect

async def check(b,engine):
 pg=await b.new_page(viewport={'width':393,'height':851})
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 await pg.goto('http://127.0.0.1:8765/studio/?test')
 await pg.wait_for_function("Boolean(window.__studio)")
 async def tool(name):
  btn=pg.locator(f'[data-tool="{name}"]');await btn.evaluate('b=>b.click()');await expect(btn).to_have_attribute('aria-pressed','true')
 async def draw(*pts,wandering=False):
  positions=await pg.evaluate('pts=>pts.map(([x,y])=>window.__studio.toClient(x,y))',pts)
  x,y=positions[0];await pg.mouse.move(x,y);await pg.mouse.down()
  if wandering:
   a,z=positions
   for i in range(1,12):
    t=i/12;await pg.mouse.move(a[0]+(z[0]-a[0])*t,a[1]+(z[1]-a[1])*t+(15 if i%2 else -15))
  for x,y in positions[1:]:await pg.mouse.move(x,y,steps=3)
  await pg.mouse.up()
 async def strokes():
  return await pg.evaluate("window.__studio.studio.snapshot().project.layers.flatMap(l=>l.strokes)")
 await pg.locator('[data-sheet=persp]').click()
 await pg.locator('[data-mode="2"]').click()
 await pg.locator('#sheet-persp [data-toggle=guide]').click()
 await pg.get_by_role('button',name='Close perspective').click()
 house=[((0,120),(190,170)),((190,170),(360,107)),((0,120),(0,385)),((190,170),(190,440)),((360,107),(360,376)),((0,385),(190,440)),((190,440),(360,376)),((0,120),(176,47)),((176,47),(360,107)),((45,221),(116,240)),((45,221),(45,293)),((116,240),(116,312)),((45,293),(116,312)),((235,265),(301,244)),((235,265),(235,350)),((301,244),(301,329)),((235,350),(301,329))]
 for key,x in [('line',124),('sketch',704)]:
  await tool(key)
  for index,(a,z) in enumerate(house):
   await draw((x+a[0],360+a[1]),(x+z[0],360+z[1]),wandering=(key=='sketch' and index==0))
 old=await strokes();assert len(old)==34, len(old)
 assert all(s['tool']=='line' for s in old[:17])
 assert all(s['tool']=='pencil' for s in old[17:])
 for s in old[17:]:
  pts=s['points'];a,z=pts[0],pts[-1]
  assert max(abs((z['x']-a['x'])*(p['y']-a['y'])-(z['y']-a['y'])*(p['x']-a['x'])) for p in pts)<1e-7
  assert a['pressure']<pts[len(pts)//2]['pressure'] and z['pressure']<pts[len(pts)//2]['pressure']
 await pg.screenshot(path=f'/tmp/world-sketch-ruler-{engine}.png')
 # Tight, unmodified renderer crop at full document resolution for fair comparison.
 export=await pg.evaluate("() => {const doc=window.__studio.render(1), c=document.createElement('canvas'); c.width=1080;c.height=469;c.getContext('2d').drawImage(doc,85,382,1080,469,0,0,1080,469);return c.toDataURL().split(',')[1]}")
 import base64
 with open(f'/tmp/world-sketch-ruler-detail-{engine}.png','wb') as f:f.write(base64.b64decode(export))
 await pg.locator('#undo').click();assert len(await strokes())==33
 await pg.locator('#redo').click();assert await strokes()==old
 await pg.wait_for_function("JSON.parse(localStorage.getItem('psst-project-v2')||'{}').layers?.[0]?.strokes.length===34")
 await pg.reload();await pg.wait_for_function("Boolean(window.__studio)")
 assert await strokes()==old
 await tool('sketch')
 await pg.locator('[data-sheet=persp]').click()
 await pg.locator('[data-mode="1"]').click()
 await pg.get_by_role('button',name='Close perspective').click()
 # Assist corrects a near-horizontal stroke. Turning it off preserves the artist's direction.
 await pg.locator('.bar.bottom [data-toggle=assist]').evaluate('b=>b.click()')
 await draw((150,1190),(750,1220))
 near=(await strokes())[-1]['points'];assert abs(near[0]['y']-near[-1]['y'])<.01
 await pg.locator('.bar.bottom [data-toggle=assist]').evaluate('b=>b.click()')
 await draw((150,1190),(750,1220))
 free=(await strokes())[-1]['points'];assert abs(free[0]['y']-free[-1]['y'])>20
 await pg.locator('.bottom [data-sheet=tools]').click();box=await pg.locator('.tile[data-go=sketch]').bounding_box();await pg.locator('#sheet-tools [data-close]').click();assert box['height']>=44 and box['width']>=44
 assert await pg.locator('.bar.bottom').evaluate('b=>b.scrollWidth<=b.clientWidth+48')
 await pg.set_viewport_size({'width':320,'height':780})
 await pg.locator('[data-tool=pencil]').evaluate('b=>b.click()')
 await pg.locator('.bar.bottom [data-toggle=assist]').evaluate('b=>b.click()')
 assert not errors,errors
 await pg.close()

async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   try:await check(b,engine)
   finally:await b.close()
   print('Sketch Ruler browser PASS',engine)
asyncio.run(main())
