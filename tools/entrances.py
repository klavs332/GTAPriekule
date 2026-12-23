"""Estimate likely entrance walls in Priekule, without inferring access rights.

Run from the project root after aerial.py, cadastre.py and the OSM import.
Inputs are OSM path endpoints and gates, VZD registered building outlines,
the street-name corrections and cached LĢIA cycle 6 (25 cm) orthophotos.
No image tiles are downloaded, changed or exported by this script.

The output uses the ORIGINAL unclosed building ring order. Wall k starts
at p[k], increasing t towards p[(k+1)%len(p)]. Confidence ranks agreement
between cues, not a measured probability. A likely approach to a building
does not identify the door itself. Unsupported facades are left out.
"""
import os
for variable in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[variable] = "1"

from collections import Counter, defaultdict
from pathlib import Path
import json
import math
import sys

sys.path.insert(0, ".work/python")
import cv2
import numpy as np
import shapely as geo

cv2.setNumThreads(1)
ORTHO = Path(".work/ortho6")
SIZE, PAD, PPM = 600, 60, 4
REGISTRY = Path(".work/cadastre/priekule.json")
OUT = Path("data/entrances.json")
FOOT = {"steps", "footway", "path", "pedestrian"}
MAIN = {"primary", "secondary", "unclassified", "living_street", "residential"}


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def streets(roads):
    """Keep actual road geometry, including the corrected names of split ways."""
    updates = read("data/street_spans.json")["edits"]
    for i, road in enumerate(roads):
        edit = updates.get(str(i))
        if edit and edit["i"] == road["i"]:
            for part in edit["parts"]:
                yield {**road, **part}
        else:
            yield road


def normalize(address):
    # Keep the entire name up to 'iela' so Zviedru vārtu iela still matches.
    street, marker, _ = address.casefold().partition(" iela")
    return street+marker if marker else ""


def sample_ring(points):
    """Sample viable wall faces, leaving room either side of a 1.1 m door."""
    vertices = np.asarray(points, dtype=float)
    edges = np.roll(vertices, -1, axis=0)-vertices
    lengths = np.hypot(*edges.T)
    cw = -1 if geo.is_ccw(geo.LinearRing(vertices)) else 1
    walls, fractions = [], []
    for k, length in enumerate(lengths):
        if length < 2.45:
            continue
        inset = min(1.38, length*.4)
        count = min(140, max(3, 1+math.ceil((length-2*inset)/.42)))
        walls.extend([k]*count)
        fractions.extend(np.linspace(inset/length, 1-inset/length, count))
    if not walls:
        return None
    wall = np.array(walls)
    t = np.array(fractions)
    x,z = (vertices[wall]+t[:,None]*edges[wall]).T
    tx,tz = (edges[wall]/lengths[wall,None]).T
    return wall, t, x, z, -tz*cw, tx*cw


def projections(ring):
    """Recognise shallow porch-sized projections on the registered outline.

    The centre face joins two short returns at approximate right angles.
    Both returns must point back into the footprint. A long wing, an
    inward recess and the end wall of a small shed do not qualify.
    """
    polygon = geo.Polygon(ring).simplify(.11)
    if polygon.is_empty or not polygon.is_valid:
        return
    v = np.asarray(polygon.exterior.coords[:-1],dtype=float)
    if len(v)<7:
        return
    if geo.is_ccw(polygon.exterior):
        v=v[::-1]
    for k in range(len(v)):
        f,a,b,c,d,e=(v[(k+j)%len(v)] for j in range(-3,3))
        width = math.dist(b,c)
        if not 1.25 <= width <= 5.2:
            continue
        along = (c-b)/width
        out = np.array([-along[1],along[0]])
        left, right = b-a, c-d
        lengths = [left@out,right@out]
        if not (.45 <= min(lengths) and max(lengths) <= 3.35):
            continue
        if abs(lengths[0]-lengths[1]) > .64:
            continue
        if max(abs(left@along),abs(right@along)) > .45:
            continue
        # Reject isolated corners cut from a larger L-shaped outline.
        if abs((a-f)@out)>.45 or abs((e-d)@out)>.45:
            continue
        if (a-f)@along<.12 or (e-d)@along<.12:
            continue
        midpoint = (b+c)*.5
        yield (*midpoint,*out,width,sum(lengths)*.5)


