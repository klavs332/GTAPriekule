"""Vaiņodes ielas, ūdeņi un apkaimes. © OpenStreetMap contributors, ODbL 1.0.
Run from the root with pyproj, shapely, numpy and pillow. The village uses
LKS-92 metres, translated west and north to shorten the route to Priekule.
"""
from dataclasses import dataclass
import json
from pathlib import Path
import urllib.request
from xml.etree import ElementTree

from north import parts, rings, line, WIDTH, DIRT
from pyproj import Transformer
import shapely as s
import numpy as np

@dataclass(frozen=True)
class Survey:
    slug: str
    origin: tuple
    # North-west corner of a 4 km raster. The playable area can be smaller.
    corner: tuple
    area: s.Polygon
    url: str
    tiles: list
    sheets: tuple

    @property
    def work(self):
        return Path('.work') / self.slug

    def output(self, suffix='.json'):
        return Path('data') / (self.slug + suffix)


VAINODE = Survey('vainode', (362200, 255200), (3800, -1800), s.box(3800, -1800, 7800, 2200),
                 'https://api.openstreetmap.org/api/0.6/map?bbox=21.800,56.397,21.898,56.440',
                 [dict(name=f"3141-{1 if n < 255 else 2}4-{n % 5 + 1}{e % 5 + 1}",
                       e=e*1000, n=n*1000) for n in range(253, 257) for e in range(366, 370)],
                 ("3141-24_1", "3141-24_2", "3141-14_3", "3141-14_4"))


def extract(site=VAINODE):
    WORK = site.work
    E0, N0 = site.origin
    WORK.mkdir(exist_ok=True, parents=True)
    file = WORK / 'map.osm'
    if not file.exists():
        urllib.request.urlretrieve(site.url, file)
    osm = ElementTree.parse(file)
    project = Transformer.from_crs(4326, 3059, always_xy=True).transform
    nodes = {}
    for node in osm.findall('node'):
        e, n = project(float(node.get('lon')), float(node.get('lat')))
        nodes[node.get('id')] = (e - E0, N0 - n)
    for way in osm.findall('way'):
        tags = {t.get('k'): t.get('v') for t in way.findall('tag')}
        p = [nodes[n.get('ref')] for n in way.findall('nd')]
        yield int(way.get('id')), tags, p


def calibration(site=VAINODE):
    # Same six-term approximation as tools/addresses.py, over this sheet.
    E0, N0 = site.origin
    a, b, c, d = np.array(site.area.bounds)/1000
    X, Z = np.meshgrid(np.linspace(a, c, 29), np.linspace(b, d, 29))
    x, z = X.ravel(), Z.ravel()
    project = Transformer.from_crs(3059, 4326, always_xy=True).transform
    lon, lat = project(E0 + 1000*x, N0 - 1000*z)
    m = np.stack([np.ones_like(x), x, z, x*x, x*z, z*z], axis=1)
    target = np.stack([lat, lon], axis=1)
    p = np.linalg.lstsq(m, target, rcond=None)[0]
    assert np.linalg.norm((m@p - target)*[111300, 61700], axis=1).max() < .01
    return p.tolist()


def make():
    AREA, WORK = VAINODE.area, VAINODE.work
    roads, zones, streams = [], [], []
    for i, t, p in extract():
        kind = t.get('highway')
        if kind:
            for g in parts(s.line_merge(AREA.intersection(s.LineString(p))), 'LineString'):
                if g.length < .5:
                    continue
                surface = t.get('surface')
                dirt = surface in DIRT or not surface and kind in ('track', 'service')
                w = 6.6 if kind == 'tertiary' else WIDTH.get(kind, 1.55)
                # The narrow school drives pass 1.57 and 1.87 m from the surveyed walls.
                if i in (997730874, 1001438130):
                    kind, w = 'service', 2.8 if i == 997730874 else 3.3
                roads.append(dict(i=i, k=kind, p=line(g), w=w, name=t.get('name', ''), ref=t.get('ref', ''),
                                  outside=True, dirt=dirt, circle=False, bridge=t.get('bridge') == 'yes', one=False))
        elif t.get('waterway') == 'stream' or t.get('railway') in ('abandoned', 'disused'):
            for g in parts(AREA.intersection(s.LineString(p)), 'LineString'):
                if g.length > 1:
                    streams.append([line(g), 1.5 if t.get('waterway') else 0])
        elif len(p) > 3 and p[0] == p[-1]:
            k = 'parking' if t.get('amenity') == 'parking' else t.get('natural') or t.get('landuse') or t.get('leisure')
            if k in ('grass', 'grassland', 'forest', 'wood', 'park', 'pitch', 'residential', 'industrial', 'water', 'parking'):
                for q in rings(AREA.intersection(s.make_valid(s.Polygon(p))), 12):
                    zones.append([k, q])
    def save(name, value):
        Path(name).write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    save(WORK / 'roads.json', roads)
    save(WORK / 'zones.json', zones)
    save('data/vainode.json', dict(roads=roads, zones=zones, streams=streams, geo=calibration()))
    print(len(roads), 'roads,', len(zones), 'zones,', len(streams), 'streams and railways')


if __name__ == '__main__':
    make()
