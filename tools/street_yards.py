"""Street-facing portions of residential parcels and groups of low shrubs.
Run after front_paths, low_plants and plant_rows. Local LKS-92 metre grid.
VZD open parcels indicate boundaries only. Fence type, presence and openings
without a visible access road are estimates. Vegetation is from LĢIA LiDAR.
"""
from pathlib import Path
import io, json, zipfile, sys
sys.path.insert(0, ".work/python")
import cv2
import numpy as np
import shapefile
import shapely as geo

def read(f):
    return json.loads(Path(f).read_text('utf8'))

town=read('data/town.json')
survey=read('data/facade_survey.json')
addresses=read('data/addresses.json')['records']
houses=town['buildings']+read('data/annexes.json')+[read('data/hospital_wing.json')]
roads=town['roads']+read('data/street_spans.json')['extra']
paths=read('data/front_paths.json')
def polygon(b):
    return geo.Polygon(survey.get(str(b['i']),{}).get('outline',b['p'])).buffer(0)

walls=[polygon(b) for b in houses]
streets=geo.union_all([geo.LineString(r['p']) for r in roads if r['name'] in ('Baznīcas iela','Aizputes iela')])
zone=streets.buffer(43).intersection(geo.box(-340,-855,715,29))
near=lambda g: zone.intersects(g)
occupied=[g.buffer(.85) for g in walls if near(g)]
occupied.extend(geo.LineString(r['p']).buffer(r['w']*.5+(.95 if r['w']<4 else 1.65))
                for r in roads+paths if near(geo.LineString(r['p'])))
occupied.extend(geo.LineString(p).buffer(1.05) for p in town['fences'] if near(geo.LineString(p)))
occupied.extend(geo.LineString([(x,z),(u,v)]).buffer(r+.55)
    for x,z,u,v,h,r in read('data/plant_rows.json')['rows'] if near(geo.Point(x,z)))
occupied.extend(geo.Point(t[:2]).buffer(.62) for t in read('data/survey.json')['trees'] if near(geo.Point(t[:2])))
avoid=geo.union_all(occupied)
geo.prepare(avoid)
# Residential plots only. Leave shops, the church, factory yards and the
# river access open. Don't mark every division between adjacent gardens.
parcels=[]
with zipfile.ZipFile('.work/cadastre/0027000_kk_shp.zip') as archive:
    for folder in ('6415003','6415006','6415008','6415001','6415002'):
        filename='ExportCadGroup_'+folder+'/KKParcel.shp'
        sf=shapefile.Reader(shp=io.BytesIO(archive.read(filename)))
        for s in sf.iterShapes(bbox=(350970,257590,351990,258455)):
            if not s.points:continue
            end=s.parts[1] if len(s.parts)>1 else len(s.points)
            p=geo.Polygon([(x-351300,257600-y) for x,y in s.points[:end]]).buffer(0)
            if p.geom_type=='Polygon' and near(p) and p.area<6200:parcels.append(p)
fences=[]
seen=set()
for b in houses:
    i=b['i']
    if i==659613515:continue  # shares the church grounds
    # Keep open lawns in front of flats. Use a short selection of detached
    # house boundaries, not all parcel divisions as physical barriers.
    if i not in (659613522,659613531,659613538,659613541,659613544,659613553,659613554):continue
    addr=addresses.get(str(i),['',b.get('address','')])[1]
    if not addr.startswith(('Baznīcas iela ','Aizputes iela ')):continue
    if b['x']>200 or not -851<b['z']<-170:continue
    if survey.get(str(i),{}).get('role') not in ('house','flats'):continue
    pt=geo.Point(b['x'],b['z'])
    if streets.distance(pt)>46:continue
    lot=next((p for p in parcels if p.contains(pt)),None)
    if lot is None or lot in seen:continue
    seen.add(lot)
    limit=11.8 if addr.startswith('Baz') else 13
    parts=[]
    for a,d in zip(lot.exterior.coords, list(lot.exterior.coords)[1:]):
        line=geo.LineString([a,d])
        if line.length<.88:continue
        da,dd=map(lambda p:streets.distance(geo.Point(p)),(a,d))
        if max(da,dd)>limit or abs(da-dd)>line.length*.55:continue
        parts.append(line)
    if not parts:continue
    front=geo.line_merge(geo.MultiLineString(parts))
    # A mapped entrance takes priority. Allow a car-sized gate on plots
    # without a surveyed driveway across this line.
    opening=geo.GeometryCollection()
    links=[geo.LineString(p['p']) for p in paths+roads if p.get('i')==i or p.get('k')=='service']
    if not any(front.distance(line)<2 for line in links):
        longest=max(geo.get_parts(front),key=lambda l:l.length)
        gate=longest.interpolate(.76 if i%2 else .24,normalized=True)
        opening=gate.buffer(2.15)
    for part in geo.get_parts(front.difference(avoid).difference(opening)):
        if part.length<2.1:continue
        fences.append([i,[[round(x,2),round(z,2)] for x,z in part.coords]])
    print(addr,round(front.length,1),round(sum(geo.LineString(p).length for j,p in fences if i==j),1))

shrubs=[]
for t in read('.work/claude_lidar/tiles.json'):
    x0,z0=t['e']-351300,257600-t['n']-1000
    f=Path('.work/lowplants')/(t['name']+'.npy')
    if not f.exists() or not near(geo.box(x0,z0,x0+1000,z0+1000)):continue
    h=np.load(f)
    # Reject isolated returns and any clusters underneath tall crowns.
    mask=((h>=7)&(h<=33)).astype('uint8')
    mask[cv2.dilate((h>36).astype('uint8'),np.ones((3,3),'uint8'))>0]=0
    support=cv2.boxFilter(mask,-1,(3,3),normalize=False)
    peaks=np.where((support>=4)&(mask>0),h,0).astype('uint8')
    iz,ix=np.where((peaks>8)&(peaks==cv2.dilate(peaks,np.ones((5,5),'uint8'))))
    for j in np.argsort(-peaks[iz,ix]):
        x,z=x0+ix[j]*.5+.25,z0+iz[j]*.5+.25
        pt=geo.Point(x,z)
        if not near(pt) or avoid.intersects(pt):continue
        if any((x-u)**2+(z-v)**2<1.53 for u,v,*_ in shrubs):continue
        height=round(float(peaks[iz[j],ix[j]])*.1,1)
        radius=round(min(1.24,.32+height*.31),2)
        shrubs.append([x,z,height,radius])
print(len(fences),'runs',round(sum(geo.LineString(p).length for i,p in fences)),'m,',len(shrubs),'shrub clusters')
Path('data/street_yards.json').write_text(json.dumps(dict(fences=fences,shrubs=shrubs),separators=(',',':')),'utf8')