class Neighbourhood:
    def __init__(self):
        town=read("data/town.json")
        self.buildings=town["buildings"]+read("data/annexes.json")
        self.polygons=[geo.Polygon(b["p"]).buffer(0) for b in self.buildings]
        self.shapes=geo.STRtree(self.polygons)
        self.cadastre={b["source"]:b for b in read(REGISTRY)}
        self.addresses=read("data/addresses.json")["records"]
        self.properties=read("data/cadastre.json")
        ways,nodes=read(".work/area.json")
        tags={i:t for i,t,_ in ways}
        self.gates=[q for _,t,q in nodes if t.get("barrier")=="gate"]
        self.fences=geo.STRtree([geo.LineString(p) for p in town["fences"] if len(p)>1])
        self.roads=list(streets(town["roads"]))
        self.lines=[geo.LineString(w["p"]) for w in self.roads]
        self.network=geo.STRtree(self.lines)
        degree=Counter(tuple(p) for w in town["roads"] for p in w["p"])
        self.ends=defaultdict(list)
        for w in town["roads"]:
            k=w["k"]
            if k not in FOOT|{"service"}:
                continue
            foot=k in FOOT
            is_drive=tags.get(w["i"],{}).get("service")=="driveway"
            for points in (w["p"],w["p"][::-1]):
                tip=points[0]
                if degree[tuple(tip)]>1:
                    continue
                behind=geo.LineString(points).interpolate(3)
                vx,vz=behind.x-tip[0],behind.y-tip[1]
                length=math.hypot(vx,vz)
                if length<.45:
                    continue
                # Only a terminating path, and only its nearest building.
                q=geo.Point(tip)
                n=int(self.shapes.nearest(q))
                gap=self.polygons[n].distance(q)
                if gap > (7 if foot else 10):
                    continue
                self.ends[n].append((*tip,vx/length,vz/length,foot,is_drive,gap))

    def registration(self, b):
        key=str(b["i"])
        cad=self.properties.get(key,b.get("cad",{}))
        official=self.cadastre.get(cad.get("source"),{})
        addr=official.get("address") or self.addresses.get(key,["",""])[1]
        return cad,official,{normalize(v) for v in addr.split(" / ")}-{""}


class Crop:
    """A local patch of pixels for a building and the neighbouring ground."""
    def __init__(self,env,index,tile,image):
        self.site = env.polygons[index]
        x,z,X,Z=self.site.bounds
        i,j=tile
        a,c=i*SIZE-PAD,j*SIZE-PAD
        l=max(0,math.floor((x-a-15)*PPM))
        t=max(0,math.floor((z-c-15)*PPM))
        r=min(image.shape[1],math.ceil((X-a+15)*PPM))
        b=min(image.shape[0],math.ceil((Z-c+15)*PPM))
        self.ox,self.oz=a+l/PPM,c+t/PPM
        patch=cv2.blur(image[t:b,l:r],(3,3)).astype(np.float32)
        blue,green,red=cv2.split(patch)
        # Minimal green excess and sufficient exposure are essential. Bluish
        # shadows, trees, grass and saturated roof colours have little weight.
        light=(red+green+blue)/3
        neutral=np.clip((14-green+red)/12,0,1)*np.clip((24-2*green+red+blue)/18,0,1)
        neutral*=np.clip((42-np.abs(red-blue))/23,0,1)
        self.paving=np.clip((light-83)/80,0,1)*neutral
        self.blocked=np.zeros(self.paving.shape,dtype=np.uint8)
        self.major=np.zeros_like(self.blocked)
        extent=geo.box(x-13,z-13,X+13,Z+13)
        for k in env.shapes.query(extent):
            for poly in geo.get_parts(env.polygons[k]):
                cv2.fillPoly(self.blocked,[self.pixel(poly.exterior.coords)],1)
        for k in env.fences.query(extent):
            cv2.polylines(self.blocked,[self.pixel(env.fences.geometries[k].coords)],False,1,2)
        for gate in env.gates:
            if extent.contains(geo.Point(gate)):
                cv2.circle(self.blocked,self.pixel([gate])[0],4,0,-1)
        # Parallel carriageways can look like continuous pavement along
        # an entire façade. Exclude their footprint as an image cue.
        for k in env.network.query(extent):
            road=env.roads[k]
            if road["k"] in MAIN:
                width=round((road["w"]+.68)*PPM)
                cv2.polylines(self.major,[self.pixel(road["p"])],False,1,width)
        self.paving[self.blocked!=0]=0

    def pixel(self, points):
        return np.rint((np.asarray(points)-[self.ox,self.oz])*PPM-.5).astype(np.int32)

    def indices(self,x,z):
        ix=((x-self.ox)*PPM).astype(np.int32)
        iz=((z-self.oz)*PPM).astype(np.int32)
        return iz.clip(0,self.paving.shape[0]-1),ix.clip(0,self.paving.shape[1]-1)

    def rays(self,x,z,nx,nz):
        # Test five approach directions from each wall position. For a
        # path, its centre must be consistently clearer than its shoulders.
        dist=np.array([1.62,2.17,2.73,3.31,3.94,4.63,5.36,6.13,7.02,8.1])
        angle=np.array([-.62,-.31,0,.31,.62])[:,None]
        X,Z,N,M=(q[:,None,None] for q in (x,z,nx,nz))
        dx=N*np.cos(angle)-M*np.sin(angle)
        dz=M*np.cos(angle)+N*np.sin(angle)
        u=X+dist*dx
        v=Z+dist*dz
        center=self.indices(u,v)
        covered=self.blocked[center] | self.major[center]
        valid=1-np.maximum.accumulate(covered,axis=-1)
        weight=valid*np.array([1,1,1,.95,.9,.82,.68,.57,.45,.32])
        denom=np.maximum(3.9,weight.sum(-1))
        def core(offset):
            pix=self.indices(u-offset*dz,v+offset*dx)
            return self.paving[pix]
        stripe=.5*core(0)+.25*(core(.31)+core(-.31))
        left=.58*core(1.44)+.42*core(2.22)
        right=.58*core(-1.44)+.42*core(-2.22)
        access=(stripe*weight).sum(-1)/denom
        margin=(np.maximum(left,right)*.65+np.minimum(left,right)*.35)
        contrast=((stripe-margin)*weight).sum(-1)/denom
        near=(stripe[:,:,:4]*valid[:,:,:4]).mean(-1)
        continuous=((stripe>.31)*weight).sum(-1)/denom
        narrow=np.clip((contrast-.065)/.46,0,1)
        support=.39*access+.22*continuous+.14*near+.25*narrow
        support*=np.clip((access+.12)/.65,.43,1)
        support*=np.clip((near+.24)/.54,.6,1)
        support*=np.clip(.67+.66*narrow,.67,1)
        score=support*(1-.12*np.abs(angle.T))
        best=score.argmax(1)
        rows=np.arange(len(x))
        return score[rows,best],narrow[rows,best],access[rows,best]


