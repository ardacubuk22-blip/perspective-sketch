"""Exercise the real City life component in an isolated browser, without 3D assets."""
import functools
import http.server
import json
import os
import pathlib
import shutil
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
KEY = 'ps-city-living-v1'
FIXTURE = """<!doctype html><html lang="en"><meta charset="utf-8">
<style>body{font:16px system-ui;margin:0}.city-views{padding:8px}</style>
<body><div id="ui"><div class="city-views"></div><canvas></canvas></div><div id="notice"></div>
<script type="module">
import {startLiving} from '/play/surface/surface-city-living.mjs';
import {startGame} from '/play/surface/surface-city-game.mjs';
import {startLessons} from '/play/surface/surface-city-lessons.mjs';
const ui=document.getElementById('ui'),cam={target:{x:0,z:0}};
const scenes=Array.from({length:7},(_,i)=>[null,null,{t:[i*2,0,0]}]);
const expedition={book:{list:async()=>[]},draw:opts=>{window.saveSketch=opts.onSaved}};
const toast=t=>document.getElementById('notice').textContent=t;
const living=startLiving({ui,canvas:ui.querySelector('canvas'),cam,scenes,
  fly:(v)=>{cam.target={x:v.t[0],z:v.t[2]}},
  expedition,toast});
const game=startGame({ui,toast,living,expedition});
startLessons({ui,toast,openAtelier:game.atelier});
</script></body></html>"""

class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?',1)[0] == '/fixture':
            payload = FIXTURE.encode()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        else:
            super().do_GET()
    def log_message(self, *_):
        pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
url = f'http://127.0.0.1:{server.server_port}/fixture'
chrome = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
checks = 0

