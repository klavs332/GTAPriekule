"""Fit the dominant gable of compound roofs in the two Priekule corridors.

Run python -B tools/corridor_roofs.py after roof_fit.py, annexes.py and
facade_survey.py. Inputs are cached LĢIA class-6 roof samples (CC BY 4.0),
the class-2 ground median, and the same mapped outlines as the renderer.
No downloads. The cache uses a 0.5 m inset from the original outlines.

The two roof faces are detected independently so an extension, dormer or
second crossing gable need not match this single ridge. An accepted record
is NOT a fit for every wing. In game metres, relative to (b.x,b.z), use
v = -x*sin(angle) + z*cos(angle) and h = ridge - pitch*abs(v-offset)
over the main slope. ends are the supported ridge limits in absolute X,Z.
halfWidth and eaves estimate the main wall line from both faces and the
cross sections of the mapped outline. Eaves are not direct LiDAR hits.
support is the fraction of all samples within 25 cm of this pair of planes.
quality combines coverage and geometric fit. It is not a probability.
"""
import itertools
import json
import math
from pathlib import Path
import roof_fit as rf
from chimneys import source, read
import numpy as np
import shapely

WORK = Path('.work/corridor-roofs')
DEST = Path('data/corridor_roofs.json')
# Hand-authored landmarks, the florist, the industrial screen and the hospital.
SPECIAL = {627441591, 627441594, 659613528, 627762239, 627762242,
           663984071, -64150080012001, -64150080012002}


def candidates():
    streets = read('data/town.json')['roads']
    road = shapely.MultiLineString([r['p'] for r in streets
        if r['name'] in ('Aizputes iela', 'Baznīcas iela') and r['i'] != 873164207])
    survey = read('data/facade_survey.json')
    addresses = read('data/addresses.json')['records']
    for b, fit, points in source():
        key = str(b['i'])
        record = survey.get(key, {})
        poly = shapely.Polygon(record.get('outline', b['p'])).buffer(0)
        addr = addresses.get(key, ['', ''])[1] or record.get('address', '')
        named = (addr.startswith('Baznīcas iela ') or
                 (addr.startswith('Aizputes iela ') and b['z'] > -859))
        if named or poly.distance(road) <= 60:
            yield b, fit, points, poly, addr, record.get('role', '')


def planes(p, seed):
    """Extract robust plane patches by repeatedly sampling three points."""
    rng = np.random.default_rng(abs(seed))
    out = []
    a = np.column_stack((np.ones(len(p)), p[:, :2]))
    h = p[:, 2]
    left = np.ones(len(p), bool)
    for _ in range(9):
        remain = np.flatnonzero(left)
        if len(remain) < 14:
            break
        q = p[remain]
        u, v, w = q[rng.integers(len(q), size=(1200, 3))].transpose((1, 0, 2))
        n = np.cross(v-u, w-u)
        keep = np.abs(n[:, 2]) > 1.15
        if keep.sum() < 2:
            break
        n, u = n[keep], u[keep]
        slope = -n[:, :2]/n[:, 2, None]
        trial = np.column_stack((u[:, 2]-(slope*u[:, :2]).sum(axis=1), slope))
        assess = remain if len(remain) < 350 else rng.choice(remain, 350, replace=False)
        residual = a[assess]@trial.T - h[assess, None]
        score = np.maximum(0., 1-(residual/.19)**2).sum(axis=0)
        model = trial[score.argmax()].copy()
        for width in (.23, .18, .15, .12, .1, .09):
            d = h-a@model
            mask = left & (np.abs(d) < width*2.7)
            if mask.sum() < 9:
                break
            model += rf.solve(a[mask].T, d[mask], width)
        mask = left & (np.abs(h-a@model) < .18)
        if mask.sum() < 12:
            break
        left[mask] = False
        out.append(model)
    return out


def intervals(poly, point, tangent):
    """Sections along a line through the mapped polygon, including recesses."""
    line = shapely.LineString([point-220*tangent, point+220*tangent])
    for part in shapely.get_parts(poly.intersection(line)):
        if part.length < .01:
            continue
        q = (shapely.get_coordinates(part)-point)@tangent
        yield q.min(), q.max()


