# Claude: keyboard-only completion (no pointer at all), assisted S6, PNG export decode, export failure, S8 roles.
# Usage: python3 e2e-keyboard-export.py <site-root> <out-dir>
import sys, os, json, io, http.server, threading, functools
from playwright.sync_api import sync_playwright
from PIL import Image
root, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8797), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
rep = {}; checks = []
def check(name, ok, detail=None): checks.append({'check': name, 'ok': bool(ok), 'detail': detail})
def press(pg, name):                      # keyboard activation: focus the control, press Enter
    b = pg.get_by_role('button', name=name, exact=True); b.focus(); pg.keyboard.press('Enter')
with sync_playwright() as p:
    for reduced in (False, True):
        br = p.chromium.launch(); ctx = br.new_context(viewport={'width': 393, 'height': 851}, device_scale_factor=2, accept_downloads=True, reduced_motion='reduce' if reduced else 'no-preference')
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pointer = []; pg.expose_function('__ptr', lambda t: pointer.append(t))
        pg.add_init_script("for (const t of ['pointerdown','mousedown','touchstart']) addEventListener(t, e => window.__ptr && window.__ptr(e.type), true)")
        pg.goto('http://127.0.0.1:8797/first-stroke/'); pg.wait_for_timeout(500)
        pg.focus('#svg'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
        w = 1700 if not reduced else 200
        press(pg, 'Trace it for me'); pg.wait_for_timeout(w)
        press(pg, 'Trace it for me'); pg.wait_for_timeout(w)
        for _ in range(3): press(pg, 'Continue'); pg.wait_for_timeout(4000 if not reduced else 300)
        s6 = pg.evaluate('FS.snap.state')
        press(pg, 'Draw the road for me'); pg.wait_for_timeout(w)
        press(pg, 'Draw the road for me'); pg.wait_for_timeout(w + 800)
        roads = pg.evaluate('FS.snap.roads'); cap = pg.text_content('#capS')
        press(pg, 'Continue'); pg.wait_for_timeout(1500 if not reduced else 300)
        s7 = pg.evaluate('FS.snap.state'); cap7 = pg.text_content('#capB')
        tag = 'reduced' if reduced else 'motion'
        pg.screenshot(path=f'{out}/S7_{tag}.png')
        with pg.expect_download() as dl:
            press(pg, 'Save an image of the street and your drawing')
        path = f'{out}/export_{tag}.png'; dl.value.save_as(path)
        toast_ok = pg.text_content('#toast')
        im = Image.open(path); im.load(); rgba = im.convert('RGBA'); alpha = rgba.getchannel('A').getextrema()
        right = rgba.crop((840, 160, 1500, 1040)).convert('RGB'); colors = right.getcolors(1 << 20) or []
        pencil = sum(n for n, c in colors if abs(c[0]-0x1F) < 30 and abs(c[1]-0x4E) < 30 and abs(c[2]-0x79) < 30)
        check(f'[{tag}] reached S6 by keyboard', s6 == 'S6', s6)
        check(f'[{tag}] S6 completed with no pointer: 2 roads, both assisted', len(roads) == 2 and all(r['assisted'] for r in roads), roads)
        check(f'[{tag}] honest caption when assisted', s7 == 'S7' and cap7 == 'We drew it together.', cap7)
        check(f'[{tag}] export decodes as 1600x1200 PNG', im.format == 'PNG' and im.size == (1600, 1200), [im.format, im.size])
        check(f'[{tag}] export opaque', alpha == (255, 255), alpha)
        check(f'[{tag}] export contains the drawn road', pencil > 200, pencil)   # the assisted road is dashed and 85% opaque
        check(f'[{tag}] success toast only after download', toast_ok == 'Image downloaded', toast_ok)
        # failure path: toBlob returns null → must not download, must say so
        pg.evaluate("() => { HTMLCanvasElement.prototype.toBlob = function (cb) { cb(null); }; }")
        got = []; pg.on('download', lambda d: got.append(d))
        pg.wait_for_timeout(1800); press(pg, 'Save an image of the street and your drawing'); pg.wait_for_timeout(800)
        check(f'[{tag}] null blob → no download, honest error', not got and 'try again' in (pg.text_content('#toast') or ''), pg.text_content('#toast'))
        press(pg, 'Continue'); pg.wait_for_timeout(400)
        snap8 = pg.locator('#end').aria_snapshot()
        check(f'[{tag}] S8 choices are buttons inside list items', snap8.count('- listitem') == 3 and snap8.count('button') == 3, snap8)
        pg.get_by_role('button', name='Rooms').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        check(f'[{tag}] S8 chosen by keyboard', pg.evaluate('FS.snap.choice') == 'rooms', pg.evaluate('FS.snap.choice'))
        check(f'[{tag}] no pointer events at all', not pointer, pointer)
        check(f'[{tag}] no page errors', not errs, errs)
        json.dump(pg.evaluate('FS_LOG'), open(f'{out}/keyboard_{tag}_events.json', 'w'))
        br.close()
bad = [c for c in checks if not c['ok']]
for c in checks: print(('ok   ' if c['ok'] else 'FAIL ') + c['check'] + ('' if c['ok'] else f"  -> {c['detail']}"))
print(f'{len(checks) - len(bad)}/{len(checks)} checks'); sys.exit(1 if bad else 0)
