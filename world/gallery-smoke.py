"""Serve the repository root on port 8765. No sign-in or submission."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox'])
 for width in (360,1280):
  p=b.new_page(viewport={'width':width,'height':740},reduced_motion='reduce')
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(4000)
  url='http://127.0.0.1:8765/world/?view=city'
  p.goto(url)
  assert p.locator('[data-plot]').count()==18
  p.click('#city-gallery')
  assert p.is_visible('#district-gallery .empty')
  p.keyboard.press('Escape')
  p.evaluate("""()=>{for(let k of ['road','volume'])localStorage.setItem('ps.preview.op.'+k,JSON.stringify({done:true,art:[[[45,280],[250,100],[471,280]]]}))}""")
  p.click('[data-gallery-door]')
  p.click('#district-gallery nav button:first-child')
  assert p.inner_text('figcaption')=='The Road'
  p.click('.dg-local')
  assert 'The Road' in p.inner_text('#art-wall [aria-live]')
  p.click('#panel .close')
  assert p.inner_text('figcaption')=='The Road'
  p.click('.dg-head button')
  p.click('#city-zoom-in')
  box=p.locator('.city-map').get_attribute('viewBox')
  p.focus('[data-gallery-door]');p.keyboard.press('Enter')
  p.click('.dg-community')
  p.click('header a:first-child')
  p.wait_for_selector('dialog[open]')
  assert p.locator('.city-map').get_attribute('viewBox')==box
  p.evaluate("""async()=>{
   const c=await import('/car-mission/engine.mjs'), w=await import('/world/engine.mjs');
   const car={...c.fresh(),step:4,done:true,strokes:c.targets.flat().map(t=>t.map(q=>c.project(q).slice(0,2)))};
   const art=w.TARGETS.house.slice(0,3).map(points=>({points,color:w.PALETTE[0],width:5}));
   localStorage.setItem(w.KEY,JSON.stringify({...w.fresh(),...w.TARGETS,car,art,studioDone:true,exhibit:'My atelier'}))
  }""")
  p.goto('http://127.0.0.1:8765/world/')
  p.click('#city-night')
  p.click('[data-asset="gallery"]')
  assert p.inner_text('figcaption')=='My atelier'
  p.click('.dg-community')
  p.click('header a:first-child')
  assert p.inner_text('figcaption')=='My atelier'
  p.click('.dg-head button')
  assert p.is_visible('#world-gallery')
  p.evaluate("sessionStorage.setItem('ps.horizon.kids','1')")
  p.goto(url+'#gallery')
  p.reload()
  if not p.is_visible('dialog[open]'):p.click('#city-gallery')
  assert p.is_visible('#district-gallery .empty') and not p.locator('.dg-community').count()
  assert not errors,errors
  print(width,'PASS')
  p.close()
 b.close()
