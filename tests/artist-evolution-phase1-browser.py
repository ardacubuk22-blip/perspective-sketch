from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 for width,height in [(360,780),(768,1024),(1280,800)]:
  c=b.new_context(viewport={'width':width,'height':height},service_workers='block',reduced_motion='reduce')
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:8765/') else r.abort())
  page=c.new_page();err=[];page.on('pageerror',lambda e:err.append(str(e)))
  page.goto('http://127.0.0.1:8765/',wait_until='domcontentloaded')
  page.evaluate("""()=>{ S.mode='adult'; S.sfx=false; S.done={};S.academy={};S.foundation={};S.spatialGames={};S.pw={};S.gems=3;S.artistOwned=[];view={name:'games'};render(true) }""")
  page.locator('.v54-profile').wait_for()
  assert '0 artist XP' in page.locator('.v54-profile').get_attribute('aria-label')
  page.locator('.v54-profile').click()
  page.locator('.ae-progress').wait_for()
  assert '100 artist XP to Level 2' in page.locator('.ae-progress').inner_text()
  assert '1 available' in page.locator('.ae-progress').inner_text()
  page.locator('[data-act=artistavset][data-k=skin][data-i="2"]').click()
  assert page.evaluate('artAvatarState().skin')==2
  page.evaluate("""()=>{view={name:'lesson',i:0,lib:false,s:LESSONS[0].steps.length-1};render(true)}""")
  page.locator('[data-act=next]').click()
  page.locator('.ae-completion').wait_for()
  assert '20 artist XP total' in page.locator('.ae-completion').inner_text()
  page.locator('.ae-completion [data-act=artistavatar]').click()
  assert '20 artist XP' in page.locator('.v54-profile').get_attribute('aria-label')
  page.locator('.v54-reward').wait_for()
  page.evaluate("""()=>{localStorage.setItem('ps-play-l1',JSON.stringify({stars:1,at:123}));render(true)}""")
  assert '20 artist XP' in page.locator('.v54-profile').get_attribute('aria-label')
  page.evaluate("""()=>{S.done.box1=true;save();render(true)}""")
  assert '40 artist XP' in page.locator('.v54-profile').get_attribute('aria-label')
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'horizontal overflow'
  page.screenshot(path=f'/tmp/ae-{width}.png',full_page=True)
  page.reload(wait_until='domcontentloaded')
  page.evaluate("""()=>{view={name:'artistavatar'};render(true)}""")
  assert '40 artist XP' in page.locator('.v54-profile').get_attribute('aria-label')
  assert page.evaluate('artAvatarState().skin')==2
  assert not err, err
  print(width,height,'PASS')
  c.close()
 b.close()
