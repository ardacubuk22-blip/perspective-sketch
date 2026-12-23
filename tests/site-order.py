"""Four sections, one page each: menus, old addresses, drawings on the Studio page, and no route into the old copies."""
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8765';OLD=('/world','/create','/community','/artist-avenue','/shared-street','/car-mission','/first-stroke','/gallery','/preview')
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  for w in (320,393,1280):
    c=b.new_context(viewport={'width':w,'height':780},service_workers='block');c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(B) else r.abort())
    pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(pg.url+' '+str(e)));J=pg.evaluate
    for name,path in [('Learn','/'),('Studio','/studio-hub/'),('Library','/library/')]:
      pg.goto(B+path);pg.wait_for_selector('#ps-tabs');pg.wait_for_timeout(500)
      assert pg.locator('#ps-tabs a').all_inner_texts()==['Learn','Studio','Library','City'];assert pg.locator('#ps-tabs a[aria-current]').inner_text()==name
      assert J('document.documentElement.scrollWidth<=innerWidth+1'),(w,path);pg.screenshot(path=f'/home/claude/shots/s-{name}-{w}.png')
    # old addresses arrive at the real pages
    for old,new in [('#library','/library/'),('#studio','/studio-hub/'),('#learn','/'),('#city','/play/surface/'),('?from=home#library','/library/'),('?from=home#city','/play/surface/')]:
      pg.goto('about:blank');pg.goto(B+'/learn/horizon/'+old);pg.wait_for_function('u=>location.pathname===u',arg=new,timeout=9000)
    pg.goto(B+'/create/');pg.wait_for_function("location.pathname==='/studio-hub/'")
    # crawl what a visitor can reach from the menu: nothing leads into the old sections
    seen,todo=set(),['/','/studio-hub/','/library/']
    while todo and len(seen)<45:
      u=todo.pop(0);k=u.split('#')[0]
      if k in seen or k.endswith('.pdf') or 'legacy-home' in k or 'play/surface' in k or k.startswith('/city'):continue
      seen.add(k);pg.goto(B+u);pg.wait_for_timeout(350)
      for l in J("[...document.querySelectorAll('a[href]')].filter(a=>a.checkVisibility()).map(a=>new URL(a.href)).filter(a=>a.origin===location.origin).map(a=>a.pathname+a.search+a.hash)"):
        assert not l.startswith(OLD),(u,'->',l);todo.append(l)
    # a drawing left open shows on the Studio page, reopens, and an earlier one too
    def draw():
      r=pg.locator('#view').bounding_box();pg.mouse.move(r['x']+r['width']*.3,r['y']+r['height']*.4);pg.mouse.down();pg.mouse.move(r['x']+r['width']*.7,r['y']+r['height']*.6,steps=8);pg.mouse.up()
    n=lambda:J("document.getElementById('undo').disabled")
    pg.goto(B+'/studio/');pg.wait_for_timeout(700);draw();pg.locator('a.home').click();pg.wait_for_function("location.pathname==='/studio-hub/'")
    pg.wait_for_selector('#grid canvas');assert pg.locator('#grid button').count()==1
    pg.locator('#grid button').first.click();pg.wait_for_function("location.pathname==='/studio/'");pg.wait_for_timeout(700);assert 'Opened your saved' in pg.locator('#save').inner_text()
    pg.goto(B+'/studio-hub/');pg.locator('a.big').first.click();pg.wait_for_timeout(900);draw();pg.locator('a.home').click();pg.wait_for_function("document.querySelectorAll('#grid canvas').length===2",timeout=9000)
    pg.screenshot(path=f'/home/claude/shots/s-mine-{w}.png');pg.locator('#grid button').nth(1).click();pg.wait_for_timeout(900);assert pg.locator('#save').inner_text()=='Saved in My drawings'
    # finished first chapter opens the second
    J("()=>{for(const k of ['horizon','road','volume','windows-doors','first-house'])localStorage.setItem('ps.preview.op.'+k,JSON.stringify({done:true}))}");pg.goto(B+'/');pg.wait_for_selector('.ps-course');assert pg.locator('.ps-course details[open] li a').count()==7;pg.screenshot(path=f'/home/claude/shots/s-ch2-{w}.png')
    assert not errs,errs;print('ok',w,len(seen),'pages');c.close()
  b.close()
