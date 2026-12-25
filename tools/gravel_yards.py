"""Packed gravel in the yards of the workshops and farms, traced from the aerial photograph.

The map only says "industrial" for whole plots, lawns and orchards included. Bare ground is pale and has no
green in it. Roofs and deep shade say nothing, so they take after what is around them.
Writes data/gravel_yards.json: polygons in game metres. Needs numpy, pillow, shapely and scikit-image.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import Polygon
from shapely.ops import unary_union
from skimage.measure import find_contours

root = Path(__file__).resolve().parent.parent / 'data'
town = json.load(open(root / 'town.json'))
photo = Image.open(root / 'materials/priekule_2016_2018.jpg')  # one pixel is a metre, from (-1500, -2500)
houses = [b['p'] for b in town['buildings']] + [b['p'] for b in json.load(open(root / 'annexes.json')) if 'p' in b]
soft = lambda a, r: np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float)
out = []
for kind, p in town['zones']:
    if kind != 'industrial': continue
    zone = Polygon(p).buffer(0)
    x0, z0, x1, z1 = [int(v) for v in zone.buffer(12).bounds]
    size = (x1 - x0, z1 - z0)
    rgb = np.asarray(photo.crop((x0 + 1500, z0 + 2500, x1 + 1500, z1 + 2500)).convert('RGB').filter(ImageFilter.GaussianBlur(.8)), float)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    light = rgb.mean(2)
    bare = ((light > 104) & (g - r < 5) | (light > 168)).astype(float)
    known = Image.new('L', size, 255)
    draw = ImageDraw.Draw(known)
    for h in houses: draw.polygon([(x - x0, z - z0) for x, z in h], fill=0)
    known = (np.asarray(known) / 255) * (light > 62)
    share = soft(bare * known, 2.3) / np.maximum(soft(known, 2.3), 6)
    parts = [Polygon([(x + x0 + .5, z + z0 + .5) for z, x in c]).buffer(0) for c in find_contours(np.pad(share, 1), .5) if len(c) > 12]
    area = Polygon()
    for q in sorted(parts, key=lambda q: -q.area): area = area.symmetric_difference(q)  # the rings of holes come after what they are in
    # Holes only where a real lawn is left. Narrow necks between two yards stay, slivers go.
    area = area.buffer(1.2).buffer(-2.2).buffer(1.0).intersection(zone.buffer(1))
    for q in getattr(area, 'geoms', [area]):
        if q.area < 70: continue
        q = Polygon(q.exterior, [h for h in q.interiors if Polygon(h).area > 90]).simplify(.8)
        out.append([[[round(x, 1), round(z, 1)] for x, z in ring.coords[:-1]] for ring in [q.exterior, *q.interiors]])
        print(kind, round(q.area), 'm2', len(q.exterior.coords), 'points', len(q.interiors), 'lawns')
(root / 'gravel_yards.json').write_text('[\n' + ',\n'.join(json.dumps(p, separators=(',', ':')) for p in out) + '\n]\n')
