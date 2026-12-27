"""Gramzda at 1:1, LKS-92 TM. See docs/dati.md and docs/avoti.md."""
import json
import sys

import numpy as np
import shapely as s
from scipy import ndimage as nd
from scipy.spatial import cKDTree

from north import parts, rings, line, WIDTH, DIRT
from pathlib import Path
from PIL import Image
from vainode import extract, calibration
import vainode_land as land
import vainode_houses as houses
import vainode_photo as photo

WORK = Path('.work/gramzda')
E0, N0 = 351400, 253200
WEST, NORTH, SIZE = 350000, 252000, 4000
X0, Z0 = WEST-E0, N0-NORTH
AREA = s.box(-1400, 1950, 2500, 5200)
URL = 'https://api.openstreetmap.org/api/0.6/map?bbox=21.56,56.33,21.66,56.39'
TILES = [dict(name=f'{"3141-11" if n >= 250 else "3123-51"}-{n % 5 + 1}{e % 5 + 1}',
              e=e*1000, n=n*1000) for n in range(248, 252) for e in range(350, 354)]
SHEETS = ('3123-51_3', '3123-51_4', '3141-11_1', '3141-11_2')


def grid(folder):
    return land.mosaic(folder, TILES, WEST, NORTH, SIZE, WORK)


def features():
    return extract(WORK, URL, E0, N0)


# Name the otherwise unnamed OSM axes using VZD Ielas, ciems 100145597.
# A slice boundary is the common vertex with the next part of the same way.
STREETS = {
    873164196: ('Skolas', 0, None), 859595974: ('Skolas', 2, None),
    873164250: ('Meža', 0, None), 1051292905: ('Miera', 0, 5),
    1051292795: ('Nākotnes', 0, None), 1051292794: ('Nākotnes', 1, None),
    1051292790: ('Jasmīnu', 0, None), 1051292791: ('Jasmīnu', 0, 4),
    1590089889: ('Uzvaras', 0, 2), 859595973: ('Uzvaras', 0, None),
    902131396: ('Uzvaras', 0, None)
}

# Extra gravel on the missing banks. Keep the existing roads on the other
# sides, joining them at OSM vertices so the map can route either way.
BANKS = [
    ('Trekņu dzirnavu dīķis', [
        [266.86, 2186.23], [304, 2190], [345, 2199], [390, 2193], [469, 2179],
        [507, 2181], [533, 2194], [558, 2223], [570, 2250], [568, 2281],
        [548, 2310], [526, 2325], [467, 2343], [433, 2374], [407, 2387],
        [382, 2389], [347, 2378], [307.62, 2342.89]]),
    ('Meža dīķis', [
        [1094.47, 3666.09], [1086, 3699], [1084, 3745], [1078, 3782],
        [1083, 3808], [1099, 3828], [1127, 3841], [1149, 3866],
        [1166, 3878], [1192, 3881], [1219.65, 3875.11]]),
    ('Gramzdas karjers', [
        [1341.67, 3985.03], [1357, 4012], [1375, 4025], [1411, 4026],
        [1446, 4031], [1472, 4048], [1496, 4087], [1510, 4146], [1517, 4209],
        [1537, 4261], [1568, 4307], [1573, 4330], [1566, 4350], [1536.84, 4376.23]]),
    ('Mazais karjers', [
        [948.52, 3943.54], [918, 3978], [881, 4008], [853, 4033],
        [850, 4068], [871, 4122], [893, 4170], [918, 4221], [928, 4282.18]])
]


def streets(i, t, p):
    kind = t['highway']
    width = WIDTH.get(kind, 1.55)
    surface = t.get('surface')
    dirt = surface in DIRT or not surface and kind in ('track', 'service', 'unclassified')
    if i == 1154612798:
        width = 5.7
    if i == 873164251:
        p.insert(1, BANKS[-1][1][-1])
    road = dict(i=i, k=kind, w=width, ref=t.get('ref', ''), outside=True, dirt=dirt,
                circle=False, bridge=t.get('bridge') == 'yes', one=t.get('oneway') == 'yes')
    name = t.get('name', '')
    if i in STREETS:
        street, start, end = STREETS[i]
        if start:
            yield dict(road, name=name, p=p[:start+1])
        if end:
            yield dict(road, name=name, p=p[end:])
        p = p[start:end+1 if end else None]
        name = street + ' iela'
    yield dict(road, name=name, p=p)