def frontage(env, index, addresses, x,z,nx,nz):
    """A street is supporting evidence for the side, never a door by itself."""
    address,road,drive=(np.zeros_like(x) for _ in range(3))
    site=env.polygons[index]
    for k in env.network.query(site,predicate="dwithin",distance=46):
        r=env.roads[k]
        if r["k"] not in MAIN|{"service","track"}:
            continue
        line=env.lines[k]
        q=line.interpolate(line.project(site.centroid))
        vx,vz=q.x-x,q.y-z
        distance=np.maximum(.01,np.hypot(vx,vz))
        facing=np.clip(((vx*nx+vz*nz)/distance-.28)/.66,0,1)
        if r["k"] in MAIN:
            road=np.maximum(road,facing*np.clip(1.16-distance/33,0,1))
        else:
            drive=np.maximum(drive,facing*np.clip(1.2-distance/17,0,1))
        if r.get("name","").casefold() in addresses:
            address=np.maximum(address,facing*np.clip(1.15-distance/47,0,1))
    return address,road,drive


def evidence(env, index, tile, rgb):
    b=env.buildings[index]
    samples=sample_ring(b["p"])
    if samples is None:
        return
    wall,t,x,z,nx,nz=samples
    cad,official,addresses=env.registration(b)
    crop=Crop(env,index,tile,rgb)
    paving,contrast,brightness=crop.rays(x,z,nx,nz)
    street,road,service=frontage(env,index,addresses,x,z,nx,nz)
    access=np.maximum.reduce([street,road*.69,service*.85])
    # Leave space for the threshold, two steps and the width of the door.
    clear=np.ones(len(x),dtype=bool)
    for d in (.55,1.12,1.58):
        for lateral in (-.43,0,.43):
            pix=crop.indices(x+nx*d-nz*lateral,z+nz*d+nx*lateral)
            clear &= crop.blocked[pix]==0
    if not clear.any():
        return

    def direction(qx,qz):
        dx,dz=qx-x,qz-z
        return np.hypot(dx,dz),dx*nx+dz*nz,dz*nx-dx*nz

    def open_to(qx,qz):
        # A quarter-metre pixel straddling a wall often includes roof
        # pixels. Start the visibility test 45 cm clear of the threshold.
        a=np.maximum(np.linspace(.05,.96,27)[None,:],
                     np.minimum(.96,.45/np.maximum(.05,np.hypot(qx-x,qz-z)))[:,None])
        ix=crop.indices(x[:,None]*(1-a)+qx*a,z[:,None]*(1-a)+qz*a)
        return ~np.any(crop.blocked[ix],axis=1)

    path,driveway,gate,porch=(np.zeros_like(x) for _ in range(4))
    for qx,qz,ax,az,foot,drive,gap in env.ends[index]:
        distance,normal,side=direction(qx,qz)
        cos=ax*nx+az*nz
        sin=az*nx-ax*nz
        # A path ending short of the building is extended in the direction
        # of its final three metres. A drive often stops alongside a wall.
        extension=np.clip(normal/np.maximum(.3,cos),0,3.8)
        miss=np.abs(side-sin*extension)
        scale=.82+.13*distance if foot else 1.36+.14*distance
        fit=np.exp(-.5*(miss/scale)**2)
        fit*=np.clip((cos+.22)/.92,0,1) if foot else .64+.36*np.maximum(0,cos)
        fit*=np.clip(1.09-distance/(11 if foot else 13),0,1)
        fit*=(normal>-.96)&(distance<gap+3.1)
        fit*=(distance<1.72)|open_to(qx,qz)
        if foot:
            path=np.maximum(path,fit)
        else:
            driveway=np.maximum(driveway,fit*(1 if drive else .79))

    for qx,qz in env.gates:
        if max(abs(qx-b["x"]),abs(qz-b["z"]))>b["l"]*.6+14:
            continue
        distance,normal,side=direction(qx,qz)
        if distance.min()>14:
            continue
        fit=np.exp(-.5*(side/(.9+.11*distance))**2)
        gate=np.maximum(gate,fit*np.clip(1.22-distance/18,0,1)*(normal>.45)*open_to(qx,qz))

    if official and cad.get("use") not in {"1274","1252","1251","1271","1242"}:
        # The register uses LKS-2020. In this small area the LĢIA grid
        # correction to the LKS-92 scene is +5.9 cm east and +8.9 cm south.
        for qx,qz,ax,az,width,depth in projections(official["p"]):
            distance,normal,side=direction(qx+.059,qz+.089)
            same_face=np.clip((nx*ax+nz*az-.77)/.19,0,1)
            fit=np.exp(-.5*(side/np.clip(.22*width,.54,.87))**2)
            fit*=np.exp(-.5*(np.minimum(abs(normal),abs(normal-depth))/1.55)**2)
            fit*=np.clip(1.09-.13*max(width-3,0),.67,1)
            fit*=np.clip(.51+depth*.5,.68,1)
            fit*=distance<4.2
            porch=np.maximum(porch,same_face*fit)
    return dict(wall=wall,t=t,x=x,z=z,clear=clear,access=access,street=street,
                service=service,paving=paving,contrast=contrast,brightness=brightness,
                porch=porch,path=path,driveway=driveway,gate=gate)


