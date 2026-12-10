# Perspective Sketch — Project Master

Last reviewed: 2026-12-09 (Europe/Istanbul)
Product owner: Arda
Status: public beta; release approval pending.
Canonical working record: this document on the development branch until reviewed and merged.

## Product principles
- Teach observation, spatial reasoning and drawing through practice, with original artwork and calm, minimal interfaces.
- Visual first; game first; one clear next action; reveal choices and complexity gradually.
- Adults and children have distinct learning experiences. Feedback should support mastery rather than pressure or compulsive play.
- Conversation with Arda in Persian; current site labels and lessons in English.
- Preserve existing lessons, drawings, audio, studio features and user progress. Obtain permission before deleting files.
- Never publish credentials, tokens, owner codes, hashes of secrets, personal customer data or private local paths.

## Environments and verified baselines
| Environment | Location | Verified baseline |
|---|---|---|
| Production | https://perspective-sketch.com/ | main: bc392287b4042531f363fdf9256013eef4ced554 |
| Development | https://github.com/ardacubuk22-blip/perspective-sketch/tree/studio-navigation-step-1 | application snapshot 5d129736facb7faf5b65990873872e051047c985 |
| Beta | https://ardacubuk22-blip.github.io/perspective-sketch-beta/ | workflow run 48174118399 succeeded; pinned to the application snapshot above |
| Review | https://github.com/ardacubuk22-blip/perspective-sketch/pull/1 | draft; do not merge without approval and testing |

Claude's handoff labels the previous live version v74. GitHub main version.txt contains 2026-12-08T13:17:16Z. The exact live version label has not been independently verified. Use commits and blob IDs, not old version labels or stale local files.

Before adding this document, both branches had 479 source files; only index.html and sw.js differed, and no source file was deleted. This document adds one file to development. The separate beta workflow deploys a pinned commit, omits production domain configuration and review page from the deployed artifact, adds noindex, restricts online connections and separates main progress and service-worker cache namespaces. Beta is public, not a proven security boundary. Never submit real customer data there.

## Architecture and handoff
Verified in source, not necessarily at runtime:
- Single HTML app with embedded CSS and JavaScript; main index.html about 636k characters, development about 664k before this document.
- Local browser state, separate adult/child routes, lessons, original artwork, audio, worksheets, practice challenges and studio.
- Perspective Studio supports 1–5 point modes; development groups Basic / Curved / 3D.
- 3D Sketch references three.js r128, GLTFExporter, MediaRecorder, Car in 3D, Smooth and cloud project RPCs.
- Pro gates and owner-mode logic exist client-side; server authorization must be independently verified before paid launch.
- Prices are proposals, not live checkout: Free; Pro $4.99/month or $29.99/year; Studio Pro $9.99/month or $79/year.

Claude-reported, not independently re-tested:
- 3D planes, layers, transforms, mirror/copy, shapes, brush styles, fill, GLB/PNG, rotation video, gallery and cloud backup.
- Cloud storage with RLS and owner-scoped RPCs; previous save/list/delete tests reported. Verify security and isolation before production.
- Test rotation, line thickness, existing drawings, stylus pressure and Smooth on real devices; new lesson audio is incomplete; WebGL fallback needs review.
- Local Claude artifacts and deployment scripts are not accessible from this chat. Do not overwrite newer GitHub work with old local copies.

## Change record
| Change | Commit | Evidence |
|---|---|---|
| Studio discovery and grouped tools | 85c4260d56095a32687de329684f6d339b2fd910 | source; mobile screenshot |
| Three membership tiers | a912bb3cd84af6ff691959d363bd4ba48b93f6e0 | source; simulated render |
| Atelier V2 and Learn / Play / Create | 8a26520f859a0c2ad83df559ae54266d52113075 | source; mobile screenshot |
| Find the Vanishing Point | a61039a967bf9ff8f8a1938ab8f55c4ef84e215f | game logic tests |
| Offline cache separation | f0591a8e2fb405248927aba8cc9558f763b2a832 | four simulated tests |
| Randomized answers, keyboard and child routes | 0e45b3ffa0e521361b5d374c592a019ef2cf218b | 50 simulated rounds |
| Cube Master | c61dcd40b79102c7acf439687456ffe0d7fc1f07 | 30 simulated rounds; mobile game entry screenshot |
| Game First: direct practice, visual cards, 2/3/4 choices, distraction-free rounds, compact lessons | 5d129736facb7faf5b65990873872e051047c985 | 50 simulated rounds; successful beta deployment; real-device retest pending |

No browser-based visual or full end-to-end QA has been completed by ChatGPT. Latest Game First deployment success is verified; actual appearance and interaction on devices remain unverified.

