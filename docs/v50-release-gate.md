# V50 — ten-task release gate

Status: implemented prototype on QA branch; NOT internationally approved, NOT deployed.

| Work item | Implementation |
|---|---|
| 1. Three references | KUNSTMATRIX, Artsteps, New Art City |
| 2. 3D room | Three.js using repository-local library |
| 3. Three styles | classic, modern, atelier |
| 4. Real artwork | textures from selected local originals or approved public payload; aspect ratio preserved |
| 5. Guided navigation | next/previous, individual stops, overview, automatic tour |
| 6. Accessible controls | keyboard, touch swipe, reduced motion, labelled controls, 2D fallback |
| 7. Sound | three original synthesized themes; opt-in, volume, stop on exit/hidden; isolate from app soundtrack |
| 8. Integration | private preview and approved public gallery; no publication changes |
| 9. Demo | gallery-demo-v50.html with six synthetic studies; no database |
| 10. QA | 24 static/pure-logic checks passed in connector-side JS evaluation; real browser QA outstanding |

## International comparison
- KUNSTMATRIX: https://www.kunstmatrix.com/en/changelog and https://www.kunstmatrix.com/en/info/faqs/how-can-i-provide-further-information-when-a-viewer-clicks-on-an-artwork
- Artsteps guided navigation: https://www.open.edu/openlearncreate/mod/page/view.php?id=239789
- New Art City: https://info.newart.city/accessibility-on-new-art-city/ and https://info.newart.city/virtual-curation-strategies

Feature comparison is not a ranking. Current V50 lacks free walking, custom spatial audio, physically based shadows, rich artwork metadata, and validated WebGL/mobile performance. No 9/10 or top-three claim is justified.

## Required tests before promotion
- Run demo and private preview on Android Chrome (low-memory phone), iOS Safari, desktop Chrome and Firefox. Check 0, 1 and 8 works, portrait and landscape, image load errors, WebGL loss, exit/re-entry and browser back.
- Verify scene proportions, font/contrast, focus, keyboard traversal, touch controls, camera transitions, reduced-motion mode, sound overlap, background tab, memory and frame rate.
- Run V49 SQL migration in a test Supabase instance and test verified auth, anonymous access denied, pending/private galleries inaccessible, moderation, public link and unpublish.
- Compare three competitor products on the same devices and content. Score independently for visual quality (30%), navigation (20%), accessibility (15%), performance (15%), artwork presentation (10%), sound (10%). Approve only if measured weighted score >=9/10 AND ranks in top three of the four products. Record evidence; otherwise iterate.
- No live payment. No real publication or deployment until approval.
