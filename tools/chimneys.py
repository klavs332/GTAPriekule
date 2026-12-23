"""Identify compact projections above roofs in LĢIA airborne laser samples.

Run with python -B tools/chimneys.py from the project root after lidar.py,
roof_fit.py and annexes.py. Uses their cached building-class LAS returns
and does not download data. Source: LĢIA open data, CC BY 4.0.

Each detection has multiple distinct returns forming an isolated, roughly
horizontal top, surrounded by a locally supported roof surface. These are
chimney-like structures, potentially including vents. LAS cannot identify
their function or masonry. A missing detection is not evidence of absence.
Output: {buildingId: [[east, south, height_above_local_roof], ...]} in game
metres. No synthetic entries. Diagnostics are kept outside the game bundle.
"""
import json
import math
from pathlib import Path
from collections import Counter

import roof_fit as rf
import numpy as np
from shapely.geometry import Polygon, Point

WORK = Path('.work/chimneys')
OUTPUT = Path('data/chimneys.json')


def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def source():
    buildings = read('data/town.json')['buildings'] + read('data/annexes.json')
    fits = read('data/roof_fit.json')
    data = rf.samples()
    for path in sorted(Path('.work/annexes').glob('*-*.json')):
        for key, record in read(path).items():
            roof, ground = data.setdefault(key, ([], []))
            roof.extend(record['roof'])
            ground.extend(record['ground'])
    for b in buildings:
        key = str(b['i'])
        raw, ground = data.get(key, ([], []))
        p = np.array(raw, dtype=float).reshape(-1, 3)
        p[:, 0] -= 351300
        p[:, 1] = 257600-p[:, 1]
        if ground:
            p[:, 2] -= np.median(ground)
        else:
            p = p[:0]
        yield b, fits.get(key) or b.get('fit'), p


def model_height(b, fit, xy):
    """Unmodified scan model, before any rendering adjustments."""
    angle = fit['angle']
    centre = [b['x'], b['z']]
    u, v = rf.frame(xy-centre, angle)
    if fit['shape'] == 'flat':
        return np.full(len(v), fit['ridge'])
    if fit['shape'] == 'shed':
        _, z = rf.frame(np.asarray(b['p'])-centre, angle)
        return fit['eaves'] + fit['pitch']*(v-z.min())
    height = fit['ridge']-fit['pitch']*np.abs(v-fit['offset'])
    if fit['shape'] == 'hip':
        end = fit['halfRidge'] - np.abs(u-fit['endOffset'])
        height = np.minimum(height, fit['ridge']+fit['pitch']*fit['hipRatio']*end)
    return height


def peaks(p):
    """Search 0.5 m bins, suppressing points lower than adjacent bins."""
    bins = np.floor((p[:, :2]-p[:, :2].min(axis=0))*2).astype(int)+2
    grid = np.full(bins.max(axis=0)+3, -np.inf)
    x, z = bins.T
    np.maximum.at(grid, (x, z), p[:, 2])
    high = np.maximum.reduce([grid[x+i, z+j] for i in range(-2, 3) for j in range(-2, 3)])
    return np.flatnonzero(p[:, 2] == high)


def local_roof(b, fit, pts, centre, ring):
    """Use only the surrounding annulus for the baseline, never the cap."""
    xy = pts[:, :2]-centre
    h = pts[ring, 2]
    candidates = []

    def consider(name, heights, penalty):
        err = h-heights[ring]
        inliers = np.abs(err) < .22
        if inliers.mean() < .8 or np.median(np.abs(err)) > .115:
            return
        # Reject a roof edge, a step between two roofs, or a dormer if
        # well-supported returns do not surround the projected stack.
        directions = np.sort(np.arctan2(*xy[ring][inliers].T))
        if np.diff(np.r_[directions, directions[0]+2*math.pi]).max() > 2.45:
            return
        score = np.minimum(.42, np.abs(err)).mean()+penalty
        candidates.append((score, name, heights))

    if fit:
        modeled = model_height(b, fit, pts[:, :2])
        delta = np.median(h-modeled[ring])
        if abs(delta) < .2:
            consider('survey '+fit['shape'], modeled+delta, 0)
    # Local single plane. Fit both pitches where the ring spans a ridge.
    j = np.column_stack([np.ones(len(pts)), xy])
    coef = np.array([np.median(h), 0., 0.])
    for scale in (.7, .35, .22, .15, .12):
        coef += rf.solve(j[ring].T, h-j[ring]@coef, scale)
    if np.linalg.norm(coef[1:]) < 1.4:
        consider('local plane', j@coef, .009)
    if not candidates or min(t[0] for t in candidates) > .095:
        samples = np.column_stack([xy[ring], h])
        for a in (b['a'], b['a']+math.pi/2):
            c, s = math.cos(a), math.sin(a)
            wall = np.array([[-3, -3], [-3, 3], [3, 3], [3, -3]])@[[c, s], [-s, c]]
            gable = rf.pitched(samples, wall, a)
            if gable is None:
                continue
            _, v = rf.frame(samples, gable[3])
            if min(np.sum(v > gable[2]), np.sum(v < gable[2])) < 6:
                continue
            consider('local gable', rf.evaluate(xy, gable), .02)
    if candidates:
        return min(candidates, key=lambda row: row[0])


