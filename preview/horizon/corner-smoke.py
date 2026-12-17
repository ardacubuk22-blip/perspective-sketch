import os
from playwright.sync_api import sync_playwright
pw=sync_playwright().start()
browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
p=browser.new_page(viewport={'width':360,'height':720},reduced_motion='reduce')
p.set_default_timeout(6000)
errors=[]
p.on('pageerror',lambda e:(errors.append(str(e)),print(e)))
root='http://127.0.0.1:8765/'
home=root+'preview/horizon/?from=home'
p.goto(home+'#learn')
p.evaluate("""()=>{for(let k of ['horizon','road','volume','windows-doors','first-house'])localStorage.setItem('ps.preview.op.'+k,JSON.stringify({done:true}));for(let item of streetStudy.spaces(false))localStorage.setItem('ps.preview.op.'+item.key,JSON.stringify({completed:true}))}""")
p.goto(root)
assert '3.1' in p.inner_text('#street-home article a')
p.click('#street-home article a')
for i in range(16):
 a,b=p.evaluate("""()=>{let r=pad.getBoundingClientRect(),s=target(n);return [s.a,s.b].map(([x,y])=>[r.x+(x+12)*r.width/424,r.y+(y+9)*r.height/318])}""")
 p.mouse.move(*a);p.mouse.down();p.mouse.move(*b,steps=4);p.mouse.up()
 if i==2:p.reload()
 assert p.evaluate('n')==i+1
p.click('#advance')
p.click('#gallery')
assert 'guided drawing' in p.inner_text('#art-wall')
p.goto(home+'#library')
p.reload()
for name in ['box','atelier']:
 p.click('#shelf a[href*="lesson='+name+'"]')
 p.wait_for_selector('#model')
 p.pdf(path='/tmp/'+name+'.pdf',prefer_css_page_size=True)
 p.goto(home+'#library')
p.goto(home+'#city')
p.reload()
p.click('#cityReport a[href*="level-2/"]')
p.click('#assist')
p.click('.top a')
assert 'Resume · 3.2' in p.inner_text('#cityReport')
p.click('#cityReport a[href*="level-2/"]')
assert p.inner_text('#pnum')=='2'
for i in range(13):p.click('#assist')
p.click('#build-cafe')
p.click('#result a.btn')
p.click('#go')
for i in range(24):
 if p.evaluate("!document.querySelector('#result').inert"):break
 if p.is_visible('#cont'):p.click('#cont')
 else:
  for j in range(3):p.mouse.click(10,200)
  p.click('#assist')
p.click('#result .row a')
assert '/level-8/' in p.url
p.click('#go')
for i in range(24):
 if p.evaluate("!document.querySelector('#result').inert"):break
 if p.is_visible('#cont'):p.click('#cont')
 else:
  for j in range(3):p.mouse.click(10,200)
  p.click('#assist')
p.click('#result .row a')
assert '4 / 4' in p.inner_text('#cityReport')
p.goto(root+'preview/horizon/spaces.html?lesson=house')
p.wait_for_url(home+'#learn')
assert not p.locator('a[href*="lesson=house"]').count()
p.evaluate("localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'adult',pro:true}))")
p.reload()
p.click('#shelf a[href*="lesson=house"]')
for name in ['house','cafe']:
 assert p.url.endswith('lesson='+name)
 p.click('#printLink')
 p.wait_for_selector('#model')
 p.pdf(path='/tmp/'+name+'.pdf',prefer_css_page_size=True)
 p.click('#back')
 for i in range(15):
  if p.is_visible('#next'):break
  if p.is_visible('#advance'):p.click('#advance')
  else:
   a,b=p.evaluate('''()=>{let r=pad.getBoundingClientRect(),s=target(n);return [s.a,s.b].map(([x,y])=>[r.x+(x+12)*r.width/424,r.y+(y+9)*r.height/318])}''')
   p.mouse.move(*a);p.mouse.down();p.mouse.move(*b,steps=4);p.mouse.up()
 p.click('#next')
 if name=='house':
  assert '/level-8/' in p.url
  p.goto(home+'#city')
  p.click('#cityReport a[href*="lesson=cafe"]')
assert '6 / 6' in p.inner_text('#cityReport')
p.evaluate("sessionStorage.setItem('ps.horizon.kids','1')")
p.goto(home+'#gallery')
p.reload()
assert 'guided drawing' not in p.inner_text('#art-wall')
assert not errors,errors
browser.close()
print('PASS')
