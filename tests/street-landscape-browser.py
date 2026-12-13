from playwright.sync_api import sync_playwright,expect
import os
ROOT=os.environ.get('STREET_BASE','http://127.0.0.1:8765')
ART='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0d8AAAAASUVORK5CYII='
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('GARDEN_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
 writes=[];landscape=[];errors=[]
 def page(steward=False):
  c=b.new_context(viewport={'width':393,'height':851})
  def relay(r):
   k=r.request.url.rsplit('/',1)[-1]
   if 'token?grant_type=password' in k:return r.fulfill(json={'access_token':'fixture','expires_in':3600,'user':{'id':'00000000-0000-0000-0000-000000000012','email_confirmed_at':'fixture'}})
   if k=='ps_street_map_placement_v1':return r.fulfill(json=[dict(plot=2,title='Existing art',artist='Artist',handle='test_artist',art=ART,pose={})])
   if k=='ps_street_details_v1':return r.fulfill(json={'interiors':[],'landscape':landscape})
   if k=='ps_street_details_mine_v1':return r.fulfill(json={'interior':None,'steward':steward,'landscape':landscape})
   if k=='ps_street_mine_v1':return r.fulfill(status=200,body='null',content_type='application/json')
   if k=='ps_street_set_landscape_v1':
    assert steward;d=r.request.post_data_json;writes.append(d)
    landscape[:]=[dict(zone=d['p_zone'],preset=d['p_preset'],rev='fixture-rev')]
    return r.fulfill(json='fixture-rev')
   r.abort()
  c.route('https://hwuetonknphmpnnnvjhi.supabase.co/**',relay)
  q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.goto(ROOT+'/shared-street/')
  expect(q.locator('[data-choice="2"]')).to_contain_text('built')
  return q
 def login(q):
  q.locator('#signin summary').click();q.locator('#email').fill('fixture@example.com');q.locator('#password').fill('fixture-password');q.locator('#adult').check();q.locator('#login button').click();expect(q.locator('#account-status')).to_contain_text('Signed in')
 q=page(True);login(q)
 g=page();expect(g.locator('#landscape')).to_be_hidden()
 login(g);expect(g.locator('#landscape')).to_be_hidden()
 expect(q.locator('#landscape')).to_be_visible()
 q.locator('#flowers').select_option('roses');q.locator('#preview-flowers').click()
 expect(q.locator('#landscape-review')).to_be_visible()
 expect(q.locator('#landscape-preview svg')).to_have_count(1)
 assert q.locator('#landscape-preview [fill="#ad6471"]').count()>0
 assert q.locator('#map [fill="#ad6471"]').count()==0
 expect(q.locator('#publish-landscape')).to_be_disabled()
 assert not writes
 q.locator('#cancel-landscape').click();expect(q.locator('#landscape-review')).to_be_hidden();assert not writes
 q.locator('#preview-flowers').click();q.locator('#landscape-consent').check();q.locator('#publish-landscape').click()
 expect(q.locator('#landscape-status')).to_contain_text('Street change published')
 assert len(writes)==1 and writes[0]['p_zone']=='flowers' and writes[0]['p_preset']=='roses'
 assert q.locator('#map [fill="#ad6471"]').count()>0
 g.reload();expect(g.locator('#map [fill="#ad6471"]').first).to_be_visible()
 assert g.locator('#map [data-plot="2"] image').count()==1
 assert not errors,errors
 b.close()
print('Private landscape preview, cancel, consent, steward-only and guest visibility PASS')