def detect(b, fit, p):
    if len(p) < 40:
        return []
    footprint = Polygon(b['p']).buffer(-1.04)
    if footprint.is_empty:
        return []
    found = []
    for index in peaks(p):
        x, z, top = p[index]
        if top < 2.3 or not footprint.contains(Point(x, z)):
            continue
        # Require a second distinct observation of the same top first.
        near = (np.abs(p[:, 0]-x) < 3.2) & (np.abs(p[:, 1]-z) < 3.2)
        pts = p[near]
        d = np.hypot(pts[:, 0]-x, pts[:, 1]-z)
        cap = (d < .86) & (np.abs(pts[:, 2]-top) < .235)
        if not np.any(cap & (d > .11)):
            continue
        centre = pts[cap, :2].mean(axis=0)
        d = np.linalg.norm(pts[:, :2]-centre, axis=1)
        ring = (d > .78) & (d < 2.42)
        if ring.sum() < 23 or top < np.percentile(pts[ring, 2], 90)+.225:
            continue
        # Evaluate the roof directly at the stack centre, including when a
        # narrow ridge passes between the two outermost cap observations.
        probe = np.vstack((pts, [*centre, 0.]))
        candidate = local_roof(b, fit, probe, centre, np.r_[ring, False])
        if not candidate:
            continue
        error, model, heights = candidate
        excess = pts[:, 2]-heights[:-1]
        raised = (excess > .355) & (d < 1.45)
        if cap.sum() < 2 or not raised[cap].all() or np.any(raised & (d > .69)):
            continue
        # Reject broad roof extensions, and two unrelated spikes.
        points = pts[cap]
        diameter = np.linalg.norm(points[:, None, :2]-points[None, :, :2], axis=2).max()
        if diameter < .115 or diameter > .89:
            continue
        if not footprint.contains(Point(centre)):
            continue
        roof = float(heights[-1])
        height = float(np.median(points[:, 2])-roof)
        if not .48 <= height <= 3.3:
            continue
        if np.max(excess[ring]) > .45:
            continue
        found.append(dict(x=round(float(centre[0]), 2), z=round(float(centre[1]), 2),
                          h=round(height, 2), capCount=int(cap.sum()),
                          diameter=round(float(diameter), 3), roof=round(roof, 3),
                          ringCount=int(ring.sum()), model=model, error=round(float(error), 3)))
    # Tied maxima and overlapping scan lines can nominate the same stack.
    keep = []
    for c in sorted(found, key=lambda v: (-v['capCount'], v['error'])):
        if all(math.hypot(c['x']-q['x'], c['z']-q['z']) > 1.3 for q in keep):
            keep.append(c)
    return keep


def main():
    result, checks = {}, {}
    models = Counter()
    total = observed = 0
    for b, fit, points in source():
        total += 1
        observed += bool(len(points))
        candidates = detect(b, fit, points)
        if not candidates:
            continue
        key = str(b['i'])
        checks[key] = candidates
        models.update(c['model'] for c in candidates)
        result[key] = [[c['x'], c['z'], c['h']] for c in candidates]
    if not result:
        raise RuntimeError('No supported projections. Check LAS caches before publishing.')
    WORK.mkdir(parents=True, exist_ok=True)
    (WORK/'evidence.json').write_text(json.dumps(checks, indent=1), encoding='utf-8')
    tmp = WORK/'chimneys.tmp'
    tmp.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False), encoding='utf-8')
    tmp.replace(OUTPUT)
    print(total, 'outlines,', observed, 'with samples')
    print(sum(models.values()), 'projections on', len(result), 'buildings', models)


if __name__ == '__main__':
    main()
