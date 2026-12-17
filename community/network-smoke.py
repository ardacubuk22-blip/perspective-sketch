"""Run with the project root served locally on 8765. No real emails or submissions."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 p=b.new_page(viewport={'width':360,'height':720})
 p.set_default_timeout(4000)
 errors=[];calls=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def mock(route):
  req=route.request
  data=req.post_data_json
  op=data.get('op','login')
  calls.append(op)
  if op=='login':value={'access_token':'test','user':{'email_confirmed_at':'test'}}
  elif op=='self':value={'handle':None}
  elif op=='join':value={'handle':'artistone','reviewer':False}
  elif op=='submit':value=True
  elif op=='mine':value=[{'id':'a','state':'pending','handle':'artistone','title':'Example','jpeg':'/9j/'}]
  else:value=[]
  route.fulfill(json=value,headers={'Access-Control-Allow-Origin':'*'})
 p.route('https://*.supabase.co/**',mock)
 root='http://127.0.0.1:8765/'
 p.goto(root+'preview/horizon/?from=home#city')
 p.click('a[href="../../community/"]')
 p.fill('[name=email]','artist@example.invalid');p.fill('[name=password]','example-only!')
 p.check('input[type=checkbox]');p.click('button.primary')
 p.fill('[name=alias]','artistone');p.check('input[type=checkbox]');p.click('button.primary')
 p.get_by_text('+ Share',exact=True).click()
 p.set_input_files('[type=file]','preview/horizon/istanbul.jpg')
 p.wait_for_selector('form img')
 p.fill('[name=titleText]','Example')
 assert 'submit' not in calls
 p.check('input[type=checkbox]');p.click('form button')
 p.wait_for_selector('article')
 assert 'pending' in p.inner_text('article') and calls.count('submit')==1
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.evaluate("sessionStorage.setItem('ps.horizon.kids','1')")
 p.reload()
 assert not p.locator('form').count()
 p.goto(root+'preview/horizon/?from=home#city')
 assert not p.locator('a[href="../../community/"]').count()
 assert not errors,errors
 print('PASS')
 b.close()
