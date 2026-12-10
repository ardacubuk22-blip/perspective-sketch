# Perspective Sketch — Global Quality Gate
Owner direction, 2026-12-10: target a top-three product in the relevant domain. This is an aspiration, not a verified rank.

## Before each feature
Research at least three relevant leading reference products or standards. Document links, current observations, strengths, gaps and original design decisions. Select benchmarks based on the actual feature (not a popularity ranking). No copying proprietary artwork or UI. Do not expand scope if a core workflow fails.

## Reference set for V39
- Tiny Glade — visual atmosphere and procedural architecture: https://store.steampowered.com/app/2198150/Tiny_Glade/
- Townscaper — joyful, immediate construction: https://store.steampowered.com/app/1291340/Townscaper/
- New Art City — browser-based 3D art exhibition: https://www.newart.city/
- DrawDojo — interactive drawing feedback: https://www.drawdojo.com/

## Acceptance targets, not measured outcomes
Visual design, usability, original art direction, educational accuracy and functional completeness: aim for 9/10 with side-by-side review and representative user tasks; report rubric and evidence. Test on mobile and desktop, including a low-spec Android device. Target sustained 30 FPS during interaction on a named reference mobile device, record frame times and hardware. Web Vitals p75 (mobile and desktop): LCP <=2.5s, INP <=200ms, CLS <=0.1; https://web.dev/articles/vitals . Aim for WCAG 2.2 AA, keyboard alternatives and 44px touch controls where feasible; https://www.w3.org/TR/WCAG22/ . Test persistence, failure recovery, reduced motion, and regression of existing projects. No unsupported global-rank or quality claims. A failed or unmeasured gate remains open; iterate in beta, no production promotion without owner approval and evidence. Record benchmark and results in PROJECT_MASTER.md.

## V39 gate
Public reference descriptions reviewed; no direct hands-on side-by-side or independent ratings. Native WebGL 3D prototype, same local district data, orbit/zoom, static directional face shading, day/evening palettes, low-power context, capped pixel ratio, draw-on-demand and 2.5D fallback. No shadow maps, physically based materials, interiors, direct 3D editing or free 3D movement. Visual parity, FPS, accessibility and device/browser gates OPEN. Prototype only, not production release.

## V40 quality iteration
Owner prefers full-screen, elegant minimal interface. Benchmark sources rechecked: Tiny Glade and Townscaper official Steam listings, New Art City toolkit https://info.newart.city/toolkit-features , MDN https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices . Automated Chromium portrait and desktop viewport checks required before beta deployment; artifacts for visual review. Emulation is not physical-device evidence. No claiming parity without review; V40 gate remains open.

## V41 mentor benchmark
DrawDojo https://www.drawdojo.com/ (guided practice); Passpartout 2 https://www.flamebaitgames.com/presskit/sheet.php?p=Passpartout+2 (artist studio and progression); New Art City https://info.newart.city/about/ (online art exhibition). Original atelier art, calm readable interface, clear distinction between scripted art guidance and therapy. Browser acceptance: enter atelier, topic change, start daily exercise, back to atelier, no errors. Full lesson completion also covered in smoke test. No claimed top-three rank. Portrait likeness approved by owner, not yet bundled; physical device and visual gates remain open.

## V42 benchmark and gate
DrawDojo https://www.drawdojo.com/ guided practice; Passpartout 2 https://store.steampowered.com/app/1571100/ artistic studio interaction; Animal Crossing https://play.nintendo.com/news-tips/tips-tricks/animal-crossing-new-horizons-neighbors-tips/ character interaction. Score-based coaching, no fake facial motion. CI checks room controls, mission completion, recorded score, existing 3D smoke path. Visual parity and physical phone measurements still open.

## V43 benchmark
Animal Crossing official neighbor interactions https://play.nintendo.com/news-tips/tips-tricks/animal-crossing-new-horizons-neighbors-tips/ ; Passpartout 2 official press kit https://www.flamebaitgames.com/presskit/sheet.php?p=Passpartout+2 ; Apple motion guidance https://developer.apple.com/design/human-interface-guidelines/motion and game accessibility https://developer.apple.com/design/human-interface-guidelines/designing-for-games . Use purposeful motion and local fallback. V43 checks default image decoding, focus mode, expression selection and prior mission regression on portrait/desktop viewport. Physical device, cinematic quality and facial animation remain open.

## V44 portfolio benchmark
Behance project creation and profile avatar https://help.behance.net/hc/en-us/articles/204483684-Guide-Create-Publish-A-Project and https://help.behance.net/hc/en-us/articles/204483784-Guide-Profile-Avatar ; ArtStation mobile artwork upload https://help.artstation.com/en/articles/16155187-how-to-upload-your-artwork-on-the-iphone-ipad-app ; MDN storage quota/eviction https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria . Local prototype, no public visibility or genuine accounts. Browser gate includes actual upload/edit/reload/delete; visual and physical-device gates open.


## DNA-01 — structural refinement
GP-04 production Pages run 48638543893 succeeded. Owner authorized product-tree-first refinement. 35 named views mapped; five existing tabs, four-tab candidate not accepted pending comparative tasks. New feature expansion paused. No app/data changes. See docs/studio/product-root-dna01.md and product-tree-dna01.json. Source inventory verified; Chromium baseline test prepared, human comparison pending.


## DNA-02 — entry clarity and baseline repair
DNA-01 CI 48641016574 failed at a hidden global nav control inside immersive World. Corrected test to use city exit. Candidate shortens setup presentation while preserving choices, selection and state, and adds three-viewport/three-path first-stroke browser test. Five-tab navigation unchanged. See docs/studio/entry-refinement-dna02.md. No production changes; CI and human evidence pending.


## DNA-04 — Learn hierarchy / main repository only (2026-12-11)
DNA-02 production Pages run 48649435858 succeeded. DNA-03 final isolated CI 48647051904 passed 36 scripted paths; four and five tabs tied on taps. Decision: keep five tabs, retain direct Play, do not ship trial. Owner delegated design and requested no separate beta updates. New work stays in main repository, isolated local-browser CI before merge; no separate Pages preview. Adult Learn prioritizes Foundation/next lesson; optional skill practice stays one tap away, with shorter labels, course map and original progress. Child unchanged. No new geometry, data or features. Human/stylus acceptance remains open.
