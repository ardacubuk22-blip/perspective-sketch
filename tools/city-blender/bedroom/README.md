# Light of The Bedroom
1. In surface-city-worlds.mjs add `window.__bed = lit;` after bedLight, serve the repo on :8765, run `python3 dump.py`, remove the line.
2. `python3 bake.py 64` (needs `pip install bpy`) writes play/surface/city3d/bed-light.bin.gz.
Re-bake whenever the room's shapes change, otherwise the room falls back to even light.
