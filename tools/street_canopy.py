"""Crown profiles near Baznīcas and Aizputes streets, in Priekule game metres.

Run python -B tools/street_canopy.py after low_plants.py and survey.mjs.
Source: LĢIA CC BY 4.0 laser classes 3–5 above the class-2 terrain model.
Grid cells are 0.5 m, stored as decimetres and saturated at 25.5 m.

The map gives diameter and estimated foliage base per survey tree. Width is
the equivalent diameter of an assigned crown footprint. Airborne maximum
returns do not directly measure the bottom of foliage or identify species.
Use lower returns at the perimeter to estimate visible branch clearance.
An explicit [0,0] marks survey peaks without enough area for a tree.
Omitted keys are outside the corridor. Skip zero entries before constructing
both the tree geometry and the matching collision obstacles.
"""
import os
for variable in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[variable] = '1'
import json
import math
from pathlib import Path
import sys
sys.path.insert(0, '.work/python')
import cv2
import numpy as np
import shapely

cv2.setNumThreads(1)
WORK = Path('.work/street-canopy')
DEST = Path('data/street_canopy.json')
RANGE = 75
EDGE = 48
CELL = .5
KERNEL = np.ones((3, 3), 'uint8')


def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def corridor():
    roads = read('data/town.json')['roads']
    # 873164207 runs north from the Galvenā junction. Keep both carriageways
    # at the southern end of Aizputes where they join the roundabout.
    lines = [shapely.MultiLineString([r['p'] for r in roads
             if r['name'] == name and r['i'] != 873164207])
             for name in ('Aizputes iela', 'Baznīcas iela')]
    trees = np.asarray(read('data/survey.json')['trees'])
    roads = shapely.union_all(lines)
    window = roads.buffer(RANGE+EDGE)
    trees = trees[shapely.contains_xy(window, trees[:, 0], trees[:, 1])]
    points = shapely.points(trees[:, :2])
    distances = np.column_stack([shapely.distance(r, points) for r in lines])
    return trees, distances, np.array(window.bounds).round().astype(int)


def mosaic(bounds):
    """Crop the cached tiles into one continuous array across the seams."""
    origin = bounds[:2]
    width, length = (bounds[2:]-origin)*2
    heights = np.zeros((length, width), dtype='uint8')
    covered = np.zeros(heights.shape, bool)
    for t in read('.work/claude_lidar/tiles.json'):
        x, z = (np.array([t['e']-351300, 257600-t['n']-1000])-origin)*2
        l, u, r, b = max(x, 0), max(z, 0), min(x+2000, width), min(z+2000, length)
        if l >= r or u >= b:
            continue
        tile = np.load(Path('.work/lowplants')/(t['name']+'.npy'), mmap_mode='r')
        heights[u:b, l:r] = tile[u-z:b-z, l-x:r-x]
        covered[u:b, l:r] = True
    if not covered.all():
        raise ValueError('Missing canopy tiles in the corridor')
    return heights


def window(tree, shape):
    x, z, h = tree
    radius = min(12., 1.65+.54*h)
    r = math.ceil(radius*2)+2
    x0, z0 = max(0, int(x*2)-r), max(0, int(z*2)-r)
    x1, z1 = min(shape[1], int(x*2)+r), min(shape[0], int(z*2)+r)
    u = (np.arange(x0, x1)+.5)*CELL-x
    v = (np.arange(z0, z1)+.5)*CELL-z
    d2 = u[None, :]**2 + v[:, None]**2
    return np.s_[z0:z1, x0:x1], d2, radius


def partition(trees, grid):
    """Share dense canopy between neighbouring treetops, including off-route
    competitors. A small tree cannot own the taller crown behind it."""
    best = np.full(grid.shape, np.inf, 'float32')
    owner = np.full(grid.shape, -1, 'int32')
    for idx, tree in enumerate(trees):
        tile, d2, radius = window(tree, grid.shape)
        h = min(25.5, tree[2])
        excess = np.maximum(0., grid[tile]*.1-h-.25)
        cost = d2/(1.65+.16*h)**2 + (excess/max(1., .16*h))**2
        mask = (d2 <= radius**2) & (cost < best[tile])
        best[tile][mask] = cost[mask]
        owner[tile][mask] = idx
    return owner


