from playwright.sync_api import sync_playwright, expect
import json
BASE="http://127.0.0.1:8765/world/"
with sync_playwright() as p:
 for engine in ("chromium","webkit"):
  browser=getattr(p,engine).launch()
  for w,h in [(393,851),(1280,800)]:
   page=browser.new_page(viewport={"width":w,"height":h})
   page.goto(BASE+"perspective-city/")
   original=json.dumps({"version":1,"plots":{"0":{"name":"House","ink":[{"color":"#263d40","width":7,"points":[[10,20],[100,200]]}]}}})
   page.evaluate("(v)=>localStorage.setItem('ps-city-builder-v3',v)",original)
   page.reload()
   page.locator("#architecture-toggle").click()
   assert page.locator("#model-plot option").count()==7
   page.locator("#model-plot").select_option("1")
   page.locator("#arch-height").evaluate("(e)=>{e.value=18;e.dispatchEvent(new Event('input'))}")
   page.locator("#model-place").click()
   assert "Model placed" in page.locator("#model-status").inner_text()
   assert page.evaluate("JSON.parse(localStorage.getItem('ps-city-architecture-v1')).plots[1].height")==18
   page.locator("#back-world").click()
   page.locator("[data-plot-model='1']").wait_for()
   assert page.locator("#city-model-plot").inner_text()=="View 3D model"
   page.locator("#city-model-plot").click()
   page.wait_for_url("**/perspective-city/?plot=1&model=1")
   expect(page.locator("#arch-status")).to_contain_text("18 m",timeout=10000)
   assert page.locator("#frog").get_attribute("aria-pressed")=="true"
   page.locator("#street").click()
   assert "My model" in page.locator("#status").inner_text()
   page.once("dialog",lambda d:d.accept())
   page.locator("#model-remove").click()
   assert "Model removed" in page.locator("#model-status").inner_text()
   assert page.evaluate("localStorage.getItem('ps-city-builder-v3')")==original
   assert page.evaluate("Object.keys(JSON.parse(localStorage.getItem('ps-city-architecture-v1')).plots).length")==0
   page.close()
  browser.close()
print("Placement: 4 browser configurations passed")
