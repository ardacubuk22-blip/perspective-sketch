# Delara art-direction checks: real Chromium/WebKit at 320/393/768/1280.
# Verifies the mentor stays optional, never covers or alters the drawing, and the hint is display-only.
import asyncio, json, os, sys
from playwright.async_api import async_playwright, expect
BASE='http://127.0.0.1:8765/learning/assessment-preview.html'
OUT=os.environ.get('SHOT_DIR','/tmp')
WIDTHS=[(320,640),(393,851),(768,1024),(1280,800)]
SEED=json.dumps({'mode':'adult'})
async def verify(b,name):
 for w,h in WIDTHS:
  c=await b.new_context(viewport={'width':w,'height':h},service_workers='block')
  await c.add_init_script("if(!localStorage.getItem('ps-proto-v1'))localStorage.setItem('ps-proto-v1',"+json.dumps(SEED)+");")
  p=await c.new_page(); errs=[]; p.on('pageerror',lambda e:errs.append(str(e)))
  await p.goto(BASE); await p.locator('#start').click()
  await expect(p.locator('#mentor')).to_be_hidden()
  await p.screenshot(path=f'{OUT}/delara-{name}-{w}-1-start.png')
  async def draw(starts,vp,part=1.0):
   for a in starts:
    e=[a[0]+(vp[0]-a[0])*part,a[1]+(vp[1]-a[1])*part]
    co=await p.locator('#board').evaluate("(s,pts)=>pts.map(([x,y])=>{const p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(s.getScreenCTM());return [q.x,q.y]})",[a,e])
    await p.mouse.move(*co[0]);await p.mouse.down();await p.mouse.move(*co[1],steps=12);await p.mouse.up()
  await draw([[25,25],[25,225]],[210,95]); await draw([[395,225]],[210,95],.45)
  await p.locator('#evaluate').click()
  await expect(p.locator('#feedback')).to_contain_text('50%')
  await expect(p.locator('#feedback')).to_contain_text('same layout')
  # Delara is silent until asked: toggle visible, note closed, no hint drawn.
  await expect(p.locator('#mentor-toggle')).to_be_visible()
  await expect(p.locator('#mentor-advice')).to_be_hidden()
  assert await p.locator('#mentor-hint *').count()==0
  assert await p.locator('#mentor-toggle .delara-face').count()==1
  await p.screenshot(path=f'{OUT}/delara-{name}-{w}-2-checked.png')
  ink_before=await p.locator('#ink').inner_html()
  await p.locator('#mentor-toggle').click()
  await expect(p.locator('#mentor-message')).to_contain_text('one line at a time')
  await expect(p.locator('#mentor-toggle')).to_have_attribute('aria-expanded','true')
  await p.wait_for_timeout(400)
  await p.screenshot(path=f'{OUT}/delara-{name}-{w}-3-note.png')
  await p.locator('#mentor-show').click()
  await expect(p.locator('#mentor-show')).to_have_attribute('aria-pressed','true')
  assert await p.locator('#mentor-hint line').count()==2
  assert await p.locator('#ink').inner_html()==ink_before, 'hint must not touch learner ink'
  await p.wait_for_timeout(900)
  vis=await p.evaluate("()=>{const b=document.getElementById('board').getBoundingClientRect(),h=document.querySelector('#mentor-hint line').getBoundingClientRect();return h.top>=0&&h.bottom<=innerHeight&&b.width>0}")
  assert vis,'hint should be on screen after Show on my drawing'
  await p.screenshot(path=f'{OUT}/delara-{name}-{w}-4-hint.png')
  # Layout: no horizontal scroll, every visible control >=44px, canvas is the widest element in the exercise.
  m=await p.evaluate("""()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,
   small:[...document.querySelectorAll('#exercise button,#exercise a,#exercise summary,header a')].filter(e=>e.offsetParent).map(e=>[e.id||e.textContent.trim(),e.getBoundingClientRect().height]).filter(x=>x[1]<44),
   board:document.getElementById('board').getBoundingClientRect().width,
   panel:document.querySelector('.panel').getBoundingClientRect().width})""")
  assert m['sw']<=m['iw'],m; assert not m['small'],m; assert m['board']>=m['panel']*(1 if w<1024 else 2),m
  # Starting a new stroke dismisses the note and the hint at once, so Delara never sits on the drawing.
  await draw([[25,25]],[210,95],.3)
  await expect(p.locator('#mentor')).to_be_hidden()
  assert await p.locator('#mentor-hint *').count()==0
  # Mentor never writes storage.
  assert await p.evaluate("localStorage.length")==1
  assert await p.evaluate("localStorage.getItem('ps-proto-v1')")==SEED
  # Reduced motion: hint appears without animation.
  await p.emulate_media(reduced_motion='reduce')
  await p.locator('#evaluate').click(); await p.locator('#mentor-toggle').click()
  if await p.locator('#mentor-show').is_visible():
   await p.locator('#mentor-show').click()
   anim=await p.locator('#mentor-hint .hint-wash').evaluate("e=>getComputedStyle(e).animationName")
   assert anim=='none',anim
  # Seeing the hint cannot become independent evidence by drawing over it or switching layouts.
  if w==393:
   await p.locator('#evaluate').click()
   await expect(p.locator('#feedback')).to_contain_text('Guided practice')
   await expect(p.locator('#dna-summary')).to_have_text('Not measured yet')
   await p.locator('#other').click(); await p.locator('#other').click()
   await p.locator('#board').scroll_into_view_if_needed()
   await draw([[25,25],[25,225],[395,225]],[210,95])
   await p.locator('#evaluate').click()
   await expect(p.locator('#feedback')).to_contain_text('100%')
   await expect(p.locator('#feedback')).to_contain_text('Guided practice')
   await expect(p.locator('#dna-summary')).to_have_text('Not measured yet')
  # Kids mode never sees the exercise or Delara.
  await p.evaluate("localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'kid'}))"); await p.reload()
  await expect(p.locator('#gate')).to_be_visible(); await expect(p.locator('#mentor')).to_be_hidden()
  assert not errs,errs
  await c.close()
async def main():
 names=sys.argv[1:] or ['chromium','webkit']
 async with async_playwright() as pw:
  for n in names:
   b=await getattr(pw,n).launch()
   try: await verify(b,n)
   finally: await b.close()
   print(n+' Delara art direction PASS',flush=True)
asyncio.run(main())
