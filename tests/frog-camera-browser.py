import os
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE = os.environ.get("FROG_BASE", "http://127.0.0.1:8765/shared-street/frog-camera/")
OUT = Path("artifacts/frog-camera")
OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    for engine in ("chromium", "webkit"):
        browser = getattr(p, engine).launch()
        for w,h in [(320,640),(393,851),(768,1024),(1280,800)]:
            page = browser.new_page(viewport={"width":w,"height":h}, device_scale_factor=1, has_touch=w<800)
            errors, external = [], []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("request", lambda r: external.append(r.url) if not r.url.startswith(BASE) else None)
            page.goto(BASE)
            page.locator("#scene [data-id='tower']").wait_for()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator("[data-building='east']").click()
            page.screenshot(path=str(OUT / f"{engine}-{w}-map.png"),full_page=True)
            page.locator("#frog").click()
            page.locator("[data-facade='window']").first.wait_for()
            assert page.locator("[data-facade='window']").count() >= 60
            assert page.locator("[data-building='east']").get_attribute("aria-pressed") == "true"
            assert page.locator("#scene").bounding_box()["width"] >= w*.9
            assert page.locator("#scene").bounding_box()["height"] >= h*.6
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.screenshot(path=str(OUT / f"{engine}-{w}-frog.png"),full_page=True)
            page.locator("#guides").click()
            assert page.locator("#guides").get_attribute("aria-pressed") == "true"
            assert "VP" in page.locator("#status").inner_text()
            page.screenshot(path=str(OUT / f"{engine}-{w}-guides.png"),full_page=True)
            page.locator("#street").click()
            assert page.locator("#street").get_attribute("aria-pressed") == "true"
            assert "two-point" in page.locator("#status").inner_text()
            assert "VP 3 is at infinity" in page.locator("#status").inner_text()
            assert page.locator("[data-building='east']").get_attribute("aria-pressed") == "true"
            assert page.locator("#prev").is_disabled()
            page.screenshot(path=str(OUT / f"{engine}-{w}-street.png"),full_page=True)
            page.locator("#next").click()
            assert "2 / 3" in page.locator("#station").inner_text()
            page.locator("#frog").click()
            assert "2 / 3" in page.locator("#station").inner_text()
            assert "three-point" in page.locator("#status").inner_text()
            page.locator("#map").click()
            assert not page.locator("#walk").is_visible()
            page.locator("#street").click()
            assert "2 / 3" in page.locator("#station").inner_text()
            page.locator("#next").click()
            assert page.locator("#next").is_disabled()
            page.locator("#map").click()
            assert page.locator("[data-building='east']").get_attribute("aria-pressed") == "true"
            assert page.locator("#guides").is_disabled()
            assert page.evaluate("localStorage.length + sessionStorage.length") == 0
            assert not errors, errors
            assert not external, external
            page.close()
        browser.close()
print("CAM-04 browser checks passed: 8 device/engine combinations")
