"""Turns the strokes the owner drew on the grip map (data/paving_marks.json) into paved areas.

Run it through `node tools/paving.mjs`, which passes the roads and houses of the game on stdin.
Each stroke fills the strip up to the asphalt or footpath next to it. The result is
data/paving.json: `areas` lie under the asphalt roads, `over` are the parts that cover a gravel road.
"""
import json, sys
from pathlib import Path
from shapely.geometry import LineString, Polygon, MultiPolygon
from shapely.ops import unary_union

data = Path(__file__).resolve().parent.parent / 'data'
game = json.load(sys.stdin)
pairs = lambda p: list(zip(p[::2], p[1::2]))
marks = unary_union([LineString(pairs(m['p'])).buffer(m['w'] / 2) for m in json.load(open(data / 'paving_marks.json'))])
near = marks.buffer(12)

def close_by(shapes):
    return unary_union([s.buffer(0) for s in shapes if s.intersects(near)])

lines = lambda test: close_by(LineString(r['p']).buffer(r['w'] / 2) for r in game['roads'] if test(r))
asphalt = lines(lambda r: r['w'] >= 2 and not r['dirt']).union(close_by(Polygon(p) for p in game['firm']))
gravel = lines(lambda r: r['w'] >= 2 and r['dirt'])
paths = lines(lambda r: r['w'] < 2)
solid = close_by(Polygon(p) for p in game['houses']).buffer(.3).union(close_by(Polygon(p) for p in game['water']).buffer(.5))

GAP = 1.8  # half of the widest slit of grass that a stroke still closes
filled = unary_union([marks, asphalt, paths]).buffer(GAP).buffer(-GAP)
area = filled.intersection(marks.buffer(2))
parts = lambda g: list(g.geoms) if hasattr(g, 'geoms') else [g]
area = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 40]) for p in parts(area)])
area = area.difference(asphalt.buffer(-.3)).difference(solid)
area = area.buffer(-.35).buffer(.7).buffer(-.35)

def rings(g):
    out = []
    for p in parts(g.simplify(.08)):
        if isinstance(p, Polygon) and p.area > 1.5:
            out.append([[[round(x, 2), round(z, 2)] for x, z in ring.coords[:-1]] for ring in (p.exterior, *p.interiors)])
    return out

result = {'areas': rings(area), 'over': rings(area.intersection(gravel))}
rows = lambda list_: '[\n' + ',\n'.join(json.dumps(a, separators=(',', ':')) for a in list_) + '\n]'
(data / 'paving.json').write_text('{"areas":' + rows(result['areas']) + ',\n"over":' + rows(result['over']) + '}\n')
print(len(result['areas']), 'laukumi,', round(area.area), 'm2')
