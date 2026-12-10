# V51 — gallery quality iteration (2026-12-10)

Status: implementation on QA branch only. 37 pure-logic and mocked-DOM checks passed in connector-side JavaScript evaluation. Browser, WebGL, device performance, independent visual comparison and Supabase security tests remain OPEN. No deployment, no payment activation, no promotion to main.

## V50 audit
V50 documented 24 static/pure-logic checks and an unapproved prototype. At start of V51, QA was 75 commits ahead of main; main SHA bc392287b4042531f363fdf9256013eef4ced554. Existing preview uses local original artwork blobs; the public viewer consumes approved public payloads. V49 backend migration was not executed. Preserve Dilara asset, main index, service worker, public viewer entry point and existing moderation model.

## Three reference products for this gallery iteration
- KUNSTMATRIX: https://www.kunstmatrix.com/en/changelog and https://www.kunstmatrix.com/en/info/faqs/how-can-i-provide-further-information-when-a-viewer-clicks-on-an-artwork — guided tours, artwork details, and information requests; V51 adds clearer artwork study, floor-plan selection and formatted asking prices, but no contact or checkout.
- Artsteps: https://www.artsteps.com/bot/bots.html and https://www.open.edu/openlearncreate/mod/page/view.php?id=239789 — guide points, independent exploration, map and keyboard interaction; V51 adds a compact selectable floor plan and bounded room movement.
- New Art City: https://info.newart.city/accessibility-on-new-art-city and https://info.newart.city/toolkit-features and https://info.newart.city/artist-onboarding-guide — accessible catalogue and spatial audio; V51 adds 2D catalogue, resilient fallback and selectable original ambient themes. V51 does not implement true spatial audio.
All ten work items use this reference set. Sources reviewed for feature comparison only, not hands-on ranking; no copied proprietary art.

| # | Work item | Implementation / evidence |
|---|---|---|
| 1 | Museum visual identity | Theme-scoped classic, modern, atelier palette, typography and responsive spacing; visual review open. |
| 2 | Artwork presentation | Frame trim and ceiling tracks; preserves portrait/landscape aspect ratios; no physically based shadows. |
| 3 | Study view | Expand image without cropping, close restores focus; mocked UI checks passed. |
| 4 | Accessible 2D catalogue | All selected works with metadata and asking prices, navigation to selected work; mocked checks passed. |
| 5 | Floor plan | Numbered selectable stops, actual left/right wall placement, current state; mocked selection check passed. |
| 6 | Room exploration | Forward/back and turn buttons, arrow-key alternative and bounded camera positions; walk bounds logic passed, WebGL interaction open. |
| 7 | Adaptive graphics | Auto DPR cap and economy toggle; pure checks passed, physical FPS open. |
| 8 | Render-on-demand | Camera transitions and texture updates invalidate frame; idle/hidden/catalogue rendering stops; runtime performance open. |
| 9 | Soundscape | Style default, three original synthesized selectable patterns, volume, opt-in, stop on background/exit; actual audio/browser checks open. |
| 10 | Failure recovery and QA | Empty state, failed library fallback, broken-image messaging, test room and persistent logic/UI checks; mocked empty/fallback checks passed, real decode/context loss open. |

## Files and verification
- gallery-3d-v50.js and gallery-3d-v50.css retain their historical filenames for private/public integration, now contain V51 code.
- gallery-demo-v51.html: isolated synthetic fixture, 0/1/6/8 works, mixed portrait/landscape, invalid JPEG fixture; no database or checkout.
- tests/gallery-v51.cjs: 37 checks passed by evaluating the same suite against fetched engine source in a JS isolate with a mock DOM. This is NOT browser execution. To rerun locally: `node tests/gallery-v51.cjs`.
- tests/gallery-v51-browser.cjs: prepared, NOT run. Serve repo at 127.0.0.1:8765 and install Playwright/Chromium to execute. Captures desktop/mobile viewport screenshots. Physical devices still required.
- No push-triggered workflow runs were returned for commit 4305704555d88c2c70ff4d51d7870646921c5653.
- No change to index.html, gallery.html, Dilara asset, SQL, service worker or main in V51.

## Release gate — HOLD
Reuse V50 rubric: visual quality 30%, navigation 20%, accessibility 15%, performance 15%, artwork presentation 10%, sound 10%. All numeric competitor and V51 scores remain unmeasured; no >=9/10 claim, no top-three rank. Run physical Android/iOS and desktop Chrome/Firefox; target 30 FPS on named low-memory Android, record Web Vitals and WCAG 2.2 AA review. Test browser back, focus, reduced motion, no audio overlap, idle memory, WebGL failure, real-image uploads and private/public preview. Execute V49 SQL in a test Supabase instance and test moderation, auth, privacy, unpublish. No public rollout or live payment until measured weighted score >=9/10 and top-three of four, evidence and owner approval.
