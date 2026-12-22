from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import sys
out = sys.argv[1]
F = '/usr/share/fonts/truetype/dejavu/'
pdfmetrics.registerFont(TTFont('Sans', F + 'DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('SansB', F + 'DejaVuSans-Bold.ttf'))
pdfmetrics.registerFont(TTFont('Serif', F + 'DejaVuSerif.ttf'))
pdfmetrics.registerFont(TTFont('SerifB', F + 'DejaVuSerif-Bold.ttf'))

INK = (0.125, 0.243, 0.231)
ACC = (0.090, 0.349, 0.306)
RUST = (0.710, 0.278, 0.165)
SOFT = (0.882, 0.933, 0.894)
ROAD = (0.953, 0.918, 0.845)
GREY = (0.72, 0.74, 0.73)
W, H = A4
M = 52

c = canvas.Canvas(out, pagesize=A4)
c.setTitle('Perspective Sketch · Lesson 1.1 · The Horizon')
c.setAuthor('Perspective Sketch')

def ink(col=INK): c.setStrokeColorRGB(*col); c.setFillColorRGB(*col)

def text(x, y, s, font='Sans', size=10, col=INK):
    c.setFont(font, size); c.setFillColorRGB(*col); c.drawString(x, y, s)

def para(x, y, s, width, font='Sans', size=10.5, lead=None, col=INK):
    lead = lead or size * 1.45
    c.setFont(font, size); c.setFillColorRGB(*col)
    for line in simpleSplit(s, font, size, width):
        c.drawString(x, y, line); y -= lead
    return y

def header(section, page):
    c.setStrokeColorRGB(*(0.357, 0.553, 0.690)); c.setLineWidth(2.2); c.line(M, H - 66, M + 38, H - 66)
    text(M, H - 40, 'PERSPECTIVE SKETCH  /  MY FIRST STREET', 'SansB', 7.5, ACC)
    c.setFont('SansB', 7.5); c.setFillColorRGB(*RUST)
    c.drawRightString(W - M, H - 40, '1.1  /  ' + section)
    c.setStrokeColorRGB(*ACC); c.setLineWidth(0.6); c.line(M, H - 48, W - M, H - 48)

def footer(page, total=5):
    c.setStrokeColorRGB(*GREY); c.setLineWidth(0.4); c.line(M, 52, W - M, 52)
    text(M, 38, 'ONE-POINT  ·  LESSON 1.1  ·  THE HORIZON', 'SansB', 7, ACC)
    c.setFont('SansB', 7); c.setFillColorRGB(*INK)
    c.drawRightString(W - M, 38, f'{page} / {total}')

def dashed(p1, p2, col=ACC, w=0.9):
    ink(col); c.setLineWidth(w); c.setDash(3, 3); c.line(*p1, *p2); c.setDash()

def solid(p1, p2, col=INK, w=1.2):
    ink(col); c.setLineWidth(w); c.line(*p1, *p2)

def dot(p, r=3.2, col=RUST):
    ink(col); c.circle(p[0], p[1], r, stroke=0, fill=1)

def box(x, y, w, h, col=GREY):
    c.setStrokeColorRGB(*col); c.setLineWidth(0.7); c.rect(x, y, w, h, stroke=1, fill=0)

def scene(x, y, w, h, eye=0.5, full=True, t=1.0, label=True, road=True):
    """One-point scene: a flat road that fades into the distance, horizon at eye level, VP in the middle."""
    yh = y + h * eye
    vp = (x + w * 0.5, yh)
    bl = (x + w * 0.10, y + h * 0.04)
    br = (x + w * 0.90, y + h * 0.04)
    tr = 0.80 if full else t          # where the drawn road stops
    lerp = lambda a, b, k: (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
    if road:
        ink(ROAD); c.setStrokeColorRGB(*ROAD)
        p = c.beginPath(); p.moveTo(*bl); p.lineTo(*br); p.lineTo(*lerp(br, vp, tr)); p.lineTo(*lerp(bl, vp, tr)); p.close()
        c.drawPath(p, stroke=0, fill=1)
    if full:
        dashed((x, yh), (x + w, yh))
        for k in range(5):                       # centre lane dashes
            t0 = k / 5.0 * tr; t1 = t0 + 0.07 * tr
            solid(lerp((x + w * 0.5, bl[1]), vp, t0), lerp((x + w * 0.5, bl[1]), vp, t1), (0.80, 0.70, 0.55), 1.0 + 1.4 * t0)
    solid(bl, lerp(bl, vp, tr)); solid(br, lerp(br, vp, tr))
    if full:
        dashed(lerp(bl, vp, tr), vp, GREY, 0.8); dashed(lerp(br, vp, tr), vp, GREY, 0.8)
        dot(vp, 3.6)
        c.setFont('Sans', 7); c.setFillColorRGB(*ACC)
        if label: c.drawString(x + 6, yh + 4, 'horizon · eye level')
        c.setFont('SansB', 7); c.setFillColorRGB(*RUST)
        if label: c.drawString(vp[0] + 7, vp[1] - 10, 'VP')
    elif t < 1.0:
        dashed(lerp(bl, vp, t), vp, GREY, 0.8)
    return vp

# ---------- PAGE 1 · OBSERVE ----------
header('OBSERVE', 1)
y = H - 92
text(M, y, 'The Horizon', 'SerifB', 30, INK); y -= 26
y = para(M, y, 'Your eyes sit at one fixed height. Where the road edges meet is the horizon at that height. Find it on a flat road first.', W - 2 * M, size=10.5)
y -= 14
bx, by, bw, bh = M, 340, W - 2 * M, 300
box(bx, by, bw, bh, (0.85, 0.86, 0.85))
scene(bx + 6, by + 6, bw - 12, bh - 12, eye=0.5)
text(M, by - 16, 'FLAT ROAD  /  both edges meet on the horizon', 'SansB', 7.5, RUST)
y = 292
text(M, y, 'FIELD STUDY  /  TRY IT WITH A REAL OBJECT', 'SansB', 8, ACC); y -= 18
y = para(M, y, 'Hold a book flat below your eyes. Lift it slowly without tilting it. Stop when the cover looks like a thin line.', W - 2 * M)
y -= 18
text(M, y, 'MAKE A PREDICTION', 'SansB', 8, ACC); y -= 18
y = para(M, y, 'Where is the top of the book when you see it edge-on?', W - 2 * M); y -= 6
for letter, opt in [('A', 'Below eye level'), ('B', 'At eye level'), ('C', 'Above eye level')]:
    text(M + 6, y, letter, 'SansB', 10, RUST); text(M + 26, y, opt, 'Sans', 10.5); y -= 17
text(M, 118, 'Turn the page to check your answer  →', 'Sans', 8.5, GREY)
footer(1)
c.showPage()

# ---------- PAGE 2 · CONSTRUCT ----------
header('CONSTRUCT', 2)
y = H - 92
text(M, y, 'Find eye level', 'SerifB', 26, INK); y -= 22
c.setFillColorRGB(*SOFT); c.rect(M, y - 44, W - 2 * M, 52, stroke=0, fill=1)
text(M + 14, y - 14, 'ANSWER  /  B  At eye level', 'SansB', 8.5, ACC)
para(M + 14, y - 30, 'Your eyes are in the same plane as the cover. The horizon marks this height, even indoors.', W - 2 * M - 28, size=9.5)
y -= 74
gap = 12; cw = (W - 2 * M - 2 * gap) / 3; ch = 96
variants = [(0.20, 1.0, True), (0.35, 1.0, True), (0.50, 1.0, True),
            (0.65, 1.0, True), (0.80, 1.0, True), (0.50, 0.45, False)]
for i, (eye, t, full) in enumerate(variants):
    r, col = divmod(i, 3)
    x = M + col * (cw + gap); yy = y - (r + 1) * (ch + 22) + 22
    box(x, yy, cw, ch)
    scene(x + 3, yy + 3, cw - 6, ch - 6, eye=eye, full=full, t=t, label=False, road=True)
    text(x, yy - 13, '%02d' % (i + 1), 'SansB', 8, RUST)
y = y - 2 * (ch + 22) - 14
steps = [
  ('01', 'Start with two straight edges of a level road. Follow each one from the foreground into the distance.'),
  ('02', 'Extend the edges lightly until they meet. Mark this vanishing point (VP). Draw a horizontal line through it.'),
  ('03', 'Keep your view level and stand taller. Tilt your view up and the horizon moves down in the frame.'),
]
for num, body in steps:
    text(M, y, num, 'SansB', 10, RUST)
    y = para(M + 30, y, body, W - 2 * M - 30, size=10) - 10
y -= 6
text(M, y, 'IN YOUR SKETCHBOOK', 'SansB', 8, ACC); y -= 17
para(M, y, 'Sketch a room from memory. Draw a light horizon through a shelf that is level with your eyes.', W - 2 * M)
footer(2)
c.showPage()

# ---------- PAGE 3 · GUIDED ----------
header('GUIDED', 3)
y = H - 92
text(M, y, 'The Horizon', 'SerifB', 26, INK); y -= 24
y = para(M, y, 'Extend the two curb fragments until they meet. Mark their meeting point, then draw the horizon through it.', W - 2 * M)
y -= 14
bx, by, bw, bh = M, 400, W - 2 * M, 300
box(bx, by, bw, bh, (0.85, 0.86, 0.85))
# fragments only (the learner extends them)
x0, y0, w0, h0 = bx + 6, by + 6, bw - 12, bh - 12
yh = y0 + h0 * 0.5
vp = (x0 + w0 * 0.5, yh)
bl = (x0 + w0 * 0.10, y0 + h0 * 0.04); br = (x0 + w0 * 0.90, y0 + h0 * 0.04)
frag = lambda a: (a[0] + (vp[0] - a[0]) * 0.38, a[1] + (vp[1] - a[1]) * 0.38)
solid(bl, frag(bl), INK, 1.6); solid(br, frag(br), INK, 1.6)
dashed(frag(bl), vp, GREY, 0.8); dashed(frag(br), vp, GREY, 0.8)
text(M, by - 16, 'GUIDED  /  extend the two curbs until they meet', 'SansB', 7.5, RUST)
y = 336
text(M, y, 'TRY A VARIATION', 'SansB', 8, ACC); y -= 18
y = para(M, y, 'Sketch a second road with a higher horizon. Which view shows more ground?', W - 2 * M)
footer(3)
c.showPage()

# ---------- PAGE 4 · FREEHAND ----------
header('FREEHAND', 4)
y = H - 92
text(M, y, 'On your own', 'SerifB', 26, INK); y -= 24
y = para(M, y, 'Sketch a room from memory. Draw a light horizon through a shelf that is level with your eyes.', W - 2 * M)
y -= 14
box(M, 170, W - 2 * M, 480, (0.85, 0.86, 0.85))
text(M, 150, 'CHECK YOUR DRAWING', 'SansB', 8, ACC)
for i, s in enumerate(['My eye-level shelf lines up with the horizon.', 'My horizon stays horizontal.']):
    c.setStrokeColorRGB(*INK); c.setLineWidth(0.8); c.rect(M, 124 - i * 18, 9, 9, stroke=1, fill=0)
    text(M + 18, 125 - i * 18, s, 'Sans', 9.5)
text(M, 78, 'Name ____________________________________', 'Sans', 9.5)
text(W - M - 190, 78, 'Date ______________________', 'Sans', 9.5)
footer(4)
c.showPage()
# ---------- PAGE 5 · CONTENTS ----------
header('CONTENTS', 5)
y = H - 92
text(M, y, 'Inside Lesson 1.1', 'SerifB', 26, INK); y -= 26
y = para(M, y, 'One lesson, one idea: the horizon sits at your eye level. Four short pages take you from observation to your own drawing.', W - 2 * M)
y -= 22
rows = [('01', 'Observe', 'Look at a flat road and find the horizon.'),
        ('02', 'Construct', 'Find eye level and place the vanishing point.'),
        ('03', 'Guided', 'Extend the curbs yourself and try a variation.'),
        ('04', 'Freehand', 'Draw a room from memory and check your work.')]
for num, title, desc in rows:
    c.setStrokeColorRGB(*GREY); c.setLineWidth(0.4); c.line(M, y + 14, W - M, y + 14)
    text(M, y - 6, num, 'SansB', 11, RUST)
    text(M + 40, y - 6, title, 'SerifB', 15, INK)
    text(M + 210, y - 6, desc, 'Sans', 10)
    y -= 46
c.setStrokeColorRGB(*GREY); c.line(M, y + 14, W - M, y + 14)
y -= 30
text(M, y, 'WHAT YOU NEED', 'SansB', 8, ACC); y -= 18
for item in ['A pencil, an eraser, and a ruler or a straight book edge.', 'A sketchbook or any sheet of plain paper.', 'About twenty minutes, one room, and a window or a shelf.']:
    c.setFillColorRGB(*RUST); c.circle(M + 3, y + 3, 2, stroke=0, fill=1)
    para(M + 16, y, item, W - 2 * M - 16, size=10); y -= 18
footer(5)
c.showPage()

c.save()
print('ok', out)
