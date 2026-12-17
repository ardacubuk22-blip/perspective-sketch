"""Run with Playwright and a local server at the repository root on port 8765."""
import os
from playwright.sync_api import sync_playwright

base = os.getenv("STUDY_URL", "http://127.0.0.1:8765/preview/horizon/")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN") or None)
    for width, kids in [(360, True), (1280, False)]:
        page = browser.new_page(viewport=dict(width=width, height=790))
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(base)
        if kids:
            page.select_option("#mode", label="Kids")
        for index, key in enumerate(["", "road", "volume", "windows-doors", "first-house"]):
            if key:
                page.goto(base + "chapter.html#" + key)
                page.wait_for_function("id => i === id", arg=index-1)
                page.evaluate("n=1;save();update()")
            pixels = page.evaluate("document.querySelector('#paper')?.toDataURL()")
            state = page.evaluate("JSON.stringify(localStorage)")
            page.click("#film-open" if key else "#watch")
            for control in ["play", "play", "next", "back", "next", "next"]:
                page.click("#film-" + control)
            assert page.locator("#film").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
            page.click("#film-next" if key else "#film-exit")
            page.wait_for_function("!document.querySelector('#film').open")
            assert page.evaluate("JSON.stringify(localStorage)") == state
            if key:
                assert page.evaluate("paper.toDataURL()") == pixels
                page.evaluate("n=lessons[i].steps.length;save();update()")
            else:
                page.click("#watch")
                for _ in range(3):
                    page.click("#film-next")
                page.wait_for_function("phase === 1")
                page.evaluate("phase=6;render()")
            result = page.locator("#growth" if key else "#plot-result")
            image = result.locator("canvas")
            after = image.evaluate("c=>c.toDataURL()")
            result.get_by_text("Before this lesson", exact=True).click()
            assert after != image.evaluate("c=>c.toDataURL()")
            result.locator("button").first.click()
            assert after == image.evaluate("c=>c.toDataURL()")
            assert not errors, errors
        page.close()
        print(width, "PASS")
