from playwright.sync_api import sync_playwright
import json
BASE="http://127.0.0.1:8765/world/perspective-city/"
with sync_playwright() as p:
 for engine in ("chromium","webkit"):
  browser=getattr(p,engine).launch()
  for w,h in [(320,640),(393,851),(1280,800)]:
   page=browser.new_page(viewport={"width":w,"height":h})
   errors=[]
   page.on("pageerror",lambda e:errors.append(str(e)))
   page.goto(BASE)
   page.locator("#architecture-toggle").click()
   assert page.locator("#frog").get_attribute("aria-pressed")=="true"
   assert page.locator("[data-building=tower]").inner_text()=="My model"
   before=page.locator("#scene [data-id=tower]").first.get_attribute("points")
   page.locator("#arch-height").evaluate("(e)=>{e.value=24;e.dispatchEvent(new Event('input'))}")
   page.locator("#arch-floors").evaluate("(e)=>{e.value=8;e.dispatchEvent(new Event('input'))}")
   page.locator("#arch-material").select_option("brick")
   assert "24 m" in page.locator("#arch-status").inner_text()
   assert before!=page.locator("#scene [data-id=tower]").first.get_attribute("points")
   page.locator("#map").click()
   page.locator("#street").click()
   assert "My model" in page.locator("#status").inner_text()
   with page.expect_download() as d:
    page.locator("#arch-export").click()
   data=json.loads(d.value.path().read_text())
   assert data["height"]==24 and data["floors"]==8 and data["material"]=="brick"
   page.locator("#arch-height").evaluate("(e)=>{e.value=3;e.dispatchEvent(new Event('input'))}")
   assert page.locator("#arch-export").is_disabled()
   page.locator("#arch-reset").click()
   assert "12 m" in page.locator("#arch-status").inner_text()
   page.locator("#study").click()
   assert page.locator("#arch-height").is_disabled()
   page.locator("#end-study").click()
   assert not page.locator("#arch-height").is_disabled()
   page.locator("#architecture-toggle").click()
   assert page.locator("[data-building=tower]").inner_text()=="Artist Tower"
   assert page.evaluate("localStorage.length + sessionStorage.length")==0
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
   assert not errors,errors
   page.close()
  browser.close()
print("CAM-07: 6 browser configurations passed")
