# WORLD-02.3 — Natural watercolor brush prototype (experimental)

Author: Claude (Art Director) · 2026-12-13
Branch `claude-watercolor-brush-v1`, draft PR #57 into `chatgpt-world-districts-v1` (#54 @ `b22c1d6`).
**Lab only.** Studio, its tools, layers and the saved project format are unchanged. Not for integration until ChatGPT reviews the rendering architecture.

## 1. What it is

| File | Role |
|---|---|
| `studio/lab/watercolor.mjs` | Renderer. `paintWatercolor(ctx, stroke, X)` uses the same contract as `studio-render.mjs` painters. `createLiveWatercolor(w, h)` gives the incremental live preview. |
| `studio/lab/watercolor-lab.mjs/.html/.css` | Isolated lab: stylus, finger or mouse; Watercolor / Pencil (the existing Studio pencil renderer); 11 colours (Studio's 10 natural swatches + graphite); size; pigment; Undo; Clear; Sample scene; Check replay; Export PNG. In memory only. |
| `studio/lab/watercolor-samples.mjs` | Sample strokes, shared by the lab and the tests. |
| `tests/watercolor-lab.py`, `tests/watercolor-profile.py`, `.github/workflows/watercolor-lab.yml` | Chromium + WebKit tests, timing and stage profile. |

**Stroke shape** is Studio's own: `{tool:'watercolor', points:[{x,y,pressure}], style:{width,color,flow}}`. `flow` means pigment load (0.15–1). Integrating it would add a tool name and one optional style field. That is a format decision for ChatGPT and Arda; this branch does not make it.

## 2. How the wash is built (per stroke, no filters, no randomness)

1. **Centreline:** the stored points, moved sideways a little by seeded noise (a hand-held brush, not a tube). The seed comes from the first point, so it is known at pen-down and identical on replay.
2. **Width:** pressure × landing taper × slow wobble × fine flutter, all measured in document units, so zoom and export scale draw the same edge.
3. **Masks** (opaque unions, so overlapping pieces never double up): soft bleed (108% width, 16%), body (100%), interior (≈80%, breathing independently). Interior at 42% lighter gives the **darker wet edge**, thick in places and thin in others.
4. **End pool:** a little extra pigment where the brush lifts.
5. **Granulation and paper tooth:** one 256×256 alpha tile (256 KB, built once) of low-frequency pooling × granulation × tooth, anchored to the paper.
6. **Glaze:** multiply onto the layer at 0.3 + 0.65 × pigment. Overlaps deepen like pigment, and pencil under a wash stays visible. One stroke never darkens itself, so a back-and-forth stroke makes one even wash.

**Live preview:** settled pieces go once into 256-px mask tiles created only where the stroke passes. Each frame rebuilds a small dirty rectangle, so cost stays flat however long the stroke is. The preview matches the committed render (average alpha difference 0.014/255, 0 pixels off by more than 24; the end pool appears on commit).

## 3. Evidence (CI 49150115843, PR run 49149840406; local Chromium)

| Check | Result |
|---|---|
| Same strokes → same pixels (export path) | Identical checksums, Chromium and WebKit |
| Undo + redraw = earlier screen | Identical |
| Existing Studio pencil through the lab | Pixel-identical to `studio-render.paintStroke` |
| Export at 0.5× vs downscaled 1× | Mean abs difference < 6/255 (asserted) |
| Chromium vs WebKit | Mean abs difference 0.48/255; checksums differ (antialiasing) |
| Stylus | Pressure 0.15–1.0 recorded and shapes the wash |
| Palm | Touch ignored once a pen is seen |
| Finger / mouse | Constant 0.5, no invented pressure (Studio's rule) |
| 320/393/768/1280 | No sideways scroll; all controls ≥ 44 px |
| Studio native tests | All `studio/*.test.mjs` pass in CI |

**Performance** (1200×800 document):

| | Chromium CI | Chromium 6× CPU throttle (393 px class canvas) | WebKit CI (Linux, software raster) |
|---|---|---|---|
| Live frame, 300-point stroke | 2–3.5 ms max | 1–8 ms, flat with length (was 145 ms before tiling) | up to 154–329 ms |
| Replay per stroke | 6–10 ms | — | 64–105 ms |
| Full repaint of a 300-point stroke | — | 60–190 ms | — |

**Stage profile (ms per stroke):**
- Chromium: all 4.7, no texture 3.5, no multiply 4.0, one plain round-stroke pass 0.5.
- WebKit CI: all 52, no texture 37, no multiply 41, one plain pass 8.5.

That WebKit build rasterises about 16× slower than Chromium on the simplest work. The brush costs about 6–9 plain passes in both engines. The CI build is not Safari on an iPhone, but this is the biggest open risk.

**Memory:** texture 256 KB once; replay scratch 2 canvases sized to the largest stroke box (5.6 MB in tests, clipped to the visible area); live tiles 3 × 256 KB per tile touched (11.4 MB for a stroke crossing the whole 1170×780 canvas); for comparison, one full 1200×1600 layer is 7.7 MB.

## 4. Comparison (independent, no parity claimed)

| | Procreate | Adobe Fresco (Live watercolor) | Rebelle | This prototype |
|---|---|---|---|---|
| Model | Stamped texture brushes; wet edges and wet mix are brush settings | Physics-driven, paint stays wet, blooms into neighbours | Fluid simulation: diffusion, drying, re-wetting, drips, tilt | Deterministic per-stroke wash: masks + texture + multiply |
| Wet-in-wet, bleeding | Through wet mix and smudge | Yes | Yes, the strongest | **No** |
| Glazing | Yes (blend modes, layers) | Yes | Yes | Yes (multiply) |
| Paper | Grain per brush | Paper texture in brush | Choice of real papers | One paper-anchored tile |
| Replay / export identical | Yes (raster) | Live state can keep changing | Simulation state | **Yes, from stroke data** |
| Device cost | iPad GPU | iPad / desktop GPU | Desktop/iPad GPU, heavy | Canvas 2D, no GPU code |

**Where we are behind:** no colour bleeding between wet strokes, no blooms or backruns, no drying. Every stroke is a dry-on-dry glaze. Rebelle and Fresco are in a different class for realism. **Where we fit:** a light, deterministic wash for perspective sketches that replays exactly and keeps the pencil visible.

## 5. Independent quality assessment (no 9/10)

| | Score | Why |
|---|---|---|
| Natural look | 6 | Organic edges, wet edge, granulation, glazing; still reads "digital" up close; rounded turns in back-and-forth washes |
| Transparency / layering | 8 | Multiply glazing over pencil works as watercolor should |
| Paper grain | 6 | Visible through pigment only; blank paper stays flat (Studio's paper); texture softens above 1× zoom |
| Input | 7 | Pressure, palm rejection and finger work in automated tests; no physical device or real pen tried |
| Determinism | 9 | Same pixels on replay/export within an engine; small cross-engine antialiasing difference |
| Performance / memory | 6 | Chromium is fast; software WebKit is slow; not measured on a phone |

Overall about **6.5/10** as a prototype. Not ready to ship.

## 6. Limitations

- No wet-in-wet, blooms, backruns or drying (a design choice for determinism and cost; a large gap next to Fresco and Rebelle).
- Rounded bumps at the turns of zigzag washes. Pressure only affects width, not water.
- Texture is one texel per document unit, so it softens past 1× zoom.
- Blank paper has no grain (Studio's `PAPER` is flat). Changing that changes every drawing, so it needs Arda's approval.
- Watercolor multiplies only within its own layer. Studio composites layers source-over, so a wash layer covers lower layers at its opacity instead of glazing them.
- Not tested on a physical phone, tablet, Apple Pencil or Android stylus.

## 7. Recommendations for ChatGPT's architecture review

1. **Format:** add `tool:'watercolor'` and optional `style.flow`, bump the project version, and make older app versions skip or show unknown tools safely. Decide this before any integration.
2. **Integration point:** one dispatch line in `paintStroke` (`if (st.tool==='watercolor') return paintWatercolor(...)`) plus the live painter in the adapter's RAF path. Nothing else in Studio needs to change.
3. **Speed for WebKit:** replace the per-piece strokes with one filled outline polygon per mask (offset curves). That turns about 60 strokes into 3 fills. Then measure on a real iPhone/iPad before deciding.
4. **Undo/replay cost:** cache committed layers and keep a snapshot every N strokes, so undo doesn't replay every wash.
5. **Layer blend:** optional per-layer `multiply` blend for a "watercolor layer", if Arda wants washes to glaze across layers. That is also a format change.
6. **Zoom texture:** a 2× tile used above 1.5× zoom.
7. **Gates before shipping:** Xiaomi and iPad physical test, real pen and finger, two artists drawing a full scene, export review.
