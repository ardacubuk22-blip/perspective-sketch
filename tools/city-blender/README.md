# The town around Artist Avenue: how it is made
Needs Python 3.11 with `pip install bpy`; scripts expect to live in /home/claude/bl/city beside ../tex.py and ../model.npz (see tools/gallery-blender).
Order: facade.py (raised fronts), leaf.py, pics.py (pictures), model.py (layout and houses), then `bake.py day|night bake 40|72 ground|build`, then export.py
(writes play/surface/city3d). Real textures and sky: Poly Haven (CC0). Plots, avenue and gallery ground are kept free in model.py.
