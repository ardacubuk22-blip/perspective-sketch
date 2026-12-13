from playwright.sync_api import sync_playwright, expect
import os
URL='http://127.0.0.1:8765/shared-street/'
ART='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0d8AAAAASUVORK5CYII='
ROW=dict(plot=0,title='Test house',artist='Test artist',handle='test_artist',art=ART)
ROOM=dict(plot=0,title='Test room',art=ART)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('GARDEN_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    p=b.new_page(viewport=dict(width=320,height=740),has_touch=True)
    errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    def api(r):
        if r.request.url.endswith('ps_street_map_v1'):
            return r.fulfill(json=[ROW])
        if r.request.url.endswith('ps_street_details_v1'):
            return r.fulfill(json=dict(interiors=[ROOM],landscape=[]))
        r.abort()
    p.route('https://hwuetonknphmpnnnvjhi.supabase.co/**',api)
    p.goto(URL)
    expect(p.locator('[data-choice="0"]')).to_contain_text('built')
    def width():return float(p.locator('#map svg').get_attribute('viewBox').split()[2])
    before=width();p.locator('#zoom-in').click();assert width()<before
    p.locator('#rotate').click();assert 'rotate(90' in p.locator('[data-street-scene]').get_attribute('transform')
    p.locator('#overview').click();assert width()==before
    box=p.locator('#map').bounding_box()
    cd=p.context.new_cdp_session(p)
    cx=box['x']+box['width']*.52;cy=box['y']+box['height']*.50
    for kind,pts in [('touchStart',[(-32,-12),(32,12)]),('touchMove',[(-51,-24),(51,24)]),('touchEnd',[])]:
        cd.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[dict(x=cx+x,y=cy+y,id=i) for i,(x,y) in enumerate(pts)]})
    assert width()<before
    p.locator('#walk-mode').click();expect(p.locator('[data-visitor]')).to_be_visible()
    was=p.locator('[data-visitor]').get_attribute('transform')
    p.locator('#walk-next').click()
    assert p.locator('[data-visitor]').get_attribute('transform')!=was
    p.locator('[data-choice="0"]').click();p.locator('#walk-to').click()
    expect(p.locator('#explore-status')).to_have_text('At the entrance to plot 1.')
    p.locator('#visit-room').click()
    expect(p.locator('#room-name')).to_have_text('Test room')
    expect(p.locator('#room-edit')).to_be_hidden()
    p.locator('#close-room').click()
    expect(p.locator('#landscape')).to_be_hidden()
    assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
    assert not errs,errs
    b.close()
print('Browser street camera, pinch, walking, interior and guest controls PASS')
