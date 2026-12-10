import sys, http.server, threading, functools, json, math
from playwright.sync_api import sync_playwright
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=sys.argv[1] if len(sys.argv)>1 else '.'); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8791), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
OUT = (sys.argv[2] if len(sys.argv)>2 else '/tmp/fs-e2e') + '/'
import os; os.makedirs(OUT, exist_ok=True)
VPX, HOR = 375, 420
report = {}

def stage(pg):
    return pg.locator('#svg').bounding_box()

def to_screen(box, p):
    return (box['x'] + p[0] / 750 * box['width'], box['y'] + p[1] / 1000 * box['height'])

def mouse_draw(pg, a, b, n=26, f=lambda t: (0, 0)):
    box = stage(pg); pg.mouse.move(*to_screen(box, a)); pg.mouse.down()
    for i in range(1, n + 1):
        t = i / n; dx, dy = f(t); pg.mouse.move(*to_screen(box, (a[0] + (b[0] - a[0]) * t + dx, a[1] + (b[1] - a[1]) * t + dy))); pg.wait_for_timeout(6)
    pg.mouse.up()

def touch_draw(pg, cdp, a, b, n=26):
    box = stage(pg)
    def ev(typ, p):
        pts = [] if typ == 'touchEnd' else [{'x': p[0], 'y': p[1], 'radiusX': 8, 'radiusY': 8, 'force': .5, 'id': 1}]
        cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': pts})
    ev('touchStart', to_screen(box, a))
    for i in range(1, n + 1):
        t = i / n; ev('touchMove', to_screen(box, (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))); pg.wait_for_timeout(8)
    ev('touchEnd', None)

def toward(p, t): return (p[0] + (VPX - p[0]) * t, p[1] + (HOR - p[1]) * t)

def run(name, viewport, mode='mouse', reduced=False, keyboard=False, shots=True):
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport=viewport, device_scale_factor=2, has_touch=(mode == 'touch'), is_mobile=(mode == 'touch'), reduced_motion='reduce' if reduced else 'no-preference')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append('console:' + m.text[:200]) if m.type == 'error' else None)
        cdp = ctx.new_cdp_session(pg) if mode == 'touch' else None
        draw = (lambda a, b, **k: touch_draw(pg, cdp, a, b)) if mode == 'touch' else (lambda a, b, **k: mouse_draw(pg, a, b, **k))
        pg.goto('http://127.0.0.1:8791/first-stroke/'); pg.wait_for_timeout(600)
        st = lambda: pg.evaluate('FS.snap.state')
        shot = lambda n: shots and pg.screenshot(path=OUT + f'{name}_{n}.png')
        shot('S0')
        if keyboard: pg.focus('#svg'); pg.keyboard.press('Enter')
        else: pg.wait_for_timeout(3200)
        pg.wait_for_timeout(300); seq = [st()]
        G = pg.evaluate('FS.GUIDES')
        draw((G['left'][0][0] + 70, G['left'][0][1]), (G['left'][1][0] + 70, G['left'][1][1])); pg.wait_for_timeout(250); shot('S1_hint')
        draw(G['left'][0], (G['left'][1][0] + 3, G['left'][1][1] - 2)); pg.wait_for_timeout(500); seq.append(st()); shot('S2')
        draw(G['right'][1], G['right'][0]); pg.wait_for_timeout(1700); seq.append(st()); shot('S3')
        pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(3800); seq.append(st()); shot('S4')
        pg.get_by_role('button', name='Replay').click(); pg.wait_for_timeout(300); seq.append(st() + '(replay)')
        pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(1000); shot('S5_mid'); pg.wait_for_timeout(1400); seq.append(st()); shot('S5')
        pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(400); seq.append(st())
        L0 = (150, 990); R0 = (630, 990)
        draw(L0, toward(L0, .3)); pg.wait_for_timeout(300); shot('S6_hint')            # too short → hint
        draw(L0, toward(L0, 1.06)); pg.wait_for_timeout(300)                            # overshoots the point by 6%
        draw(R0, toward(R0, .9)); pg.wait_for_timeout(1600); shot('S6_done'); seq.append(st() + f" roads={pg.evaluate('FS.snap.roads.length')}")
        pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(1500); seq.append(st()); shot('S7')
        pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(300); seq.append(st()); shot('S8')
        log = pg.evaluate('FS_LOG'); rej = pg.evaluate('FS_REJECT'); snap = pg.evaluate('FS.snap')
        json.dump(log, open(OUT + f'{name}_events.json', 'w'))
        results = [(e['state'], e['payload']['target'], e['payload']['verdict'], e['payload']['reason'], None if e['payload']['angleDeg'] is None else round(e['payload']['angleDeg'], 2)) for e in log if e['type'] == 'assess.result']
        ptypes = sorted({e['payload']['pointerType'] for e in log if e['type'] == 'stroke.start'})
        report[name] = {'states': seq, 'results': results, 'pointerTypes': ptypes, 'rejections': rej, 'guided': snap['guided'], 'roads': snap['roads'], 'errors': errs}
        br.close()

run('phone_mouse', {'width': 393, 'height': 851})
run('phone_touch', {'width': 393, 'height': 851}, mode='touch', shots=False)
run('phone_keyboard_reduced', {'width': 393, 'height': 851}, reduced=True, keyboard=True, shots=False)
run('landscape', {'width': 851, 'height': 393}, shots=True)
print(json.dumps(report, indent=1))
