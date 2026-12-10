# V53 — Game-first / visual-first / canvas-first
Owner feedback and supplied screenshots of DrawDojo v2.0.1: text-heavy app experience, small usable canvas; owner requests near-full-page drawing, minimal text at edges. Screenshots are reference product, not screenshots of our current UI. Preserve Perspective Sketch's existing approved identity; no copying assets or brand.

## Three relevant international references
- DrawDojo: https://www.drawdojo.com/ — guided interactive drawing and game-based practice; reference screenshots show stroke count, large blank canvas, illustrated lesson cards and avatar.
- Sketchbook: https://help.sketchbook.com/docs/hiding-the-ui-while-you-draw — canvas-first UI and reveal tools when needed.
- Procreate: https://help.procreate.com/procreate/handbook/interface-gestures/interface and https://help.procreate.com/procreate/handbook/interface-gestures/quickmenu — concise controls and fullscreen modes.
Reviewed official descriptions and user-supplied DrawDojo screenshots, not hands-on comparative testing.

## Ten implementation items
1. Visual Arcade hub with existing artist world, puzzle, cube, daily challenge and optional adult community/shop.
2. Academy tiles: visual skill preview and score/stroke count; no paragraphs on cards.
3. Full viewport Academy stroke board, preserving viewBox, existing pointer handlers, score and saving.
4. Compact HUD, thin stroke progress bar, bottom-corner retry and next.
5. Detailed geometric score and educational guidance in accessible disclosure; Dilara visible as compact original portrait with feedback accessible.
6. Adult Studio/Tutorials visual cards with existing actions, lock/completed states and category grids.
7. Existing Foundation, active puzzles and lesson pages get wider/flexible canvas, compact headings, no permanent navigation during active drawing; secondary lesson guides in disclosure.
8. Perspective Studio focus toggle; tool rail remains reachable; safe area-aware layout, return to tools.
9. Compact existing three-stage onboarding including landscape card row, no account or avatar-system rewrite.
10. Integration and validation: V53 CSS + JS, index render hook and legacy fallbacks, 52 route/template/logic checks with mocked data, prepared browser acceptance script.

## Scope and evidence
52 checks passed in connector-side JavaScript evaluation; main inline script parsed successfully. No real browser test, screenshots, physical-device measurement or direct competitor ranking. Browser script prepared but not executed (container could not resolve GitHub; Playwright not installed). The Academy SVG element targets 95% width and 90% height of available viewport; visible artwork preserves its geometry and may letterbox. Fullscreen here means web viewport, not hiding OS/browser chrome. The Foundation and puzzle actual usable canvas fraction remains to measure. Portrait/landscape layouts, score, existing drawing geometry, tools, onboarding and Dilara require real-device regression. V52 remains separate; V53 does not alter its demo, gallery moderation, SQL, real artwork upload or payment. No main merge or deployment. No new registration/avatars, new game content or real monetary rewards in this iteration.

## Design rules and HOLD
One short title/metadata line per tile; minimum 44px primary touch controls; icons have accessible names. Detailed teaching remains accessible, not deleted. Respect existing geometry, reduced motion, safe area and narrow viewport. Target at least 85% of usable work area for active drawing where feasible; report measured fraction and obstruction, not CSS intent. Validate on Android/iOS and desktop. Evaluate visual quality (30%), navigation (20%), accessibility (15%), performance (15%), artwork presentation (10%), sound (10%) under V50 gate. For V53 also measure time-to-first-stroke, comprehension without reading, successful tool reveal, and game-feel ratings from representative users. No scores or top-three ranking measured; release HOLD until >=9/10 and top three of comparison cohort plus real device/functional tests and owner approval.
