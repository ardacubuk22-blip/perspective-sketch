# Claude: assisted path ("Trace it for me") and ?debug=1 latency overlay. Usage: python3 e2e-assisted.py <site-root> <out-dir>
import sys, os, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
root, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8796), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
rep = {}
with sync_playwright() as p:
    br = p.chromium.launch(); ctx = br.new_context(viewport={'width': 393, 'height': 851}, device_scale_factor=2)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto('http://127.0.0.1:8796/first-stroke/?debug=1'); pg.wait_for_timeout(500)
    pg.focus('#svg'); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
    pg.get_by_role('button', name='Trace it for me').click(); pg.wait_for_timeout(1600)
    rep['after_assist_state'] = pg.evaluate('FS.snap.state')
    rep['guided'] = pg.evaluate('FS.snap.guided')
    box = pg.locator('#svg').bounding_box(); G = pg.evaluate('FS.GUIDES')
    sx = lambda q: (box['x'] + q[0] / 750 * box['width'], box['y'] + q[1] / 1000 * box['height'])
    a, b = G['right'][1], G['right'][0]; pg.mouse.move(*sx(a)); pg.mouse.down()
    for i in range(1, 31):
        t = i / 30; pg.mouse.move(*sx((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))); pg.wait_for_timeout(8)
    pg.mouse.up(); pg.wait_for_timeout(1300)
    rep['state'] = pg.evaluate('FS.snap.state'); rep['guided'] = pg.evaluate('FS.snap.guided')
    log = pg.evaluate('FS_LOG'); json.dump(log, open(out + '/assisted_events.json', 'w'))
    rep['results'] = [(e['payload']['target'], e['payload']['verdict'], e['payload']['assisted']) for e in log if e['type'] == 'assess.result']
    rep['fabricated_stroke_events_for_assist'] = [e['type'] for e in log if e['type'].startswith('stroke.') and e['payload']['strokeId'].startswith('assist')]
    rep['latency_overlay'] = pg.evaluate("[...document.body.children].map(d => d.textContent).find(t => t && t.startsWith('event→2nd frame')) || null")
    rep['rejections'] = pg.evaluate('FS_REJECT'); rep['errors'] = errs
    br.close()
ok = rep['guided'][0]['assisted'] is True and rep['guided'][1]['assisted'] is False and rep['state'] == 'S3' and not rep['fabricated_stroke_events_for_assist'] and not rep['errors'] and not rep['rejections'] and rep['latency_overlay']
rep['ok'] = bool(ok); print(json.dumps(rep, indent=1)); sys.exit(0 if ok else 1)
