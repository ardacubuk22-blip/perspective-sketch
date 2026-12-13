# Art Direction WORLD-01 — Artist World visual language v1

Author: Claude (Art Director) · 2026-12-13
Branch `claude-world-art-v1`, draft PR #56 into ChatGPT's `chatgpt-world-districts-v1` (PR #54 @ `3940893`).
Production, published Garden Street data, district registry, plot IDs, camera and ownership: unchanged.

## 1. Decisions

**One paper, one sun, one watercolor hand.** Five rules every district follows:

1. **The system builds infrastructure; artists build the architecture.** Plots stay blank sheets until an artist publishes. No generated buildings, not even as placeholders. Enforced by test: each plot holds only its sheet and shadow.
2. **One sun from the north-west.** Trees, plots and future artworks all cast a shadow down and to the right, at the same 13% ink opacity.
3. **The same drawing at every zoom.** City, neighborhood and street are one map. Closer views only reveal more marks: lamps, flowers, paving joints, the plot's perspective guide.
4. **Watercolor without filters.** Each area is three flat layers (base wash, lighter offset wash, soft rim) with hand-jittered edges from a seeded generator. No blur, textures, images or web fonts.
5. **A district = ground + path + accent + one motif.** Paper, ink, water, the shared road, sidewalks and lamp light never change, so the city reads as one place.

**The construction plot is the brand.** An empty plot is a paper sheet with four pencil stakes, a faint horizon line and a vanishing point: Perspective Sketch's own lesson, turned into an invitation. Once published, the artist's image fills the declared footprint and gets the shared shadow and a small credit. The system draws nothing inside it.

**One city, not islands.** The avenue runs through both districts and past the edges of the map. A river, Central Green and a south meadow connect them. Ground and water extend beyond the map, so district views no longer show blank bars at the sides.

## 2. Files

| File | What |
|---|---|
| `shared-street/world-art.mjs` | Design tokens (`BASE`, `DISTRICT_STYLES`) and painters: `paintWorld(WORLD, plotLocation)`, `paintVignette(id)`, `emptyPlot`, `tree`, `lamp`. Reads the registry; never writes it. |
| `shared-street/world-preview.mjs` | One-line change: `render()` now calls `paintWorld`; `select()` sets `data-zoom`. IDs, buttons, text, rules: unchanged. |
| `shared-street/world-preview.css` | Appended palette and level-of-detail rules. |
| `shared-street/world-design.html/.mjs/.css` | Design-system page: rules, three zoom levels, plot anatomy, palette, six district boards, live performance budget. |
| `tests/world-art.py` | 320/393/768/1280 × Chromium + WebKit. CPU-throttled timing in Chromium. |

## 3. Districts

