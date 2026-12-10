# A04 — Architecture baseline and release recovery
Snapshot 2a526c4ea2fe90d6f4fbff03d805657279f619ab, 2026-12-10. Recursive Git tree not truncated. Production Pages run 48633019507 succeeded. These are repository blob sizes, not network transfer, compressed size, initial page load or device memory.
- 562 files, 67999498 bytes in Git tree.
- index.html: 993644 bytes; largest inline script 804,685 characters (script tags included).
- Audio: 431 files, 62,050,157 bytes; loaded as Audio on demand in observed lesson paths, some small SFX explicitly preloaded. Do not infer all audio downloads on entry.
- JavaScript files: 762,227 bytes, including local three-r128.min.js 603,445 bytes. Six external script tags in entry markup. Three.js load behavior and actual requests need runtime measurement.
- CSS files: 54,932 bytes; seven local entry styles and remote Google Fonts stylesheet.
- Images: 717,775 bytes; other assets and HTML remain in tree.
## Boundaries
index.html owns rendering, route actions, state, lesson data, geometry, local artwork and legacy services. game-ui-v53.js UI; game-progress-v54.js deterministic XP; city-immersive-v55.js city controls; living-world-v56.js ambient venues; creator-network-v58.js staged creator client; canvas-focus-v60.js layout; art-direction-cd01.css visual tokens; gallery-3d-v50/v52 separate gallery experiments; sw.js service worker. Preserve existing API names and state contracts; extract pure functions in reviewed increments with regression and no mass rewrite.
## Risks and next measurements
P0: initial transfer and parse time, long tasks, frame-time, peak memory, touch/stylus, offline consistency. Current service worker caches selected images/audio/lib assets, not all root JS/CSS; cached page alone does not guarantee complete offline behavior. Audit versioned asset consistency before changing cache; preserve beta namespace. No mass precaching of all 431 audio files. Runtime performance target from GD-01; measure on named physical devices and do not report simulated FPS as hardware evidence.
## Release incident
GD-02 run 48629764116 attempt 1: browser and SQL passed; deploy-pages artifact lookup reported none. Attempt 2: browser passed; deploy-pages reported 2 matching github-pages artifacts. Retrying unchanged again is inappropriate. Beta workflow d9b1b7a8f1c1d81d8f720ad4eb614737bc070e7a now uploads unique per-run/attempt names, checks exactly one ID and supplies identical artifact_name to deployment. New run 48633584796 in progress when recorded. No merge until verified; do not remove artifact verification or bypass browser tests. Docs only in this commit; production app logic unchanged.
