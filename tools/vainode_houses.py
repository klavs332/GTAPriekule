"""Vaiņode buildings. Run after vainode.py, vainode_land.py terrain and vainode_photo.py.

© VZD (CC BY 4.0) building footprints and materials, © OpenStreetMap
contributors (ODbL) ways, names and shops, © LĢIA (CC BY 4.0) classified
laser returns and cycle 6 aerial imagery. See docs/avoti.md.
"""
import math
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree

import roof_fit
import cadastre as cad
import lidar
import laspy
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import shapely as s
from pyproj import Transformer

from vainode import AREA, WORK, extract
from vainode_land import E0, N0, X0, Z0, TILES, mosaic

OUTPUT = Path('data/vainode_houses.json')
STATION = 170648833


def osm(area=AREA, extract=extract, work=WORK, e0=E0, n0=N0):
    ways, addresses, tags = [], {}, {}
    for i, t, p in extract():
        if 'building' not in t or len(p) < 4 or p[0] != p[-1]:
            continue
        shape = s.Polygon(p)
        if not shape.is_valid or not area.contains(shape):
            continue
        street, number = t.get('addr:street'), t.get('addr:housenumber')
        label = f'{street} {number}' if street and number else ''
        if not label and t.get('addr:city') == 'Bunka':
            label = t.get('addr:housename', '')
        addresses[str(i)] = [t['building'], label]
        ways.append(dict(i=i, p=p[:-1]))
        tags[i] = t
    # Public places mapped as nodes, attached only to their own address.
    sites = {}
    project = Transformer.from_crs(4326, 3059, always_xy=True).transform
    for node in ElementTree.parse(work / 'map.osm').findall('node'):
        t = {q.get('k'): q.get('v') for q in node.findall('tag')}
        if t.get('name') and (t.get('shop') or t.get('amenity') in (
                'post_office', 'hospital', 'music_school', 'arts_centre', 'townhall', 'community_centre')):
            if 'addr:street' in t and 'addr:housenumber' in t:
                e, n = project(float(node.get('lon')), float(node.get('lat')))
                sites[t['addr:street'] + ' ' + t['addr:housenumber']] = (s.Point(e-e0, n0-n), t)
    return ways, addresses, tags, sites


def building(i, poly, info, tags, addr, sites):
    # Long axis and midpoint of the envelope, including stepped plans.
    rect = poly.minimum_rotated_rectangle
    corners = list(rect.exterior.coords)
    a, b = max(zip(corners, corners[1:]), key=lambda edge: math.dist(*edge))
    length = math.dist(a, b)
    angle = math.atan2(b[1] - a[1], b[0] - a[0])
    use = info.get('use')
    shed = use in ('1271', '1274', '1242', '1252') or (not use and poly.area < 53)
    if shed or use == '1251':
        addr = ''
    site = sites[addr][1] if addr in sites and poly.contains(sites[addr][0]) else {}
    kind = tags.get('building', 'yes')
    if kind == 'yes':
        kind = {'1110': 'house', '1121': 'house', '1122': 'apartments', '1263': 'school'}.get(use, 'yes')
    name = 'Vaiņodes stacija' if i == STATION else tags.get('name', site.get('name', ''))
    shop = tags.get('shop', site.get('shop', ''))
    role = ('barn' if shed else 'shop' if shop or use == '1230' else 'workshop' if use == '1251'
            else 'flats' if kind == 'apartments' else 'house' if kind == 'house' else 'public')
    return dict(i=i, p=list(poly.exterior.coords[:-1]), x=round(rect.centroid.x, 2),
                z=round(rect.centroid.y, 2), l=round(length, 2), w=round(rect.area / length, 2),
                a=round((angle + math.pi/2) % math.pi - math.pi/2, 5),
                n=info.get('floors') or cad.number(tags.get('building:levels')) or 1,
                shed=shed, kind=kind, name=name, address=addr, shop=shop,
                survey=dict(role=role), **({'cad': info} if info else {}))


