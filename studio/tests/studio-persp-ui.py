# Claude: page fit, vanishing points on the horizon, 1-5 point modes, stylus point budget.
import asyncio, sys, math
from playwright.async_api import async_playwright
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/studio/index.html').split('?')[0] + '?test&page=auto'
results = []
def check(ok, msg): results.append((bool(ok), msg))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w, h, mob in [(393, 851, True), (1280, 900, False)]:
            c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=mob, is_mobile=mob); pg = await c.new_page()
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
            tag = f'{w}x{h}'
            box = await pg.locator('#view').bounding_box(); V = await pg.evaluate('__studio.V()')
            P = await pg.evaluate('(()=>{const p=__studio.studio.snapshot().project;return [p.width,p.height]})()')
            area = (P[0] * V['a']) * (P[1] * V['a']) / (box['width'] * box['height'])
            check(area > (.75 if mob else .5), f'{tag}: new page {P[0]}x{P[1]} fills {area:.0%} of the drawing area')
            # 2-point: drag VP1 far up/down in edit mode; both VPs stay on one horizon
            await pg.click('.bar [data-sheet=persp]'); await pg.click('[data-mode="2"]'); await pg.click('#edit')
            await pg.evaluate('document.querySelectorAll(".sheet:not([hidden]) [data-close]").forEach(b=>b.click())')
            g = await pg.evaluate('__studio.studio.snapshot().project.geometry')
            x, y = await pg.evaluate('(([x,y])=>__studio.toClient(x,y))', [g['vps'][0]['x'], g['vps'][0]['y']])
            await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 30, y - 120, steps=6); await pg.mouse.up()
            g = await pg.evaluate('__studio.studio.snapshot().project.geometry')
            check(g['vps'][0]['y'] == g['vps'][1]['y'] == g['horizon'], f"{tag}: after dragging VP1, VP1, VP2 and horizon share y={g['horizon']:.1f}")
            await pg.click('.bar [data-sheet=persp]'); await pg.click('#edit'); await pg.evaluate('document.querySelectorAll(".sheet:not([hidden]) [data-close]").forEach(b=>b.click())')
            # zoom + rotate: off-screen markers must sit on the drawn horizon line
            await pg.evaluate('''(()=>{const V=__studio.V(),a=.4,k=3,c=Math.cos(a)*k,s=Math.sin(a)*k;__studio.setView({a:V.a*c,b:V.a*s,c:-V.a*s,d:V.a*c,e:V.e*1,f:V.f})})()''')
            await pg.wait_for_timeout(100)
            on = await pg.evaluate('''(()=>{const g=__studio.studio.snapshot().project.geometry,V=__studio.V();const S=(x,y)=>({x:V.a*x+V.c*y+V.e,y:V.b*x+V.d*y+V.f});
              const a=S(-1e4,g.horizon),b=S(1e4,g.horizon);const ok=[];for(let i=0;i<2;i++){const m=__studio.marker(i);const d=Math.abs((b.x-a.x)*(a.y-m.y)-(a.x-m.x)*(b.y-a.y))/Math.hypot(b.x-a.x,b.y-a.y);ok.push([m.off,d])}return ok})()''')
            check(all(d < .5 for _, d in on), f'{tag}: rotated and zoomed, both VP markers lie on the horizon (px off: {[round(d,2) for _, d in on]})')
            await pg.click('#fit')
            # all five modes available and draw guides without errors
            for m in range(1, 6):
                await pg.click('.bar [data-sheet=persp]'); await pg.click(f'[data-mode="{m}"]'); await pg.click('.bar [data-sheet=persp]'); await pg.wait_for_timeout(80)
                gm = await pg.evaluate('__studio.studio.snapshot().project.geometry.mode')
                ink = await pg.evaluate('(()=>{const c=document.querySelector("canvas[data-layer=guides]"),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n})()')
                check(gm == m and ink > 2000, f'{tag}: {m}-point mode active with guides drawn ({ink} px)')
            check(await pg.is_disabled('#edit'), f'{tag}: Move points disabled in 5-point (no movable points)')
            await pg.click('.bar [data-sheet=persp]'); await pg.click('[data-mode="1"]'); await pg.click('.bar [data-sheet=persp]')
            # stylus-rate input: 240 Hz samples over a slow stroke are thinned, shapes still commit
            n0 = await pg.evaluate('__studio.studio.snapshot().project.layers[0].strokes.length')
            V = await pg.evaluate('__studio.V()')
            S = lambda x, y: (box['x'] + V['a'] * x + V['c'] * y + V['e'], box['y'] + V['b'] * x + V['d'] * y + V['f'])
            await pg.mouse.move(*S(200, 600)); await pg.mouse.down()
            for k in range(1, 481): await pg.mouse.move(*S(200 + k * .5, 600 + k * .3))     # 480 tiny steps, like 2 s at 240 Hz
            await pg.mouse.up(); await pg.wait_for_timeout(100)
            st = await pg.evaluate('__studio.studio.snapshot().project.layers[0].strokes.at(-1)')
            check(len(st['raw']) < 160 and abs(st['points'][-1]['x'] - 440) < 1.5, f"{tag}: slow 480-sample stroke stored as {len(st['raw'])} points, end kept")
            check(not errs, f'{tag}: no page errors {errs[:1]}')
            await c.close()
        await b.close()
    bad = [m for ok, m in results if not ok]
    for ok, m in results: print(('PASS ' if ok else 'FAIL ') + m)
    print(f'{len(results) - len(bad)}/{len(results)} checks passed'); sys.exit(1 if bad else 0)
asyncio.run(main())
