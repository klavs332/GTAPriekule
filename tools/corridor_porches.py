"""VZD wall projections for the Priekule corridor, in game metres.

Run python -B tools/corridor_porches.py --sample at the project root once,
then omit --sample to reuse the extracted laser samples. Prerequisites
are cadastre.py, facade_survey.py, entrances.py and the OSM import. Optional
LAS measurements use LĢIA class 6 roof returns over the extracted area.

The face index and t use survey.outline or the unmodified OSM/annex ring.
For an embedded feature the edge is its OUTSIDE face and the feature is
already part of the footprint. A new projection starts at the host wall.
All polygons start at the outer edge, parallel to the indexed wall. VZD
captures building outlines, not room usage, glazing or step counts. The
labels describe the likely massing, with door placement a separate cue.
"""
import json
import math
import os
from pathlib import Path
import sys
sys.path.insert(0,'.work/python')
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
import shapely as geo

OUT=Path('data/corridor_porches.json')
WORK=Path('.work/corridor-porches')
def read(name):
    return json.loads(Path(name).read_text('utf-8'))

# Primary projections and additional wings, individually matched to
# visible changes of wall plane. Width follows the actual surveyed edge.
# The two inset corners are the returns into the main plane. For corners
# that continue along a whole side, mark the measured return in metres.
BUILT={
    627441569: [(1,'annex',2.50)],                   # Aizputes 21, west
    627441580: [(3,'annex',1.30)],                   # Aizputes 23
    659613517: [(2,'annex',2.65),(7,'porch',1.95)], # Baznīcas 7
    659613521: [(4,'porch',1.78),(11,'annex',2.84)],# Baznīcas 9
    659613531: [(2,'porch',1.38)],                   # Baznīcas 11
    659613532: [(3,'annex',4.08)],                   # Aizputes 12
    659613534: [(1,'porch',1.98)],                   # Baznīcas 1
    659613540: [(2,'annex',2.36)],                   # Baznīcas 20
    659613541: [(3,'annex',3.08)],                   # Baznīcas 5
    659613555: [(4,'annex',1.45),(8,'annex',1.45)], # Baznīcas 4, tall bays
    -64150060021005: [(3,'annex',2.65)],             # Baznīcas 8
}

# For simpler wall rings, project the measured OUTER cadastral face back
# to the parallel wall, keeping the cadastral width. Limit the depth to
# both the surveyed return and the unoccupied space outside the game wall.
# Each tuple gives the host edge, VZD edge, return depth and probable use.
ADDED={
    659613538: [(1,3,2.79,'porch')],                  # Baznīcas 24
    659613554: [(2,3,1.95,'porch'),(1,9,1.50,'annex')], # Baznīcas 12
    659613522: [(1,2,2.93,'annex')],                  # Baznīcas 10
    659613544: [(0,7,2.96,'annex')],                  # Baznīcas 18
}

def frame(ring,k):
    a=np.array(ring[k]); b=np.array(ring[(k+1)%len(ring)])
    length=math.dist(a,b)
    tangent=(b-a)/length
    outside=tangent[::-1]*[-1,1]
    if geo.Polygon(ring).exterior.is_ccw:
        outside=-outside
    return a,tangent,outside,length

def record(ring,edge,t,width,depth,kind,embedded,evidence):
    a,axis,n,length=frame(ring,edge)
    mid=a+t*length*axis
    if not embedded:
        mid+=n*depth
    face=np.array([mid-axis*width/2,mid+axis*width/2])
    p=np.vstack([face,face[::-1]-n*depth])
    return dict(edge=edge,t=round(t,4),kind=kind,width=round(width,2),
                depth=round(depth,2),p=p.round(2).tolist(),embedded=embedded,
                height=None,evidence=evidence)

def proposals(key,ring,cad,entrance):
    if key==627441553:                                   # Aizputes 19
        # A low southern wing has a narrow bump on its far wall. Take
        # the two outside corners rather than just one side of the bump.
        a,axis,n,length=frame(ring,1)
        p,q=np.array(cad['p'])[14],np.array(cad['p'])[19]
        width=math.dist(p,q)
        center=np.clip(((p+q)*.5-a)@axis,width*.5,length-width*.5)
        yield record(ring,1,center/length,width,5.27,'annex',False,['VZD'])
    for edge,kind,d in BUILT.get(key,[]):
        length=frame(ring,edge)[3]
        yield record(ring,edge,.5,length,d,kind,True,['VZD'])
    for edge,k,depth,kind in ADDED.get(key,[]):
        a,axis,n,length=frame(ring,edge)
        p,u,_,width=frame(cad['p'],k)
        if abs(axis@u)<.955 or width>length:
            continue
        mid=p+u*width*.5
        offset=(mid-a)@n
        if not .65<offset<depth+1.5:
            continue
        d=min(depth,offset)
        centre=np.clip((mid-a)@axis,width*.5,length-width*.5)
        evidence=['VZD']
        if entrance and entrance['source']=='porch' and entrance['wall']==edge:
            centre=np.clip(entrance['t']*length,width*.5,length-width*.5)
        yield record(ring,edge,centre/length,width,d,kind,False,evidence)
    # A short threshold at a well-supported access point. No assumed
    # number of risers or railings. Width/depth use modelling defaults.
    if key in (659613504,627441569) and entrance:
        edge,t=entrance['wall'],entrance['t']
        if key==627441569:
            edge,t=5,1-t
        yield record(ring,edge,t,1.55,1.06,'steps',False,
                     ['OSM'] if entrance['source']=='path' else ['ortho'])

