"""Fit simple roof surfaces to LĢIA class-6 airborne laser returns.

Run from the project root after tools/lidar.py. Read its cached XYZ samples
(inside a 0.5 m inset) and class-2 ground samples from the 1–6 m ring, across
tile boundaries. No new download and no modification to the source cache.

The exported heights are metres above the ring median. The ridge is the
intersection of fitted planes, the eave an extrapolation to the mapped wall.
Angle is the tangent in game X,Z radians. A flat roof has no ridge, so angle
is the footprint axis by convention. A shed rises toward (-sin, cos).
For a gable or hip, v = -sin(angle)*(x-b.x)+cos(angle)*(z-b.z) and
h = ridge - pitch*abs(v-offset). For a hip, take the lower of this and
ridge + pitch*hipRatio*(halfRidge - abs(u-endOffset)), where u is along
the tangent. Eaves are the average of both fitted side-edge heights.

Quality is a diagnostic score, not a probability. It combines independent
holdout error, footprint coverage, point support and terrain variation.
Roofs with insufficient coverage, ambiguous faces or poor fits are omitted.
All output values describe approximations to the scan at acquisition time.
"""
import os
for variable in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[variable] = '1'

import json
import math
import sys
from collections import Counter
from pathlib import Path
sys.path.insert(0, '.work/python')
import numpy as np

CACHE = Path('.work/claude_lidar')
WORK = Path('.work/roof_fit')
OUTPUT = Path('data/roof_fit.json')


def samples():
    merged = {}
    for path in sorted(CACHE.glob('*-*.json')):
        tile = json.loads(path.read_text(encoding='utf-8'))
        for key, data in tile['buildings'].items():
            r, g = merged.setdefault(key, ([], []))
            r.extend(data['roof'])
            g.extend(data['ground'])
    return merged


def frame(points, angle):
    c, s = math.cos(angle), math.sin(angle)
    return points[:, 0]*c + points[:, 1]*s, points[:, 1]*c - points[:, 0]*s


def solve(j, error, scale):
    # Cauchy weights tolerate dormers, chimneys and neighbouring trees.
    weight = 1/(1+(error/scale)**2)
    jw = j * weight
    a = jw @ j.T
    a.flat[::len(a)+1] += 1.e-7
    return np.linalg.solve(a, jw @ error)


def evaluate(points, p, jac=False):
    if len(p) == 1:
        return p[0]
    if len(p) == 3:
        return p[0] + points[:, 0]*p[1] + points[:, 1]*p[2]
    top, slope, offset, angle = p[:4]
    u, v = frame(points, angle)
    f = top - slope*np.abs(v-offset)
    end = False
    if len(p) == 7:
        peak, pitch, centre = p[4:]
        g = peak - pitch*np.abs(u-centre)
        end = g < f
        f = np.minimum(f, g)
    if not jac:
        return f
    j = np.empty((len(p), len(points)))
    j[0] = 1
    j[1] = -np.abs(v-offset)
    j[2] = slope*np.sign(v-offset)
    j[3] = j[2]*u
    if len(p) == 7:
        j[:3, end] = 0
        j[4] = end
        j[5] = -np.abs(u-centre)*end
        j[6] = pitch*np.sign(u-centre)*end
        j[3, end] = -j[6, end]*v[end]
    return f, j


def pitched(points, wall, angle, hip=False):
    u, v = frame(wall, angle)
    width, length = np.ptp(v), np.ptp(u)
    if hip and width > length*1.12:
        return None
    mid, centre = (v.max()+v.min())/2, (u.max()+u.min())/2
    x, y = frame(points, angle)
    edge = width/2 - np.abs(y-mid)
    if hip:
        edge = np.minimum(edge, length/2-np.abs(x-centre))
    h = points[:, 2]
    de = edge-edge.mean()
    m = de @ (h-h.mean()) / (de @ de + 1.e-7)
    if m < .028:
        return None
    top = np.median(h+m*(width/2-edge))
    p = np.array([top, m, mid, angle])
    if hip:
        p = np.r_[p, top+m*(length-width)/2, m, centre]
    # Simultaneously adjust pitch, axis, offset and peak. Halve the robust
    # loss width progressively to avoid locking onto the initial footprint.
    for scale in (.83, .55, .36, .27, .21, .17, .15, .15, .15):
        prediction, j = evaluate(points, p, True)
        if hip and min(j[4].sum(), len(h)-j[4].sum()) < 12:
            return None
        dp = solve(j, h-prediction, scale)
        p += dp/max(1., abs(dp[3])/.125, abs(dp[2])/(.2*width))
        if (p[1] < .035 or p[1] > 1.65 or abs(p[3]-angle) > .3
                or abs(p[2]-mid) > .29*width):
            return None
        if hip and (p[5] < .025 or abs(p[6]-centre) > .21*length):
            return None
    return p


