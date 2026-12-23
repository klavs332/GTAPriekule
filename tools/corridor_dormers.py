"""Fit raised roof surfaces to LĢIA class-6 returns (CC BY 4.0).

Run python -B tools/corridor_dormers.py after corridor_roofs.py. No
downloads. Units are game metres. The roof patch begins at front centre
(x,z), angle points OUT from it in X,Z radians. Project from the centre
onto (-sin,cos) to get lateral coordinate u, onto (-cos,-sin) for depth d.
For |u| <= w/2 and 0 <= d <= depth the height over local class-2 ground is
top - pitch*abs(u) for a gable, top - pitch*(depth-d) for a shed.
On gables with an oblique front, its line is d = -skew*u. The renderer
uses the opposite handedness for u to match outward-facing wall frames.

The front is inferred from sample limits and mapped wall lines; scans alone
do not establish window placement. A cross flag marks a transverse surface,
wing marks a distinct low annex below the extrapolation of the main roof.
Only the latter requires cutting the main roof back. Quality is a geometric
score and not a probability. Low-support shapes are omitted.
"""
import math
import json
import itertools
from pathlib import Path
from corridor_roofs import candidates, planes, intervals, read, rf
from chimneys import model_height
import numpy as np

WORK = Path('.work/corridor-dormers')
DEST = Path('data/corridor_dormers.json')


def refine(A, h, start):
    p = start.copy()
    for scale in (.16, .12, .09, .07, .06):
        diff = h-A@p
        mask = np.abs(diff) < scale*2+.055
        if mask.sum() < 10:
            return
        p += rf.solve(A[mask].T, diff[mask], scale)
    return p


def limits(values, margin=.22):
    lo, hi = np.percentile(values, [1.5, 98.5])
    return lo-margin, hi+margin


def gable(q, r, a, h):
    # Match symmetric, opposed transverse slopes with a level crest.
    if q[1] < r[1]:
        r, q = q, r
    slope = (q[1]-r[1])/2
    if (min(q[1], -r[1]) < .79*slope or not .23 < slope < 1.65
            or max(abs(q[2]), abs(r[2])) > .09):
        return
    centre = (r[0]-q[0])/(2*slope)
    beta = np.array([q[0]+q[1]*centre, slope, centre])
    for scale in (.15, .12, .09, .08, .065):
        u = a-beta[2]
        diff = h-beta[0]+beta[1]*np.abs(u)
        mask = np.abs(diff) < 2*scale+.085
        if mask.sum() < 24:
            return
        J = np.vstack((np.ones(len(u)), -np.abs(u), beta[1]*np.sign(u)))
        beta += rf.solve(J[:, mask], diff[mask], scale)
    top, slope, centre = beta
    return top, slope, centre


