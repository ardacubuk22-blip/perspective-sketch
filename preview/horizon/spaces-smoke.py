import os
from playwright.sync_api import sync_playwright
pw=sync_playwright().start()
browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
p=browser.new_page(viewport={'width':360,'height':720},reduced_motion='reduce')
p.set_default_timeout(10000)
errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
home='http://127.0.0.1:8765/preview/horizon/?from=home'
p.goto(home+'#learn')
p.evaluate("""()=>{for(let k of ['horizon','road','volume','windows-doors','first-house'])localStorage.setItem('ps.preview.op.'+k,JSON.stringify({done:true}))}""")
p.reload()
p.click('#shelf a[href*="level-4"]')
p.click('#go')
p.mouse.click(180,360)
assert p.inner_text('#pnum')=='2'
p.click('#cont')
p.click('.top a')
assert 'Resume' in p.inner_text('#cityReport')
p.goto("http://127.0.0.1:8765/")
assert "Resume · 2.1" in p.inner_text("#street-home article a")
p.goto("http://127.0.0.1:8765/preview/horizon/?from=home#city")
p.click('#cityReport a[href*="level-4"]')
assert 'Resume' in p.inner_text('#go')
for n in [4,5,'street',11,'bedroom','bookshelf',13]:
 print(n,p.url,errors)
 if isinstance(n,str):
  assert p.url.endswith('lesson='+n)
  p.click('#printLink')
  p.wait_for_selector('#model')
  p.pdf(path='/tmp/'+n+'.pdf',prefer_css_page_size=True)
  p.click('#back')
  for i in range(16):
   if p.is_visible('#next'):break
   if p.is_visible('#advance'):p.click('#advance')
   else:
    a,b=p.evaluate("""()=>{let r=pad.getBoundingClientRect(),s=target(n);return [s.a,s.b].map(([x,y])=>[r.x+(x+12)*r.width/424,r.y+(y+9)*r.height/318])}""")
    p.mouse.move(*a);p.mouse.down();p.mouse.move(*b,steps=4);p.mouse.up()
   if i==0:
    p.reload()
    assert p.evaluate('n')==1
  p.click('#next')
  continue
 p.click('#go')
 for i in range(14):
  if p.evaluate("!document.querySelector('#result').inert"):break
  if p.is_visible('#cont'):p.click('#cont')
  else:
   for j in range(3):p.mouse.click(10,200)
   p.click('#assist')
 print(n,p.inner_text('#summary'),flush=True)
 p.click('#result .row a')
p.wait_for_selector('#cityReport')
assert '7 / 7' in p.inner_text('#cityReport')
p.evaluate("sessionStorage.setItem('ps.horizon.kids','1')")
p.goto(home+'#learn')
p.reload()
assert not p.locator('#shelf a[href*="level-4"]').count()
p.goto('http://127.0.0.1:8765/play/level-5/?from=street')
assert not p.locator('#result a[href*="studio"]').count()
p.goto('http://127.0.0.1:8765/play/level-4/')
assert 'Level 3' in p.inner_text('.top')
assert not errors,errors;print('PASS')
browser.close()
