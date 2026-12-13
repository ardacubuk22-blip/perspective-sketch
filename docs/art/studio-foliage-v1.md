# Studio Foliage v1

A hand-painted texture brush, not ready-made vegetation or a 3D plant builder. In Studio, open **Brush settings → Foliage brush**. Tap to place a cluster or drag to lay down leaves. Set spread with Size, packing with Leaf density, and base hue through Studio's existing colour panel. On a supported stylus, pressure changes spread. Draw the plant's structure yourself and use a separate layer for the canopy.

The renderer distributes deterministic document-space shapes, with spacing, slight rotation and six tonal variations. A long gesture reduces density evenly rather than truncating; the number of repeated clusters is bounded. No extra network requests, permissions, imported artwork, or changes to Garden Street. Editable backups with Foliage require this candidate or a later compatible build. An older Studio does not understand the new stroke type; do not attempt to save this file over old artwork. PNG exports remain ordinary images.

## Reference comparisons (feature review, not measured parity)

- [Feather](https://support.feather.art/docs/brushes/materials): variable tonal patterns inspire a quick way to suggest form. Feather can draw on 3D surfaces; the new brush is intentionally on a 2D page.
- [Adobe Fresco](https://helpx.adobe.com/fresco/desktop/draw-paint-animate-and-share/pixel-brushes.html): a foliage brush and fine control over scattering are already available. Studio offers two quick controls instead of a full dynamics editor.
- [Procreate](https://help.procreate.com/procreate/handbook/5.4/brushes/brush-studio-settings): separate count, scatter, shape and grain are good advanced references. This first Studio brush has no custom tips, grain editor or comparable range of brushes.

## Acceptance

Test deterministic preview and replay, tap and drag, growth with Density, paint on a layer, undo and redo, a full editable backup and PNG. Use the same brush to draw a conifer and broadleaf tree with distinct silhouettes at a reduced map-like scale. Tests in browser emulation do not certify device performance or ease of drawing by hand; compare on a real Android phone and iPad before shipping. No production deployment from this change.