def choose(row, ignore_paths=False):
    x,z,t,wall,clear=(row[k] for k in ("x","z","t","wall","clear"))
    access=row["access"]
    paving,contrast,porch=(row[k] for k in ("paving","contrast","porch"))
    path,driveway,gate=(row[k] for k in ("path","driveway","gate"))
    if ignore_paths:
        path=driveway=np.zeros_like(t)
    # Rank by the strongest independent indication of a specific location.
    # A mildly preferred position away from the corner is only a tiebreaker.
    evidence={
        "path":path*.94,
        "driveway":driveway*.79,
        "gate":gate*.66,
        "porch":porch*.72,
        "paving":paving*.73,
    }
    support=np.stack(list(evidence.values()))
    best=np.max(support,axis=0)
    extra=(np.sum(support,axis=0)-best).clip(0,1)
    scores=best+.31*extra+.095*access+.023*(1-2*abs(t-.5))
    scores[~clear]=-1
    # Evaluate eligibility before breaking ties. A broad paved yard may
    # support a mapped path while providing no location cue by itself.
    eligible=(best>=.285)&clear
    eligible &= (best!=evidence["paving"]) | (
        (contrast>=.19)&(paving>=.5)&((extra>=.17)|((access>=.17)&(paving>=.65))))
    eligible &= (best!=evidence["gate"]) | (paving>=.42) | (extra>=.24)
    eligible &= (best!=evidence["driveway"]) | (driveway>=.62) | (paving>=.39) | (porch>=.47)
    eligible &= (best!=evidence["porch"]) | (porch>=.68) | (extra>=.21)
    if not eligible.any():
        return
    i=int(np.where(eligible,scores,-1).argmax())
    source=max(evidence,key=lambda k:evidence[k][i])
    other=scores[wall!=wall[i]].max(initial=0.)
    rival=scores[np.hypot(x-x[i],z-z[i])>2.65].max(initial=0.)
    margin=scores[i]-other
    uniqueness=scores[i]-rival
    if scores[i]<.52 or (margin<.067 and extra[i]<.22 and path[i]<.76):
        return
    if source=="paving" and uniqueness<.08 and extra[i]<.3:
        return
    # A protrusion may be a bay window, and a paved strip may serve a
    # garden. Rank a lone visual cue below a well-aligned mapped path.
    rank=.27+.49*best[i]+.14*extra[i]+.10*access[i]
    rank+=.095*np.clip(margin/.29,0,1)+.055*np.clip(uniqueness/.24,0,1)
    if source in ("porch","paving"):
        rank-=.115*np.clip(1-extra[i]*2.7-access[i]*.72,0,1)
    ceiling={"path":.95,"driveway":.82,"gate":.75,"porch":.85,"paving":.76}
    confidence=min(ceiling[source],rank)
    if confidence<.56:
        return
    return {"wall":int(wall[i]),"t":round(float(t[i]),4),"source":source,
            "confidence":round(float(confidence),3)}