def fetch_laser():
    # LĢIA open data. Source links from the tile index compiled by lidar.py.
    # Each LAS is streamed to a temporary file before corridor filtering.
    import laspy, requests
    from tempfile import TemporaryFile
    work=Path('.work/corridor-porches')
    work.mkdir(parents=True,exist_ok=True)
    for tile in read('.work/claude_lidar/tiles.json'):
     if tile['name'] not in ('3141-21-32','3141-21-42'):continue
     out=work/(tile['name']+'.npz')
     if out.exists(): continue
     pts=[]
     with TemporaryFile(dir=work) as f:
      with requests.get(tile['url'],stream=True,timeout=45) as r:
       r.raise_for_status()
       for blk in r.iter_content(2**19):f.write(blk)
      f.seek(0)
      las=laspy.open(f)
      for cloud in las.chunk_iterator(200000):
       x=cloud.x-351300;z=257600-np.array(cloud.y)
       mask=((x>-280)&(x<-70)&(z>-875)&(z<-35))|((x>-200)&(x<250)&(z>-475)&(z<-240))
       pts.append(np.c_[x[mask],z[mask],np.array(cloud.z)[mask],np.array(cloud.classification)[mask]].astype('float32'))
     np.savez_compressed(out,p=np.concatenate(pts))
     print(out)

def clouds():
    for file in sorted(WORK.glob('3141-*.npz')):
        raw=np.load(file)['p']
        yield raw[(raw[:,3]==2)|(raw[:,3]==6)]

def height(item,points,ground):
    if item['kind']=='steps' or not len(ground):
        return
    # Keep well away from overlapping eaves on broad wings. Narrow
    # projections only support the smaller inset at this scan density.
    margin=1.5 if min(item['width'],item['depth'])>4.5 else .17
    inside=geo.Polygon(item['p']).buffer(-margin)
    z=points[geo.contains_xy(inside,*points[:,:2].T),2]-np.median(ground)
    if len(z)<5 or np.median(z)<2.05 or np.percentile(z,85)-np.percentile(z,15)>2.0:
        return
    item['height']=round(float(np.median(z)),2)
    item['evidence'].append('LiDAR')

def main():
    town=read('data/town.json')
    buildings=town['buildings']+read('data/annexes.json')
    survey=read('data/facade_survey.json')
    cadastre=read('data/cadastre.json')
    official={i['source']:i for i in read('.work/cadastre/priekule.json')}
    entrances=read('data/entrances.json')
    rings=[survey[str(b['i'])].get('outline',b['p']) for b in buildings]
    footprints=[geo.Polygon(r) for r in rings]
    shapes=geo.STRtree(footprints)
    roads=geo.STRtree([geo.LineString(r['p']).buffer(r['w']*.5)
                       for r in town['roads'] if r['k'] not in ('path','footway','steps')])
    data=list(clouds())
    output={}
    for j,b in enumerate(buildings):
        key=b['i']
        if key not in set(BUILT)|set(ADDED)|{659613504,627441553}:
            continue
        src=cadastre.get(str(key),b.get('cad',{}))
        cad=official[src['source']]
        parts=[]
        local=[]
        for points in data:
            select=(np.abs(points[:,0]-b['x'])<22)&(np.abs(points[:,1]-b['z'])<22)
            local.append(points[select])
        for item in proposals(key,rings[j],cad,entrances.get(str(key))):
            poly=geo.Polygon(item['p'])
            overlap=poly.intersection(footprints[j]).area/poly.area
            if item['embedded'] and overlap<.92 or not item['embedded'] and overlap>.025:
                continue
            if any(k!=j for k in shapes.query(poly,predicate='intersects')):
                continue
            if len(roads.query(poly,predicate='intersects')):
                continue
            if data:
                pts=np.vstack(local)
                height(item,pts[pts[:,3]==6],pts[pts[:,3]==2,2])
            parts.append(item)
        if parts:
            first=parts[0]
            if len(parts)>1:
                first['extra']=parts[1:]
            output[key]=first
            print(cad['address'],[(p['edge'],p['width'],p['depth'],p['height']) for p in parts])
    OUT.write_text(json.dumps(output,separators=(',',':'))+'\n','utf-8')
    print(len(output),'buildings')

if __name__=='__main__':
    if '--sample' in sys.argv:
        fetch_laser()
    main()
