# My First Street · Phase 2 increment — artwork to atelier

## Objective
Close the loop between a completed lesson, its street picture, and a private display of the learner’s actual strokes. Reuse existing Learn progress, the existing stroke renderer, and the existing City atelier; do not create a competing drawing engine.

## Flow
1. Complete a lesson, then See it in the City.
2. See the street progress, before/after (when applicable), and the real completed drawing, if one was saved.
3. Open in my atelier, then choose whether to hang the drawing. No purchase required.
4. Reopen My atelier after reload. The wall stores a stable reference, not a duplicate copy of the drawing.
5. Continue the next lesson or explore the city.

## Invariants
- Read-only lesson artwork; no changes to lesson completion, commission rewards, credit balance or original ink.
- Adult and child artwork references are namespaced; only the active lesson mode's artwork is loaded. Existing City room and credits remain legacy device-wide state; full per-profile isolation is outside this increment.
- Street illustration is a lesson-progress picture, not the learner's generated 3D geometry.
- No public publishing, sharing, ads, new purchase gates or external artwork storage.
- Legacy City drawings still work if the lesson renderer fails; damaged room records remain protected.
- Coherent asset cache version bump (calm7, City 44, lessons/game 3).

## Acceptance
- Node tests for valid/stable reference IDs and active mode.
- Browser recovery fixture tests lesson arrival, real saved ink, explicit hang, persistent wall, original ink unchanged, active-mode isolation at phone and desktop viewports.
- Full existing City expedition regression workflow.
- Manual stylus and physical mobile review still required before public release of this increment.

## Next increment
A challenge board that surfaces available existing commissions (not another mission engine), visible progress and a clear next objective. Add event instrumentation only after consent/privacy review, and measure first useful stroke, lesson completion and voluntary returns. No streak penalty or artificial urgency.
