# My First Street — continuity and persistence (GAME-101 / GAME-202)

Baseline Main: 199d8de268fa01faa46061a9b7f50cdf40bb14e7 (2026-12-24).
This supersedes the older #101 candidate for review; do not merge both. Main moved from 40563c1 and now already includes Mira, five lesson rewards, perspective rubrics, the local atelier shop, and IndexedDB sketchbook. Reuse those modules. No change to the four doors, lesson keys, prices, geometric rubric, public/social flow or old original drawings. PR #98 also changes the city, entry and expedition modules; review its delta against this latest Main before integration.

## Reproduced on latest Main
- Invalid room record became an empty room and a purchase successfully overwrote the original bytes.
- If IndexedDB was unavailable, an invalid legacy Sketchbook record became an empty list and was overwritten on add. A successful fallback stored only PNG, ID and date, dropping editable strokes and commission evidence.
- The story prompt appeared only once per session; My street was hidden before the first lesson. A user dismissing Mira could not reopen the guide directly.

## This branch
- Port the tested commission snapshot guard from #101. Accept valid legacy records with no active field. Protect unknown and malformed records and already earned credits. The geometric rubric and current reward recovery route stay in use.
- Guard the private atelier's existing owned/hung record and wallet. Purchases refuse unreadable/unknown data and preserve existing bytes; hanging remains available when only commissions are unreadable. No new storage keys.
- Preserve full editable sketch entry and passed commission evidence when the existing local fallback is used. Refuse destructive overwrite of malformed fallback or removal metadata; use IndexedDB add rather than put for new and migrated records. Keep the eight-entry limit only as the existing local fallback, not the default IndexedDB store. A failed operation does not intentionally delete or replace a prior sketch.
- Add My next step to the existing city menu and show My street from first entry. Existing lesson painter and routes are reused. Mira bypasses a blocked optional commission/atelier and offers the next lesson.
- Match every versioned import and preload across the updated asset graph. The previous PR's full CI failed on a v1/v2 preload mismatch while its dedicated recovery workflow passed (including mobile-sized and desktop isolated browsers).
- Snapshot guards reduce stale localStorage writes; no guarantee of cross-tab atomicity or cloud syncing. Unknown/corrupt records are preserved, not automatically repaired. No full-device or production quality claim.

## Evidence
Local native tests for room, sketchbook, Mira goal, city lesson routing and 9 commission recovery scenarios passed. The asset graph was checked against the existing import traversal: 48 preloads, 48 reachable URLs, no extras, missing entries or duplicates. Existing dedicated #101 recovery CI passed on its old head. This branch adds separate CI for the new integration, browser navigation/recovery and screenshots. The local Chromium wrapper lacks the actual executable, so browser results depend on CI.

Next: read the new exact-head CI and fix regressions; then actual device baseline and validate learning transfer. Coordinate release with #98 and Arda. No production deployment in this change.
