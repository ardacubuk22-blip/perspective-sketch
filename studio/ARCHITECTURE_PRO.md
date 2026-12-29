# Architecture Pro — experimental V0.1

This branch retains the existing drawing, brush, perspective, layer and project engine.
It is **not** a production release or a competition-quality certification.

## Features
- Tools → Architecture Pro: seven one-tap, editable architectural brush presets.
- Five surface materials plus soft surface shadow and reflection; polygon clipping, deterministic procedural marks, projective panel seams for ordered four-corner faces, custom tint and normal layer opacity.
- Linear and radial gradients exposed through Tools and the brush library, using the existing engine.
- Sheet annotation: up to 80 characters, sans/serif/mono and size control; committed as a selectable, transformable, project-persistent object. Edit content by undo/recreate; advanced paragraph layout is not yet included.
- Export → Start recording: opt-in capture of changed document stages; up to 100 compressed frames (older frames sampled down), browser-local video export (MP4 or WebM when supported), no audio. Export or discard before switching documents.

## Local verification
`node --test studio/studio-architecture-pro.test.mjs` (7 tests). Includes old fill and new label/texture serialization, undo/redo, existing gradients, rendering operations and a **mocked** video lifecycle.
Native Canvas pixel verification: seven material swatches and typography rendered deterministically, backup reloaded identically, previous 156-stroke real project loaded.
The local environment has no working browser binary; full interactive Chromium/iOS/mobile/tablet and actual MediaRecorder encoding are **not verified**.
No new network request or dependency was added in production code.

## Release gates
- Run browser and device regression tests (including pen, finger, long sessions, layer locks, project switching, export/playback on iOS and Android).
- Recreate a detailed architecture illustration on the candidate and compare with the baseline.
- Confirm video memory limits and codec fallback.
- Confirm text selection and transformations, and project backups across versions.
- This preview's Studio HTML is explicitly noindex; remove the experimental noindex directive before merging to production, and keep preview-only indexing protections.
- Product Director approval before merge or publishing.
