import asyncio, base64
from playwright.async_api import async_playwright, expect
async def check(b,engine):
 pg=await b.new_page(viewport={'width':393,'height':851})
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 await pg.goto('http://127.0.0.1:8765/studio/?test')
 await pg.wait_for_function('Boolean(window.__studio)')
 async def click_doc(x,y):
  pos=await pg.evaluate('([x,y])=>window.__studio.toClient(x,y)',[x,y])
  await pg.mouse.click(*pos)
 async def line(a,b):
  p,q=await pg.evaluate('pts=>pts.map(([x,y])=>window.__studio.toClient(x,y))',[a,b])
  await pg.mouse.move(*p);await pg.mouse.down();await pg.mouse.move(*q,steps=4);await pg.mouse.up()
 async def tool(key):await pg.locator(f'[data-tool="{key}"]').evaluate('b=>b.click()')
 async def color(h):
  await pg.locator('[data-sheet=color]').click()
  await pg.locator('#hex').fill(h);await pg.locator('#hex').press('Tab')
  await pg.get_by_role('button',name='Close colour').click()
 async def count():return await pg.evaluate("window.__studio.studio.snapshot().project.layers.flatMap(l=>l.strokes).length")
 async def take(name):
  data=await pg.evaluate("()=>{const doc=window.__studio.render(1),c=document.createElement('canvas');c.width=920;c.height=870;c.getContext('2d').drawImage(doc,150,210,920,870,0,0,920,870);return c.toDataURL().split(',')[1]}")
  with open(f'/tmp/world-area-{name}-{engine}.png','wb') as f:f.write(base64.b64decode(data))
 await pg.locator('[data-sheet=persp]').click()
 await pg.locator('[data-mode="2"]').click()
 await pg.locator('#sheet-persp [data-toggle=guide]').click()
 await pg.get_by_role('button',name='Close perspective').click()
 # Use the same two-point Corner House structure as the published drawing proof.
 a=(272,420);c=(600,507);d=(928,418);ridge=(797,294);back=(501,322); u=(272,695);v=(600,825);w=(928,701)
 await pg.locator('[data-sheet=layers]').click();await pg.locator('#layer-add').click()
 await pg.get_by_role('button',name='Close layers').click()
 await tool('line')
 for p,q in [(a,c),(c,d),(d,w),(w,v),(v,u),(u,a),(c,v),(a,back),(back,ridge),(ridge,d),(ridge,c),((234,721),(600,880)),((600,880),(957,734))]:await line(p,q)
 for x,y in [(330,520),(445,554),(691,551),(817,518)]:
  k=17 if x<600 else -17
  for p,q in [((x,y),(x+61,y+k)),((x+61,y+k),(x+61,y+k+76)),((x+61,y+k+76),(x,y+76)),((x,y+76),(x,y))]:await line(p,q)
 for p,q in [((645,810),(645,650)),((645,650),(711,625)),((711,625),(711,785))]:await line(p,q)
 assert await count()==32
 await take('before')
 await pg.locator('[data-sheet=layers]').click()
 await pg.locator('#layer-list .name').filter(has_text='Drawing').click()
 await pg.get_by_role('button',name='Close layers').click()
 async def fill(pts,h):
  await color(h);await tool('area')
  for x,y in pts:await click_doc(x,y)
  await expect(pg.locator('#area-apply')).to_be_enabled()
  await pg.locator('#area-apply').click()
 # Ground shadow, then shaded building faces, then roof planes and material details.
 await fill([(600,825),(928,701),(1045,792),(765,923),(600,880)],'#B6BFC0')
 await fill([a,c,v,u],'#E8CEA4')
 await fill([c,d,w,v],'#A6B8B9')
 await fill([a,back,ridge,c],'#D9AD82')
 await fill([c,ridge,d],'#A88677')
 for x,y in [(330,520),(445,554),(691,551),(817,518)]:
  k=17 if x<600 else -17
  await fill([(x,y),(x+61,y+k),(x+61,y+k+76),(x,y+76)],'#476671')
 await fill([(645,810),(645,650),(711,625),(711,785)],'#966E55')
 assert await count()==42
 await take('after')
 await pg.screenshot(path=f'/tmp/world-area-editor-{engine}.png')
 # Cancel, invalid polygon and last-point correction leave existing artwork unchanged.
 await tool('area')
 for x,y in [(304,970),(570,1060),(570,970),(304,1060)]:await click_doc(x,y)
 await expect(pg.locator('#area-apply')).to_be_disabled()
 await pg.locator('#area-back').click()
 await expect(pg.locator('#area-apply')).to_be_enabled()
 await pg.locator('#area-cancel').click();assert await count()==42
 await pg.locator('#undo').click();assert await count()==41
 await pg.locator('#redo').click();assert await count()==42
 await pg.wait_for_function("JSON.parse(localStorage.getItem('psst-project-v2-area-v1')||'{}').layers?.[0]?.strokes.length===10")
 # A tab still running the old app writes the original key. This must not overwrite fills.
 await pg.evaluate("localStorage.setItem('psst-project-v2',JSON.stringify({version:2,layers:[]}))")
 await pg.reload();await pg.wait_for_function('Boolean(window.__studio)')
 assert await count()==42
 await pg.set_viewport_size({'width':320,'height':780})
 await tool('area');await expect(pg.locator('#area-controls')).to_be_visible()
 assert not errors,errors
 await pg.close()
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   try:await check(b,engine)
   finally:await b.close()
   print('Fill Area live pointer, color, undo and restore PASS',engine)
asyncio.run(main())