def roads():
    from xml.etree import ElementTree
    ways = {i: (t, p) for i, t, p in features()}
    lanes, zones, streams = [], [], []

    def zone(k, shape):
        for q in rings(AREA.intersection(s.make_valid(shape)), 12):
            zones.append([k, q])

    for rel in ElementTree.parse(WORK/'map.osm').findall('relation'):
        tags = {t.get('k'): t.get('v') for t in rel.findall('tag')}
        if tags.get('type') != 'multipolygon':
            continue
        members = [(m.get('role'), int(m.get('ref'))) for m in rel.findall('member')]
        def pieces(role):
            lines = [s.LineString(ways[i][1]) for r, i in members if r == role and i in ways]
            return s.union_all(s.get_parts(s.polygonize(lines)))
        zone(tags.get('natural') or tags.get('landuse'), pieces('outer') - pieces('inner'))

    for i, (t, q) in ways.items():
        if t.get('highway'):
            for g in parts(AREA.intersection(s.LineString(q)), 'LineString'):
                if g.length > .5:
                    lanes.extend(streets(i, t, line(g)))
        elif t.get('waterway') in ('stream', 'river'):
            for g in parts(AREA.intersection(s.LineString(q)), 'LineString'):
                if g.length > 1:
                    streams.append([line(g), 1.8])
        elif len(q) > 3 and q[0] == q[-1]:
            k = 'parking' if t.get('amenity') == 'parking' else t.get('natural') or t.get('landuse') or t.get('leisure')
            if k in ('grass','grassland','forest','wood','park','pitch','residential','industrial','water','parking','farmland'):
                zone(k, s.Polygon(q))

    # Additional western quarry basin, visible in the cycle 6 aerial image.
    zone('water', s.Polygon([(884,4096),(935,4056),(973,4016),(1000,4037),(1035,4046),
                             (1042,4064),(1016,4093),(989,4110),(976,4131),(941,4191),
                             (926,4202),(903,4141)]))
    for j, (name, p) in enumerate(BANKS):
        for point in (p[0], p[-1]):
            assert any(point in r['p'] for r in lanes), point
        lanes.append(dict(i=-1141-j, k='track', w=6, p=p, name=name, ref='', outside=True,
                          dirt=True, circle=False, bridge=False, one=False))

    def save(path, data):
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    save(WORK/'roads.json', lanes)
    save(WORK/'zones.json', zones)
    save(Path('data/gramzda.json'), dict(roads=lanes, zones=zones, streams=streams, geo=calibration(AREA, E0, N0)))
    print(len(lanes), 'roads,', len(zones), 'zones,', len(streams), 'streams')


def terrain():
    """Grade the new gravel roads across quarry spoil and carry V1214 over the stream."""
    land.terrain(TILES, WORK, grid, 'gramzda')
    path = Path('data/gramzda_land.bin')
    heights = np.fromfile(path, '<u2').reshape((501, 501)).astype(float)
    original = heights.copy()
    rows, cols = np.indices(heights.shape)
    cells = np.stack((cols*8+X0, rows*8+Z0), axis=-1)
    lanes = json.loads((WORK/'roads.json').read_text())
    bridge = s.line_merge(s.MultiLineString([r['p'] for r in lanes
                          if r['i'] in (1315475511, 949002459, 1315475512)]))
    paths = [s.LineString(r['p']) for r in lanes if r['i'] in (-1142, -1143, -1144, 251816337)]
    for road in paths + [bridge]:
        points = s.get_coordinates(s.line_interpolate_point(road, np.arange(0, road.length, 1)))
        samples = ((points-(X0, Z0))/8).T[::-1]
        profile = nd.map_coordinates(original, samples, mode='nearest')
        if road is bridge:
            # Lidar returns under the bridge belong to the stream bed.
            profile = np.linspace(profile[0], profile[-1], len(profile))
        else:
            profile = nd.gaussian_filter1d(profile, 31, mode='nearest')
        distance, nearest = cKDTree(points).query(cells)
        weight = np.clip((24-distance)/14, 0, 1)
        heights += (profile[nearest]-heights)*weight*weight*(3-2*weight)
    # Round off the spoil ridge at the junction north of the quarry.
    distance = np.linalg.norm(cells-[1286.48, 3590.5], axis=2)
    heights += (nd.gaussian_filter(heights, 2)-heights)*np.clip((55-distance)/35, 0, 1)
    np.rint(heights).astype('<u2').tofile(path)


def buildings():
    plans = list(houses.outlines(AREA, features, WORK, E0, N0))
    image = np.asarray(Image.open(WORK/'ortho/mosaic.png').convert('RGB'))
    out = houses.measure(plans, houses.rooftops(TILES, WORK, E0, N0), grid('dtm'), image, X0, Z0)
    Path('data/gramzda_houses.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf8')


if __name__ == '__main__':
    steps = dict(roads=roads, terrain=terrain,
                 photo=lambda: photo.save(photo.mosaic(WORK/'ortho', SHEETS, WEST, NORTH, SIZE), 'gramzda'),
                 houses=buildings, trees=lambda: land.trees('gramzda', grid, X0, Z0, area=AREA))
    for name in sys.argv[1:] or steps:
        steps[name]()
