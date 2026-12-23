"""Reconstruct visible approach strips on Baznīcas and southern Aizputes.

Run python -B tools/front_paths.py from the project root after entrances.py.
The targets are the *edges* of existing OSM footways and streets. Use the
LĢIA 25 cm orthophoto as a local cost surface. A gate, road or building
address on its own does not indicate the presence of a surfaced path.
Lengths and widths are approximate metres, in the game's X/Z plane.
"""
import heapq
from entrances import (Neighbourhood, Crop, sample_ring, read, geo, np, cv2,
                      Counter, Path, json, math, ORTHO, PAD, PPM, SIZE, FOOT)

OUT = Path("data/front_paths.json")

# Manual check of 25 cm imagery. Reject parked vehicles, corners of
# buildings on open lots and perimeters obscured by trees or other roofs.
SKIP = {
    627441553,627441601,627441602,627441603,627762250,1272836722,
    1272836723,659613504,659613529,659613530,659613550,663984069,
    663984075,-64150060002004,627762241,627762242,653822986,
    659613520,659613537,659613540,659613551,659613559,
}
# Traces of visible approaches missing from the automatic result. Positions
# in orthophoto pixel offsets from the nearest 25 cm grid node to the
# building centre. Extend slightly into the footprint before clipping.
TRACES = {
    663984062: (1.5, [(-30,-18),(-53,-18),(-78,-18)]),
    659613534: (2.1, [(15,7),(30,6),(34,43),(36,58)]),
    659613553: (2.35, [(15,-7),(32,-7),(32,-43),(36,-66)]),
    -64150060021005: (2.5, [(-19,11),(-50,14),(-77,14)]),
    659613538: (1.4, [(-13,10),(-13,23),(-31,27),(-43,30)]),
    659613544: (1.1, [(-12,10),(-12,23),(-24,22),(-38,14)]),
    659613551: (1.15, [(-14,6),(-16,20),(-28,19),(-37,18)]),
    659613540: (2.1, [(11,9),(12,23),(31,20)]),
    659613541: (1.1, [(-9,2),(-23,2),(-32,2)]),
}


def manual(env,index):
    b=env.buildings[index]
    width,pts=TRACES[b['i']]
    origin=np.rint(np.array([b['x'],b['z']])*4)
    line=geo.LineString((origin+np.array(pts))/4)
    site=env.polygons[index]
    line=line.difference(site.buffer(.18))
    if line.is_empty or line.geom_type != 'LineString' or line.length<1.1:
        return
    tip=geo.Point(line.coords[-1])
    k=int(env.network.nearest(tip))
    target=env.lines[k]
    if tip.distance(target)>4.6:
        return
    if tip.distance(target)>env.roads[k]['w']*.45:
        contact=target.interpolate(target.project(tip))
        line=geo.LineString([*line.coords,contact.coords[0]]).simplify(.24)
    if len(env.shapes.query(line.buffer(width*.5,cap_style='flat'),predicate='intersects')):
        return
    if len(env.fences.query(line,predicate='intersects')):
        return
    return dict(p=np.round(line.coords,2).tolist(), w=width,
                kind='drive' if width>=2 else 'path',i=b['i'])


def targets(env, crop, site):
    road = np.zeros_like(crop.blocked)
    for k in env.network.query(site.buffer(33)):
        r = env.roads[k]
        if r['k'] == 'raceway':
            continue
        cv2.polylines(road, [crop.pixel(r['p'])], False,
                      1 if r['k'] in FOOT else 2, max(1, round(PPM*r['w'])-1))
    return road


