# My First Street — Phase 0/1 engineering increment
Date: 2026-12-24 (Istanbul). GAME-001 / GAME-101, commission persistence guard.

## Baseline and overlap
- Main base inspected: `40563c15670aa857dd38bb7d60bc4f129c4ef23e`.
- Beta main: `7e51cdcea035bdbf8aba30e6598518511174e4a1`. Its latest commit updates STUDIO_ROOM.md documenting Foundation learning feedback/testing. Current Beta did not resolve the canonical City/Surface expedition files inspected in Main; it is not a drop-in City implementation.
- [PR 98](https://github.com/ardacubuk22-blip/perspective-sketch/pull/98) (preview/artist-studio-link-v1): inspected as +10/-0 from the baseline; studio, identity, passport, curated exhibition and community event work. It changes expedition modules, City rendering, server staging and integration tests. Do not duplicate those features or assume that its moderation/event staging has been deployed.
- [PR 83](https://github.com/ardacubuk22-blip/perspective-sketch/pull/83), [PR 82](https://github.com/ardacubuk22-blip/perspective-sketch/pull/82), [PR 80](https://github.com/ardacubuk22-blip/perspective-sketch/pull/80), [PR 67](https://github.com/ardacubuk22-blip/perspective-sketch/pull/67): older World learning/placement/artist-life implementations. Review for reusable lesson-to-city contracts; world/index now redirects to City. Avoid resurrecting a parallel city.
- [PR 88](https://github.com/ardacubuk22-blip/perspective-sketch/pull/88): learning, scoring and Surface storage recovery candidate. Its storage module is not in the inspected Main baseline. Review rather than recreate.
- No production changes, no branch merge, no database change, no public sharing.

## Storage and integration map (verified code)
| Data | Existing key/module | Treatment |
|---|---|---|
| City commissions | ps-city-living-v1 / surface-city-living-core.mjs | Same key, same payload, same four jobs and earned credits. Guard writes. |
| Passport XP | ps-city-expedition-v1 / surface-city-expedition-core.mjs | Keep existing accounting; PR 98 extends events. Separate audit and guard later. |
| City Sketchbook | ps-city-sketchbook-v1 / surface-city-expedition.mjs | Preserve source artwork, respect capacity. PR 98 modifies transfer into studio. |
| Artist/private studio | ps-city-artist-v1 / surface-city-studio.mjs | Reuse PR 98's profile and portfolio flow after review. |
| City placement | ps-city3d-v1 / surface.js and surface-city-studio.mjs | Preserve placements; inspect transactions before lesson linkage. |
| Surface documents | ps-surface-v2, ps-surface-gallery, ps-surface-doc-* / surface.js | Preserve drawing payloads/current and gallery records. |
| Sketch | studio/studio.js imports studio-area-storage.mjs and studio-layers.mjs | Trace canonical document and library contracts before linking. |
| Lessons | play/lessons/kit.mjs writes configured cfg.key with completion, stars, accuracy and assisted status | Stable curriculum IDs; audit per-lesson keys/legacy mappings and existing scoring. |
| Analytics | ps-stats.js (psTrack and psOnce) | Review existing events/privacy before introducing new tracking. |

## This change
Baseline behavior reads a damaged commission record as an empty state and then accepts a new commission by overwriting the damaged original. A stale write can also erase already completed jobs. The proposed change keeps the existing record, stops commission actions if it cannot safely interpret the schema, and leaves the weather, exploration and drawing interfaces available. An ordinary valid player sees the same current credits and commission board.

- Explicit missing, ready and blocked snapshots. Read remains compatible with callers that consume a normalized progress object.
- Unknown/malformed records are not rewritten, including unknown future job IDs or fields. No new storage key. Existing known duplicate IDs normalize without granting extra credits.
- A write cannot remove completed commissions. UI compares the previous raw value before writing to reduce stale snapshot overwrites. This is not an atomic cross-tab transaction; robust multi-tab and cloud coordination remains future work.
- If sketch is saved but the commission changed, has completed, or cannot save the reward, do not overwrite progress; report status.
- No change to the existing 16-point/2-stroke threshold. A true perspective rubric must be implemented after the drawing input contract and assessment are coordinated; this is explicitly outside this storage increment.

## Tests
- Existing expedition: 32 checks passed on local exact baseline and patched subset.
- Existing living city: 18 checks passed on local exact baseline and patched subset.
- New commission recovery: 9 named scenarios passed (including seven malformed/future fixtures, stale state, legacy credits, quota failure, access failure, and repeat submission).
- New isolated Chromium component test covers 393x851 and 1280x860; the local installed Chromium wrapper has no browser executable, so this test could not run locally. Dedicated CI workflow runs it with full checkout. It uses the actual living module with a small stub of the city camera and drawing callbacks, not a full 3D/device playtest.
- No physical iPhone/Android or production playtest has been performed. No measured frame rate, user-retention claim or VQS rating.

## Next and release integration
1. Verify the CI run on this branch. Keep PR 98 separate; integrate after its exact changes/status are reviewed. Neither PR is automatically authorized for production merge.
2. Before release, bump the outer living module asset version at its import/preload paths in surface-city.mjs and play/surface/index.html alongside PR 98 (which already modifies both), and verify old cached clients/service-worker behavior. The inner core import is already versioned v2.
3. Trace Passport and Sketchbook failure paths plus canonical Studio/Surface/lesson persistence, prototype a guarded migration, and preserve originals.
4. Design the first guided Horizon/Road learning-to-city loop using the existing tools and curriculum. First prove a user-authored result and independent learning test; don't duplicate PR 98 studio.
5. Implement real component and full-city browser checks, then physical device baseline and user testing. No 9/10 claim until evidence exists.
