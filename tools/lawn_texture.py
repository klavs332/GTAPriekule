"""Paints data/materials/lawn.jpg: 2.4 m of summer lawn seen from above, seamless.

Every blade is drawn on its own, the shaded ones at the bottom first. The
average colour is fixed (MEAN), because src/ground.js divides by it and takes
the hue of each lawn from the map and the aerial photograph.
"""
import math, pathlib, random
import numpy as np
from PIL import Image, ImageDraw
SIZE, OUT, METRES = 2048, 1024, 2.4
MEAN = (.36, .42, .20)
px = SIZE / METRES
rnd = random.Random(1887)
im = Image.new('RGB', (SIZE, SIZE), (44, 42, 25))
draw = ImageDraw.Draw(im)
def wrapped(points, paint):
    """Repeats whatever crosses the border on the opposite side."""
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    for dx in (0, SIZE if min(xs) < 6 else 0, -SIZE if max(xs) > SIZE - 6 else 0):
        for dy in (0, SIZE if min(ys) < 6 else 0, -SIZE if max(ys) > SIZE - 6 else 0):
            paint([(x + dx, y + dy) for x, y in points])
def tint(rgb, k): return tuple(max(0, min(255, round(c * k))) for c in rgb)
GREENS = [(86, 116, 38), (102, 130, 46), (74, 106, 40), (118, 138, 58), (92, 122, 34)]
STRAW = [(168, 152, 92), (146, 128, 78), (184, 170, 116)]
clover = [(rnd.random() * SIZE, rnd.random() * SIZE, rnd.uniform(70, 150)) for _ in range(9)]
BLADES = 105000
for i in range(BLADES):
    t = i / BLADES                                  # 0 at the soil, 1 at the top
    x, y, a = rnd.random() * SIZE, rnd.random() * SIZE, rnd.random() * math.tau
    length, bend = rnd.uniform(.028, .075) * px, rnd.gauss(0, .55)
    points = []
    for s in range(4):
        points.append((x, y))
        x += math.cos(a) * length / 3; y += math.sin(a) * length / 3; a += bend / 3
    dry = rnd.random() < .20 - .13 * t
    colour = tint(rnd.choice(STRAW if dry else GREENS), (.36 + .74 * t) * rnd.uniform(.80, 1.2))
    width = rnd.choice((2, 3, 3, 4)) if not dry else 2
    wrapped(points, lambda p: draw.line(p, fill=colour, width=width, joint='curve'))
    # White clover grows in patches, half sunk among the blades.
    if t > .55 and i % 27 == 0:
        cx, cy, spread = rnd.choice(clover)
        cx = (cx + rnd.gauss(0, spread)) % SIZE; cy = (cy + rnd.gauss(0, spread)) % SIZE
        r, turn = rnd.uniform(4.5, 7.5), rnd.random() * math.tau
        green = tint((78, 122, 52), rnd.uniform(.75, 1.15))
        for leaf in range(3):
            q = turn + leaf * math.tau / 3
            def oval(p, r=r, fill=green):
                (u, v), = p
                draw.ellipse((u - r, v - r, u + r, v + r), fill=fill)
            wrapped([(cx + math.cos(q) * r * 1.05, cy + math.sin(q) * r * 1.05)], oval)
im = im.resize((OUT, OUT), Image.LANCZOS)
a = np.asarray(im, float) / 255
# Even out broad light and dark areas, otherwise the repeat shows from a distance.
f = np.fft.fftfreq(OUT)[:, None] ** 2 + np.fft.fftfreq(OUT)[None] ** 2
low = np.stack([np.fft.ifft2(np.fft.fft2(a[..., k]) * np.exp(-f * (OUT * .07) ** 2 * 20)).real for k in range(3)], -1)
a = a - .8 * (low - a.mean((0, 1)))
for _ in range(4): a = np.clip(a * (np.array(MEAN) / a.mean((0, 1))), 0, 1)
target = pathlib.Path(__file__).parent.parent / 'data/materials/lawn.jpg'
Image.fromarray((a * 255 + .5).astype('uint8')).save(target, quality=86, optimize=True, progressive=True)
print(target.stat().st_size, a.mean((0, 1)).round(3), a.std((0, 1)).round(3))
