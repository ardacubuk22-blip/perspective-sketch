from pathlib import Path
from playwright.sync_api import sync_playwright
import os, sys
from urllib.parse import urlsplit
url=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else 'http://127.0.0.1:8777/'
captures=os.environ.get('FOUNDATION_CAPTURES')
origin=urlsplit(url).netloc
state_key=os.environ.get('FOUNDATION_STATE_KEY','ps-proto-v1')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),args=['--no-sandbox'])
 context=b.new_context(viewport={'width':393,'height':851},is_mobile=True,has_touch=True,service_workers='block')
 context.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).netloc==origin else r.abort())
 g=context.new_page();errors=[]
 g.on('pageerror',lambda e:errors.append(str(e)))
 g.goto(url)
 assert g.locator('[data-route=start]').is_visible()
 g.locator('[data-route=start]').tap()
 for n in ['general','general','beginner']:
  g.locator('[data-act=setupselect][data-value='+n+']').tap()
  g.locator('[data-act=setupnext]').tap()
 assert g.locator('#fd-title').inner_text()=='See depth'
 g.locator('#fd-lang').select_option('fa')
 assert 'عمق' in g.locator('#fd-title').inner_text()
 g.locator('[data-act=fdobserve]').tap()
 g.locator('[data-act=fdpen]').tap()
 def trace(a,b):
  xy=g.locator('#fd-board').evaluate('(s,pts)=>pts.map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(s.getScreenCTM());return [q.x,q.y]})',[a,b])
  g.mouse.move(*xy[0]);g.mouse.down();g.mouse.move(*xy[1],steps=18);g.mouse.up()
 trace([120,170],[138,150])
 assert 'دو دایره' in g.locator('.fd-feedback').inner_text()
 for a,b1 in [([32,224],[180,91]),([328,224],[180,91])]:trace(a,b1)
 g.locator('[data-act=fdnext]').tap()
 assert 'گریز' in g.locator('#fd-title').inner_text()
 phrases={
  'en': ('dashed horizon line', 'at eye level', 'Connect the two circles'),
  'fa': ('خط‌چین افق', 'هم‌ارتفاع با چشم', 'دو دایره را به هم وصل کن'),
  'tr': ('ufuk çizgisinde', 'göz hizasındaki', 'İki daireyi birleştir'),
 }
 feedback=g.get_by_role('status').and_(g.locator('.fd-feedback'))
 g.locator('[data-act=fdpick][data-i="0"]').tap()
 for locale,(hint,_,drawing_retry) in phrases.items():
  g.locator('#fd-lang').select_option(locale)
  assert hint in feedback.inner_text(), (locale, feedback.inner_text())
  assert drawing_retry not in feedback.inner_text()
  assert feedback.get_attribute('lang').startswith(locale)
  if g.locator('body.v2').count():
   assert feedback.evaluate("""el => {
     const luma = color => {
       const rgb = color.match(/[0-9.]+/g).slice(0,3).map(c => +c/255)
         .map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
       return rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722;
     };
     const ink=luma(getComputedStyle(el).color), paper=luma(getComputedStyle(document.querySelector('#app')).backgroundColor);
     return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05);
   }""") >= 4.5
  assert g.locator('body').evaluate('(el)=>el.scrollWidth') <= 393
  assert g.locator('[data-act=fdnext]').count()==0
 assert g.evaluate("key => JSON.parse(localStorage.getItem(key)).foundation.adult",state_key)==2
 g.locator('#fd-lang').select_option('fa')
 if captures:
  g.screenshot(path=str(Path(captures)/'foundation-point-after.png'),animations='disabled')
 g.locator('[data-act=fdpick][data-i="1"]').tap()
 for locale,(_,reason,_) in phrases.items():
  g.locator('#fd-lang').select_option(locale)
  assert reason in feedback.inner_text(), (locale, feedback.inner_text())
  assert g.locator('[data-act=fdnext]').is_visible()
 g.locator('#fd-lang').select_option('fa')
 g.locator('[data-act=fdnext]').tap()
 for a,b1 in [([45,70],[141.75,57.4]),([130,70],[188.5,57.4]),([130,155],[188.5,104.15])]:trace(a,b1)
 assert g.locator('[data-act=fdnext]').is_visible()
 assert g.locator('body').evaluate('(el)=>el.scrollWidth') <= 393
 g.locator('[data-act=fdnext]').tap()
 for a,b1 in [([110,78],[12,16.4]),([250,78],[348,16.4]),([110,166],[12,227.6]),([250,166],[348,227.6])]:trace(a,b1)
 g.locator('[data-act=fdnext]').tap()
 assert g.evaluate("key => JSON.parse(localStorage.getItem(key)).foundation.adult",state_key)==5
 assert not errors, errors
 print('Foundation fresh: onboarding → see depth → freehand edges → VP wrong/correct → box → room. Page errors:',errors,flush=True)
