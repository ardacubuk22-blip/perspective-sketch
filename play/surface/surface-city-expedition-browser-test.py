"""City Passport / urban drawing: mobile and desktop, isolated plus real City integration.
Run a static server from repository root on port 8765. Set CITY_INTEGRATION=1 for the actual city.
"""
import os, shutil
from playwright.sync_api import sync_playwright
BASE=os.environ.get('CITY_URL','http://127.0.0.1:8765/play/surface/')
CHROME=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
INTEGRATION=os.environ.get('CITY_INTEGRATION')=='1'
FIXTURE='''<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./surface.css"></head><body class="city"><canvas id="stage" width="1000" height="680" style="width:100%;height:100%;background:#e1d8c2"></canvas><div id="city-ui" class="city-ui"><header class="city-head"><div><small>ARTIST CITY</small><h1>Artist Avenue</h1></div><span class="city-count">0 of 8 plots built</span></header><nav class="city-views"><button>Street</button><button>Map</button><button>Gallery</button><button>Views</button><button>☾</button></nav></div><script type="module">import {start} from './surface-city-expedition.mjs'; const c=document.querySelector('#stage'),g=c.getContext('2d');g.fillStyle='#e8d8b9';g.fillRect(0,0,1000,680);g.fillStyle='#9bbaa9';g.fillRect(0,0,1000,200);g.fillStyle='#ac805e';g.fillRect(130,200,300,320);g.fillStyle='#61776d';g.fillRect(600,260,270,260);window.adventure=start({ui:document.querySelector('#city-ui'),canvas:c,toast:console.log,actions:{Gallery:{available:()=>true,run:()=>window.adventure.earn('gallery','one')},Museums:{available:()=>true,run:()=>window.adventure.earn('museum','monet')},Bus:{available:()=>true,run:()=>window.adventure.earn('bus','monet')},Build:{available:()=>true,run:()=>window.adventure.earn('building','0')}}});</script></body></html>'''
def test(browser,w,h,tag):
    ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=w<600,device_scale_factor=1,accept_downloads=True)
    pg=ctx.new_page(); errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    if not INTEGRATION: pg.route('**/fixture-expedition.html',lambda route:route.fulfill(status=200,content_type='text/html',body=FIXTURE))
    pg.goto(BASE+('?city=1&people=off&enter=off&hud=full' if INTEGRATION else 'fixture-expedition.html'),wait_until='domcontentloaded')
    pg.get_by_role('button',name='Artist Passport, 0 XP').wait_for(timeout=60000)
    pg.get_by_role('button',name='Artist Passport, 0 XP').click();pg.get_by_role('dialog',name='Artist Passport').wait_for(); assert pg.get_by_text('0 / 7 missions completed').is_visible()
    pg.screenshot(path=f'/tmp/expedition-{tag}-passport.png'); assert pg.get_by_text('First street sketch').is_visible()
    if not INTEGRATION:
        pg.get_by_role('button',name='Gallery',exact=True).last.click();pg.get_by_role('button',name='Artist Passport, 30 XP').click();assert pg.get_by_text('1 / 7 missions completed').is_visible()
    pg.get_by_role('dialog',name='Artist Passport').get_by_role('button',name='Close',exact=True).click();\n    if INTEGRATION:\n        guide=pg.get_by_role('button',name='Close and explore',exact=True)\n        if guide.is_visible(): guide.click()\n    pg.get_by_role('button',name='Sketch this view').click();d=pg.get_by_role('dialog',name='Sketch this view');d.wait_for();c=d.get_by_label('Drawing canvas');c.wait_for();pg.wait_for_function("document.querySelector('.ex-paper canvas').getBoundingClientRect().width>30")
    box=c.bounding_box();assert box['width']>100 and box['height']>100,box
    x,y=box['x'],box['y'];ww,hh=box['width'],box['height'];pg.mouse.move(x+.2*ww,y+.3*hh);pg.mouse.down();pg.mouse.move(x+.7*ww,y+.65*hh,steps=20);pg.mouse.up();assert d.get_by_role('button',name='Save sketch').is_enabled()
    d.get_by_role('button',name='Undo').click();assert d.get_by_role('button',name='Save sketch').is_disabled()
    pg.mouse.move(x+.15*ww,y+.55*hh);pg.mouse.down();pg.mouse.move(x+.48*ww,y+.18*hh,steps=16);pg.mouse.move(x+.8*ww,y+.55*hh,steps=16);pg.mouse.up();pg.screenshot(path=f'/tmp/expedition-{tag}-sketch.png')
    d.get_by_role('button',name='Save sketch').click();d.get_by_text('Sketch saved in your private sketchbook.').wait_for(timeout=15000);assert d.get_by_role('button',name='Save sketch').is_disabled()
    with pg.expect_download() as dl: d.get_by_role('button',name='Download PNG').click()
    assert dl.value.suggested_filename.endswith('.png');assert dl.value.path().stat().st_size>200
    d.get_by_role('button',name='Close').click(); xp=60 if INTEGRATION else 90
    pg.get_by_role('button',name=f'Artist Passport, {xp} XP').click();pg.get_by_role('button',name='Sketchbook').click();pg.get_by_alt_text('Your urban sketch').wait_for(timeout=15000);pg.screenshot(path=f'/tmp/expedition-{tag}-book.png')
    pg.reload(wait_until='domcontentloaded');pg.get_by_role('button',name=f'Artist Passport, {xp} XP').click(timeout=60000);pg.get_by_role('button',name='Sketchbook').click();pg.get_by_alt_text('Your urban sketch').wait_for(timeout=15000);assert not errors,errors
    ctx.close(); print(tag,'passed')
with sync_playwright() as p:
    kwargs={'args':['--no-sandbox','--disable-webgl']}
    if CHROME: kwargs['executable_path']=CHROME
    browser=p.chromium.launch(**kwargs)
    test(browser,393,851,'phone');test(browser,1280,860,'desktop');browser.close()