## Roadmap (one step at a time)
1. [x] Establish this shared project record.
2. [ ] Verify Game First beta on a real Xiaomi phone, then tablet and laptop. Freeze new features until critical issues are resolved.
3. [ ] Run structured user testing with 20–50 consenting Instagram volunteers, initially adults; record first action, first puzzle completion, confusion, return intent and device issues. Do not collect unnecessary personal data; handle child testing separately with appropriate consent.
4. [ ] Refine original visual identity, onboarding, game feedback and lesson flow based on evidence. Actual animated cube rotation and progressive world discovery are still proposals, not shipped capabilities.
5. [ ] Audit lesson quality, complete missing audio and expand content only with owner approval.
6. [ ] Incrementally modularize code; add regression checks, measure performance, verify touch/stylus and WebGL fallback.
7. [ ] Audit accounts, cloud permissions, data handling and subscription authorization. Connect real payments only after approval and appropriate testing.
8. [ ] Review release candidate, obtain Arda's approval, merge and publish. Android/Google Play follows a stable web release.

## Next action: mobile acceptance test
Open the beta in a fresh private tab (avoid clearing the user's existing progress). Select adult entry, verify first interactive puzzle starts directly, answer correctly and incorrectly, confirm 2 -> 3 -> 4 choices and score behavior, then open the game hub and Cube Master. Verify navigation, sound toggle, readable visuals and no clipping or horizontal scrolling. Repeat the child entry separately, then test existing studio tools and drawings in a safe test session. Capture screenshots and exact reproduction steps. Do not test production cloud writes or submit real personal information in beta.

## Working agreement for Claude and ChatGPT
- Read this document and fetch the latest branch before editing. Check current commit, review concurrent changes and never silently overwrite another assistant's work.
- Record each approved change, commit, verification method and unresolved blocker here. Separate simulated tests, real-device evidence and assumptions.
- Development changes go to a review branch, then a pinned beta deployment; main stays untouched until approved release. A deployment success is not proof of usability.
- Do not add unrequested features. Keep changes small, reversible and independently verifiable.
- Open non-development tasks: Arda to resolve the unsaved Supabase editor tab after checking its contents; competitor reporting schedule and photo-color transfer are unapproved. No automatic actions without authorization.


## Mobile QA evidence — 2026-12-09, Xiaomi / Mi Browser (01:25–01:27 local)
Arda supplied ten screenshots of the deployed Game First beta. Confirmed visually: beta banner and app header render; Learn, Play, Create, challenge and Profile routes display; Play has two side-by-side visual game cards; Find the point displays a stored Best 9/10; first lesson card is more compact than previous screenshots. These screenshots are from an existing session, not a verified fresh onboarding session. Best 9/10 is a displayed record, not independent verification of all puzzle interactions.
Findings:
- Create remains text-heavy; large welcome panel and three explanatory cards push actual drawings below the fold. Simplify in a later approved design pass.
- Profile is very long and presents progress, badges, plans, invites, paper styles and settings in a single scrolling page. Group secondary functions under compact sections in a later pass.
- Profile shows Ask Arda and email worksheet submission controls despite beta's online-services-disabled banner. Do not submit real information; replace/disable these misleading controls in beta before recruiting volunteers.
- Fisheye city (5-point) card displays Advanced · 3-point; verify metadata and correct the contradictory classification before release.
- Fixed bottom navigation visually overlaps some content while scrolling; verify adequate scroll-end clearance and usable tap targets.
- Game hub still displays a mostly empty lower area and secondary navigation. Visual identity improvements remain pending; avoid adding unrelated functionality.
Pending acceptance checks: fresh private-tab Adult Studio entry, actual in-round UI, choice progression 2/3/4, wrong/right feedback, sound toggle, child path, Cube Master, studio touch/export. Do not reset existing progress. No production changes or code fixes in this QA record.


## Graphite & Lime — approved design direction (2026-12-09)
Arda chose palette #F4F4F0 / #FFFFFF / #222222 / #D9DAD4 / #C5EE55 and a minimal, Feather-inspired interface, not a copy. Implemented in application commit 8146f8db22e57f29024f41e064c9c102f275b4. Beta workflow commit 6af5dbfea5c64686904bcf046b86e9d953ec8893; run 48184093115. Three screens with exactly three illustrated options each: path (Kids / General / Adventure), goal based on path, skill level; continue after explicit selection, back available, then direct game entry. Skill adjusts option-count progression, vehicle goal routes to Cube Master, advanced Adventure also routes to Cube Master. Other goals currently share the observation warm-up and existing lessons, not full separate specialist curricula. Settings and Learn offer change path without erasing progress; /?setup=1 opens setup directly. Original SVG illustrations and reused existing child art, not the full generated mockup images. Adult shell and game color system revised, Create introduction shortened, Fisheye adult card metadata corrected, studio rail styling adjusted; existing drawing geometry and child lesson visuals retained. JavaScript parse passed; 27 path/goal/level combinations and 120 simulated complete game rounds passed. Actual browser rendering/touch and deployment verification are separate. Profile simplification, complete curriculum 1–5, authentic advanced specialist lessons and deeper game visual polish remain pending. Main was not modified. No source files deleted.


## Owner acceptance feedback — Graphite & Lime, 2026-12-09
Deployment run 48184093115 confirmed successful. Arda's direct use: purpose/perspective not understood within five seconds, partly due to English; first quiz did not communicate what to do or teach a concept. Color satisfaction rose from about 10% to 50–60%; path selection and reduced confusion about 60%; game imagery appeal about 20%. Progression, available activities and next destination were unclear; little sense of achievement or desire to continue. Actual perspective-line drawing, in contrast, produced a genuine sense of learning. This is one owner's qualitative test, not population data.
Priority recommendation: teach visually before assessing; introduce a demonstration and an interactive guided drawing micro-lesson as first experience, with one action at a time, minimal language dependence, immediate visual feedback and a visible lesson/world roadmap (current position, completed steps, upcoming activities). Keep existing quiz as later practice rather than mandatory initial entry. Use original, geometrically valid illustrations. Consider language selection/localization after validating visual instruction; do not claim a full multilingual product or curriculum before implementation. Keep Graphite & Lime, refine with evidence. Proposed sequence: observe depth -> draw receding lines -> find the vanishing point -> build a simple object -> visible achievement and next stage. Validate with a fresh user who has not learned perspective; measure unaided task completion, understanding, perceived learning and desire to continue. No app code changed in this feedback entry; await approval for next implementation.


## Foundation 01 — first interactive course (2026-12-09)
Approved after Arda's usability feedback. App commit 53e28850c7c401cb1b96e382235e06c4aa4881ce, beta workflow commit 36479e3054e1a11c540306142e37de122972dd55 (run 48187896197). Replaces immediate quiz after setup with visual guided drawing. Five visible steps: See depth (animated road demonstration), Draw two lines (2 traces), Find the point (2-choice practice after teaching), Build a box (3 traces), Draw a room (4 traces). Native SVG art and pointer events, immediate correctness feedback, minimal English, start/end markers, guided alternative, separate locally saved adult/child completed-step progress, resume and replay. Existing lessons and games remain accessible. Lesson sequence and guided completion do not claim independent mastery. Specialty curricula and localization remain unimplemented. All inline JavaScript parsed, 9 line targets accepted correct samples and rejected short/reversed/off-line samples; simulated five-step progression, wrong/correct selection, adult/child separation, resume and replay passed. Real-device drawing, touch, visual clarity and learning outcome not verified. Beta deployment pending at time of entry. Production untouched; no source deletion.


## Foundation V2 and Smart Guides — 2026-12-09
Owner mobile screenshot reached Foundation step 5 but line tracing was blocked. Foundation V2 app commit c09b7c2388a489a54fb9e7508df6ca9c85c0f2d8 adds bidirectional forgiving tracing, default straight ruler, freehand, tap endpoints, EN/FA/TR lesson instructions and browser-dependent speech; 18 validator cases and three locale render checks passed, real device not verified. Beta workflow f8f662ced8cc6b8040ba7fb5c9c636731460dce5.
Owner then requested optional rays generated at a tapped VP, adjustable density and subject guidance in Studio. Smart Guides app commit 12da7482256a905f5ffc42b33fef8ad5042185fb adds collapsible panel, six subjects, 6/10/16/20 rays, full fan/floor mode, optional one-point subject overlays, tap VP or VP button, hide overlay, and snap drawing start near VP. Straight rays support Basic 1–3, subject overlays only one-point with suitable interior VP; curved grids unchanged. Smart overlay separate from ink and undo, excluded from exports; generation turns the regular grid off to reduce clutter. Existing guide toggle can restore regular grid. JS syntax, 32 ray configurations, six subjects and preservation of ink checked in simulation; real browser/mobile usability not verified. Beta workflow a599229b44224c7d47d4ffface892a91896f4889. No production modification or source file deletion.


## Photo Guide V2 — 2026-12-09
Reviewed actual pvDetect and tested OpenCV building.jpg at 640/480/320px width. Previous detector reported two VPs despite second family's low line support (6.1%, 5.8%, 4.1%). App commit 1bc4f247605428308ab2742f40032a65fe3722be: conservative heuristic rejection of weak VP families, no invented partner VP, partial detection status, original orientation retained, sloped horizon and snapping, manual adjustment control, line support (not calibrated confidence), independent detected-edge visibility, Smart Guides remains available, stale upload guard. On the same photo all three resolutions now return one supported VP and mark partial; this does not establish ground truth or general accuracy. Five classification checks and three synthetic one-point checks passed; browser upload/render/touch not tested. Beta workflow commit 9b13ebfb43d492cc590afea50ee81d3a43487d39. Production unchanged.


## Focused adult navigation — 2026-12-09
Owner screenshots showed Foundation 5/5 complete, large repeated primary actions, mixed Learn/Play/Create/installation content and heavy inconsistent card borders. Approved simplification. App commit 7d7b5de00e6d920d84e56f8b853d1ff8d247bf78: Learn presents course progress, a single prominent current foundation or next lesson, compact completed foundation with replay, and expandable roadmap; Create groups Perspective Studio, Photo Guide, 3D Sketch and expandable existing drawing library; Play contains both games, daily mission, challenge and Pencil Club; Profile retains plan/code and now contains install card. Adult tabs are three single-row icon/text destinations. Existing lesson actions and storage retained, kid routing unchanged. CSS simplified borders and spacing. JavaScript syntax and simulated markup tests for fresh/partial/completed Learn, Create destinations, Play destinations and child routing passed (two initial harness errors fixed before commit). Actual rendering and click/touch testing on mobile not performed. Beta workflow commit 80248edaf25f7789baa7387b1d90df7155a5f2a7. No production modification or source file deletion. Design quality remains subject to owner and independent user validation, not a guaranteed 10/10.


## Artist tools — lessons and free Studio (2026-12-09)
Owner requested artistic color palettes, textured watercolor-like paint and natural high-quality lines. Lesson commit f23dc62d8882fe6d22e1a36e357673e3c74b9abc adds seven palettes (60 swatches), custom color, opacity, wash/wet/dry/solid styles and modest freehand smoothing. Beta workflow 4fc67009a992019e6a878bab8e9cd56f0a36fe8e completed successfully (run 48201000105). Studio commit e5bd9fc8c2293d91d4c71d716b9b93fc292f3feb adds optional artist panel from the color circle, same seven palettes, recent colors in session, custom color, brush preview, opacity, clean ink/pencil/marker/watercolor/dry brush, freehand smoothing and pressure-aware widths for supported stylus input. Procedural SVG texture is deterministic, not a real fluid simulation. Snap geometry unchanged, export uses same stroke renderer, guide rendering not rebuilt on normal stroke movement. 30 pure rendering test cases and inline JavaScript syntax passed; visual quality, speed, actual input and exported files still need real-device verification. Beta workflow commit 9d3aca85ed037763c5790cee77639384f5075f98. Production unchanged; no source deletion. Next focus: validate both drawing surfaces and exported output, then curriculum progression and localization; avoid adding unrelated tools until tested.


## Interior Studio V1 — 2026-12-10
Owner requested next phase after Beta V27. Adds private local single-room one-point SVG editor linked to My Place dimensions. Seven furniture kinds, normalized movement and rotation, 12-object cap, selectable wall/floor colors, three lighting moods (tints, not physical lighting), eye height and optional vanishing-point guides, private Studio thumbnail on back wall, simpler child copy, persistent state via existing World save. No new external assets, payments, public visitors or cloud writes. Furniture is simplified geometry; rotation changes footprint rather than a full mesh orientation, overlap/collision and multi-floor rooms not implemented. All inline scripts parsed; 732 pure geometry/render/normalization assertions passed in JS simulation. Real browser touch, visual rendering, storage regression, and deployment require verification. Production main untouched.

Follow-up: corrected side-face visibility; reuse the artwork thumbnail during slider movement; child-friendly room entry label. Inline JS parse repeated successfully. No browser/device test.


## Walkable city prototype — 2026-12-10
Owner mobile screenshots showed World as identical building cards, not a navigable metaverse. Replaced adult and child World entry with one lightweight isometric SVG city, connected street grid, plaza/fountain, differentiated architecture, empty build plot, building geometry reflected after construction, local animated player marker, destination selection, directional controls, walk-to-destination and explicit entry to existing app routes. Child palette and copy differ. No online players, full 3D camera, collision simulation, or public city; marker location is session-only. JavaScript parsed and 784 route/scene assertions passed in simulation; mobile touch and visual QA remain pending. Source main untouched.


## V30 — World building entrances, 2026-12-10
Owner screenshot showed Enter leading directly to Learn (Academy route), contrary to immersive experience. Removed implicit destination selection, explicit named entry; six active venues now open distinct illustrated local interiors or empty personal plot before launching existing activities. My Place offers direct Interior Studio after unlock. Back to city preserves session location. Gallery preview uses first available private exhibit. Static SVG scenes and station buttons, not freely navigable indoor 3D. Source main untouched. Inline JS parsed; 28 simulated selection/entry/activity/back checks passed with mocked scene dependencies; browser/mobile untested.


## V31 — Artistic City / Quick Build, 2026-12-10
Owner approved original art-city direction inspired by Passpartout 2's artist life and Townscaper's simple building workflow. City adds warm palette, paved streets, paper-grain pattern, distinctive building roof/facade details, two decorative street painters, benches, zoom/full-city toggle and grayscale graphite study view (not a perspective-line generator). Personal plot adds four one-tap building presets that preserve name/color and other model fields, use existing two-point preview and local save; unlock challenge remains. SVG only, no new assets or network dependencies. Inline JS parsed; 69 simulated SVG/preset/viewport assertions passed with mocked model normalization; actual browser rendering, speed, touch unverified. No free movement indoors or multiplayer; decorative painters are not interactive NPCs. Production main untouched.


## V32 — Artist Life, 2026-12-10
Approved follow-up. Three local building-study missions using actual existing two-point projection for highlighted edges, three questions then linked Studio drawing; visible stroke minimum (activity only, not grading), 15 gems once per mission through existing state save; private one-artwork Central Plaza easel uses saved thumbnail. Existing project storage and city routes retained. No external services, real sales, public exhibition or multiplayer. Inline JS parse passed; 19 mocked pure-state/eligibility assertions passed. Real browser, mobile and integration storage not verified. Production main untouched.


## V33 — East Art District, 2026-12-10
Owner approved city expansion. Three connected eastern plots, local one-time costs 15/20/25 gems, eligibility first place plus completed art mission, four building presets, width/depth/floors/roof/color editing with true two-point preview, relocation only to another empty owned plot. Original personal house/interior and exhibitions retained. Expansion structures are architectural models, not individually furnished or public buildings. Map widened and street routing extended. Inline JS parsed; 41 simulation assertions on purchase, relocation, routing and SVG (mocked model normalization) passed. Browser/mobile QA still needed. Main untouched.


## V34 — Perspective Academy / Stroke Lab, 2026-12-10
Owner requested visual and interaction quality comparable to DrawDojo. Public product site reviewed; authenticated practice interface not independently tested. Original academy design with four skill paths (lines, square edges, one- and two-point perspective), spacious dedicated drawing screen, finger/stylus/mouse input without snapping, deterministic precision/straightness/length scores and ungraded speed, color feedback after each stroke, retry, progress and best scores locally. Academy accessible from Learn and city Academy. Existing lesson paths retained. Not a research-validated tutor or general shape recognition; only known target strokes, no circle/ellipse scoring, no proof of parity with DrawDojo. Inline JS parsed; 84 geometry and SVG assertions passed; actual browser rendering/touch performance untested. Production main untouched.


## V35 — Smart Drawing Coach, 2026-12-10
Expanded Academy to seven skill paths: circle and rotated ellipse tracing with direction/start-point-independent geometric target matching (precision, closure, coverage), complete transparent two-point box with all 12 edges; exact worst-deviation connectors and line direction-angle error. Feedback tailored to curve vs line. Pointer drawing updates only the live SVG stroke once per animation frame rather than recreating the full scene. Existing practice history and routes preserved. Scores are guided-template geometric estimates, not general shape recognition or research-validated quality grades. JS parsed and 201 pure geometric/markup checks passed, including reversed/shifted curve starts, incomplete shapes and exact vanishing-point convergence. Actual browser/device latency and touch not measured. Production main untouched.


## V36 — Expandable Art City, 2026-12-10
Owner explicitly requested real city growth. Added two physically connected southern map rows: Perspective Gardens (one completed Academy skill with best >=60%) and Artists Quarter (three mastered skills plus Gardens). Free district unlocks persisted locally; four destinations per district including two buildable plots using existing one-time virtual Gem economy and geometry editing. Eight new locations, six activity venues using existing practice/artwork systems. Direct district practice returns to venue. Map bounds, streets, routes and selected camera focus grow with unlocked rows; locked locations unavailable. SVG decor only, not fully 3D or new multiplayer/social experiences. Inline JS parse and 145 mocked state, route, unlock, SVG and camera assertions passed. Browser and device visual QA not performed. Production main untouched.


## V37 — Advanced City Builder, 2026-12-10
Owner approved free-layout city expansion. Added connected Creative District with 6×6 editable tile grid, fixed gateway, road connectivity and frontage validation, House/Studio/Gallery/Shop/Tower (1–5 floors), roof and facade options, parks/plazas, erase and session undo. Free local creative construction after Gardens unlock; main city depicts saved grid via shared isometric projection and clickable district. Existing lots and routes unchanged. Not a seamless walkable simulation inside the custom district; editing is a separate view, adjacent buildings remain separate structures, no interiors for custom tiles. JS parsed; 28 simulated layout, save-normalization and SVG checks passed. Browser/mobile visual QA pending. Production main untouched.


## V38 — Architectural detail and walking, 2026-12-10
Premium isometric renderer for Creative District: warm shading, stone paving, visible wall depth, window frames and sills, striped shop awnings, roof ridges/chimneys, automatic balconies on taller buildings, terrace roof planters, same-color adjacent building footprints connect. Optional example district only on empty grid, undoable. Day/evening preview and road-constrained animated walk mode. No photo background, true 3D lighting, navigable bridges, or shared interiors. 30 pure checks passed, inline script parsed; actual browser/device screenshots and performance unverified. Production main unchanged.


## V39 — 3D Lab + Global Quality Gate, 2026-12-10
Owner directed top-three quality target and research before each feature. QUALITY_STANDARD.md records references and measurable acceptance gates. Experimental native WebGL 3D preview for saved district or separate sample, orbit/zoom and day/evening colors; no external dependency, read-only, preserves existing 2.5D editor. JS parsed and 156 pure mesh/camera assertions passed. Real shader compilation, rendering, browser performance and visual parity remain untested; gate OPEN. Main untouched.


## V40 — Full-screen visual quality pass, 2026-12-10
Owner supplied preference for full-screen, elegant minimal graphics. Benchmarked Tiny Glade (procedural detail), Townscaper (minimal interaction), New Art City (browser 3D); MDN WebGL best practices. Full viewport real WebGL canvas with minimal floating controls, hide/show UI, responsive portrait camera, pinch/wheel/keyboard, explicit failure fallback, softer ground-contact shading. Existing geometry, data and 2.5D editor retained. 484 pure mesh/camera checks and inline JS parse passed. Added Playwright desktop/mobile-viewport browser smoke test and screenshot capture for beta CI. No real phone FPS or hands-on competitor visual parity; acceptance gate OPEN. Local direct network unavailable; CI is the browser evidence path. Production untouched.


## V41 — Dilara Atelier, 2026-12-10
Owner approved Dilara likeness and reported her consent. Creative Mentor prototype: custom responsive SVG one-point-inspired art room, scripted art guidance, rotating daily Academy study with completion recorded atomically with existing geometric practice history, studio/gallery links, city shortcut and Gardens Form Pavilion renamed Dilara Atelier (shape study remains in daily rotation). The approved portrait crop remains a separate local asset; optional browser-only file picker; no source personal photos committed. No live AI, voice, animated face, actual 3D atelier, or music. 59 pure daily progression/markup assertions passed, inline JS parsed. Browser test added below, production unchanged; visual parity gate OPEN.


## V42 — Dilara Alive: interactive mentor, 2026-12-10
V41 browser gate succeeded (run 48427156726). Added four room hotspots, daylight/evening visual tint, optional reduced-motion-compatible interface animations, welcome based on saved daily history, score-specific mentor coaching inside the Academy and last completed study result. Existing 90-day daily history backward compatible. Portrait remains local optional file; no face animation, voice, live AI or real 3D room. 15 focused checks passed; inline JS and updated browser test parsed. New browser gate pending. Production unchanged; quality gate remains open.


## V43 — Cinematic Dilara, 2026-12-10
Three expression stills cropped from the owner-approved generated character design, bundled as an integrity-checked lightweight 288x100 JPEG strip. No private source photographs committed. Default character is now present in atelier and Academy coaching; local override remains supported. Scene focus mode fills viewport, exit remains visible, day/evening and interaction preserved. Expression selection based on topic and geometric score; no face rig, lip-sync, voice, video or full-body animation. 7 focused checks passed, inline JS and browser test parsed; asset transfer checksum matched. Browser gate pending; quality parity not established. Production untouched.


## V44 — Real-world art portfolio and real profile photo, 2026-12-10
Owner prioritized uploaded photos of handmade artworks and real artist profile portraits. Added private local IndexedDB image store separate from Studio projects, upload/edit/view/remove physical artwork, title/medium/year and ownership confirmation, profile portrait replace/remove, navigation from Profile to Gallery. JPEG/PNG/WebP <=15 MB and decoded <=32 MP, resized JPEG display copy max 1600px, square center crop portrait max 640px; canvas strips original metadata. 48 artwork images per adult/kid mode; face photos adult only, kids use avatar, local modes not authenticated accounts. Photos not shared publicly; original files remain user-owned; no sales, cloud sync or payment. Browser storage can be cleared/evicted; progress reset is separate from image deletion. 32 pure metadata/dimension checks passed; inline JS and browser test parsed. Added Chromium upload/edit/reload/remove checks on both viewport sizes. Browser gate pending. V43 published successfully. Production unchanged.


## V51 — gallery quality iteration (QA only)
- Ten gallery improvements implemented; see [V51 release gate](docs/v51-release-gate.md) for references, scope and evidence.
- 37 pure-logic and mocked-DOM checks passed in connector JS evaluation; persistent test and unexecuted Playwright acceptance script added.
- V50 rubric preserved. Browser/device, database, visual scoring and top-three gates open. No merge, deployment or payment activation. Dilara and existing app entry points unchanged.


## V52 — isolated cinematic gallery QA
- Owner approved continued development. Ten isolated gallery improvements documented in docs/v52-release-gate.md. 56 pure-logic/mock-DOM checks passed in connector evaluation; real browser/device and competitor ranking gates OPEN.
- V52 demo is not integrated into the game. Existing application, Dilara, real art upload workflow, moderation and production unchanged. No live payments or deployment.


## V53 — game-first canvas redesign (QA only)
- Owner audience feedback: less copy, use available viewport, visual game experience. DrawDojo screenshots used for reference; Sketchbook and Procreate official UI references. Original art identity preserved.
- Ten changes integrated on QA branch via game-ui-v53.js/css and index render hooks. 52 stub-data/template checks passed; inline script parsed. Browser acceptance prepared, not run. Existing drawing logic, Dilara, upload/gallery/security, V52 isolated prototype and production unchanged. No 9/10 or top-three claim. See docs/v53-release-gate.md.


## V54 — artist progression / game experience (QA only)
- Added five-level deterministic Skill XP, compact wardrobe and personalized city walker, visual mentor/district/atelier shortcuts, rank rewards and existing sound integration. Existing score/gem/save and gallery systems preserved.
- Re-evaluated 52 V53 template checks and 43 V54 pure/anchor checks successfully. Browser script prepared, not executed. No device or competitor scoring, no release approval, no main merge. See docs/v54-release-gate.md.


## V55 — Immersive Artist World (QA only)
- Full viewport original SVG city, corner HUD, optional follow camera, day/evening grading, walking animation, building ground shadows, compact activity/audio drawer. Existing navigation and unlock gates preserved.
- 61 pure/mocked-state checks passed; browser acceptance prepared, not run. No 9/10 or top-three claim, no production deployment. See docs/v55-release-gate.md.


## V56 — Living Artist World (QA only)
- Animated original nature/painter details, full viewport venue scenes, compact Dilara entry, evening soundscape and optional ambient motion. 32 V56 and 61 V55 pure/mock checks passed.
- V55 beta browser run 48583229324 failed on hidden Dilara shortcut; smoke test updated to open drawer, original assertions retained. V56 visual/device/ranking gate remains open. No production merge. See docs/v56-release-gate.md.


## V57 — Photo Guide regression repair (QA)
- Owner liked V56 appearance but reported photo-specific VP/horizon detection regressed. Legacy and QA compared; restored candidate sensitivity and evidence-aligned rays, tentative labels, reanalysis preserving drawing. 20 synthetic raster/classification/anchor checks passed; actual upload browser suite prepared. No owner photograph available. V56 beta deployment succeeded; V57 beta browser gate pending. See docs/v57-photo-guide-regression.md.


## V58 — Creator account foundation (staging only)
- Real auth client and private profile schema drafted; adult Creator Studio integrated, staging config disabled by default, 43 mocked-client/validation/SQL-anchor checks passed. No live DB execution, account creation, public network or payments. See docs/v58-creator-foundation.md and docs/creator-network-roadmap.md.


## V59 — Artist Network (staging source only)
- Ten incremental changes: gated profile publication request/hide, private artwork records, text posts and expiring text stories, approved-only feed and follows, block/report, class/listing/promotion drafts, owner workspace. 47 validation/mock RPC/SQL-anchor assertions passed in isolated JS evaluation. No real database, browser, device or payments verified. Feature defaults off; no production merge. See [V59 evidence](docs/v59-artist-network.md).


## V59 production and V60 — canvas-first UX
V59 published to main 02ba36d559d3438c614dde04b50151db7fa67c4f; owner approved on phone; GitHub Pages run 48598015539 succeeded. V60 begins from main. Ten layout increments documented in docs/v60-canvas-focus.md; 43 V60 source/route assertions passed. Browser gate pending, no production merge or changes to geometry/data/payment activation.


## V63 — Artist Exhibition
V62 merged to main after successful mock browser and staging SQL tests. V63 staging code builds consent-based gallery review and approved account discovery, private helpers and large previews. 19 V63 validation/mock checks passed. Public gallery, real authentication, moderation and payments remain gated. See docs/v63-exhibition.md.


## GD-01 — Studio operating charter (2026-12-10)
Owner requested role-by-role professional studio development and top-three aspiration. See [Game Director charter](docs/studio/game-director-charter.md). V64 beta CI 48620371876 succeeded; merged to main 59a60bfbcd4ae7a1576a3e79bc865f56211199cb; production deployment separate. Role ownership, product loop, measurable targets, three studio references and stop-ship conditions documented. No new game functionality, scores or global rank asserted.


## CD-01 — Creative Director
Art Bible and ten scoped adult visual refinements. See docs/studio/art-bible-cd01.md. V64 main deployment 48621760369 succeeded. 16 CD-01 source and contrast checks passed. Browser/visual/physical device gates pending. No artwork, child mode, geometry, audio, stored data or network activation changed.


## GP-02 — release recovery and architecture baseline
GD-02 browser tests passed twice; beta deploy failed on missing then duplicate artifact. Unique artifact workflow committed in beta repo, run 48633584796 pending. A04 measured source tree, module boundaries and offline/performance risks. See docs/studio/architecture-baseline-a04.md. No main game-code change.


## GP-03 — GD-02 release reconciliation (2026-12-10)
GD-02 beta run 48633584796 attempt 1 succeeded; checkout 7bc280e42ea42a8427d149a4af7b34f60439c4c2, job 149463760584, Pages artifact 16450392426, visual QA artifact 16450872285. Browser and disposable PostgreSQL gates passed; 23 GD-02 checks passed. Direct domain smoke unavailable; physical device, visual and learning gates remain open. Reconcile onto main 9339c56c5645b890de59450ff5b03e7e9b9a065a without changing tested app blobs. Online creator remains disabled.
See docs/studio/gd02-release-recovery.md. No production promotion in this record.


## GP-04 — offline shell reliability and evidence (2026-12-10)
GP-03 integrated beta run 48635953260 succeeded. GP-04 candidate caches the 14 local entry CSS/JS assets with the app shell, requires a successful core install before activation, preserves beta cache namespaces, avoids persisting query-string navigation responses, and refreshes known shell files online with offline fallback. Unit and browser regression scripts prepared; integrated CI and real-device evidence pending. Production security metadata reviewed read-only; remediation remains open, no sensitive details published. No geometry, storage schema, city, audio or account activation changes.


## DNA-01 — structural refinement
GP-04 production Pages run 48638543893 succeeded. Owner authorized product-tree-first refinement. 35 named views mapped; five existing tabs, four-tab candidate not accepted pending comparative tasks. New feature expansion paused. No app/data changes. See docs/studio/product-root-dna01.md and product-tree-dna01.json. Source inventory verified; Chromium baseline test prepared, human comparison pending.


## DNA-02 — entry clarity and baseline repair
DNA-01 CI 48641016574 failed at a hidden global nav control inside immersive World. Corrected test to use city exit. Candidate shortens setup presentation while preserving choices, selection and state, and adds three-viewport/three-path first-stroke browser test. Five-tab navigation unchanged. See docs/studio/entry-refinement-dna02.md. No production changes; CI and human evidence pending.


## Claude Visual V2 — art-first beta candidate (2026-12-11)
Owner request (Arda, 2026-12-11 00:20): student testers called the app complex, website-like and visually weak next to Procreate, DrawDojo and ArtWorkout. Owner approved: Claude works on branch `claude-visual-v2`, published separately at beta `/v2/`; ChatGPT keeps navigation (DNA trials), tests and stability. Neither merges to main without Arda's approval.
- Additive only: `visual-v2.css`, `visual-v2.js`, one `PSV2.apply` hook in `render()`, two tags in index.html, two entries in the sw.js shell, offline test count 15→17. Nothing deleted; five-tab navigation unchanged.
- Adult home: full-bleed hero (Arda's kitchen photo-guide image) with one play button to the current lesson, plus four picture tiles (Draw along, Find the point, Photo Guide, 3D Sketch) reusing existing data-act handlers. "Your journey" head, academy card and duplicate Foundation card are hidden on this screen only (CSS), still in the DOM.
- Foundation lesson: dark studio surround, lesson board on a paper sheet. 3D paint screen: lit stage, larger model, no Pro lock in the title, single-row swatches.
- Evidence: headless Chromium 393×851 and 1366×800, every new tile opens its target screen, no page errors, no horizontal scroll; 18 unit tests pass. Real Xiaomi check and student comparison pending.
