from playwright.sync_api import sync_playwright
import json
BASE="http://127.0.0.1:8765/world/"
ink=[{"color":"#263d40","width":7,"points":[[40,60],[180,300],[310,60]]}]
raw=json.dumps({"version":1,"plots":{"0":{"name":"<b>My house</b>","ink":ink}}})
with sync_playwright() as p:
 for engine in ("chromium","webkit"):
  browser=getattr(p,engine).launch()
  for width,height in [(320,640),(393,851),(1280,800)]:
   page=browser.new_page(viewport={"width":width,"height":height})
   errors=[]
   page.on("pageerror",lambda e:errors.append(str(e)))
   page.goto(BASE+"perspective-city/")
   page.evaluate("(v)=>localStorage.setItem('ps-city-builder-v3',v)",raw)
   page.goto(BASE+"perspective-city/?plot=0")
   page.locator("#my-art-preview path").wait_for()
   assert page.locator("#my-art-title").inner_text()=="<b>My house</b>"
   assert page.locator("#my-art-title b").count()==0
   assert page.locator("#my-art-preview path").get_attribute("d")=="M40 60L180 300L310 60"
   page.locator("#frog").click()
   assert page.locator("#my-art").is_visible()
   page.locator("#study-original").click()
   assert page.locator("#scene [data-family]").count()==0
   assert page.locator("#scene path").count()==1
   assert page.locator("#scene").get_attribute("aria-label")=="Study of your saved original artwork"
   page.locator("#end-study").click()
   assert page.locator("#frog").get_attribute("aria-pressed")=="true"
   assert page.locator("#back-world").get_attribute("href")=="../?studyPlot=0"
   assert page.evaluate("localStorage.getItem('ps-city-builder-v3')")==raw
   assert page.evaluate("localStorage.length")==1
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
   page.goto(BASE+"perspective-city/?plot=1")
   assert page.locator("#study-original").is_disabled()
   page.goto(BASE+"perspective-city/?plot=18")
   assert not page.locator("#my-art").is_visible()
   page.goto(BASE+"?studyPlot=0")
   page.locator("#city-study-plot").wait_for()
   assert page.locator("#city-plot-heading").inner_text()=="<b>My house</b>"
   page.locator("#city-study-plot").click()
   page.wait_for_url("**/perspective-city/?plot=0")
   page.locator("#my-art-preview path").wait_for()
   assert page.locator("#my-art-preview path").get_attribute("d")=="M40 60L180 300L310 60"
   assert page.evaluate("localStorage.getItem('ps-city-builder-v3')")==raw
   assert not errors,errors
   page.close()
  browser.close()
print("Original art view: 6 browser configurations passed")
