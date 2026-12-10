# V52 — isolated cinematic gallery iteration
Owner approved continuing V51 development, not a waiver of the release gate. V52 remains isolated from the main app and V51 viewer; synthetic demo only. No deployment, no backend or payment change.

## Reference review
- KUNSTMATRIX LUMI and ARTEMIS: https://marketplace.kunstmatrix.com/product/3d-spaces/lumi and https://marketplace.kunstmatrix.com/product/3d-spaces/artemis — differentiated gallery lighting and day/night environments.
- Artsteps: https://blog.artsteps.com/how-to-present-your-art-portfolio-in-a-virtual-exhibition-bb9b2cfc1a3a — smooth walkthrough and presentation; preserve visitor controls during cinema mode.
- New Art City: https://info.newart.city/audio-in-new-art-city and https://info.newart.city/game-engines-new-art-city — spatial sound and light/shadow tradeoffs for web accessibility.
These references were reviewed from public descriptions, not scored or hands-on tested.

## Ten implemented improvements
1. Day, evening and museum light profiles; switching without reloading.
2. Directional light color and ambient/hemisphere intensity per profile.
3. Selected artwork spotlight with one 512px soft shadow map, only in auto mode at viewport >=600px.
4. Economy mode and narrow viewport disable shadow maps.
5. Cinema layout, larger canvas, dark palette, preserved controls and Escape exit.
6. Stereo pan based on camera orientation relative to selected artwork; not HRTF or multichannel sound.
7. Distance-dependent gain with optional stereo disable and existing opt-in audio.
8. Texture resizing to 1536px maximum dimension, preserving original aspect; study image still original.
9. Cinema exits on catalogue/failure; resource cleanup, invalid texture-dimension guard.
10. Isolated V52 demonstration plus logic/mock DOM suite and browser acceptance script.

## Evidence
56 tests passed via connector JavaScript isolate against fetched source (pure math and mock DOM, including V51 regressions). Actual node command and browser script not executed in this session. WebGL shadow quality, audio playback, texture resampling performance and cinema appearance are unverified. New Art City has richer spatial audio; V52 is only camera-relative stereo. No actual user artwork or database was used.
Files: gallery-3d-v52.js, gallery-3d-v52.css, gallery-demo-v52.html, tests/gallery-v52.cjs, tests/gallery-v52-browser.cjs.
Existing app and V51 filenames unchanged. V52 is not integrated into the game yet.

## Release HOLD
Same V50/V51 weighted rubric (visual 30%, navigation 20%, accessibility 15%, performance 15%, artwork 10%, sound 10%). No measured 9/10 or top-three claim. Real browser acceptance, physical devices, comparative evaluation and Supabase test remain mandatory. No production release or payments.
