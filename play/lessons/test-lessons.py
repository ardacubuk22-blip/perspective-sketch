"""Run from repo root with python -m http.server 8765 and Playwright."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as engine:
    browser = engine.chromium.launch(executable_path=os.getenv('CHROME'), args=['--disable-webgl'])
    page = browser.new_page(reduced_motion='reduce')
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    for width, height in [(740,360),(360,740)]:
        page.set_viewport_size(dict(width=width,height=height))
        for level in range(4,13):
            page.goto(f'http://127.0.0.1:8765/play/level-{level}/')
            page.click('#go')
            assert page.is_hidden('#gl')
            for i in range(page.evaluate('__lesson.steps.length')):
                page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
                kind, pts = page.evaluate("""()=>{
                    const {steps,st,S}=__lesson,s=steps[st.i];
                    return [s.type,s.type==='given'?[]:s.type==='curve'?Array.from({length:73},(_,k)=>S(s.circle.c.map((v,j)=>v+s.circle.r*[Math.cos(k*Math.PI/36),0,Math.sin(k*Math.PI/36)][j]))):
                        s.type==='line'?[S(s.a),S(s.b)]:[S(s.at||{vp:s.dir})]]
                }""")
                for pt in pts:
                    assert page.evaluate('p=>document.elementFromPoint(p.x,p.y)?.id==="ink"',pt), (level,i,pt,width)
                if kind=='given':
                    page.click('#cont')
                elif kind in ('vp','tap'):
                    page.mouse.click(**pts[0])
                else:
                    def trace(path):
                        page.mouse.move(**path[0])
                        page.mouse.down()
                        for point in path[1:]:
                            page.mouse.move(**point)
                        page.mouse.up()
                    if kind=='curve':
                        for _ in range(2):
                            trace(pts[:59])
                            assert page.evaluate('__lesson.st.i')==i
                        assert page.evaluate('__lesson.st.hints')==1
                    trace(pts)
                assert page.evaluate('__lesson.st.i')==i+1,(level,i,pts[:2],page.inner_text('#notice'))
            assert page.evaluate('__lesson.st.done && !document.querySelector("#result").inert')
            assert not errors, errors
            print(width,level,'ok',flush=True)
    browser.close()
