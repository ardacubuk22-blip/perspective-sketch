# Perspective Sketch — Product Master Plan

**The single reference for decisions and development.** Shared by Arda (product owner, final say), Claude and ChatGPT.
Started: 2026-12-16. Status: **draft — audit done, decisions waiting for Arda's approval.**

> Rules while this plan is in draft
> 1. Nothing is deleted: no page, feature, lesson, drawing, audio file or user data. "Archive" means *removed from navigation*, files stay in the repository and keep working at their address.
> 2. No architecture change goes to the live site (`main`) before Arda approves the decision in section 5.
> 3. New work must fit one of the four sections. If it does not fit, it waits.
> 4. Goal for the next phase: **one complete, high-quality learning experience** — not more features.

---

## 1. Product architecture (approved 2026-12-16)

Four sections, one shared menu on every page:

| Section | Purpose | What lives there |
|---|---|---|
| **Learn** | The spine. One numbered path from lesson 1 onward, open-ended. | Units → lessons. Each lesson: **Watch → Practise in the tool → Download the worksheet → Send your drawing**. |
| **Studio** | Free drawing with the same tools the lessons use. **Two tools only.** | Sketch (2D, 1–5 point perspective) and Surface (3D). |
| **Library** | Downloads and shop. | Free PDFs, worksheets, books (print + PDF), workbooks by age, Pro membership. |
| **City** | Motivation and visible result of learning, **present from lesson 1** (ChatGPT's amendment, agreed). | The learner's street grows with every finished lesson; their drawings become buildings; gallery and community. |

**On City from lesson 1 (Claude's view, agreed with ChatGPT's amendment):** yes — but as a *result*, not a detour. After each lesson the learner sees one new thing appear on *their* street (a lamp, a window, a whole house at the end of a unit), in one screen, then returns to the next lesson with one tap. Exploring the full city, building freely and the community stay one level deeper, so the lesson path is never interrupted.

**Learner journey:** Welcome → Adult or Kids → Lesson 1 → practise in Studio → worksheet → send drawing → something new appears on your street → next lesson. Every lesson links to the matching Library item ("the book of this unit", "the workbook").

**One content, three formats:** the curriculum (section 6) is the source for the app lessons, the PDF worksheets and the printed book. A book chapter = a Learn unit; a book page spread = a lesson.

---

### Learner journey · 17 December 2026

Arda's direction applies to all four sections. Treat new suggestions as refinements to this journey unless the product direction changes explicitly.

- On entry, show the current lesson, the next action and the finished street. Use the same chapter and lesson identifiers in Learn, Studio, Library and City.
- Each lesson follows a familiar order. Observe, draw, check the street, then continue. Give paper learners a matching lesson pack. Let learners open extra tools or independent practice when needed.
- The street records growth. A learner's free sketches form their private collection. Show the artist's name, let them exhibit on this device and give eligible adults a deliberate choice to add original work to a private exhibition draft.
- Keep the primary action obvious. Label the purpose of each panel, provide a visible return to its origin and preserve the current drawing. Keep advanced choices behind a clearly named control.
- Social learning belongs with the artwork in City. Local comparison uses a guest-provided file. The planned online path is to discover other learners' opt-in work, join a study group, give feedback and visit exhibitions. Public profiles, online groups and live publishing remain unconnected. Preserve the separate child and adult experiences.
- Review every change against the whole journey, including transitions back to the same task on a phone. A new menu is not a substitute for a working transition.

### One page per section · 23 December 2026 (Arda's request: order the site, simplest routes)

- Learn is `/`: current lesson plus the course list. Studio is `/studio-hub/`: Sketch, Surface and My drawings. Library is `/library/`. City is `/city/` (the 3D Artist City).
- The same bottom menu (`ps-nav.js`) is the only menu. The second Studio, Library and City that lived inside `learn/horizon/` are gone; old addresses forward to the real pages.
- Archived from navigation, files and saved data untouched: My street (2D city report), `create/` (forwards to Studio; `?all` opens it), `community/`, `artist-avenue/`, `shared-street/`, `car-mission/`, `world/` and `first-stroke/`.
- `tests/site-order.py` follows every visible link and fails if one leads back to an archived section.

## 2. Audit — what exists today (2026-12-16, `main` @ 1a20f85+)

Status key: **Live+linked** = reachable from the home screen · **Live, hidden** = works at its address but no menu leads there · **Prototype** · **Staging** (not for real users) · **Old version**.

### 2.1 Main app — `index.html` (1.1 MB single file)
Tabs: Learn · Play · World · Create · Profile (+ Challenge, Talk, paywall). Loads root files `game-ui-v53`, `game-progress-v54`, `city-immersive-v55`, `living-world-v56`, `creator-network-v58`, `canvas-focus-v60`, `visual-v2`, `art-direction-cd01` (css+js).

| Part | What it is | Status | Depends on | Section | Recommendation |
|---|---|---|---|---|---|
| Learn tab — adult lessons | 19 guided lessons: road, street, room, bedroom, bookshelf, box1, box2, house, tower, cafe, stairs, birdseye, glass, robot, rocket, train, treehouse, cat, dog | Live+linked | `audio/a-*` (voice per step), `worksheets/*.pdf` | Learn | **Keep** — core content; re-order into the curriculum |
| Learn tab — kids lessons | Same 19 + 6 kids-only (kblock, kbus, kcastle, kgift, khouse, kroad) | Live+linked | `audio/k-*`, `worksheets/*-kids.pdf` | Learn (Kids path) | **Keep** |
| Play tab — games | Find the Vanishing Point, Cube Master, Day Perspective Challenge | Live+linked | main app | Learn (practice inside lessons) | **Merge** — use as practice steps inside lessons, keep a small "Practice" shelf |
| Create tab — Perspective Studio + 3D Sketch | 1–5 point studio; 3D sketch on three.js r128 with GLB export, rotation video | Live+linked | `lib/three-r128.min.js`, `lib/GLTFExporter-r128.js`, Supabase (cloud backup) | Studio | **Merge** — 2D part into *Sketch*, 3D part replaced by *Surface* (keep reachable until Surface covers it) |
| World tab | Creative Universe home / city views | Live+linked | `city-immersive-v55`, `living-world-v56`, `world/` | City | **Merge** into one City |
| Profile, streaks, Challenge | progress, daily challenge, membership tiers, paywall | Live+linked | client-side Pro gate | Learn / Library | **Keep**; payment must get server-side checks before selling |
| Talk / creator network | posts, pinned posts, private media, exhibition | Staging (Supabase SQL `creator-v58…v64`) | Supabase | City (community) | **Keep in staging** until security review |

### 2.2 Learning pages outside the main app
| Path | What it is | Status | Depends on | Section | Recommendation |
|---|---|---|---|---|---|
| `first-stroke/` | "Lesson 01 · Istanbul lane", guided first drawing | Live, hidden (linked only from `visual-v2.js`) | own modules, tests | Learn | **Keep** — candidate for curriculum lesson 1 |
| `play/` + `play/level-2 … level-20/` | "Road to the Horizon" path, 20 levels (Skyward, Telegraph Road, Quiet Room, Lantern Street, Fountain, Gable Lane, Sun Court, Into the Sun, Garden Stairs, Still Lake, Window Rhythm, Corner Kiosk, People in the Square, Arcade, Cart Wheel, Water Tower, Hill Street, Your Street) — voice, PDF and Studio challenge each | Live, linked from Create hub and main app | `play/lessons/kit.*`, `worksheets/play-level-*.pdf` | Learn | **Keep** — strongest structured path; merge into the same numbering |
| `worksheets/` | 43 PDFs (lessons, kids versions, play levels) | Live | — | Library + Learn | **Keep** — becomes the Library's worksheet shelf |
| `free/` (+ `free/7/`) | Free Instagram downloads (kitchen vanishing points) | Live, hidden | — | Library (free shelf) | **Keep** |

### 2.3 Drawing tools
| Path | What it is | Status | Depends on | Section | Recommendation |
|---|---|---|---|---|---|
| `studio/` | "Studio Preview" 2D: layers, brushes, perspective guides, ruler, repeat, bucket, shadow layer, library (~97 KB + 40 modules, many tests) | Live+linked | own modules | Studio | **Keep as *Sketch*** (canonical 2D tool) |
| `studio/lab/` (dog, objects, shadow, box) | experiments | Prototype, linked from Create hub | studio modules | Studio | **Archive** (keep files; best parts become Sketch features later) |
| `play/surface/` | Surface Studio v2: Feather-style 3D (Learn/Pro, planes, fold, mirror, glow/leaves/bulbs, curve, stripes, text, VPs, video/PDF/OBJ, My drawings) | Live, linked from Create hub only | `play/vendor/three` | Studio | **Keep as *Surface*** (canonical 3D tool); move to `/studio/surface` later with a redirect |
| `play/surface-legacy/` | old Surface (loft/shell) | Old version, hidden | — | — | **Archive** |
| `play/surface-form-preview/` | form study preview | Prototype, hidden | — | — | **Archive** |
| `create/` | "Creative Studio" hub: 2D, 3D, Architecture studio cards | Live+linked | links to studio, surface, artist-avenue, lab | Studio | **Merge** — becomes the Studio landing page with two cards |
| `artist-avenue/` | "Artist Avenue 3D" | Live, linked from Create | — | City | **Merge** into City |
| `car-mission/` | "Design Garage" car mission | Live, linked from World | world engine | Learn (a lesson) | **Merge** — becomes a 3D lesson; game shell archived |

### 2.4 City and community
| Path | What it is | Status | Depends on | Section | Recommendation |
|---|---|---|---|---|---|
| `world/` | "Perspective World · Chapter 01": city builder, workshop, placement, storage, street view | Live+linked | own modules, tests | City | **Keep as the City** |
| `shared-street/` | "Garden Street" shared-street pilot | Pilot, Supabase staging | Supabase `shared-street-*` | City | **Keep in staging**; merge later |
| `living-universe.mjs`, `city-immersive-v55.*`, `living-world-v56.*`, `canvas-focus-v60.*` | versions of the world/home layer loaded by `index.html` | Live (loaded) | main app | City | **Merge** — one City module; old versions archived |
| `gallery.html`, `gallery-3d-v50/v52.*`, `gallery-demo-v50/51/52.html` | exhibition and gallery demos | gallery.html linked; demos hidden | Supabase `gallery-v49` | City | **Keep** gallery.html; **Archive** demos |
| `review.html` | review panel (owner) | Hidden | — | internal | **Keep** (internal tool, not in the menu) |

### 2.5 Shared files
| Path | Status | Recommendation |
|---|---|---|
| `audio/` (431 mp3: adult, kids, hints, sound effects) | Live | **Keep** |
| `lib/` three r128 + GLTFExporter | used by main-app 3D sketch | Keep until 3D sketch is replaced |
| `supabase/` (9 staging SQL files) | Staging | Keep; security review before production |
| `docs/` (release gates v50–v64, studio notes) | Records | Keep; new decisions go in this file |
| `tests/` (72 files) | Tests | Keep; one test set per section |
| `PROJECT_MASTER.md`, `QUALITY_STANDARD.md`, `WORLD_GAME_DESIGN.md` | Older plans | Keep as history; **this file replaces them as the reference** |
| `sw.js`, `manifest*`, icons, `sitemap.xml`, `robots.txt`, `CNAME` | Site plumbing | Keep; one manifest should be chosen (two exist) |

### 2.6 What the audit shows
- **Three lesson systems** that do not know about each other: main-app lessons (19+6), `first-stroke`, and the 20 `play` levels.
- **Five drawing tools**: main-app Perspective Studio, main-app 3D Sketch, `studio/`, `play/surface/`, `studio/lab/` (+ legacy Surface).
- **Four city / world versions**: `world/`, main-app World tab layers (v55, v56, v60), `artist-avenue/`, `shared-street/`.
- **No Library page**: 43 worksheets and free PDFs exist but there is no shop or shelf.
- The main app is one 1.1 MB file; versioned files (v50–v60) sit in the root.
- Paid features are gated in the browser only — must be checked on the server before charging money.

---

## 3. Navigation target

```
Home ─ "Continue lesson" (one big button) + your street
├── Learn     Unit list → lesson (Watch · Practise · Worksheet · Send)
├── Studio    Sketch (2D) · Surface (3D) · My drawings
├── Library   Free · Worksheets · Books · Workbooks · Pro
└── City      My street · Explore · Gallery · Community
```

## 4. Quality bar for "a complete learning experience"
One unit (Unit 1, one-point perspective) is finished end to end before the next unit is touched: every lesson has the animation, voice, in-tool practice, worksheet PDF, the matching book pages, and a visible City result; tested on a real phone by Arda.

---

## 5. Decisions waiting for approval

| # | Decision | Claude's recommendation | Arda |
|---|---|---|---|
| D1 | One lesson spine | Merge main-app lessons, `first-stroke` and `play` levels into one numbered curriculum (section 6); old addresses keep working | ☐ |
| D2 | Canonical 2D tool | `studio/` becomes **Sketch**; main-app Perspective Studio features folded in | ☐ |
| D3 | Canonical 3D tool | `play/surface/` becomes **Surface**; main-app 3D Sketch archived once Surface covers GLB export | ☐ |
| D4 | Canonical City | `world/` becomes **City**; artist-avenue, World-tab layers and gallery merged in; shared-street stays staging | ☐ |
| D5 | Library | New Library page: worksheets + free + books + Pro; payment only after server-side checks | ☐ |
| D6 | Archive list | `play/surface-legacy`, `play/surface-form-preview`, `studio/lab`, `gallery-demo-v50/51/52`, old root versions — removed from menus only | ☐ |
| D7 | Shared menu | One four-item menu on every page | ☐ |
| D8 | First milestone | Unit 1 complete end to end (section 4) before any new feature | ☐ |

---

## 6. Shared curriculum — draft v0 (for app, PDF and book)

Built only from content that already exists; ★ = lesson exists in the main app, ● = exists as a `play` level, ◆ = other page. Order and grouping need Arda's review; the play-level topics are inferred from their titles and must be checked.

| Unit | Topic | Lessons (existing material) |
|---|---|---|
| 0 | First lines | ◆ First Stroke (Istanbul lane) · the main app's line hints (horizontal / vertical / slant / vanishing point — voice files exist) |
| 1 | One-point perspective | ★ road · ● 1 Road to the Horizon · ★ street · ● 4 Telegraph Road · ★ room · ● 5 The Quiet Room · ★ bedroom · ★ bookshelf · ● 6 Lantern Street · ● 13 Window Rhythm (equal spacing) |
| 2 | Two-point perspective | ★ box1 · ★ box2 · ● 2 The Corner Atelier · ★ house · ● 14 The Corner Kiosk · ★ cafe · ● 8 Gable Lane (roofs) |
| 3 | Three-point perspective | ★ tower · ★ birdseye · ● 3 Skyward |
| 4 | Slopes and stairs | ★ stairs · ● 11 Garden Stairs · ● 19 Hill Street |
| 5 | Circles and cylinders | ★ glass · ● 7 The Fountain · ● 16 The Arcade · ● 17 The Cart Wheel · ● 18 The Water Tower |
| 6 | Light, shadow and reflection | ● 9 Sun Court · ● 10 Into the Sun · ● 12 Still Lake |
| 7 | People and scale | ● 15 People in the Square |
| 8 | Objects and characters | ★ robot · ★ rocket · ★ train · ★ treehouse · ★ cat · ★ dog · ◆ Design Garage (car, 3D) |
| 9 | 3D sketching (Surface) | Surface lesson "A house in 3D" · new lessons |
| Capstone | Your street | ● 20 Your Street |

Kids path: same units, shorter steps (kids versions of the lessons above + kblock, kbus, kcastle, kgift, khouse, kroad).

**Book:** Book 1 = Units 0–2 (one- and two-point). Page 1 of the book currently in production with ChatGPT should be checked against Unit 1, lesson 1.

---

## 7. Next steps (in order)
1. Arda reviews section 5 and section 6 and ticks decisions.
2. Claude + ChatGPT turn the approved curriculum into a lesson list with fixed numbers (no gaps, no duplicates).
3. Build Unit 1 end to end on a preview, test on Arda's phone, then release.
4. Book pages follow the approved lesson list.

## Change log
| Date | Change | By |
|---|---|---|
| 2026-12-16 | Plan created: architecture, full audit, decisions D1–D8, curriculum draft v0 | Claude |
| 2026-12-16 | D1, D2, D4, D5, D7, D8 approved; D3, D6 approved with conditions (keep compatibility, features and user data). Curriculum v1 drafted in `CURRICULUM_V1.md` + `curriculum/registry-v1.json`; replaces section 6 once Arda approves (v0 wrongly put `box1` in two-point) | Claude |
| 2026-12-18 | Navigation steps 1–4 shipped on main (Arda: "اجرا کن"): persistent 4-tab bar `ps-nav.js` (Learn · Studio · Library · City) on home, `/studio-hub/`, `/library/` (43 worksheets + books + free), `/community/`, `/create/`; first-visit `/welcome/` (Adult/Kids + level, no sign-up); home gets a "Draw now" row (Sketch, Surface) replacing the duplicate four-door grid; Surface Back returns to Studio hub/Home. City sheet still opens as an overlay; `/world/` has no tab bar (full-screen). Not done yet: Studio start-state labels, My drawings thumbnails, lesson location bar | Claude |

| 2026-12-19 | Surface film tools: vanishing-point chips per direction (Front / Side / Up), Bold glowing lines, Film mode (interface hidden for screen recording), Auto-spin camera. Came from the scripted effects used in the promo clips. |
| 2026-12-22 | Review plan week 1 (visibility and measurement): 31-page `sitemap.xml`, meta descriptions and canonicals, `/studio/` and lesson pages open to search (`lab`, `tests` still blocked). `ps-stats.js` v2 counts lesson start/finish, worksheet PDF clicks and first line drawn in both studios. Home page and main-app lessons not covered. No files deleted. | Claude |
| 2026-12-22 | Review plan week 2 (order): lessons moved to permanent address `/learn/horizon/` (old `/preview/horizon/` pages forward, keeping query and hash; old files stay). Lesson pages and `/free/` use the shared tab bar; `/free/` recoloured to site palette. Links to `/create/` and the dog lab removed from menus; 3D link in Studio opens Surface. No files deleted. | Claude |
| 2026-12-22 | Review plan week 3 (quality): lesson 1.1 now opens on the flat street with eye level and vanishing point instead of the downhill watercolor. 'Send your drawing' (Instagram DM to @perspective.sketch, adults only) on lesson 1.1 finish, one-point space studies and `/free/`. Open: 10-learner test (Arda); Lesson 1.1 PDF still shows the downhill study. | Claude |
| 2026-12-23 | Lesson 1.1 PDF rebuilt (4 pages, numbered A4 layout, flat road diagrams, one footer system, no downhill photo). Generator script was not in the repo; the script is now kept in `tools/pdf/lesson11.py`. Lessons 1.2–1.5, workbook and book still use the old layout. | Claude |
| 2026-12-23 | Lesson 1.1 PDF v2 (5 pages): blue accent rule, 6-step grid on Find eye level page, contents page. Approved by Arda. Generator in tools/pdf/lesson11.py. Lessons 1.2–1.5, workbooks and book still use the old layout. | Claude |

| 2026-12-23 | Arda approved print edition v1: chapters 1.1–1.5 each have six A4 landscape pages, with 18-page illustrated book and 18-page workbook. Library previews and page counts updated. Stable PDF URLs retained; previous seven files preserved in `learn/horizon/print-archive-v0/`. Generator and licensed fonts in `tools/pdf/print-edition-v1/`; checksums in `curriculum/print-edition-v1.json`. No learning progress or entitlement changes. | ChatGPT |
