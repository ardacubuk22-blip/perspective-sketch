# Architecture Pro 0.2 — drafting and presentation candidate
Original Studio interface, with functional benchmarks from Morpholio Trace (scale and annotations), Concepts (precision and reusable objects), Procreate (fast brush selection), Sketchbook (compact drawing controls), and Twine (browser-native drafting). No third-party designs or icons copied.

## User workflow
- Tools → Architecture workspace: one-tap detail ink, construction pencil, marker, and shadow brush.
- Precision & measurements → enter a known length and unit, then drag along a flat plan/elevation segment to calibrate. The per-project scale is undoable, survives reload and backup, and can be reset. Measurements are not camera depth or a CAD/physical print promise.
- Measure: drag any flat distance without changing the artwork. Dimension: drag endpoints to create a selectable line-and-label object, reverse side if desired; it retains its creation calibration and updates its displayed length when resized. Draw exact line: enter length in the calibrated unit, choose angle snap, and drag direction. Geometry is document-space, independent of zoom.
- Architectural symbols: six original vector marks (person, tree plan, door swing, stairs, north arrow, chair), each selectable and undoable. Drag a box to place; use existing Select to copy, rotate, resize or recolour.
- Export → A3 or A4 PDF: bounded raster rendering, aspect fit with 10 mm margins, auto orientation. It is a presentation PDF, not editable CAD or a print-to-scale PDF.
- Existing Architecture Pro materials, labels, gradients and optional local video recorder remain intact.
- No added production dependency, remote image or data upload. Existing preview-only noindex rule retained.

## Verification gates
- Run node unit tests for both versions, including scale persistence, invalid data rejection, actual geometry, symbols, dimension transformations, PDF xrefs.
- Run both Playwright UI suites and the established Studio workspace/stylus CI. Test simulated mobile touch. Physical pen devices and competitive artistic output require further testing.
- Do not merge or deploy publicly until Product Director approves this candidate.