def outlines(area=AREA, extract=extract, work=WORK, e0=E0, n0=N0):
    cad.ORIGIN = e0, n0
    cad.CACHE.mkdir(parents=True, exist_ok=True)
    cad.fetch_inputs(False)
    polys = cad.polygons(area.bounds)
    records = cad.cached_attributes(polys)
    ways, addresses, tags, sites = osm(area, extract, work, e0, n0)
    matched, overlaps = cad.join({'buildings': ways}, addresses, polys, records)
    plans = []
    for code, shape in sorted(polys.items()):
        g = max(s.get_parts(shape), key=lambda p: p.area)
        poly = s.Polygon([cad.local(*q) for q in g.exterior.coords])
        ids = matched.get(code, [])
        i = ids[0] if len(ids) == 1 else -int(code)
        row = records.get(code, {})
        label = (row.get('address') or [addresses.get(str(i), ['', ''])[1]])[0]
        info = {k: v for k, v in cad.compact(code, row).items() if v is not None}
        plans.append((i, poly, info, label))
    # A way without any overlapping cadastral building can supply a missing outline.
    seen = {i for ids in overlaps.values() for i in ids}
    for way in ways:
        i = way['i']
        if i not in seen:
            plans.append((i, s.Polygon(way['p']), {}, addresses[str(i)][1]))

    roads = cad.load(work / 'roads.json')
    obstacles = [s.LineString(r['p']).buffer(r['w']/2+.12) for r in roads if r['w'] >= 2]
    obstacles += [s.Polygon(p).buffer(.2) for k, p in cad.load(work / 'zones.json') if k == 'water']
    avoid = s.STRtree(obstacles)
    inner = area.buffer(-30)
    walls = s.STRtree([p for _, p, _, _ in plans])
    for i, poly, info, label in plans:
        if poly.area < 25 or not inner.contains(poly):
            continue
        # Keep the same vertices on either side of a party wall.
        shared = len(walls.query(poly.buffer(.2), predicate='intersects')) > 1
        p = poly.simplify(0 if shared else .18)
        # Some mapped driveways end inside a wall. Keep the main roof
        # only if the removed area amounts to no more than a tenth.
        for j in avoid.query(p, predicate='intersects'):
            p = p.difference(obstacles[j])
        p = max(s.get_parts(p), key=lambda g: g.area, default=None)
        if p is None or p.area < .9*poly.area or p.interiors:
            continue
        p = s.set_precision(p if shared else p.simplify(.04), .01)
        if p.geom_type != 'Polygon' or p.area < 25:
            continue
        yield building(i, p, info, tags.get(i, {}), label, sites)


def rooftops(tiles=TILES, work=WORK, e0=E0, n0=N0):
    points = []
    for tile in tiles:
        with laspy.open(work / 'las' / (tile['name'] + '.las')) as f:
            for pts in f.chunk_iterator(500000):
                roofs = pts[np.asarray(pts.classification) == lidar.BUILDING]
                points.append(np.column_stack((np.asarray(roofs.x)-e0, n0-np.asarray(roofs.y), roofs.z)))
    return np.concatenate(points)


def pixels(grid, region, x0, z0):
    a, b, c, d = region.bounds
    x, z = np.arange(math.floor(a), math.ceil(c)), np.arange(math.floor(b), math.ceil(d))
    u, v = np.nonzero(s.contains_xy(region, x[None, :]+.5, z[:, None]+.5))
    return grid[z[u]-z0, x[v]-x0]


def colour(image, poly, x0, z0):
    # As in aerial.py, omit vegetation, shadows and blown highlights.
    rgb = pixels(image, poly.buffer(-.85), x0, z0).astype(float)
    if len(rgb) < 8:
        return None
    r, g, b = rgb.T
    valid = rgb[(g-r < 11) & ((g-b < 14) | (r > g+4)) & (rgb.mean(1) > 53) & (rgb.mean(1) < 231)]
    if len(valid) < max(8, len(rgb)*.36):
        return None
    lo, hi = np.percentile(valid.mean(1), [39, 86])
    core = valid[(valid.mean(1) >= lo) & (valid.mean(1) <= hi)]
    return np.rint(np.median(core, axis=0)).astype(int).tolist()


def measure(buildings, points, terrain, image, x0, z0):
    print('Candidates', len(buildings))
    tree = cKDTree(points[:, :2])
    out = []
    for b in buildings:
        p = s.Polygon(b['p'])
        near = points[tree.query_ball_point([b['x'], b['z']], math.hypot(b['l'], b['w'])/2+.1)]
        roof = near[s.contains_xy(p.buffer(-.5), near[:, 0], near[:, 1])]
        ground = pixels(terrain, p.buffer(6).difference(p.buffer(1)), x0, z0)
        measure = lidar.building_result(p, roof, ground)
        if measure and measure['height'] > 2:
            b['measure'] = measure
            # roof_fit expects the original Priekule origin in its laser samples.
            fit = roof_fit.analyse(b, roof*[1, -1, 1]+[351300, 257600, 0], ground)
            if isinstance(fit, dict):
                b['fit'] = fit
        elif b['i'] > 0 and not b['shed']:
            eaves = b['n']*3+.6
            b['measure'] = dict(eaves=eaves, height=round(eaves+min(b['w']*.25, 3.8), 1),
                                roof='pitched', guess=True)
        else:
            continue
        rgb = colour(image, p, x0, z0)
        if rgb:
            b['roofColor'] = rgb
        out.append(b)
    print('Buildings', len(out), 'from OSM', sum(b['i'] > 0 for b in out),
          'guessed', sum('guess' in b['measure'] for b in out))
    print('With data', Counter(k for b in out for k in ('cad', 'fit', 'roofColor', 'address') if b.get(k)))
    assert len(set(b['i'] for b in out)) == len(out)
    return out


def make():
    image = np.asarray(Image.open(WORK / 'ortho/mosaic.png').convert('RGB'))
    out = measure(list(outlines()), rooftops(), mosaic('dtm'), image, X0, Z0)
    assert any(b['i'] == STATION for b in out)
    cad.save(OUTPUT, out)


if __name__ == '__main__':
    make()