def trace(crop, road, facade, door):
    """Multi-source search on a 50 cm grid. Start at the building, stop
    on reaching a mapped path. Discourage turns, low contrast and hedges."""
    w, t, x, z, nx, nz = facade
    p = crop.paving
    h, a = np.array(p.shape)//2
    def small(img):
        return img[:2*h,:2*a].reshape(h,2,a,2)
    prob = small(p).mean(axis=(1,3))
    solid = small(crop.blocked).max(axis=(1,3)) > 0
    end = small(road).max(axis=(1,3)) > 0
    clear = cv2.distanceTransform((prob>.32).astype('uint8'), cv2.DIST_L2, 5)
    cost = .78 + (1-prob)**2*4.2 + np.maximum(0, 2.8-clear)*.23
    surface = cv2.dilate(prob, np.ones((3,3),np.uint8)) > .36
    valid = (surface | end) & ~solid
    valid[[0,-1],:] = valid[:,[0,-1]] = False
    cost, valid, end = [q.ravel().tolist() for q in (cost,valid,end)]
    queue, best, prev, start = [], {}, {}, {}
    # Allow for a shallow band of eaves and cast shadow at the wall.
    for offset in (1.,1.5,2.):
        ix,iz = crop.pixel(np.c_[x+offset*nx,z+offset*nz]).T//2
        for j, k in enumerate((iz*a+ix).tolist()):
            if not (0 <= iz[j] < h and 0 <= ix[j] < a):
                continue
            if not valid[k] or end[k] or prob[iz[j],ix[j]] < .33:
                continue
            penalty = min(math.hypot(x[j]-door[0],z[j]-door[1])*1.8,13) if door else 0
            value = penalty+offset*3+cost[k]
            if best.get(k,1e9) > value:
                start[k] = j
                prev[k] = None
                best[k] = value
                heapq.heappush(queue, (value,k))
    steps = [(delta, 1 if abs(delta) in (1,a) else 1.414)
             for delta in (-a-1,-a,-a+1,-1,1,a-1,a,a+1)]
    candidates = []
    while queue:
        value,k = heapq.heappop(queue)
        if value > 129 or len(candidates) >= 24:
            break
        if value != best[k]:
            continue
        if end[k]:
            j = start[k]
            trail = []
            while k is not None:
                trail.append((crop.ox+.5*(k%a)+.25, crop.oz+.5*(k//a)+.25))
                k = prev[k]
            if len(trail) < 3:
                continue
            trail.append((x[j]+.28*nx[j],z[j]+.28*nz[j]))
            line = geo.LineString(trail[::-1]).simplify(.43)
            if line.length > 33 or line.length > 1.26*math.dist(trail[0],trail[-1]):
                continue
            candidates.append((line,j))
            continue
        for step, length in steps:
            v=k+step
            if not valid[v]:
                continue
            extra = .82 if prev[k] is not None and k-prev[k] != step else 0
            new = value + length*cost[v] + extra
            if best.get(v,1e9) <= new:
                continue
            prev[v], start[v], best[v] = k, start[k], new
            heapq.heappush(queue, (new,v))
    return candidates


def measure(env, index, line, crop, road, door, direct=False):
    """Reject shortcuts over lawns, unbroken fences and neighbouring walls.
    Check parallel scans on both sides to estimate the paved width."""
    if line.length < 2:
        return
    dist = np.arange(min(1.45,line.length*.42),line.length-.25,.25)
    def at(d):
        return geo.get_coordinates(geo.line_interpolate_point(line,d))
    pts = at(dist)
    tangent = at(dist+.21)-at(dist-.21)
    normal = tangent[:,::-1]*[-1,1]/np.linalg.norm(tangent,axis=1)[:,None]
    samples = pts[:,None,:]+normal[:,None,:]*np.arange(-2,2.01,.25)[None,:,None]
    pix = crop.indices(*samples.transpose(2,0,1))
    cross = crop.paving[pix]
    centre = cross[:,7:10].mean(axis=1)
    near = direct or (door and math.dist(door,line.coords[0])<2.8)
    if (centre>.29).mean() < (.61 if near else .78):
        return
    if centre.mean() < (.38 if near else .5):
        return
    if np.convolve((centre<.24).astype(int), np.ones(5),'full').max() >= 5:
        return
    sides = cross[:,[0,1,-2,-1]].mean()
    if not near and centre.mean()-sides < .11:
        return
    # Prune shortcuts on a lawn and paths that merely parallel a road.
    if (road[pix][:,8]>0).mean()>.23:
        return
    width = np.median((cross>.32).sum(axis=1))*.25
    is_drive = width >= 2.45 and road[crop.indices(*np.array(line.coords[-1]))] != 1
    width = float(np.clip(width-.27,2.1,3)) if is_drive else float(np.clip(width-.12,.85,1.52))
    # Only reduce width for minor clearance issues. Test the actual strip
    # against every footprint, including concave parts of the target house.
    for w in [width,width*.82]:
        strip = line.buffer(w*.5+.03,cap_style='flat')
        if not len(env.shapes.query(strip,predicate='intersects')):
            break
    else:
        return
    if crop.blocked[crop.indices(*at(np.arange(.25,line.length,.15)).T)].any():
        return
    return dict(p=np.round(line.coords,2).tolist(), w=round(w,2),
                kind='drive' if is_drive else 'path',i=env.buildings[index]['i'])


def main():
    env=Neighbourhood()
    doors=read('data/entrances.json')
    zone=geo.union_all([ln for r,ln in zip(env.roads,env.lines)
                        if r['name']=='Baznīcas iela' or
                        r['name']=='Aizputes iela' and r['i']!=873164207]).buffer(52)
    jobs = []
    for index,b in enumerate(env.buildings):
        site=env.polygons[index]
        if site.area>13 and zone.intersects(site):
            jobs.append(((math.floor(b['x']/SIZE),math.floor(b['z']/SIZE)),index))
    last=None
    paths=[]
    for tile,index in sorted(jobs):
        if last != tile:
            image=cv2.imread(str(ORTHO/f'{tile[0]}-{tile[1]}.jpg'))
            if image is None:
                raise FileNotFoundError(tile)
            last=tile
        b,site = env.buildings[index],env.polygons[index]
        if b['i'] in TRACES:
            path=manual(env,index)
            if path:
                paths.append(path)
                continue
        if b['i'] in SKIP:
            continue
        facade=sample_ring(b['p'])
        if facade is None:
            continue
        # A virtual larger window extends the entrance detector's 15 m
        # crop. Its immutable STRtree still indexes only true footprints.
        env.polygons.append(site.envelope.buffer(19))
        try:
            crop=Crop(env,-1,tile,image)
        finally:
            env.polygons.pop()
        road=targets(env,crop,site)
        door=None
        if d:=doors.get(str(b['i'])):
            a,c=b['p'][d['wall']],b['p'][(d['wall']+1)%len(b['p'])]
            door=tuple(np.array(a)+(np.array(c)-a)*d['t'])
        for line,j in trace(crop,road,facade,door):
            path=measure(env,index,line,crop,road,door)
            if not path:
                continue
            if any(line.intersection(geo.LineString(o['p']).buffer(o['w']*.45)).length>1.3
                   for o in paths):
                continue
            paths.append(path)
            break
    OUT.write_text(json.dumps(paths,separators=(',',':'))+'\n',encoding='utf-8')
    print(len(jobs),'sites;',len(paths),'paths',Counter(p['kind'] for p in paths),
          round(sum(geo.LineString(p['p']).length for p in paths),1),'m')


if __name__=='__main__':
    main()