def analyse(b, roof, ground, diagnostics=None):
    if len(roof) < 70 or len(ground) < 35:
        return 'few points'
    base = float(np.median(ground))
    relief = np.subtract(*np.percentile(ground, [90, 10]))
    points = np.asarray(roof, dtype=float)
    points -= [351300+b['x'], 257600-b['z'], base]
    points[:, 1] *= -1
    points = points[(points[:, 2] > 1.) & (points[:, 2] < 55.)]
    if len(points) < 70 or relief > 2.5:
        return 'poor height reference'
    wall = np.array(b['p'])-[b['x'], b['z']]
    axis = b['a']
    u, v = frame(points, axis)
    wu, wv = frame(wall, axis)
    # A 5x5 occupancy test catches partial roofs, missing sides and strips
    # from neighbouring houses. Account for the source footprint inset.
    def bin_index(x, outline):
        return np.clip((5*(x-outline.min()-.5)/max(.1, np.ptp(outline)-1)).astype(int), 0, 4)
    bins = bin_index(u, wu)*5 + bin_index(v, wv)
    coverage = np.count_nonzero(np.bincount(bins))/25
    if coverage < .68 or min(np.ptp(u)/b['l'], np.ptp(v)/b['w']) < .54:
        return 'poor coverage'
    # Subsample large roof blocks. Hold back a fifth of the observations.
    indices = np.random.default_rng(abs(b['i'])).permutation(len(points))[:2400]
    hold = points[indices[::5]]
    fit = points[indices[np.arange(len(indices)) % 5 != 0]]
    n = len(fit)
    h = fit[:, 2]
    models = []

    def score(shape, p, penalty=0.):
        if p is None:
            return
        if shape in ('gable', 'hip'):
            a, z = frame(fit, p[3])
            _, w = frame(wall, p[3])
            if p[1]*np.ptp(w)/2 < .42:
                return
            sides = np.ones(n, dtype=bool)
            if shape == 'hip':
                ratio, half = p[5]/p[1], (p[4]-p[0])/p[5]
                if ratio < .55 or ratio > 2.2 or half < -.13:
                    return
                sides = p[1]*np.abs(z-p[2]) >= p[5]*(np.abs(a-p[6])-half)
                # Both hip ends must have distinct, supported slopes.
                for sign in (-1, 1):
                    mask = (~sides) & ((a-p[6])*sign > 0)
                    if mask.sum() < max(8, n*.035):
                        return
                    if np.ptp(a[mask])*p[5] < .39:
                        return
            for sign in (-1, 1):
                mask = sides & ((z-p[2])*sign > 0)
                if mask.sum() < max(12, n*.115) or np.ptp(z[mask])*p[1] < .27:
                    return
        err = np.abs(evaluate(fit, p)-h)
        loss = np.mean(np.minimum(.72, err))
        models.append((loss+penalty, shape, p))

    score('flat', np.array([np.median(h)]))
    j = np.vstack((np.ones(n), fit[:, 0], fit[:, 1]))
    plane = np.array([np.median(h), 0., 0.])
    for scale in (2., .9, .45, .26, .18, .16):
        plane += solve(j, h-evaluate(fit, plane), scale)
    slope = math.hypot(*plane[1:])
    angle = math.atan2(-plane[1], plane[2])
    _, cross = frame(wall, angle)
    if (.047 < slope < 1.3 and slope*np.ptp(cross) > .48
            and abs(math.sin(2*(angle-axis))) < .43):
        score('shed', plane, .022)
    if np.ptp(np.percentile(h, [10, 90])) > .23:
        for theta in (axis, axis+math.pi/2):
            score('gable', pitched(fit, wall, theta), .023)
            score('hip', pitched(fit, wall, theta, True), .039)
    _, shape, p = min(models, key=lambda item: item[0])

    error = np.abs(evaluate(hold, p)-hold[:, 2])
    mae = np.mean(np.minimum(error, 1.))
    fraction = np.mean(error < .32)
    if mae > .24 or fraction < .72 or np.median(error) > .17:
        return 'holdout error'
    # A lucky holdout can miss an entire dormer or fragment of another
    # building. Also test the complete scan, including any subsampled data.
    full_error = np.abs(evaluate(points, p)-points[:, 2])
    inliers = full_error < .32
    if (inliers.mean() < .8 or np.mean(full_error > .8) > .1
            or np.median(full_error) > .15):
        return 'mixed surfaces'
    if shape == 'shed':
        # If only the lower half of a steep gable was scanned, the robust
        # single plane may fit it. Require low AND high edge support.
        _, z = frame(points[inliers], angle)
        edge = .62 + .09*np.ptp(cross)
        if (min(np.count_nonzero(z > cross.max()-edge),
                np.count_nonzero(z < cross.min()+edge)) < 6
                or (slope > .32 and (coverage < .94 or inliers.mean() < .94))):
            return 'incomplete shed plane'
    if shape in ('hip', 'gable'):
        # Every face must be supported independently by laser returns.
        _, faces = evaluate(points, p, True)
        for field in (2, 6) if shape == 'hip' else (2,):
            for sign in (-1, 1):
                mask = faces[field]*sign > 0
                if mask.sum() < 8 or inliers[mask].mean() < .68:
                    return 'incomplete pitched plane'
        if evaluate(wall, p).min() < 1.2:
            return 'excessive corner extrapolation'
    extra = {}
    if shape == 'flat':
        angle = axis
        ridge = eaves = p[0]
        slope = 0.
    elif shape == 'shed':
        eaves = p[0] + slope*cross.min()
        ridge = p[0] + slope*cross.max()
    else:
        ridge, slope, offset, angle = p[:4]
        _, cross = frame(wall, angle)
        eaves = ridge-slope*np.ptp(cross)/2
        if abs(offset-(cross.min()+cross.max())/2) > .2*np.ptp(cross):
            return 'off-centre'
        extra['offset'] = round(float(offset), 3)
        if shape == 'hip':
            extra.update(hipRatio=round(float(p[5]/p[1]), 3),
                         halfRidge=round(max(0., float((p[4]-p[0])/p[5])), 3),
                         endOffset=round(float(p[6]), 3))
    if (eaves < 1.7 or ridge > 36 or ridge < 2.1 or ridge > np.percentile(points[:, 2], 99)+.87
            or ridge < np.percentile(points[:, 2], 95)-.65):
        return 'implausible height'
    quality = (1 - .34*mae/.32 - .29*(1-fraction) - .38*(1-coverage)
               - .025*min(3., relief) - .07*max(0., 1-len(points)/220))
    if quality < .61:
        return 'low quality'
    if diagnostics is not None:
        diagnostics[str(b['i'])] = {
            'holdoutPoints': len(hold),
            'holdoutMedianErrorM': round(float(np.median(error)), 4),
            'holdoutWithin32cm': round(float(fraction), 4),
            'inlierFraction': round(float(inliers.mean()), 4),
            'footprintCoverage': round(float(coverage), 3),
            'groundMedianM': round(base, 3),
            'groundP90MinusP10M': round(float(relief), 3),
        }
    return dict(angle=round(math.atan2(math.sin(angle), math.cos(angle)), 6),
                shape=shape, eaves=round(float(eaves), 2), ridge=round(float(ridge), 2),
                quality=round(float(quality), 3), pitch=round(float(slope), 4),
                points=len(points), **extra)


def main():
    town = json.loads(Path('data/town.json').read_text(encoding='utf-8'))
    records = samples()
    if not records:
        raise RuntimeError('No cached LiDAR samples. Run tools/lidar.py first.')
    result, rejected, diagnostics = {}, {}, {}
    for b in town['buildings']:
        key = str(b['i'])
        record = analyse(b, *records.get(key, ([], [])), diagnostics=diagnostics)
        if isinstance(record, str):
            rejected[key] = record
        else:
            result[key] = record
    WORK.mkdir(exist_ok=True, parents=True)
    (WORK/'rejected.json').write_text(json.dumps(rejected, indent=1), encoding='utf-8')
    (WORK/'quality.json').write_text(json.dumps(diagnostics, indent=1), encoding='utf-8')
    print(len(result), 'fits:', Counter(r['shape'] for r in result.values()))
    print(len(rejected), 'omitted:', Counter(rejected.values()))
    if result:
        tmp = WORK/'fits.tmp'
        tmp.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False), encoding='utf-8')
        tmp.replace(OUTPUT)


if __name__ == '__main__':
    main()