def ridge_limits(poly, start, axis, observed):
    # Recessed porches may lie on the centreline but do not necessarily
    # carry the main ridge. Do not extend through unsupported long spans.
    spans = list(intervals(poly, start, axis))
    if not spans:
        return
    lo, hi = max(spans, key=lambda span: np.sum((observed >= span[0]) & (observed <= span[1])))
    samples = observed[(observed > lo-.55) & (observed < hi+.55)]
    if len(samples) < 12:
        return
    low, high = np.percentile(samples, [1.5, 98.5])
    if low-lo > 1.5:
        lo = low-.3
    if hi-high > 1.5:
        hi = high+.3
    if hi-lo < 4. or np.ptp(samples) < .67*(hi-lo):
        return
    bins = max(4, round((hi-lo)/1.65))
    occupancy = np.mean(np.histogram(samples, bins, range=(lo-.55, hi+.55))[0] > 0)
    if occupancy < .69:
        return
    return lo, hi, occupancy


def pair(q, r, p, train, origin, poly):
    # Intersect two opposing planes. Reject pitching along the ridge and
    # pairs which only intersect far above or below the observed roofline.
    n = q[1:]-r[1:]
    magnitude = np.linalg.norm(n)
    if magnitude < .33:
        return
    n = n/magnitude
    t = np.array([n[1], -n[0]])
    m, k = q[1:]@n, -r[1:]@n
    if min(m, k) < .15 or max(m, k) > 1.6 or min(m, k) < .74*max(m, k):
        return
    if abs(q[1:]@t) > .05:
        return
    off = (r[0]-q[0])/magnitude
    ridge = q[0]+m*off
    if abs(ridge-np.percentile(p[train, 2], 98)) > .67:
        return
    beta = np.array([ridge, (m+k)*.5, off, math.atan2(t[1], t[0])])
    # Refine the common pitch, retaining only the selected surface pair.
    fit = p[train]
    for scale in (.16, .13, .11, .09, .08):
        estimate, j = rf.evaluate(fit, beta, True)
        error = fit[:, 2]-estimate
        mask = np.abs(error) < .32
        if mask.sum() < 30:
            return
        beta += rf.solve(j[:, mask], error[mask], scale)
    top, slope, offset, angle = beta
    if abs(off-offset) > .32 or abs(ridge-top) > .22 or not .15 < slope < 1.65:
        return
    u, cross = rf.frame(p, angle)
    v = cross-offset
    t = np.array([math.cos(angle), math.sin(angle)])
    n = np.array([-t[1], t[0]])
    start = origin+offset*n
    error = np.abs(p[:, 2]-rf.evaluate(p, beta))
    explained = error < .25
    fraction = explained.mean()
    holdout = explained[~train].mean()
    if fraction < .365 or holdout < max(.26, fraction-.235):
        return
    near = explained & (np.abs(v) < 1.45)
    limits = ridge_limits(poly, start, t, u[near])
    if not limits:
        return
    lo, hi, occupancy = limits
    runs, support, extent = [], [], []
    for side in (-1, 1):
        mask = explained & (side*v > .12)
        close = mask & near
        if (mask.sum() < max(14, len(p)*.075) or close.sum() < 6
                or np.sum(mask & ~train) < 3 or np.ptp(v[mask]) < .68
                or np.ptp(u[close]) < .34*(hi-lo)):
            return
        # Cover the centre and length of the ridge from both sides.
        if np.percentile(side*v[mask], 8) > .88:
            return
        a, b = np.percentile(u[close], [2, 98])
        extent.append([a, b])
        runs.append(float(np.percentile(v[mask]*side, 96)+.52))
        support.append(int(mask.sum()))
    overlap = max(0., min(a[1] for a in extent)-max(a[0] for a in extent))/(hi-lo)
    if overlap < .33:
        return
    widths = []
    for x in np.linspace(lo+.6, hi-.6, 11):
        for low, high in intervals(poly, start+t*x, n):
            if low <= 0 <= high:
                widths.append((high-low)/2)
    if not widths:
        return
    # Bound the inferred run by the observed slopes when the footprint also
    # contains wide annexes. The scan omits a half metre around each edge.
    half = min(float(np.median(widths)), float(np.mean(runs)))
    eaves = top-half*slope
    if not 1.52 < eaves < top-.63 or top > 25:
        return
    precision = float(np.median(error[explained]))
    if precision > .115:
        return
    quality = (.34*fraction+.17*holdout+.17*min(1., overlap)+.13*occupancy
               +.19*(1-precision/.25))
    ends = np.round([start+lo*t, start+hi*t], 3).tolist()
    return dict(shape='gable', angle=round(float(angle), 6), offset=round(float(offset), 3),
                pitch=round(float(slope), 4), eaves=round(float(eaves), 2),
                ridge=round(float(top), 2), halfWidth=round(half, 3), ends=ends,
                support=round(float(fraction), 3), points=len(p),
                quality=round(float(quality), 3), faces=support, held=round(float(holdout), 3),
                error=round(precision, 3))


