from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 for engine in ("chromium","webkit"):
  browser=getattr(p,engine).launch()
  page=browser.new_page(viewport={"width":393,"height":851})
  page.goto("http://127.0.0.1:8765/world/perspective-city/")
  page.locator("#frog").click()
  face=page.locator("#scene [data-id=tower]").first
  points=face.get_attribute("points")
  fill=face.get_attribute("fill")
  page.locator("#light-toggle").click()
  assert page.locator("#scene").get_attribute("data-light")=="night"
  assert face.get_attribute("points")==points and face.get_attribute("fill")!=fill
  page.locator("#study").click()
  assert page.locator("#light-toggle").is_disabled()
  page.locator("#end-study").click()
  assert not page.locator("#light-toggle").is_disabled()
  page.locator("#light-toggle").click()
  assert face.get_attribute("fill")==fill
  browser.close()
print("Day/night geometry preservation passed")
