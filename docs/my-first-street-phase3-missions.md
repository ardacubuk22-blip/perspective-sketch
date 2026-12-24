# My First Street · Phase 3: Mission board

## Scope
Upgrade the existing City life commission board rather than creating a parallel mission system. Four existing commissions, existing rubric, existing localStorage key, credits and sketchbook stay authoritative.

## Player journey
1. Mission board button shows completed/total.
2. The board shows earned credits, spendable balance, progress and a suggested next available mission.
3. Active mission comes first: travel to the location or resume the sketch. Mira's next-step guide opens the active commission instead of replacing it.
4. Available missions present client, location, brief and reward. Player can accept or go & sketch.
5. Changing an accepted mission requires explicit choice, and rechecks the original snapshot. Prior completed commissions and saved drawings remain unchanged; the previous uncompleted mission becomes available again.
6. Completed commissions remain visible, with a clear complete-all state. City atmosphere is an optional disclosure at the bottom of the board.
7. Progress and suggestions are derived, not separately stored or monetized. Unreadable records show recovery rather than invented progress. No daily penalty, online purchases, or public sharing.

## Release tests
- Existing recovery, rubric, room, sketchbook, and city/lesson art integration tests.
- Mission projection: fresh, active, completed, blocked.
- Browser: progress and completion; switch cancellation/confirmation, stale snapshot, Mira resume, reward persistence, all complete, original artwork intact, 393×851 and 1280×860.
- Cache graph: calm8, City 45, living 6, game 4.
- Review screenshots and physical device/stylus before public release; legacy shared city room/credits are unchanged.
- This candidate is stacked on Phase 2 PR #103 and not deployed.

## Next
Deliver a compact personal portfolio/achievement path using verifiable lesson and commission completion, then build additional playable districts only once the first journey has been measured. No new reward currency or duplicate progress.
