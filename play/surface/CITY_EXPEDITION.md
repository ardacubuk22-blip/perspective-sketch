# Artist City Expedition — experimental milestone

The 23 December city added four museums, bus travel, full-screen paintings and street painting. This preview deliberately keeps the existing city and adds a compact game loop.

- **Artist Passport:** six missions, 360 XP in total, four distinct museum stamps. XP is local and derived from completed missions, not a financial balance.
- **Real milestones:** successful museum entry, successful painting image display, completed bus trip, hung gallery works, installed building (including existing local buildings), and an actually saved sketch. Repeated identical actions never multiply a mission's reward.
- **Sketch this view:** the current city canvas is sampled as a temporary reference. Draw with mouse/finger/stylus, change ink and size, erase, undo, vary reference opacity, save to a private local sketchbook, and export PNG. The resulting image contains only the artist's own drawing, not the sampled city photo. This is a lightweight sketchbook, not a substitute for Surface's full 3D editor.
- **Sound:** original generated city ambience, 12-second loop (64 kbps MP3), opt-in only; pauses while hidden or indoors. No external audio request or audio autoplay. Technically decoded and level-adjusted; human auditory quality still requires review.
- All new progress and art stay on the device; no new accounts, database migrations, public posting, or analytics events. Existing surface drawing storage is unchanged. Explicitly download PNG copies before clearing browser data. Maximum eight stored sketches; full storage reports an error instead of silently deleting previous work.
- Older browsers without native dialog support are not yet validated. Museum/bus actions are disabled when the WebGL/people feature is unavailable.

Tests: `node play/surface/surface-city-expedition-test.mjs` plus browser fixture and true City fallback integration (`CITY_INTEGRATION=1`). Real museum/bus WebGL journeys and mobile Safari device testing still require human review. A pull-request workflow captures phone/desktop screenshots and keeps production separate.

Next milestones: integrate sketchbook images with the artist's Surface portfolio (without overwriting drawings), add opt-in curated commissions, test multiplayer murals with server-side permissions, then expand the district network.
