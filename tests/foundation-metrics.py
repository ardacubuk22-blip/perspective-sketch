"""Run from project root. Intercept every request, including analytics."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

origin='https://perspective-sketch.com'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':393,'height':851},service_workers='block')
    calls=[]
    def route(r):
        u=urlsplit(r.request.url)
        path=Path(u.path.lstrip('/') or 'index.html')
        if u.hostname=='perspective-sketch.com' and path.is_file() and path.resolve().is_relative_to(Path.cwd()):
            return r.fulfill(path=path)
        calls.append(u.hostname)
        r.abort()
    page.route('**/*',route)
    page.goto(origin)
    page.evaluate("S.mode='adult';fdStart();render()")
    assert 'www.googletagmanager.com' not in calls
    page.get_by_text('Allow analytics (18+)',exact=True).click(timeout=2500)
    events=lambda:page.evaluate("()=> (window.dataLayer||[]).filter(x=>x[0]==='event'&&x[1].startsWith('foundation_')).map(x=>x[1])")
    page.evaluate('render();render()')
    assert events()==['foundation_view_depth'], events()
    page.locator('[data-act=fdobserve]').click()
    assert events()[-2:]==['foundation_continue_depth','foundation_view_lines']
    page.evaluate('fdAcceptLine();render();fdAcceptLine();render();render()')
    assert events().count('foundation_solve_lines')==1
    page.locator('[data-act=fdnext]').click()
    assert events()[-2:]==['foundation_continue_lines','foundation_view_point']
    page.evaluate('fdPick(0);render()')
    assert 'foundation_solve_point' not in events()
    before=events()
    page.evaluate("psGaSet('no');fdPick(1);render()")
    assert events()==before
    page.evaluate("S.mode='kid';psGaSet('yes');fdStart();render()")
    assert events()==before
    assert calls.count('www.googletagmanager.com')==1
    page.evaluate("S.mode='adult';save();psGaSet('yes')")
    calls.clear()
    page.goto(origin+'/?qa=1')
    page.goto(origin)
    page.evaluate('fdStart();render()')
    assert not events() and not {'www.googletagmanager.com','gc.zgo.at'}.intersection(calls)
    print('PASS: consent, deduplication, transitions, retry, withdrawal, kids and QA')
    browser.close()
