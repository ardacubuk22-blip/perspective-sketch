from playwright.sync_api import sync_playwright
import os
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
# Serve the project root on localhost:8765. All test data stays in temporary contexts.
for width in (360,1280,420):
 p=b.new_page(viewport={'width':width,'height':740},has_touch=True)
 p.set_default_timeout(9000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 if width==420:
  p.add_init_script("""const orig=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.includes('webgl')?null:orig.call(this,kind,...args)}""")
 p.goto('http://localhost:8765/world/?view=city')
 if width==360:
  p.click('#city-gallery')
  p.click('#walk-inside')
  p.wait_for_selector('.walk-view canvas')
  assert 'lesson' in p.inner_text('.walk-title')
  p.keyboard.press('Escape')
  p.click('#district-gallery .dg-head button')
 p.evaluate("""()=>{for(let k of ['road','volume','windows-doors','first-house','horizon'])localStorage.setItem('ps.preview.op.'+k,JSON.stringify({done:true,art:[[[45,280],[250,100],[471,280],[45,280]],[[45,280],[90,365],[428,364],[471,280]],[[90,365],[250,100],[428,364]]]}))}""")
 p.click('#city-gallery')
 p.click('#walk-inside')
 if width==420:
  p.wait_for_selector('.walk-status:not(:empty)')
  p.click('#district-gallery figure canvas')
  p.click('.detail-back')
 else:
  view=p.locator('.walk-view canvas')
  before=view.screenshot()
  p.touchscreen.tap(width/2,370)
  p.click('.magnify')
  assert p.inner_text('.magnify')=='Fit drawing'
  p.click('.detail-back')
  assert before==view.screenshot()
  p.keyboard.down('ArrowUp')
  p.wait_for_timeout(450)
  p.keyboard.up('ArrowUp')
  assert before!=view.screenshot()
  p.click('[data-jump="1"]')
  p.touchscreen.tap(width/2,370)
  p.wait_for_selector('.detail-back')
  p.keyboard.press('Escape')
  p.click('.walk-close')
 assert p.is_visible('#walk-inside') and not errors,errors
 print(width,'PASS')
 p.close()
b.close()
pw.stop()
