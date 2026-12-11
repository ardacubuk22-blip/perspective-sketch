# Claude: S8 → existing lessons (production card, 41e0710 + one-visit fix), end to end through real clicks. Usage: python3 e2e-next-routing.py <site-root>
import sys, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8820), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:8820/'; checks = []
def check(n, ok, d=None): checks.append((n, bool(ok), d))
def set_mode(pg, mode):
    pg.goto(BASE); pg.wait_for_timeout(600)
    pg.evaluate(f"() => {{ S.mode = {json.dumps(mode)}; if ({json.dumps(mode)}) S.firstDone = true; save(); }}")
def finish_first_stroke(pg, choice):
    pg.goto(BASE + 'first-stroke/'); pg.wait_for_timeout(300); pg.focus('#svg'); pg.keyboard.press('Enter'); pg.wait_for_timeout(100)
    for _ in range(2): pg.get_by_role('button', name='Trace it for me', exact=True).click(); pg.wait_for_timeout(150)
    for _ in range(3): pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(150)
    for _ in range(2): pg.get_by_role('button', name='Draw the road for me').click(); pg.wait_for_timeout(200)
    for _ in range(2): pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(150)
    with pg.expect_navigation(): pg.get_by_role('button', name=choice).click()
    pg.wait_for_timeout(900)
card = lambda pg: pg.locator('.v2-next').count()
with sync_playwright() as p:
    br = p.chromium.launch()
    for choice, label, lid, lib in (('Rooms', 'Your first room', 'room', False), ('Streets', 'City street', 'street', True), ('Vehicles', 'Vehicle foundation: a two-point box', 'box2', False)):
        ctx = br.new_context(viewport={'width': 393, 'height': 851}, reduced_motion='reduce'); pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        set_mode(pg, 'adult'); done_before = pg.evaluate('JSON.stringify(S.done||{})')
        finish_first_stroke(pg, choice)
        check(f'{choice}: URL cleaned of ?next', 'next=' not in pg.url, pg.url)
        check(f'{choice}: recommendation shown once on Learn', card(pg) == 1 and label in pg.locator('.v2-next').inner_text(), pg.locator('.v2-next').all_inner_texts())
        check(f'{choice}: survives a re-render of Learn in the same visit', (pg.evaluate("() => { render(true); return document.querySelectorAll('.v2-next').length; }")) == 1)
        pg.locator('.v2-next').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
        got = pg.evaluate('({name: view.name, id: curL().id, lib: !!view.lib})')   # openLesson enters the app's own trace view unless drawMode is paper
        check(f'{choice}: opens the real lesson by keyboard ({lid})', got['name'] in ('lesson', 'trace') and got['id'] == lid and got['lib'] == lib, got)
        check(f'{choice}: progress untouched', pg.evaluate('JSON.stringify(S.done||{})') == done_before)
        pg.reload(); pg.wait_for_timeout(600); pg.evaluate("() => { view = {name: 'learn'}; render(true); }"); pg.wait_for_timeout(200)
        check(f'{choice}: no card after reload', card(pg) == 0)
        check(f'{choice}: no page errors', not errs, errs); ctx.close()
    # back / forward never re-applies the choice
    ctx = br.new_context(viewport={'width': 393, 'height': 851}, reduced_motion='reduce'); pg = ctx.new_page(); set_mode(pg, 'adult'); finish_first_stroke(pg, 'Rooms')
    pg.go_back(); pg.wait_for_timeout(400); pg.go_forward(); pg.wait_for_timeout(700)
    check('back/forward: address has no next, card not repeated', 'next=' not in pg.url and card(pg) == 0, pg.url); ctx.close()
    # child: discarded, nothing shown
    ctx = br.new_context(viewport={'width': 393, 'height': 851}); pg = ctx.new_page(); set_mode(pg, 'kid')
    pg.goto(BASE + '?next=rooms'); pg.wait_for_timeout(700)
    check('kid: no card, next removed', card(pg) == 0 and 'next=' not in pg.url and not pg.evaluate("document.body.classList.contains('v2')")); ctx.close()
    # fresh user: kept through setup, then shown once adult is chosen
    ctx = br.new_context(viewport={'width': 393, 'height': 851}); pg = ctx.new_page()
    pg.goto(BASE + '?next=streets'); pg.wait_for_timeout(700)
    kept = 'next=streets' in pg.url; screen = pg.evaluate('document.body.dataset.screen')
    pg.evaluate("() => { S.mode = 'adult'; S.firstDone = true; save(); view = {name: 'learn'}; render(true); }"); pg.wait_for_timeout(600)
    check('fresh: pending kept on onboarding, shown after adult setup', kept and screen == 'onboard' and card(pg) == 1 and 'next=' not in pg.url, [kept, screen, card(pg)]); ctx.close()
    # invalid value: ignored and removed from URL; other params preserved
    ctx = br.new_context(viewport={'width': 393, 'height': 851}); pg = ctx.new_page(); set_mode(pg, 'adult')
    pg.goto(BASE + '?next=%3Cscript%3E&setup=0#x'); pg.wait_for_timeout(700)
    check('invalid next: ignored, removed, other params and hash kept', card(pg) == 0 and pg.url.endswith('?setup=0#x'), pg.url); ctx.close()
    br.close()
bad = [c for c in checks if not c[1]]
for n, ok, d in checks: print(('ok   ' if ok else 'FAIL ') + n + ('' if ok else f'  -> {d}'))
print(f'{len(checks) - len(bad)}/{len(checks)} checks'); sys.exit(1 if bad else 0)
