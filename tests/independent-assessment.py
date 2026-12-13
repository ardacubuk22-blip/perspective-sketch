import asyncio, json
from playwright.async_api import async_playwright, expect
BASE='http://127.0.0.1:8765/learning/assessment-preview.html'
async def verify(browser,name):
 for mode in ['kid','adult']:
  c=await browser.new_context(viewport={'width':393,'height':851},service_workers='block')
  seed=json.dumps({'mode':mode})
  await c.add_init_script("if(!localStorage.getItem('ps-proto-v1'))localStorage.setItem('ps-proto-v1',"+json.dumps(seed)+");")
  p=await c.new_page()
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  await p.goto(BASE)
  if mode=='kid':
   await expect(p.locator('#gate')).to_be_visible()
   await expect(p.locator('#start')).to_be_hidden()
  else:
   await expect(p.locator('#start')).to_be_visible()
   await p.locator('#start').click()
   await expect(p.locator('#board')).to_be_visible()
   await expect(p.locator('#mentor')).to_be_hidden()
   assert not await p.locator('#dna-panel').evaluate('(el)=>el.open')
   await expect(p.locator('#dna-skills li')).to_have_count(6)
   await expect(p.locator('#dna-skills li').first).to_contain_text('Not measured yet')
   await p.screenshot(path=f'/tmp/assessment-{name}-before.png',full_page=True)
   async def draw(starts,vp):
    for a in starts:
     coords=await p.locator('#board').evaluate("(svg,points)=>points.map(([x,y])=>{const p=svg.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(svg.getScreenCTM());return [q.x,q.y]})",[a,vp])
     await p.mouse.move(*coords[0]);await p.mouse.down();await p.mouse.move(*coords[1],steps=20);await p.mouse.up()
   await draw([[25,25],[25,225],[395,225]],[210,95])
   await p.locator('#evaluate').click()
   await expect(p.locator('#feedback')).to_contain_text('100%')
   await expect(p.locator('#feedback')).to_contain_text('other layout')
   await expect(p.locator('#mentor-toggle')).to_be_visible()
   await expect(p.locator('#mentor-advice')).to_be_hidden()
   await p.locator('#mentor-toggle').click()
   await expect(p.locator('#mentor-message')).to_contain_text('another layout')
   await p.locator('#mentor-toggle').click()
   await expect(p.locator('#mentor-advice')).to_be_hidden()
   await expect(p.locator('#dna-skills li').first).to_contain_text('1 of 2 layouts checked')
   await p.locator('#other').click()
   await expect(p.locator('#mentor')).to_be_hidden()
   await draw([[30,30],[390,35],[390,230]],[145,140])
   await p.locator('#evaluate').click()
   await expect(p.locator('#feedback')).to_contain_text('own Studio drawing')
   await p.locator('#mentor-toggle').click()
   await expect(p.locator('#mentor-message')).to_contain_text('hallway or a room')
   await p.screenshot(path=f'/tmp/assessment-{name}-mentor.png',full_page=True)
   await p.locator('#mentor-toggle').click()
   await expect(p.locator('#dna-skills li').first).to_contain_text('2 of 2 layouts checked')
   await expect(p.get_by_text('Not measured yet',exact=True)).to_have_count(5)
   await p.locator('#dna-title').click()
   await expect(p.locator('#dna-skills li').first).to_be_visible()
   await p.screenshot(path=f'/tmp/assessment-{name}-after.png',full_page=True)
   for w,h in [(320,568),(768,1024),(1280,800)]:
    await p.set_viewport_size({'width':w,'height':h})
    assert await p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert await p.locator('#evaluate').evaluate('(el)=>el.getBoundingClientRect().height>=44')
    await p.screenshot(path=f'/tmp/assessment-{name}-{w}.png',full_page=True)
   await p.set_viewport_size({'width':393,'height':851})
   await p.locator('#forget').click()
   await expect(p.locator('#start')).to_be_visible()
   assert await p.evaluate("localStorage.getItem('ps-proto-v1')")==seed
   assert await p.evaluate("localStorage.length")==1
   await p.locator('#start').click()
   await expect(p.locator('#dna-skills li').first).to_contain_text('Not measured yet')
   await p.reload()
   await expect(p.locator('#start')).to_be_visible()
  assert not errors,errors
  await c.close()
async def main():
 async with async_playwright() as pw:
  for name in ['chromium','webkit']:
   b=await (pw.chromium.launch() if name=='chromium' else pw.webkit.launch())
   try:await verify(b,name)
   finally:await b.close()
   print(name+' independent exercise PASS',flush=True)
asyncio.run(main())
