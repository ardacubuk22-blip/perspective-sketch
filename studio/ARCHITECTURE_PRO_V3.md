# Architecture Pro 0.3 — Reference & Tracing candidate

## Workflow
Tools → Reference & tracing. Import one local JPEG, PNG or WebP (up to 15 MB and 30 MP). Studio decodes and normalizes it on device to a white-backed JPEG, max 1600px and 360 KB. The image is drawn behind all layers and guides. Change opacity and size, rotate in 90° increments, fit/center or drag the reference independently from ink. Hide/show or remove; undo and redo restore the reference state. Reference-only drawings are treated as content and can be preserved in My drawings.

An imported plan can be calibrated with the existing precision tools and traced on any normal layer. A reference remains in local project data and JSON backups. Default art exports exclude it, with an explicit opt-in for PNG/PDF. Gallery thumbnails, city cutouts, and process video exclude the reference. No network transfer is introduced. It is not editable vector geometry; direct PDF import, multiple reference images and camera-depth measurements are not included.

## Small-screen repair
The production 0.2 post-merge World workflow exposed an existing CSS rule that hid the My drawings shortcut and Export text on narrow phones. This candidate restores both, keeps 44px targets and preserves the focus shortcut, and keeps New page in the existing Export menu. A balanced two-row header prevents overflow on 320px screens. Added 320px UI coverage and a direct cross-browser Studio entry/reference regression to the PR workflow.

The existing full World homepage/navigation test remains unchanged: after restoring the narrow header it reached an unrelated legacy homepage assertion for absent .ps-draw-row links. Track that homepage/navigation test separately; do not claim the whole World regression passed.

## Verification
Existing V0.1/V0.2 tests plus new geometry/storage/security tests. Actual browser CI tests import a synthetic PNG, normalize it, check opacity, size, rotation, hide, move, draw, undo, backup/reload, conditional image export and mobile touch. Physical devices and competition benchmark remain open.
Do not publish V0.3 without Product Director approval.