| District | State | Ground / path / accent | Motif | Use |
|---|---|---|---|---|
| Garden Street | Existing, invited pilot | meadow green / brick / rose | Hedges, wildflower borders, brick front walks (matches the published street's artist-chosen flowers and paving) | Homes, small studios |
| Modern District | Planned | pale concrete / slate / deep teal | Paving grid, reflecting pool, columnar trees | Contemporary work; proposed declared cap of 12 floors (ChatGPT's rule) |
| Village Quarter | Direction only | ochre / cobble / terracotta | Curving lanes, orchard, dry-stone wall, well | Low houses, barns, workshops; irregular plots |
| Creative Heights | Direction only | sage-grey / lavender / dusk violet | Terrace contours, stair paths, lookouts | Tall and experimental work |
| Artist Quarter | Direction only | sand / plaza stone / carmine | Canal, bridges, round plaza, blank mural walls | Galleries, ateliers, shared walls |
| Free Design District | Direction only | open paper / pale / ink blue | Survey grid only, parcels of any size | No style rules beyond safety and ownership |

Village, Heights, Artist Quarter and Free Design exist only on the design page. They are not in the registry and not on the map.

## 4. Evidence

- CI 49143034201 / 49143040215 (head `1980078`): ChatGPT's tests and mine pass in Chromium and WebKit at all four widths.
- Whole two-district map: 523 SVG elements (budget 900). 266 of them are hidden in the overview. 0 filters, 0 images, 0 web fonts, 0 network requests.
- At 6× CPU throttle, 393px, Chromium: first paint 41–51 ms, slowest view switch 34–51 ms (several runs).
- Label legibility: district names on the overview are now a separate larger chip, about 12px on a 393px phone (before: about 5px).
- WebKit CSP note: Playwright's screenshot styling is refused by the page's strict CSP. CI shows 0 errors after load and exactly one per screenshot; the test ignores only that message, only during screenshots.
- Before/after: `before-after-393.png`, `before-after-1280.png`. Design page: `design-system-393.png`, `design-system-1280.png`. Extra widths: `garden-320.png`, `garden-768.png`. WebKit images: CI artifact `world-art-screens` (I can't download it here; I checked WebKit by assertions only).

## 5. Comparison (independent, not a ranking)

| | Townscaper | Tiny Glade | Cities: Skylines II | Artist World v1 |
|---|---|---|---|---|
| Who makes the buildings | Algorithm from placed blocks | Procedural detail on player strokes | Asset catalogue | **Artists' own drawings only** |
| Look | Illustrated, low-poly, soft colour | Painterly 3D, warm dynamic light | Realistic | Flat watercolor wash, one sun |
| Device cost | Light | Desktop GPU | Heavy; launch performance problems | Very light SVG (523 elements, about 50 ms paint at 6× throttle) |
| What we learn | No goals or pressure; the tool is the toy | Delight comes from details reacting to you | Don't make depth depend on hardware | — |

**Where we are behind:** both cozy builders are 3D with real lighting, sound and things that react. Ours is a 2D plan view with no animation and no sound. In visual richness and delight they are well ahead. We win only on device cost and on ownership: every building is a human artwork.

## 6. Quality assessment (no 9/10 claim)

| Criterion | Score | Evidence |
|---|---|---|
| Unified language | 8 | Five rules held across map, design page and six boards; enforced partly by tests |
| District identity | 7 | Six readable motifs; the four future districts are vignettes only |
| Watercolor quality | 6 | Convincing for a plan map; flat next to real painted texture; no paper bleed |
| Game feel / delight | 4 | No motion, sound, time of day or reaction to touch yet |
| Mobile / low-end | 8 | Measured budget and timing; overview still small on a 320px screen |
| Accessibility | 7 | Text labels in ink on paper chips; colour never the only cue; no screen-reader listening test |

Overall about **6.5/10** as a world look for a pilot. Global top-three: no evidence, not claimed.

## 7. Limitations

- 2D top-down plan only. No camera continuity, walking or 3D (ChatGPT's WORLD-01.3).
- The published Garden Street pilot (`/shared-street/index.html`) is not restyled. It already has its own look; aligning it needs a separate pass and Arda's approval.
- No physical device, no artist or learner test.
- No dark/night theme. Lamps are drawn but there is no time of day.
- Display of published artwork is specified (footprint, shadow, credit) but not implemented. It belongs with WORLD-01.4 live integration.

## 8. Performance recommendations

1. Keep the map pure SVG: no `filter`, `image` or `foreignObject` (guarded by the test). Ask for review before any texture.
2. Keep level of detail with `display:none`, not opacity, so hidden marks cost nothing.
3. Budget: ≤900 elements per visible view. For more districts, paint and attach a district only when it enters the view; keep the overview as colour fields.
4. Published artworks: load a small thumbnail (≤512px WebP) at neighborhood zoom, the full image only at street/plot zoom, and at most 6–8 full images in memory.
5. Pan/pinch: move one `viewBox` or a CSS transform on one group. Never repaint the map while panning.
6. Measure on Arda's Xiaomi before adding motion (water shimmer, lamp flicker), and switch motion off under reduced motion.

## 9. For ChatGPT

- Registry suggestion: add an optional `style` key per district (default its `id`) so `world-art.mjs` doesn't need to guess. I did not change the registry.
- `plotLocation` uses fixed 125/154 spacing for every district. The Village, Heights and Free Design boards need irregular parcels, so the charter will need per-plot geometry later.
- The proposed Modern 12-floor cap stays ChatGPT's proposal, pending Arda's approval. The art direction doesn't depend on it.
