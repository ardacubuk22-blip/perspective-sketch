# Claude: regression for the two S6 races found by ChatGPT (source review) and reproduced in the browser before fixing.
# (A) the automatic demo must not run after completion; (B) Continue right after completion must not copy hints/misses into S7.
import sys, http.server, threading, functools, json
from playwright.sync_api import sync_playwright
root, port = sys.argv[1], int(sys.argv[2])
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
VPX, HOR = 375, 420
def to_s6(pg):
    pg.goto(f'http://127.0.0.1:{port}/first-stroke/'); pg.wait_for_timeout(400); pg.focus('#svg'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    for _ in range(2): pg.get_by_role('button', name='Trace it for me', exact=True).click(); pg.wait_for_timeout(1500)
    for _ in range(3): pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(3500)
def draw(pg, a, b):
    box = pg.locator('#svg').bounding_box(); sx = lambda q: (box['x'] + q[0] / 750 * box['width'], box['y'] + q[1] / 1000 * box['height'])
    pg.mouse.move(*sx(a)); pg.mouse.down()
    for i in range(1, 21): t = i / 20; pg.mouse.move(*sx((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)))
    pg.mouse.up()
tw = lambda p, t: (p[0] + (VPX - p[0]) * t, p[1] + (HOR - p[1]) * t)
res = {}
with sync_playwright() as p:
    br = p.chromium.launch()
    # A: three quick misses, then two quick passes before the 1.2 s demo fires
    pg = br.new_context(viewport={'width': 393, 'height': 851}, reduced_motion='no-preference').new_page(); to_s6(pg)
    for _ in range(3): draw(pg, (150, 990), (200, 900)); pg.wait_for_timeout(60)
    res['A_s6_state']=pg.evaluate('FS.snap.state')
    draw(pg, (150, 990), tw((150, 990), .9)); draw(pg, (630, 990), tw((630, 990), .9))
    done_cap = pg.text_content('#capB'); pg.wait_for_timeout(2500)
    res['A_caption_right_after_done'] = done_cap; res['A_caption_2.5s_later'] = pg.text_content('#capB')
    # B: misses then immediate completion and immediate Continue; count overlays copied into S7
    pg = br.new_context(viewport={'width': 393, 'height': 851}, reduced_motion='no-preference').new_page(); to_s6(pg)
    draw(pg, (150, 990), (200, 900)); draw(pg, (630, 990), (560, 940))
    draw(pg, (150, 990), tw((150, 990), .9)); draw(pg, (630, 990), tw((630, 990), .9))
    pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(300)
    res['B_state'] = pg.evaluate('FS.snap.state')
    res['B_S7_drawing_missed_strokes'] = pg.evaluate("document.querySelectorAll('#end svg')[1].querySelectorAll('.miss').length")
    res['B_S7_drawing_hint_lines'] = pg.evaluate("document.querySelectorAll('#end svg')[1].querySelectorAll('line[stroke=\"#7FA72A\"]').length")
    br.close()
print(json.dumps(res, indent=1))
ok = res['A_caption_2.5s_later'] == "That's perspective." and res['B_S7_drawing_missed_strokes'] == 0 and res['B_S7_drawing_hint_lines'] == 0 and res['B_state'] == 'S7'
print('races fixed' if ok else 'RACE REGRESSION'); sys.exit(0 if ok else 1)
