from playwright.sync_api import sync_playwright, expect
import os
ROOT=os.environ.get('STREET_BASE','http://127.0.0.1:8765')
ART='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0d8AAAAASUVORK5CYII='
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('GARDEN_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
 published=[];requests=[];interiors=[];room_requests=[]
 def make(w):
  c=b.new_context(viewport={'width':w,'height':870},has_touch=True,service_workers='block')
  def relay(r):
   name=r.request.url.rsplit('/',1)[-1]
   if 'token?grant_type=password' in name:return r.fulfill(json={'access_token':'local-fixture','expires_in':3600,'user':{'id':'00000000-0000-0000-0000-000000000012','email_confirmed_at':'fixture'}})
   if name=='ps_street_map_placement_v1':return r.fulfill(json=published)
   if name=='ps_street_details_v1':return r.fulfill(json={'interiors':interiors,'landscape':[]})
   if name=='ps_street_details_mine_v1':return r.fulfill(json={'interior':{'plot':2,'rev':'room-rev'} if interiors else None,'steward':False,'landscape':[]})
   if name=='ps_street_mine_v1':return r.fulfill(json={'plot':2,'rev':'00000000-0000-0000-0000-000000000059'}) if published else r.fulfill(status=200,body='null',content_type='application/json')
   if name=='ps_street_set_interior_v1':
    data=r.request.post_data_json;room_requests.append(data);interiors.append(dict(plot=data['p_plot'],title=data['p_title'],art=data['p_art']));return r.fulfill(json='room-rev')
   if name=='ps_street_publish_placement_v1':
    data=r.request.post_data_json
    requests.append(data)
    published.append(dict(plot=data['p_plot'],title=data['p_title'],artist='Studio Artist',handle='test_studio',art=data['p_art'],pose={'scale':data['p_scale'],'angle':data['p_angle'],'depth':data['p_depth'],'lean':data['p_lean']}))
    return r.fulfill(json='00000000-0000-0000-0000-000000000059')
   r.abort()
  c.route('https://hwuetonknphmpnnnvjhi.supabase.co/**',relay)
  pg=c.new_page();pg.goto(ROOT+'/shared-street/')
  return pg
 artist=make(393)
 errs=[];artist.on('pageerror',lambda e:errs.append(str(e)))
 artist.locator('#signin summary').click()
 artist.locator('#email').fill('studio@example.com');artist.locator('#password').fill('test-only-test-password')
 artist.locator('#adult').check();artist.locator('#login button').click()
 expect(artist.locator('#account-status')).to_contain_text('Signed in')
 artist.locator('[data-choice="2"]').click();artist.locator('#open-street-studio').click()
 f=artist.frame_locator('#street-frame')
 expect(f.locator('#city-send-shortcut')).to_contain_text('Preview on map')
 expect(f.locator('#street-perspective')).to_be_visible()
 assert f.locator('#street-perspective').bounding_box()['height']>=44
 f.locator('#street-perspective').click()
 expect(f.locator('#sheet-persp')).to_be_visible()
 for mode in [1,3,4,5,2]:
  f.locator('[data-mode="'+str(mode)+'"]').click()
  expect(f.locator('#street-perspective-label')).to_have_text(str(mode)+'-point')
  expect(f.locator('[data-mode="'+str(mode)+'"]')).to_have_attribute('aria-pressed','true')
 guide=f.locator('#sheet-persp [data-toggle=guide]');grid=f.locator('#sheet-persp [data-toggle=grid]');assist=f.locator('#sheet-persp [data-toggle=assist]')
 old_guide=guide.get_attribute('aria-pressed');old_grid=grid.get_attribute('aria-pressed');old_assist=assist.get_attribute('aria-pressed')
 guide.click();expect(guide).to_have_attribute('aria-pressed',str(old_guide!='true').lower())
 expect(grid).to_have_attribute('aria-pressed',old_grid);expect(assist).to_have_attribute('aria-pressed',old_assist)
 guide.click();expect(guide).to_have_attribute('aria-pressed',old_guide)
 assist.click();expect(assist).to_have_attribute('aria-pressed',str(old_assist!='true').lower())
 expect(f.locator('.bar.bottom [data-toggle=assist]')).to_have_attribute('aria-pressed',str(old_assist!='true').lower())
 assist.click();expect(assist).to_have_attribute('aria-pressed',old_assist)
 f.locator('#sheet-persp [data-close]').click()
 expect(f.locator('#street-perspective')).to_have_attribute('aria-expanded','false')
 assert not requests
 f.locator('[data-sheet=color]').click()
 colors=f.get_by_role('group',name='Artist World · natural colours')
 expect(colors.locator('button')).to_have_count(10)
 expect(f.locator('#world-color-tip')).to_be_visible()
 colors.get_by_role('button',name='Garden sage, #77956F').click()
 expect(f.locator('#hex')).to_have_value('#77956F')
 expect(colors.get_by_role('button',name='Garden sage, #77956F')).to_have_attribute('aria-pressed','true')
 f.locator('#sheet-color [data-close]').click()
 assert not requests
 f.locator('[data-tool=pen]').click()
 r=f.locator('#view').bounding_box()
 for coords in [[(.39,.32),(.54,.26),(.65,.35),(.65,.61),(.39,.59),(.39,.32)],[(.52,.29),(.52,.60)],[(.43,.41),(.48,.42),(.48,.49),(.43,.48),(.43,.41)]]:
  for i,(x,y) in enumerate(coords):
   artist.mouse.move(r['x']+x*r['width'],r['y']+y*r['height'],steps=5)
   if i==0:artist.mouse.down()
  artist.mouse.up()
 f.locator('#city-send-shortcut').click()
 expect(artist.locator('#street-review')).to_be_visible(timeout=12000)
 assert not requests and not published
 guest=make(393)
 assert guest.locator('#open-street-studio').is_hidden()
 assert guest.locator('[data-plot="2"] image').count()==0
 artist.locator('#close-review').click()
 expect(artist.locator('#open-street-studio')).to_have_text('Continue in Studio')
 artist.locator('#open-street-studio').click()
 expect(f.locator('#city-send-shortcut')).to_be_visible()
 expect(f.locator('#street-perspective-label')).to_have_text('2-point')
 f.locator('#city-send-shortcut').click()
 expect(artist.locator('#street-review')).to_be_visible()
 assert not requests
 assert not artist.locator('#advanced-pose').evaluate('(e)=>e.open')
 artist.locator('#advanced-pose summary').click()
 artist.locator('[name=depth]').evaluate("(e)=>{e.value='125';e.dispatchEvent(new Event('input',{bubbles:true}))}")
 artist.locator('[name=lean]').evaluate("(e)=>{e.value='12';e.dispatchEvent(new Event('input',{bubbles:true}))}")
 expect(artist.locator('#pose-depth')).to_have_text('125%')
 assert 'skewX(12)' in artist.locator('#placement-map [data-plot="2"] [data-city-art]').get_attribute('transform')
 assert not requests
 artist.locator('#reset-pose').click()
 expect(artist.locator('#pose-depth')).to_have_text('100%')
 expect(artist.locator('#pose-lean')).to_have_text('0°')
 assert not requests
 artist.locator('[name=depth]').evaluate("(e)=>{e.value='125';e.dispatchEvent(new Event('input',{bubbles:true}))}")
 artist.locator('[name=lean]').evaluate("(e)=>{e.value='12';e.dispatchEvent(new Event('input',{bubbles:true}))}")
 pose=artist.locator('[name=scale]')
 pose.evaluate("(e)=>{e.value='141';e.dispatchEvent(new Event('input',{bubbles:true}))}")
 artist.locator('[name=angle]').evaluate("(e)=>{e.value='-14';e.dispatchEvent(new Event('input',{bubbles:true}))}")
 assert 'rotate(-14)' in artist.locator('#placement-map [data-plot="2"] [data-city-art]').get_attribute('transform')
 assert float(artist.locator('#placement-map svg').get_attribute('viewBox').split()[3])>172
 if os.getenv('STREET_CAPTURE'):artist.screenshot(path='/tmp/Street Studio - Private placement.png')
 artist.locator('#title').fill('My Studio tower')
 artist.locator('#publish').click()
 assert not requests
 artist.locator('#consent').check();artist.locator('#publish').click()
 expect(artist.locator('#street-status')).to_contain_text('Artwork published')
 assert len(requests)==1 and requests[0]['p_scale']==141 and requests[0]['p_angle']==-14
 assert requests[0]['p_depth']==125 and requests[0]['p_lean']==12
 assert not ({'project','layers','user_id'} & requests[0].keys())
 guest.reload();expect(guest.locator('[data-plot="2"] image')).to_have_count(1)
 assert 'rotate(-14)' in guest.locator('[data-plot="2"] [data-city-art]').get_attribute('transform')
 assert 'skewX(12)' in guest.locator('[data-plot="2"] [data-city-art]').get_attribute('transform')
 exterior=artist.evaluate("Object.entries(localStorage).find(([k,v])=>k.startsWith('ps-shared-studio-draft:')&&k.endsWith(':2'))?.[1]")
 assert exterior
 artist.locator('#visit-room').click()
 expect(artist.locator('#draw-room')).to_be_visible()
 artist.locator('#draw-room').click()
 expect(f.locator('#city-send-shortcut')).to_contain_text('Preview interior')
 expect(f.locator('#street-perspective')).to_be_visible()
 f.locator('[data-tool=pen]').click()
 q=f.locator('#view').bounding_box()
 artist.mouse.move(q['x']+q['width']*.35,q['y']+q['height']*.4);artist.mouse.down()
 artist.mouse.move(q['x']+q['width']*.65,q['y']+q['height']*.6,steps=12);artist.mouse.up()
 f.locator('#city-send-shortcut').click()
 expect(artist.locator('#room-draft')).to_be_visible(timeout=12000)
 interior=artist.evaluate("Object.entries(localStorage).find(([k,v])=>k.startsWith('ps-shared-studio-draft:')&&k.endsWith(':2:interior'))?.[1]")
 assert interior and interior!=exterior
 assert not room_requests and len(requests)==1
 guest.locator('[data-choice="2"]').click();guest.locator('#visit-room').click()
 expect(guest.locator('#room-image')).to_be_hidden()
 expect(guest.locator('#draw-room')).to_be_hidden()
 artist.locator('#room-title').fill('My interior')
 artist.locator('#save-room').click();assert not room_requests
 artist.locator('#room-consent').check();artist.locator('#save-room').click()
 expect(artist.locator('#room-status')).to_contain_text('Interior published')
 assert len(room_requests)==1 and room_requests[0]['p_plot']==2
 assert not ({'project','layers','user_id'} & room_requests[0].keys())
 assert len(requests)==1
 guest.reload();guest.locator('[data-choice="2"]').click();guest.locator('#visit-room').click()
 expect(guest.locator('#room-name')).to_have_text('My interior')
 expect(guest.locator('#room-image')).to_be_visible()
 assert not errs,errs
 b.close()
print('Studio ink → private preview → reopen saved layers → consent → public placement PASS')
