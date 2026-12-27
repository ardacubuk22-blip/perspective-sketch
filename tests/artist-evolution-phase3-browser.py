from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 for width,height in [(360,780),(768,1024),(1280,800)]:
  c=b.new_context(viewport={'width':width,'height':height},service_workers='block',reduced_motion='reduce')
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:8765/') else r.abort())
  page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:8765/',wait_until='domcontentloaded')
  page.evaluate("""()=>{S.mode='adult';S.sfx=false;S.done={};S.academy={};S.spatialGames={};S.foundation={};S.pw={};S.gems=10;S.days=[];S.dilara={days:[]};S.artistWeeklyClaims=[];S.quest=null;S.pro=false;S.trialEnd=0;save();view={name:'artistavatar'};render(true)}""")
  page.locator('.ae-missions').wait_for()
  assert page.locator('.ae-missions .quest').count()==1
  assert page.locator('[data-act=aeweekclaim]').is_disabled()
  assert page.locator('.ae-creative').inner_text().find('0/30')>=0
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  page.locator('[data-act=aementor]').click()
  assert page.locator('[data-act=dlstart]').first.is_visible()
  page.evaluate("""()=>{const mon=weekKey(today()),days=[0,1,2].map(n=>dayShift(mon,-7+n));S.dilara={days};save();view={name:'artistavatar'};render(true)}""")
  page.get_by_role('button',name='Collect last week’s 3 gems').click()
  assert page.evaluate('S.gems')==13
  assert page.get_by_role('button',name='Collect last week’s 3 gems').count()==0
  page.screenshot(path=f'/tmp/ae3-{width}.png',full_page=True)
  page.reload(wait_until='domcontentloaded')
  page.evaluate("()=>{view={name:'artistavatar'};render(true)}")
  assert page.get_by_role('button',name='Collect last week’s 3 gems').count()==0
  assert page.evaluate('S.gems')==13
  page.locator('.ae-creative [data-act=questday]').click()
  assert page.locator('[data-act=daydone]').is_visible()
  page.locator('[data-act=daydone]').click()
  assert page.evaluate('S.days.length')==1
  page.evaluate("""()=>{S.days=[1,2,3,4,5,6,7];S.pro=false;S.trialEnd=0;save();view={name:'artistavatar'};render(true)}""")
  page.locator('.ae-creative [data-act=questday]').click()
  assert page.locator('[data-act=daydone]').count()==0
  assert page.get_by_text('Unlock days 8–30 with Pro').is_visible()
  assert not errors, errors
  print(width,height,'PASS')
  c.close()
 b.close()
