"""Bunka, Dienvidkurzemes novads. © OSM contributors ODbL 1.0, © VZD, © LĢIA CC BY 4.0."""
from pathlib import Path
import json
from xml.etree import ElementTree
import numpy as np
from PIL import Image
import shapely as s
from shapely.ops import substring

from north import parts, rings, line, WIDTH, DIRT
from vainode import calibration, extract
import vainode_houses as houses
import vainode_land as land
import vainode_photo as photo

WORK = Path('.work/bunka')
E0, N0 = 351000, 258500
WEST, NORTH, SIZE = 345000, 266000, 3000
X0, Z0 = WEST-E0, N0-NORTH
TILES = [dict(name=f"3132-{35 if n < 265 else 45}-{n%5+1}{e%5+1}",
              e=e*1000, n=n*1000) for n in range(263,266) for e in range(345,348)]
SHEETS = ('3132-35_3', '3132-35_4', '3132-45_1', '3132-45_2')


def grid(folder):
    return land.mosaic(folder, TILES, WEST, NORTH, SIZE, WORK)


AREA = s.box(X0, Z0, X0+SIZE, Z0+SIZE)
URL = 'https://api.openstreetmap.org/api/0.6/map?bbox=21.466,56.473,21.540,56.520'
HALL = 143349707
DRIVES = {1186554463, 1186554464, 1186554465}


def ways():
    return extract(WORK, URL, E0, N0)


def save(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf8')


def village():
    roads, zones, streams = [], [], []
    shapes = {}
    for i, t, p in ways():
        kind = t.get('highway')
        if kind:
            for g in parts(s.line_merge(AREA.intersection(s.LineString(p))), 'LineString'):
                if g.length < .5:
                    continue
                surface = t.get('surface')
                dirt = surface in DIRT or not surface and kind in ('track', 'service') and i not in DRIVES
                roads.append(dict(i=i, k=kind, p=line(g), w=WIDTH.get(kind, 1.55), name=t.get('name', ''),
                                  ref=t.get('ref', ''), outside=True, dirt=dirt, circle=False,
                                  bridge=t.get('bridge') == 'yes', one=t.get('oneway') == 'yes'))
        elif t.get('waterway') in ('stream', 'river'):
            for g in parts(AREA.intersection(s.LineString(p)), 'LineString'):
                if g.length > 1:
                    streams.append([line(g), 6 if t['waterway']=='river' else 1.5])
        elif len(p)>3 and p[0]==p[-1]:
            shapes[i] = s.make_valid(s.Polygon(p))
            k = 'parking' if t.get('amenity') == 'parking' else t.get('natural') or t.get('landuse') or t.get('leisure')
            if k in ('grass','grassland','forest','wood','park','pitch','residential','industrial','water','parking'):
                zones.extend([k, q] for q in rings(AREA.intersection(shapes[i]), 12))
    # Pave the mouths of the gravel drives, past both widened shoulders.
    highway = s.union_all([s.LineString(r['p']) for r in roads if r['ref']=='V1206' and not r['dirt']])
    for r in list(roads):
        if r['dirt'] and r['k'] in ('track','service'):
            path = s.LineString(r['p'])
            for end in (0,-1):
                if highway.distance(s.Point(r['p'][end]))>.01:
                    continue
                if end:
                    path = path.reverse()
                if path.length <= 8:
                    r['dirt'] = False
                    break
                roads.append(dict(r, p=line(substring(path,0,7)), dirt=False))
                path = substring(path,7,path.length)
                r['p'] = line(path)
    # Reservoir with an island. Exclude the river centreline where it is submerged.
    lake = ElementTree.parse(WORK/'map.osm').find("relation[@id='14352179']")
    def members(role):
        return s.union_all([shapes[int(m.get('ref'))] for m in lake.findall('member') if m.get('role')==role])
    outer = members('outer')
    island = members('inner')
    lake = outer.difference(island)
    # The 125 m² island is smaller than the general ring simplification limit.
    x = island.centroid.x
    for half in (s.box(X0, Z0, x, Z0+SIZE), s.box(x, Z0, X0+SIZE, Z0+SIZE)):
        zones.extend(['water', q] for q in rings(lake.intersection(half), 12))
    streams = [[line(g),w] for p,w in streams for g in parts(s.LineString(p).difference(outer),'LineString') if g.length>1]
    # The east parking apron and west service yard on LĢIA 3132-35_3.
    zones.extend([['parking',p] for p in [
        [[-4780,-5979],[-4774,-5979],[-4763,-5956],[-4769,-5936],[-4786,-5939]],
        [[-4838,-5945],[-4833,-5944],[-4834,-5928],[-4819,-5924],[-4820,-5913],[-4840,-5920]]]])
    save(WORK/'roads.json', roads)
    save(WORK/'zones.json', zones)
    save('data/bunka.json', dict(roads=roads,zones=zones,streams=streams,geo=calibration(AREA,E0,N0)))
    print(len(roads), 'roads,', len(zones), 'zones,', len(streams), 'streams')


def buildings():
    plans = list(houses.outlines(AREA, ways, WORK, E0, N0))
    image = np.asarray(Image.open(WORK/'ortho/mosaic.png').convert('RGB'))
    out = houses.measure(plans, houses.rooftops(TILES, WORK, E0, N0), grid('dtm'), image, X0, Z0)
    assert any(b['i']==HALL for b in out)
    save('data/bunka_houses.json', out)


if __name__ == '__main__':
    village()
    land.terrain(TILES, WORK, grid, 'bunka')
    photo.save(photo.mosaic(WORK/'ortho', SHEETS, WEST, NORTH, SIZE), 'bunka')
    buildings()
    land.trees('bunka', grid, X0, Z0)