def profile(idx, tree, grid, owner):
    tile, d2, radius = window(tree, grid.shape)
    local = grid[tile]*.1
    own = owner[tile] == idx
    h = min(25.5, tree[2])
    # The tree centres were derived from a coarser one-metre grid.
    if np.max(local[d2 <= .75**2]) < h-.55:
        return 'unmatched top'
    high = (local >= max(2., h*.38)) & (local <= h+max(1.1, h*.1))
    count = cv2.filter2D(high.astype('uint8'), cv2.CV_16U, KERNEL)
    # Bridge sub-metre holes but stop at clearings and ownership boundaries.
    support = cv2.morphologyEx((high & (count >= 2)).astype('uint8'),
                               cv2.MORPH_CLOSE, KERNEL)
    area = own & ((support > 0) | (count >= 5))
    _, labels = cv2.connectedComponents(area.astype('uint8'), connectivity=8)
    peaks = np.where(area & (d2 < 1.), local, -1)
    seed = labels.ravel()[peaks.argmax()]
    if peaks.max() < .72*h or not seed:
        return 'unsupported peak'
    crown = labels == seed
    points = crown & high
    if points.sum() < max(7, .74*h):
        return 'too sparse'
    # Suppress utility wires and other very narrow strings of high returns.
    z, x = np.where(points)
    variance = np.linalg.eigvalsh(np.cov(np.stack((x, z))*CELL))
    if variance[0] < .061 or variance[0] < .037*variance[1]:
        return 'linear'
    inner = cv2.erode(crown.astype('uint8'), KERNEL).astype(bool)
    fringe = crown & ~inner
    shared = cv2.dilate((~own & high).astype('uint8'), KERNEL).astype(bool)
    crowding = np.mean(shared[fringe])
    # Equal-area disk diameter. Allow partial overlap only for adjoining
    # crowns whose individual silhouettes disappeared in a continuous stand.
    diameter = math.sqrt(crown.sum()/math.pi)*(1+.16*crowding)
    diameter = min(diameter, 2*radius, 1.2*h)
    # A canopy height model samples upper surfaces. The low tail of edge
    # returns is a proxy for drooping branches. Discount understory and
    # scale down the bias from recording only the highest hit in each cell.
    edge = cv2.dilate(crown.astype('uint8'), KERNEL).astype(bool) & ~inner
    low = local[edge & own & (local >= max(.75, h*.105)) & (local <= h)]
    if len(low) < 6:
        low = local[points]
    q = float(np.quantile(low, .16))
    base = float(np.clip(.64*q, .105*h, .43*h))
    return dict(width=round(diameter, 2), base=round(base, 2),
                points=int(points.sum()), perimeterHits=len(low),
                lowerEdge=round(q, 2), shared=round(float(crowding), 2))


def key(x, z):
    # Preserve decimal halves and remove '.0' as in JS String(number).
    return ','.join(str(int(v)) if v.is_integer() else str(float(v)) for v in (x, z))


def main():
    trees, dist, bounds = corridor()
    grid = mosaic(bounds)
    local = trees.copy()
    local[:, :2] -= bounds[:2]
    owner = partition(local, grid)
    output, audit, rejected = {}, {}, {}
    for i in np.flatnonzero(dist.min(axis=1) <= RANGE):
        identifier = key(*trees[i, :2])
        m = profile(i, local[i], grid, owner)
        if isinstance(m, str):
            rejected[identifier] = m
            output[identifier] = [0, 0]
            continue
        output[identifier] = [m['width'], m['base']]
        audit[identifier] = dict(m, height=float(trees[i, 2]),
                                 distances=np.round(dist[i], 2).tolist())
    if not audit:
        raise ValueError('No supported tree crowns')
    WORK.mkdir(exist_ok=True, parents=True)
    (WORK/'evidence.json').write_text(json.dumps(audit, indent=1), encoding='utf-8')
    (WORK/'omitted.json').write_text(json.dumps(rejected, indent=1), encoding='utf-8')
    tmp = WORK/'canopy.tmp'
    tmp.write_text(json.dumps(output, separators=(',', ':'), allow_nan=False), encoding='utf-8')
    tmp.replace(DEST)
    print(len(audit), 'supported crowns.', len(rejected), 'unresolved.')


if __name__ == '__main__':
    main()