try:
    with sync_playwright() as p:
        options={'args':['--no-sandbox','--disable-webgl']}
        if chrome:
            options['executable_path']=chrome
        browser=p.chromium.launch(**options)
        for width,height in [(393,851),(1280,860)]:
            ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=width<600)
            page=ctx.new_page()
            errors=[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto(url)
            city=page.get_by_role('button',name='City life and commissions')
            city.wait_for()
            # Dismiss the first-time guide, then reopen it in the same session.
            page.get_by_role('button',name='Close and explore').click()
            page.get_by_role('button',name='My next step').click()
            assert page.get_by_role('button',name='Start your story · The Horizon').is_visible()
            page.get_by_role('button',name='Close and explore').click()
            page.get_by_role('button',name='My street').click()
            street=page.get_by_role('dialog',name='My street')
            street.get_by_text('0 / 5 complete').wait_for()
            assert street.get_by_role('link',name='Continue · The Horizon →').is_visible()
            street.get_by_role('button',name='Walk the city →').click()
            checks+=1
            dialog=page.get_by_role('dialog',name='City life')
            for raw in ['{broken',json.dumps({'done':['avenue','future'],'active':None})]:
                page.evaluate('(v)=>localStorage.setItem("ps-city-living-v1",v)',raw)
                page.reload()
                city.click()
                assert dialog.get_by_role('status').count()==1
                assert 'existing data has been kept' in dialog.get_by_role('status').inner_text().lower()
                assert dialog.get_by_role('button',name='Accept commission').count()==4-('avenue' in raw)
                for control in dialog.get_by_role('button',name='Accept commission').all():
                    assert control.is_disabled()
                assert dialog.get_by_text('Progress unavailable',exact=True).is_visible()
                dialog.get_by_text('City atmosphere',exact=True).click()
                dialog.get_by_role('button',name='Rain',exact=True).click()
                assert page.evaluate('localStorage.getItem("ps-city-living-v1")')==raw
                dialog.get_by_role('button',name='Close city life').click()
                checks+=1
            raw=json.dumps({'done':['avenue'],'active':None})
            page.evaluate('(v)=>localStorage.setItem("ps-city-living-v1",v)',raw)
            page.reload()
            city.click()
            assert dialog.get_by_text('45 C',exact=True).is_visible()
            assert dialog.get_by_text('1 of 4 commissions complete',exact=True).is_visible()
            assert dialog.get_by_role('progressbar',name='Completed commissions').get_attribute('value')=='1'
            assert dialog.get_by_text('Suggested next',exact=True).is_visible()
            assert dialog.get_by_text('✓ The Avenue Café',exact=True).is_visible()
            dialog.get_by_role('button',name='Accept commission').first.click()
            assert page.evaluate('JSON.parse(localStorage.getItem("ps-city-living-v1"))')=={'done':['avenue'],'active':'corner'}
            assert dialog.get_by_role('region',name='Current commission').is_visible()
            museum=dialog.get_by_role('article',name='Museum Quarter')
            museum.get_by_role('button',name='Accept commission').click()
            switch=dialog.get_by_role('region',name='Confirm commission switch')
            assert switch.is_visible()
            assert page.evaluate('JSON.parse(localStorage.getItem("ps-city-living-v1")).active')=='corner'
            switch.get_by_role('button',name='Keep current').click()
            assert page.evaluate('JSON.parse(localStorage.getItem("ps-city-living-v1")).active')=='corner'
            museum.get_by_role('button',name='Accept commission').click()
            # Another tab changed the active choice after this confirmation was opened.
            page.evaluate("localStorage.setItem('ps-city-living-v1',JSON.stringify({done:['avenue'],active:'river'}))")
            switch.get_by_role('button',name='Switch commission').click()
            assert page.evaluate('JSON.parse(localStorage.getItem("ps-city-living-v1")).active')=='river'
            museum.get_by_role('button',name='Accept commission').click()
            switch.get_by_role('button',name='Switch commission').click()
            assert page.evaluate('JSON.parse(localStorage.getItem("ps-city-living-v1"))')=={'done':['avenue'],'active':'museum'}
            corner=dialog.get_by_role('article',name='A Corner in Color')
            corner.get_by_role('button',name='Accept commission').click()
            switch.get_by_role('button',name='Switch commission').click()
            dialog.get_by_role('button',name='Close city life').click()
            page.get_by_role('button',name='My next step').click()
            page.get_by_role('button',name='Continue commission').click()
            dialog.get_by_role('button',name='Travel to Old town').click()
            page.wait_for_function("document.getElementById('notice').textContent.includes('Arrived')")
            city.click()
            dialog.get_by_role('button',name='Start commissioned sketch').click()
            page.wait_for_function("typeof window.saveSketch==='function'")
            page.evaluate("window.saveSketch({ok:true})")
            assert page.evaluate('JSON.parse(localStorage.getItem("ps-city-living-v1"))')=={'done':['avenue','corner'],'active':None}
            page.reload()
            city.click()
            assert dialog.get_by_text('110 C',exact=True).is_visible()
            assert dialog.get_by_text('2 of 4 commissions complete',exact=True).is_visible()
            page.screenshot(path=f'/tmp/my-first-street-missions-{width}.png')
            checks+=4
            dialog.get_by_role('button',name='Close city life').click()
            page.evaluate("localStorage.setItem('ps-city-living-v1',JSON.stringify({done:['avenue','corner','museum','river'],active:null}))")
            city.click()
            assert dialog.get_by_text('4 of 4 commissions complete',exact=True).is_visible()
            assert dialog.get_by_text('All city commissions complete!',exact=True).is_visible()
            assert dialog.get_by_role('button',name='Accept commission').count()==0
            dialog.get_by_role('button',name='Close city life').click()
            page.evaluate("localStorage.setItem('ps-city-living-v1',JSON.stringify({done:['avenue','corner'],active:null}))")
            checks+=1
            page.evaluate("localStorage.setItem('ps-city-room-v1','{broken')")
            page.get_by_role('button',name='My atelier').click()
            atelier=page.get_by_role('dialog',name='My atelier')
            atelier.get_by_text('Saved progress needs recovery.',exact=False).wait_for()
            for control in atelier.get_by_role('button',name='Buy',exact=False).all():
                assert control.is_disabled()
            assert page.evaluate("localStorage.getItem('ps-city-room-v1')")=='{broken'
            page.screenshot(path=f'/tmp/my-first-street-recovery-{width}.png')
            checks+=1
            atelier.get_by_role('button',name='Close',exact=True).click()
            artwork=json.dumps({'done':True,'art':[[[10,30],[240,120],[480,300]]]})
            page.evaluate("(v)=>{localStorage.removeItem('ps-city-room-v1'); localStorage.setItem('ps.preview.op.horizon',JSON.stringify({done:true})); localStorage.setItem('ps.preview.op.road',v)}",artwork)
            page.goto(url+'?street=road')
            street=page.get_by_role('dialog',name='My street')
            street.get_by_role('heading',name='Your street grew!').wait_for()
            street.get_by_role('img',name='Your drawing for The Road').wait_for()
            street.get_by_role('button',name='Open in my atelier').click()
            atelier=page.get_by_role('dialog',name='My atelier')
            road=atelier.get_by_role('button',name='Hang The Road',exact=False)
            road.wait_for()
            road.click()
            atelier.get_by_role('img',name='Your room, 1 drawing on the wall').wait_for()
            assert page.evaluate("JSON.parse(localStorage.getItem('ps-city-room-v1')).hung")==['lesson:op:road']
            assert page.evaluate("localStorage.getItem('ps.preview.op.road')")==artwork
            page.screenshot(path=f'/tmp/my-first-street-lesson-{width}.png')
            page.reload()
            page.get_by_role('button',name='My atelier').click()
            atelier.get_by_role('img',name='Your room, 1 drawing on the wall').wait_for()
            atelier.get_by_role('button',name='Close',exact=True).click()
            page.evaluate("(v)=>{sessionStorage.setItem('ps.horizon.kids','1');localStorage.setItem('ps.preview.kd.volume',v)}",artwork)
            page.reload()
            page.get_by_role('button',name='My atelier').click()
            atelier.get_by_role('button',name='Hang The First Volume',exact=False).wait_for()
            assert atelier.get_by_role('button',name='Hang The Road',exact=False).count()==0
            atelier.get_by_role('img',name='Your room, 0 drawings on the wall').wait_for()
            assert page.evaluate("localStorage.getItem('ps.preview.op.road')")==artwork
            checks+=3
            assert not errors, errors
            ctx.close()
            checks+=1
            print(f'{width} × {height}: corrupted/future data preserved; normal commission and reload passed')
        browser.close()
finally:
    server.shutdown()
    server.server_close()
print(f'{checks} isolated browser journey and recovery scenarios passed')
