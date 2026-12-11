# Claude: production compatibility for the /studio/ preview on the main site.
# Usage: python3 studio/tests/studio-prod-compat.py [origin]   (serve the repo root at that origin)
import asyncio, sys, json
from playwright.async_api import async_playwright
O = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765').rstrip('/')
results = []
def check(ok, msg): results.append((bool(ok), msg))
APP = {'mode': 'adult', 'xp': 120, 'pro': False, 'note': 'fixture'}
async def page(b, w=393, h=851):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2.75 if w < 500 else 1, has_touch=w < 500, is_mobile=w < 500)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and '404' not in m.text and 'Failed to load resource' not in m.text else None)
    return ctx, pg, errs
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        # 1. existing routes still load (Supabase/network calls may fail offline; only script errors count)
        for path in ['/', '/first-stroke/', '/gallery.html', '/free/']:
            ctx, pg, errs = await page(b)
            r = await pg.goto(O + path); await pg.wait_for_timeout(900)
            check(r and r.ok and not [e for e in errs if 'supabase' not in e.lower() and 'fetch' not in e.lower()], f'{path} loads without script errors ({r.status if r else None}) {errs[:1]}')
            await ctx.close()
        # 2. adult: Studio works and never touches the main app's storage
        ctx, pg, errs = await page(b)
        await pg.goto(O + '/'); await pg.wait_for_timeout(300)
        await pg.evaluate('(v)=>{localStorage.setItem("ps-proto-v1",v);localStorage.setItem("ps-colors-v1","[1,2]")}', json.dumps(APP))
        before = await pg.evaluate('JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k=>!k.startsWith("psst-")).map(k=>[k,localStorage.getItem(k)])))')
        await pg.goto(O + '/studio/?test'); await pg.wait_for_timeout(500)
        check(await pg.evaluate('!!window.__studio') and not await pg.is_visible('.gate'), 'adult account: Studio opens')
        M = await pg.evaluate('__studio.V()'); box = await pg.locator('#view').bounding_box()
        S = lambda x, y: (box['x'] + M['a'] * x + M['c'] * y + M['e'], box['y'] + M['b'] * x + M['d'] * y + M['f'])
        await pg.mouse.move(*S(200, 300)); await pg.mouse.down(); await pg.mouse.move(*S(700, 500), steps=8); await pg.mouse.up(); await pg.wait_for_timeout(700)
        after = await pg.evaluate('JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k=>!k.startsWith("psst-")).map(k=>[k,localStorage.getItem(k)])))')
        keys = await pg.evaluate('Object.keys(localStorage).filter(k=>k.startsWith("psst-")).sort()')
        check(before == after, 'main app storage byte-identical after drawing in Studio')
        check(keys and all(k in ('psst-project-v2', 'psst-ui-v1') for k in keys), f'Studio writes only its own keys {keys}')
        check(await pg.evaluate('document.querySelector("meta[name=robots]").content') == 'noindex, nofollow', 'preview is noindex')
        check(await pg.evaluate('document.querySelector("a.home").getAttribute("href")') == '../', 'back link to the main site')
        check(not errs, f'no Studio errors {errs[:1]}')
        # main page still reads its own state after Studio was used
        errs.clear(); await pg.goto(O + '/'); await pg.wait_for_timeout(700)
        check(not [e for e in errs if 'supabase' not in e.lower() and 'fetch' not in e.lower()] and await pg.evaluate('!!localStorage.getItem("psst-project-v2")'), 'main app loads normally after Studio use; Studio drawing kept')
        await ctx.close()
        # 3. child mode: gate shown, Studio never loads, nothing written
        ctx, pg, errs = await page(b)
        await pg.goto(O + '/'); await pg.evaluate('(v)=>{localStorage.clear();localStorage.setItem("ps-proto-v1",v)}', json.dumps({**APP, 'mode': 'kid'}))
        await pg.goto(O + '/studio/?test'); await pg.wait_for_timeout(500)
        check(await pg.is_visible('.gate') and not await pg.evaluate('!!window.__studio') and await pg.evaluate('document.querySelectorAll("#view canvas").length') == 0, 'child mode: gentle gate, Studio not started')
        check(await pg.evaluate('Object.keys(localStorage).filter(k=>k.startsWith("psst-")).length') == 0 and await pg.evaluate('localStorage.getItem("ps-proto-v1")') == json.dumps({**APP, 'mode': 'kid'}), 'child mode: nothing written')
        check(await pg.evaluate('document.querySelector(".gate a").getAttribute("href")') == '../', 'child gate leads back to the Kids world')
        check(await pg.evaluate('document.querySelector(".app").inert && document.querySelector(".app").hidden && document.activeElement.matches(".gate a")'), 'child gate hides controls and focuses return')
        await ctx.close()
        # 4. unreadable main state blocks Studio without changing storage
        ctx, pg, errs = await page(b)
        await pg.goto(O + '/'); await pg.evaluate('()=>{localStorage.clear();localStorage.setItem("ps-proto-v1","{broken")}')
        await pg.goto(O + '/studio/?test'); await pg.wait_for_timeout(500)
        check(await pg.is_visible('.gate') and not await pg.evaluate('!!window.__studio') and await pg.evaluate('localStorage.getItem("ps-proto-v1")') == '{broken', 'unreadable main state: blocked, main data untouched')
        check(await pg.evaluate('document.querySelector(".app").inert && document.querySelector(".app").hidden && document.activeElement.matches(".gate a")'), 'gate hides and disables underlying controls; focus on return')
        check(await pg.evaluate('Object.keys(localStorage).filter(k=>k.startsWith("psst-")).length') == 0, 'unknown mode: no Studio writes')
        await ctx.close()
        # 5. top bar fits narrow phones
        for w in (320, 360, 393):
            ctx, pg, errs = await page(b, w, 740)
            await pg.goto(O + '/studio/'); await pg.wait_for_timeout(400)
            fits = await pg.evaluate('(()=>{const t=document.querySelector(".top");return t.scrollWidth<=t.clientWidth+1})()')
            check(fits and await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{w}px: top bar and page fit without scrolling')
            await ctx.close()
        # 6. valid import must not overwrite unreadable autosave
        ctx, pg, errs = await page(b)
        await pg.goto(O + '/studio/?test'); await pg.wait_for_timeout(500)
        valid = await pg.evaluate('__studio.studio.snapshot().project')
        await pg.evaluate('localStorage.setItem("psst-project-v2","{bad")')
        await pg.reload(); await pg.wait_for_timeout(500)
        await pg.locator('#restore-file').set_input_files({'name':'valid.json','mimeType':'application/json','buffer':json.dumps(valid).encode()})
        await pg.wait_for_timeout(800)
        check(await pg.evaluate('localStorage.getItem("psst-project-v2")') == '{bad', 'valid import leaves unreadable autosave intact')
        check('Autosave paused' in await pg.locator('#save').inner_text(), 'import remains explicitly unsaved')
        await ctx.close()
        # 7. robots
        ctx, pg, errs = await page(b)
        txt = await (await pg.goto(O + '/robots.txt')).text()
        check('Disallow: /studio/' in txt and 'Sitemap:' in txt, 'robots.txt keeps the preview out of search, sitemap unchanged')
        await ctx.close(); await b.close()
    bad = [m for ok, m in results if not ok]
    for ok, m in results: print(('PASS ' if ok else 'FAIL ') + m)
    print(f'{len(results) - len(bad)}/{len(results)} checks passed'); sys.exit(1 if bad else 0)
asyncio.run(main())
