"""Purmsāti roads and water. Run from the repository root before houses and trees.
© OpenStreetMap contributors (ODbL 1.0), © LĢIA cycle 6 aerial imagery (CC BY 4.0).
"""
import json
from pathlib import Path
from xml.etree import ElementTree

import numpy as np
from pyproj import Transformer
import shapely as s

from north import parts, rings, line, WIDTH, DIRT, fetch

WORK = Path('.work/purmsati')
URL = 'https://api.openstreetmap.org/api/0.6/map?bbox=21.495,56.388,21.555,56.430'
E0, N0 = 350500, 256900
AREA = s.box(-4500, 1900, -2500, 3900)


def extract():
    osm = ElementTree.parse(fetch(URL, WORK / 'map.osm'))
    project = Transformer.from_crs(4326, 3059, always_xy=True).transform
    nodes = {}
    for node in osm.findall('node'):
        e, n = project(float(node.get('lon')), float(node.get('lat')))
        nodes[node.get('id')] = (e - E0, N0 - n)
    for way in osm.findall('way'):
        tags = {t.get('k'): t.get('v') for t in way.findall('tag')}
        yield int(way.get('id')), tags, [nodes[q.get('ref')] for q in way.findall('nd')]


def calibration():
    # src/compare.js evaluates this polynomial in kilometres.
    west, north, east, south = np.array(AREA.bounds) / 1000
    X, Z = np.meshgrid(np.linspace(west, east, 21), np.linspace(north, south, 21))
    x, z = X.ravel(), Z.ravel()
    project = Transformer.from_crs(3059, 4326, always_xy=True).transform
    lon, lat = project(E0 + 1000*x, N0 - 1000*z)
    m = np.stack([np.ones_like(x), x, z, x*x, x*z, z*z], axis=1)
    target = np.stack([lat, lon], axis=1)
    p = np.linalg.lstsq(m, target, rcond=None)[0]
    assert np.linalg.norm((m@p - target)*[111300, 61700], axis=1).max() < .01
    return p.tolist()


def school(roads, zones):
    # The courtyard and both entrances are missing in OSM. Traced from
    # 3132-15_3 (25 cm pixels), adjusted for the VZD walls and steps.
    west, north, fork = [-3243.35, 2958], [-3203.78, 2798.27], [-3208, 2948]
    main = next(r['p'] for r in roads if r['i'] == 873164187)
    main.insert(main.index([-3239, 2976.88]), west)
    drive = [west, [-3216, 2950], fork, [-3204, 2950], [-3199, 2961],
             [-3192, 2970], [-3181, 2997], [-3174, 3009]]
    service = [north, [-3194, 2814], [-3179, 2828], [-3175, 2836], [-3170, 2861],
               [-3171, 2875], [-3179, 2886], [-3191, 2897], [-3216, 2915],
               [-3216, 2921], fork]
    for i, p, w, dirt in [(-12111, drive, 6, False), (-12112, service, 4, True)]:
        roads.append(dict(i=i, k='service', p=p, w=w, name='', ref='', outside=True,
                          dirt=dirt, circle=False, bridge=False, one=False))
    for p in [
        [[-3223, 2918], [-3211, 2912], [-3190, 2966], [-3203, 2971],
         [-3209, 2955], [-3211, 2954], [-3215, 2946]],
        # Extend the paved apron to the foot of the entrance steps.
        [[-3188.4, 2997.4], [-3178, 2993], [-3165, 3016], [-3181, 3021],
         [-3185, 3009], [-3186.5, 3002.5]],
        [[-3189, 2895], [-3170, 2874], [-3155, 2894], [-3175, 2902]]
    ]:
        zones.append(['parking', p])


def make():
    roads, zones, streams = [], [], []
    for i, t, p in extract():
        kind = t.get('highway')
        if kind:
            for g in parts(s.line_merge(AREA.intersection(s.LineString(p))), 'LineString'):
                if g.length < .5:
                    continue
                surface = t.get('surface')
                dirt = surface in DIRT or not surface and kind in ('track', 'service', 'unclassified')
                roads.append(dict(i=i, k=kind, p=line(g), w=WIDTH.get(kind, 1.55), name=t.get('name', ''),
                                  ref=t.get('ref', ''), outside=True, dirt=dirt, circle=False,
                                  bridge=t.get('bridge') == 'yes', one=t.get('oneway') == 'yes'))
        elif t.get('waterway') == 'stream' or t.get('railway') in ('abandoned', 'disused'):
            for g in parts(AREA.intersection(s.LineString(p)), 'LineString'):
                if g.length > 1:
                    streams.append([line(g), 1.5 if t.get('waterway') else 0])
        elif len(p) > 3 and p[0] == p[-1]:
            k = 'parking' if t.get('amenity') == 'parking' else t.get('natural') or t.get('landuse') or t.get('leisure')
            if k in ('grass', 'grassland', 'forest', 'wood', 'park', 'pitch', 'residential', 'industrial', 'water', 'parking'):
                for q in rings(AREA.intersection(s.make_valid(s.Polygon(p))), 12):
                    zones.append([k, q])
    # Dārza iela has no OSM surface tag. Sheet 3132-15_3 shows a narrow
    # gravel road curving around the field rather than a square corner.
    darza = next(r for r in roads if r['i'] == 1215054492)
    darza['dirt'] = True
    i = darza['p'].index([-3522.89, 3002.2])
    darza['p'][i:i+2] = [[-3517, 3001], [-3520.5, 3002.4], [-3522.5, 3005], [-3522.4, 3009]]
    # The OSM turn by the silos is only 1.95 m from the wall. Round it
    # within the open yard so a turning car clears VZD 64980040201009.
    bend = next(r['p'] for r in roads if r['i'] == 1215054485)
    i = bend.index([-3269.63, 3223.11])
    bend[i:i+1] = [[-3263, 3222], [-3266, 3225], [-3266, 3229]]
    school(roads, zones)

    def save(path, value):
        path.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    save(WORK / 'roads.json', roads)
    save(WORK / 'zones.json', zones)
    save(Path('data/purmsati.json'), dict(roads=roads, zones=zones, streams=streams, geo=calibration()))
    print(len(roads), 'roads,', len(zones), 'zones,', len(streams), 'streams and railways')


if __name__ == '__main__':
    make()
