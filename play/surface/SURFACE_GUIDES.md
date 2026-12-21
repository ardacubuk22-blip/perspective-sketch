# Surface Studio Pro · Guide decisions and acceptance tests

## Reference behavior

| Product | Documented interaction | Decision for Perspective Sketch |
|---|---|---|
| Feather | [Draw a guide](https://support.feather.art/docs/3dguide/draw) uses a dedicated tool and the current view. [Drawing with a brush](https://support.feather.art/docs/brushes/drawanderase) adds curves to that guide. | Preserve free ink. Use From line to explicitly turn the last straight stroke into a hinge. Fold draws a new hinge directly. |
| Feather | [Loft](https://support.feather.art/docs/3dguide/loft) previews a surface through two or more selected curves and allows tension edits. | Treat curved surfaces as future geometry work. A planar hinge only follows its endpoint chord. |
| Procreate | [Drawing Assist](https://help.procreate.com/procreate/handbook/5.4/guides/guides-drawing-assist) constrains strokes to a guide. | Keep brush constraints separate from the selection of the target surface. |
| Infinite Painter | [Perspective grids](https://docs.infinitestudio.art/painter/perspective/?lang=en) guide strokes along their geometry. | Preserve a clean canvas. Grid visibility and target locking are independent. |

## v12 behavior

In Pro, draw an edge, open Plane tools, then choose From line. The edge stays on its parent. A new blank plane shares the edge and starts at 90°. Flip changes the opening side. Adjust the angle, then tap Done. Repeat on the child for another plane. The plane stays locked while the camera turns. Choose Unlock for automatic wall picking. A closed region identifies the plane to draw on. It does not create a solid mesh or clip paint.

From line checks the most recent stroke on the current surface. Use a line at least 30 nominal screen pixels long at the current camera scale. Turn off Mirror first. Strong bends, loops and long backtracking are rejected. Grid and lock are separate. A missing surfaceLock flag in an old project defaults to automatic picking.

## Verification

Run `node play/surface/surface-geometry-test.mjs` with Node 22.18+ from the repository root. The suite uses Three.js with a perspective camera. Rendering, DOM controls and persistence are stubbed. Timings measure CPU geometry only.

Before release, test these steps in a real browser on Android and iPad.

1. Start from a copy of an existing Learn drawing. Switch to Pro and verify all marks remain. Draw a nearly straight line and choose From line.
2. Adjust to 45°, flip, return to 90° and finish. Orbit with two fingers. Draw across the projected parent and check only the child receives ink.
3. Create another surface on the child. Undo and redo. Reload and check both hinges, lock state and stroke locations.
4. Unlock. Test overlapping walls from both sides. Retrace four edges, then add three short ticks to the top edge. Check the enclosed area still selects the correct plane.
5. Check the plane menu in landscape, test finger and pen input, then return to Learn. Verify grid settings, project export, reference photos and saved gallery entries.

## v13

The Guide shortcut arms a single hinge drag. A temporary translucent plane shows the result while adjusting the angle. Done hides the sheet when Grid is off. The lock icon beside Guide returns to automatic picking. A pinch or wheel zoom keeps the point under the gesture fixed, and the eraser checks the segments between samples.

The WebGL2 path remains primary. Browsers without WebGL2 project the same Three.js geometry through Canvas 2D with approximate depth sorting, simplified materials and no shader effects. Verify transparent overlaps and artistic brushes separately on a WebGL device.

## v21 — 3D shapes and joystick
- Shapes (Pro, surface menu): Cube, Pyramid, Sphere, Tube, Cone, Donut, plus Spin (draw half an outline beside the centre line, it turns into a shape). Every shape is one outline spun around an axis (round or 4-sided), so ink drawn on it is stored in its own (u, v) and stays on it.
- The pen draws on whichever shape it touches; off the shape it goes back to the last flat page.
- Joystick (shapes and standing pages): centre = move on screen, ring = turn with degree readout (snaps to 15°), coloured handles = slide along X/Y/Z or turn around them (Move/Turn button), corner = size. One undo step per drag.
- Tests: surface-prims-test.mjs (geometry, seam, spin, scaling).
- Known limits: lines drawn right across the top of a cube or a sphere's pole get thinner sideways; Mirror is off on shapes.

## v22 — Feather gestures and light
- Pro touch: one finger turns (with a pen), two fingers pinch-zoom and move (the point under the fingers stays under them, worked out from the gesture start so nothing drifts), three fingers turn (finger drawing). A turn glides briefly after release. Learn keeps two fingers to turn. Mouse wheel zoom eases in.
- Light (Render menu): Sun direction, Height, Strength, and four colours (Day, Golden, Overcast, Night). Painted areas re-light at once; paint on curved pages and shapes is lit point by point; ground shadows follow the sun.
- Fill tapped on a shape where no lines close a region paints the whole shape (one patch per face), making it a solid object that hides what is behind it.
- Paper colour adds kraft.

## v23 — Foliage brush and textured paper
- Foliage brush: one stroke lays a painted clump of pointed leaves in three tones (dark under-layer, mid, light top), denser and wider with pen pressure, repeatable on redraw. Tests: surface-foliage-test.mjs.
- Paper (menu): Plain, Kraft, Watercolour, Charcoal. Drawn once as a 256 px tile behind the transparent 3D page, so it costs nothing while drawing; saved images include it.

## v24 — 3D Liquify and a better 360° video
- Liquify in Pro works in the 3D view on any surface: the push is turned into the nearest inked surface's own coordinates, so bent lines stay on their face; one undo per drag. Learn keeps page Liquify.
- Turntable video: textured paper is included; in Render the sun travels 120° during the spin so light and shadows move; the video frames only what is drawn.

## v25 · Smooth zoom and a lighter workspace

- **Smooth pinch, Feather-style.** Fingers steer a goal camera; the view eases after it (time constant 42 ms), which hides finger shake. A pinch released while moving glides on and slows down, still zooming about the point under the fingers. Any other view control (dial, wheel, buttons) takes over at once. Test pages (`?test`) skip the easing; `__surface.setSmooth(true)` turns it on in probes.
- **Merged lines while the view moves.** Plain ink lines of each flat page are drawn as one mesh during motion: the Café scene goes from 3,193 draw calls to 64. The real lines come back 160 ms after the view rests, so drawing, erasing, selection and export always use the real lines. Curved pages, Neon ink, glow, fills with light and transparent strokes are left as they are.
- **Lighter Pro workspace.** Frosted glass controls, smaller rail, undo, dial (78%, phone 68%) and joystick (80%, phone 70%). The dial and joystick fade while you draw and come back when any control is touched. A tip like "Cube guide — …" is shown in full twice, then by its short name.
- **Brush rail.** Colour, size and opacity always shown on the rail. Drag the size or opacity number up or down to change it (a bubble shows the value); tap it for the brush menu. The eyedropper takes the colour you see from the picture.
- **Quick toggles** at the top right: vanishing points, Render, dark canvas.
- Controls now cover 12.4% of a phone screen after drawing (was 18.3%) and 5.1% of a tablet screen (was 8.9%).

## v26 · Light card, toon shading, camera lens

- **Light card** (Pro, sun button in the quick bar). A dial seen from above with you at the bottom: drag the sun round to turn it, toward the middle to raise it; the readout shows direction and height. Strength, Ground shadow and Toon shading switches, and the Day / Golden / Overcast / Night presets. Opening it turns Render on, since light shows in Render. The dial follows the view as you turn.
- **Toon shading**: three flat bands with hard edges (cel look) on painted areas and shapes; the ground shadow turns crisp and takes the ground colour.
- **Ground shadow** now falls from the bottom of what is drawn, not the lowest empty page, so it touches the shapes.
- **Camera lens** chip in the top pills: 14, 18, 24, 35 (default), 50, 85, 135 mm and Orthographic. A change is a dolly zoom (view narrows and steps back together), so the subject keeps its size; a big label shows the lens. Orthographic is a 1° lens from far away: parallel edges stay parallel (0.03° off in the test, 2.55° at 14mm). Saved with the drawing; Learn mode always uses 35mm. Zoom limits and near/far scale with the lens, and the depth range stays tight round the scene on long lenses (no flicker).
- **Glow and Depth blur keep the paper**: on screen the finishing pass turns the paper colour back into see-through, so kraft, watercolour and charcoal paper show behind. Exports stay solid.

## v27 · Street brushes and the Graphic look

- **Wires, Pole, Railing** in the brush menu. A stroke turns into ordinary ink lines when you lift the pen (module `surface-builders.mjs`, test `surface-builders-test.mjs`), so erase, undo, Render, export and the merged drawing while moving all work as usual. One undo removes everything one stroke made; each line keeps `made: 'wire' | 'pole' | 'rail'`.
  - Wires: drag from one pole top to the next; three cables sag (7% of the span), lower ones hang lower.
  - Pole: drag from the foot up; tapered pole, two cross-arms with insulators, a small transformer box.
  - Railing: draw along the ground; top rail, foot rail, posts at even steps with a stronger post every fourth. Height follows brush size.
- **Graphic look** button in the light card: saturated blue ground, toon light, crisp shadow tinted by the ground, no dot pattern. Tap again to go back to the previous paper and light.
- **Sharp box edges in light**: shading on a shape reads the normal just inside each paint patch, so a box face keeps its own light up to the corner.
- **Finish pass coverage**: with Glow or Depth blur on screen, drawn things keep their real coverage (solid stays solid over textured paper); only light spilling past them turns into see-through light.

## v28 · View in AR

- **Menu → View in AR.**
  - **Android (Chrome with ARCore):** live WebXR. A ring finds the floor or a table; a tap places the drawing (largest side 60 cm), any later tap moves it. Buttons: smaller, bigger, turn 30°, Done. The side you were drawing from faces you. A soft shadow sits under it. If the phone cannot find surfaces, a tap places it 1.2 m in front of you. Done is wired before anything else, so you can always get out.
  - **iPhone and iPad (Safari):** a USDZ file is made on the spot (`surface-ar.mjs`, no library: uncompressed zip with 64-byte aligned data and a text USD scene, one merged mesh per colour) and opens in Apple's AR Quick Look.
  - **Anything else** gets a short message and the .glb export.
- Tests: `surface-ar-test.mjs` (zip layout, CRC, USD text, fitting). The café scene's USDZ (58 meshes, 11,069 triangles, 717 KB) passes Pixar USD's validators with 0 issues. The Android path was run on the IWER WebXR emulator: session starts, overlay shows, a tap places the drawing, Done returns to the normal view and drawing keeps working.
- Not yet seen on a real Android phone or iPhone.

## v29 · Draw in AR (Android)

- **Pencil button in the AR bar.** A drag draws in the air with the current colour, size and brush (street, stamp, chain and leaf brushes fall back to the pen). Each line lands on an invisible standing page facing you, at the depth of your drawing. Lines drawn from about the same spot (within 15° and 6 cm) share a page; from a new angle a new page starts. The AR undo button takes back the last line.
- **After Done** the lines are real pages (`kind: 'card'`, `fromAR: true`) with ordinary pen lines in your drawing, placed where you drew them relative to the drawing. Normal Undo, erase, Render and export work on them. Each line has its own undo step.
- If you start drawing before placing the drawing, it is placed 1.2 m ahead first.
- Tested on the IWER WebXR emulator (two lines on one page, AR undo, exit, lines in the drawing, normal Undo). Not yet tried on a real phone.

## v30 · Café Kaede (`?cafe=kaede`)
A competition-style Kyoto machiya café drawn natively in Surface: ~47 pages, ~9k strokes, maple garden, ground-floor plan sheet.
Params: `view=hero|front|east|plan|close`, `light=night`, `render=1` (fogged render look), `bare=1` (house only, for clean elevations).
Scripted effects worth promoting to artist tools: leaf scatter, tile roofs, tapered per-point widths, stroke letter font, translucent glows, layer-offset pages (per-stroke depth bias would remove the need).

## v31 · Ink pack and colour wheel
New brushes in the brush list (Pro): **Ribbon** (flat nib at a fixed angle, translucent — loop back and forth and it twists), **Halftone** (45° dot lattice, dots shrink toward the stroke edge), **Rainbow** (hue walks the wheel along the stroke), **Watercolour** (soft overlapping dabs in three passes).
**Pressed flowers** stamp set (meadow mix + daisy, delphinium, hydrangea, poppy, cosmos, buttercup, petal, leaf) — drawn in their own colours, not tinted.
**Colour wheel** in the colour popover: 24 hues × 6 tones round, grey disc in the middle.
Geometry lives in `surface-ink.mjs` (pure, tested by `surface-ink-test.mjs`). Stroke fields: `b: 'ribbon'|'halftone'|'rainbow'|'wash'`.

## v35 · Camera AR on iPhone and iPad
Safari has no WebXR. `surface-camar.mjs` stands in for the XR session: rear camera behind, gyroscope turns the view, the same AR bar and drawing. Turning only (no walking). The cube button places the drawing on the floor with Quick Look. Test on a desktop with `?test&camar`.
