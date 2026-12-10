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


## Recovery result (2026-12-10)
GD-02 beta run 48633584796 attempt 1 succeeded; checkout 7bc280e42ea42a8427d149a4af7b34f60439c4c2, job 149463760584, Pages artifact 16450392426, visual QA artifact 16450872285. Browser and disposable PostgreSQL gates passed; 23 GD-02 checks passed. Direct domain smoke unavailable; physical device, visual and learning gates remain open. Reconcile onto main 9339c56c5645b890de59450ff5b03e7e9b9a065a without changing tested app blobs. Online creator remains disabled.



## GP-04 — offline shell reliability and evidence (2026-12-10)
GP-03 integrated beta run 48635953260 succeeded. GP-04 candidate caches the 14 local entry CSS/JS assets with the app shell, requires a successful core install before activation, preserves beta cache namespaces, avoids persisting query-string navigation responses, and refreshes known shell files online with offline fallback. Unit and browser regression scripts prepared; integrated CI and real-device evidence pending. Production security metadata reviewed read-only; remediation remains open, no sensitive details published. No geometry, storage schema, city, audio or account activation changes.
