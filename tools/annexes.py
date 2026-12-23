"""Locate additional current VZD footprints with a second, independent roof observation."""
from pathlib import Path
import math,json,collections,sys
import roof_fit,lidar,shapely
from shapely.geometry import Polygon,LineString
from shapely.strtree import STRtree
import numpy as np
from aerial import sample,tile

read=lambda f:json.loads(Path(f).read_text('utf-8'))
# All new extraction is isolated from the earlier LiDAR producer's workspace.
work=Path('.work/annexes')
work.mkdir(parents=True,exist_ok=True)
lidar.LAS=work
lidar.DTM=work/'terrain'
town=read('data/town.json')
source=read('.work/cadastre/priekule.json')
roads=STRtree([LineString(r['p']).buffer(r['w']/2+(.78 if r['w']>=2 else .2)) for r in town['roads'] if len(r['p'])>1])
walls=STRtree([Polygon(b['p']).buffer(.14) for b in town['buildings']])
candidates={}
for row in source:
    if row['overlaps'] or row['area']<13 or row['holes'] or not row['floors']:continue
    p=Polygon(row['p'])
    if not p.is_valid or p.is_empty or not p.within(shapely.box(-1490,-2490,2490,1340)):continue
    if len(roads.query(p,predicate='intersects')) or len(walls.query(p,predicate='intersects')):continue
    m=p.minimum_rotated_rectangle
    q=np.array(m.exterior.coords);v=np.diff(q,axis=0);lens=np.linalg.norm(v,axis=1)
    if min(lens)<2.1:continue
    vec=v[np.argmax(lens)]
    b=dict(i=-int(row['source']),p=[list(t) for t in p.simplify(.035).exterior.coords[:-1]],x=round(m.centroid.x,2),z=round(m.centroid.y,2),l=round(max(lens),2),w=round(min(lens),2),a=round(math.atan2(vec[1],vec[0]),6),n=row['floors'],shed=row['use'] in ('1271','1274','1242','1252'),name='',kind='annex',address='',shop='',cad={k:row[k] for k in ('source','year','floors','wall','roof','use')})
    candidates[str(b['i'])]=(b,Polygon([(351300+x,257600-z) for x,z in b['p']]))
print(len(candidates),'non-overlapping outlines',flush=True)
series=[]
for t in read('.work/claude_lidar/tiles.json'):
    x,y=t['e'],t['n']
    box=shapely.box(x,y,x+1000,y+1000)
    picks=[(i,p) for i,(b,p) in candidates.items() if p.intersects(box)]
    if picks:series.append((t,picks))
records={}
for t,picks in sorted(series,key=lambda p:-len(p[1])):
    path=work/(t['name']+'.json')
    if not path.exists():
        if '--cached' in sys.argv:continue
        print(t['name'],len(picks),'new candidates',flush=True)
        try:
            stats=lidar.process(t,picks)
            lidar.write_json(path,stats['buildings'])
        finally:
            # One locally downloaded LAS file per tile, discarded after use.
            (work/(t['name']+'.las')).unlink(missing_ok=True)
    for k,data in read(path).items():
        r,g=records.setdefault(k,([],[]))
        r.extend(data['roof']);g.extend(data['ground'])
groups=collections.defaultdict(list)
out=[]
for k,(roof,ground) in records.items():
    if k not in candidates:continue
    b,p=candidates[k]
    estimate=lidar.building_result(p,roof,ground)
    if not estimate or estimate['height']<2.1 or len(roof)/p.area<.82:continue
    b['measure']=estimate
    fit=roof_fit.analyse(b,roof,ground)
    if isinstance(fit,dict):b['fit']=fit
    groups[int(b['x']//600),int(b['z']//600)].append(b)
    out.append(b)
for (i,j),g in groups.items():
    im=tile(i,j)
    for b in g:b['roofColor']=sample(im,i,j,b)
out.sort(key=lambda b:b['i'])
print('Surveyed additional buildings',len(out),'including',sum('fit' in b for b in out),'fitted planes',collections.Counter(b['cad']['use'] for b in out))
if out:lidar.write_json(Path('data/annexes.json'),out)