def fit_house(b, f, poly, cloud):
    # Local x parallel to main ridge, y runs away from it.
    theta, ridge, pitch = f['angle'], f['ridge'], f['pitch']
    T = np.array([math.cos(theta), math.sin(theta)])
    N = np.array([-T[1], T[0]])
    origin = np.array([b['x'], b['z']])+f['offset']*N
    x, y = rf.frame(cloud[:, :2]-origin, theta)
    h = cloud[:, 2]
    main = model_height(b, f, cloud[:, :2])
    raised = (h > main+.24) & (h < ridge+.65)
    out = []

    def accept(kind, loc, axis, width, depth, peak, m, expected, region, **flags):
        diff = np.abs(expected-h)
        hit = region & (diff < .19)
        n = int(hit.sum())
        if n < 14 or width < 1.45 or depth < 1 or peak < 2.45:
            return
        err = float(np.median(diff[hit]))
        purity = n/region.sum()
        if err > .093 or purity < .62 or np.ptp(expected[hit]) < .21:
            return
        quality = .38*purity+.34*(1-err/.20)+.28*min(1, n/55)
        if quality < .56:
            return
        angle = math.atan2(axis[1], axis[0])
        out.append(dict(kind=kind, x=round(float(loc[0]), 3), z=round(float(loc[1]), 3),
                        angle=round(angle, 6), w=round(float(width), 2),
                        depth=round(float(depth), 2), top=round(float(peak), 2),
                        pitch=round(float(m), 4), points=n, quality=round(quality, 3),
                        error=round(err, 3), purity=round(float(purity), 3), **flags))

    for side in (-1, 1):
        v = y*side
        mask = raised & (v > .15)
        if mask.sum() < 14:
            continue
        u, t, z = x[mask], v[mask], h[mask]
        patches = planes(np.column_stack((u, t, z)), b['i'])

        def frontage(c, distance, half):
            # At the outer edge scan density fades at the 0.5 m inset.
            # Use several rays: a porch can extend only the centre wall.
            walls = []
            for u0 in np.linspace(c-half*.94, c+half*.94, 13):
                for lo, hi in intervals(poly, origin+u0*T, N*side):
                    if lo < distance and distance-1.1 < hi < distance+.9:
                        walls.append(hi)
            return np.median(walls) if len(walls) >= 5 else distance

        for q, r in itertools.combinations(patches, 2):
            fitted = gable(q, r, u, z)
            if not fitted:
                continue
            peak, m, c = fitted
            expected = peak-m*np.abs(x-c)
            supported = mask & (np.abs(expected-h) < .19)
            runs = []
            for sign in (-1, 1):
                samples = supported & (sign*(x-c) > .09)
                if samples.sum() < 11 or np.ptp(v[samples]) < 1.22:
                    break
                runs.append(np.percentile(sign*(x[samples]-c), 98)+.24)
            if len(runs) != 2 or min(runs) < .52*max(runs):
                continue
            back = max(0., (ridge-peak)/pitch)
            half = np.mean(runs)
            front = frontage(c, np.percentile(v[supported], 99)+.38, half)
            # A slanted front wall may otherwise leave one end of the
            # projection unsupported. Use that wall only if its whole
            # central span matches the observed end of the gable.
            skew = 0.
            for a0, a1 in itertools.pairwise(np.asarray(poly.exterior.coords)):
                a, b1 = (a0-origin)@T-c, (a1-origin)@T-c
                if min(a, b1) > -.75*half or max(a, b1) < .75*half:
                    continue
                rise = (a0-a1)@N/(a-b1)
                end = side*((a0-origin)@N-rise*a)
                if abs(end-front) < .55 and .025 < abs(rise) < .38:
                    skew = -rise
                    front = end
                    half = min(half, min(abs(a), abs(b1))+.035)
                    break
            inside = (np.abs(x-c) < half) & (v >= back) & (v <= front+.16-skew*side*(x-c))
            region = inside & (expected > main+.18)
            accept('gable', origin+c*T+side*front*N, side*N, 2*half, front-back,
                   peak, m, expected, region, **({'skew': round(float(skew), 4)} if skew else {}))

        for q in patches:
            # Parallel raised shed. Restrict its lateral extent to a
            # contiguous run so separate dormers cannot be bridged.
            if abs(q[1]) > .05 or not .075 < -q[2] < pitch-.09:
                continue
            result = refine(np.column_stack((np.ones(len(t)), -t)), z, np.array([q[0], -q[2]]))
            if result is None:
                continue
            level, m = result
            if not .07 < m < pitch-.08 or level > ridge+.24:
                continue
            expected = level-m*v
            ids = np.flatnonzero(mask & (np.abs(expected-h) < .19))
            ids = ids[np.argsort(x[ids])]
            for group in np.split(ids, np.flatnonzero(np.diff(x[ids]) > 1.)+1):
                if len(group) < 14 or np.ptp(v[group]) < .65:
                    continue
                lo, hi = limits(x[group])
                c = (lo+hi)/2
                back = max(0., (ridge-level)/(pitch-m))
                front = frontage(c, np.percentile(v[group], 99)+.29, (hi-lo)*.5)
                if front-back < 1.1 or np.percentile(v[group], 5)-back > 1.65:
                    continue
                # The sample footprint and cadastral outline may differ.
                # Avoid attaching a full-width skirt past a recessed wall.
                for low, high in intervals(poly, origin+side*(front+back)*.5*N, T):
                    if low < c < high and high-low > (hi-lo)*.70:
                        lo, hi = max(lo, low), min(hi, high)
                        c = (lo+hi)*.5
                        break
                region = (x > lo) & (x < hi) & (v > back+.15) & (v <= front+.15)
                accept('shed', origin+c*T+side*front*N, side*N, hi-lo, front-back,
                       level-m*back, m, expected, region)

    if out or raised.sum() < 34:
        return out
    # One supported transverse plane can cross the main ridge, or sit on
    # a low projecting annex. No extrapolation to a mirrored second face.
    for q in planes(np.column_stack((x, y, h))[raised], b['i']):
        if abs(q[2]) > .075 or not .2 < abs(q[1]) < 1.55:
            continue
        side = np.sign(q[1])
        s = x*side
        sel = raised & (np.abs(q[0]+x*q[1]+y*q[2]-h) < .22)
        if sel.sum() < 34:
            continue
        wing = np.max(h[sel]) < f['eaves']-.85
        if wing:
            # Continue the sample patch below the extrapolated main pitch,
            # where the mapped wing has its own wall line.
            sel = (np.abs(q[0]+x*q[1]+y*q[2]-h) < .62) & (h < f['eaves']-.75)
        elif min(np.sum(sel & (y > 1)), np.sum(sel & (y < -1))) < 14:
            continue
        model = refine(np.column_stack((np.ones(sel.sum()), s[sel])), h[sel],
                       np.array([np.median(h[sel]-s[sel]*abs(q[1])), abs(q[1])]))
        if model is None:
            continue
        level, m = model
        expected = level+m*s
        hit = sel & (np.abs(expected-h) < .22)
        if hit.sum() < 34:
            continue
        lo, hi = limits(y[hit], .45)
        front, back = limits(s[hit], .34)
        if wing:
            # The inner edge is a step up to a higher roof. Bound it by
            # the last supported lower samples and the first high row.
            sign = np.sign(np.median(y[hit]))
            other = (s >= front) & (s <= back) & (h >= f['eaves']-.45)
            if other.sum() < 15:
                continue
            edge = (np.percentile(y[other]*sign, 99)+np.percentile(y[hit]*sign, 1))*.5
            end = max(lo*sign, hi*sign)
            for a, wall in intervals(poly, origin+side*(front+back)*.5*T, N*sign):
                if a < edge and abs(wall-end) < .7:
                    end = wall
            lo, hi = sorted((sign*edge, sign*end))
        else:
            # One observed ascending plane cannot imply an unsupported
            # peak beyond the external wall on the ridge centreline.
            for a, wall in intervals(poly, origin, T*side):
                if a < front < wall:
                    back = min(back, wall)
                    break
        region = (y >= lo) & (y <= hi) & (s >= front) & (s <= back)
        if not wing:
            region &= expected > main+.15
        accept('shed', origin+side*front*T+(lo+hi)*.5*N, -side*T, hi-lo,
               back-front, level+m*back, m, expected, region,
               **({'wing': True} if wing else {'cross': True}))
        if out:
            break
    return out


def main():
    extra = read('data/corridor_roofs.json')
    records, audit = {}, {}
    for b, fit, cloud, poly, addr, role in candidates():
        if not addr.startswith(('Aizputes iela ', 'Baznīcas iela ')) or role not in ('house', 'flats'):
            continue
        key = str(b['i'])
        f = fit or extra.get(key)
        if not f or f['shape'] not in ('gable', 'hip') or f['pitch'] < .2:
            continue
        found = fit_house(b, f, poly, cloud)
        audit[addr] = [dict(record) for record in found]
        if found:
            for record in found:
                del record['purity'], record['error']
            records[key] = found
    if not records:
        raise ValueError('Check LĢIA point cache before export')
    WORK.mkdir(exist_ok=True, parents=True)
    (WORK/'evidence.json').write_text(json.dumps(audit, ensure_ascii=False, indent=1), encoding='utf-8')
    tmp = WORK/'fits.tmp'
    tmp.write_text(json.dumps(records, allow_nan=False, separators=(',', ':')), encoding='utf-8')
    tmp.replace(DEST)
    print(len(records), 'buildings,', sum(map(len, records.values())), 'secondary roof surfaces')


if __name__ == '__main__':
    main()