def clear_threshold(env,b,proposal):
    """Reconstruct the exported point, checking the precise vector geometry."""
    k,t=proposal["wall"],proposal["t"]
    ring=np.asarray(b["p"])
    side=ring[(k+1)%len(ring)]-ring[k]
    entry=ring[k]+side*t
    normal=np.array([-side[1],side[0]])/math.hypot(*side)
    if geo.is_ccw(geo.LinearRing(ring)):
        normal=-normal
    first_step=geo.LineString([entry+.04*normal,entry+1.55*normal])
    if len(env.shapes.query(first_step,predicate="intersects")):
        return False
    for k in env.network.query(first_step,predicate="dwithin",distance=5):
        road=env.roads[k]
        if road["k"] in MAIN and first_step.distance(env.lines[k]) < road["w"]*.5:
            return False
    return True


def main():
    env=Neighbourhood()
    groups=defaultdict(list)
    for i,b in enumerate(env.buildings):
        groups[math.floor(b["x"]/SIZE),math.floor(b["z"]/SIZE)].append(i)
    output={}
    diagnostic=Counter()
    for tile,indices in sorted(groups.items()):
        filename=ORTHO/f"{tile[0]}-{tile[1]}.jpg"
        image=cv2.imread(str(filename))
        if image is None or image.shape[:2]!=((SIZE+2*PAD)*PPM,)*2:
            raise ValueError(f"Missing or invalid orthophoto {filename}")
        for idx in indices:
            b=env.buildings[idx]
            row=evidence(env,idx,tile,image)
            if not row:
                continue
            proposal=choose(row)
            if proposal is None or not clear_threshold(env,b,proposal):
                continue
            k=proposal["wall"]
            assert 0<proposal["t"]<1 and 0<=k<len(b["p"])
            assert .55<=proposal["confidence"]<=1
            # If removing the cadastral projection reveals a separately
            # compelling approach on another side, it is ambiguous which
            # entrance the player should see. Retain the game's fallback.
            if proposal["source"]=="porch":
                shadow=choose({**row,"porch":np.zeros_like(row["porch"])})
                if shadow and shadow["wall"]!=k and clear_threshold(env,b,shadow):
                    diagnostic["ambiguous porch"]+=1
                    continue
            output[str(b["i"])]=proposal
            # Compare predictions without path endpoints against the side
            # indicated by a clear path, without treating either as truth.
            if proposal["source"]=="path" and proposal["confidence"]>=.78:
                diagnostic["direct"]+=1
                shadow=choose(row,ignore_paths=True)
                if shadow:
                    diagnostic["secondary"]+=1
                    if shadow["wall"]==k:
                        diagnostic["same wall"]+=1
        del image
    OUT.write_text(json.dumps(output,separators=(",",":"),sort_keys=True),encoding="utf-8")
    print(len(output),"of",len(env.buildings),"including",
          sum(int(i)<0 for i in output),"annexes",Counter(v["source"] for v in output.values()))
    print("Ranking diagnostics",diagnostic)


if __name__=="__main__":
    main()