def dominant(p, train, origin, poly, seed):
    patches = planes(p[train], seed)
    models = []
    for q, r in itertools.combinations(patches, 2):
        result = pair(q, r, p, train, origin, poly)
        if result:
            models.append(result)
    if not models:
        return
    chosen = max(models, key=lambda m: m['quality']+.5*m['support'])
    if chosen['quality'] >= .54:
        return chosen


def estimate(b, cloud, poly):
    origin = np.array([b['x'], b['z']])
    p = cloud[(cloud[:, 2] > 1) & (cloud[:, 2] < 50)].copy()
    if len(p) < 80:
        return
    p[:, :2] -= origin
    # Reserve one fifth of the observations before finding plane patches.
    train = np.random.default_rng(abs(b['i'])+9).permutation(len(p)) % 5 != 0
    found = dominant(p, train, origin, poly, b['i'])
    if found:
        return found
    # A crossing wing can leave a narrow strip visible on one face and a
    # random holdout can miss almost all of that strip. Check five spatially
    # balanced folds. Require the same ridge from at least two of them.
    bins = np.floor(p[:, :2]/1.75)
    order = np.lexsort((p[:, 0], p[:, 1], bins[:, 0], bins[:, 1]))
    fold = np.argsort(order) % 5
    matches = []
    for i in range(5):
        trial = dominant(p, fold != i, origin, poly, b['i'])
        if not trial:
            continue
        for other in matches:
            delta = np.asarray(trial['ends'])[:, None, :]-np.asarray(other['ends'])
            if (np.linalg.norm(delta, axis=2).min(axis=1).max() < .28
                    and abs(trial['ridge']-other['ridge']) < .12
                    and abs(trial['pitch']-other['pitch']) < .045):
                return min((trial, other), key=lambda m: m['quality'])
        matches.append(trial)


def main():
    results, audit = {}, {}
    for b, fit, points, poly, addr, role in candidates():
        key = str(b['i'])
        status = dict(address=addr, role=role, count=len(points))
        audit[key] = status
        if fit:
            status['reason'] = 'previous fit'
        elif b['i'] in SPECIAL:
            status['reason'] = 'custom model'
        else:
            best = estimate(b, points, poly)
            if best is None:
                status['reason'] = 'insufficient opposed slope support'
                continue
            status['reason'] = 'main gable'
            for name in ('faces', 'held', 'error'):
                status[name] = best.pop(name)
            results[key] = best
    if not results:
        raise ValueError('Check laser sample caches before publishing')
    WORK.mkdir(exist_ok=True, parents=True)
    (WORK/'evidence.json').write_text(json.dumps(audit, indent=1, ensure_ascii=False), encoding='utf-8')
    tmp = WORK/'fits.tmp'
    tmp.write_text(json.dumps(results, separators=(',', ':'), allow_nan=False), encoding='utf-8')
    tmp.replace(DEST)
    print(len(audit), 'outlines,', len(results), 'new gable measurements')


if __name__ == '__main__':
    main()
