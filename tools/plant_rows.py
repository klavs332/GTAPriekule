"""Estimate linear groups of shrubs near buildings from LĢIA class 3–5 heights.
These are vegetation candidates, not parcel boundaries. Run low_plants.py first.
"""
from low_plants import *
from shapely import LineString,Polygon,Point,STRtree
import cv2
town=read('data/town.json')
survey=read('data/facade_survey.json')
buildings=houses+read('data/annexes.json')+[read('data/hospital_wing.json')]
polys=[Polygon(survey.get(str(b['i']),{}).get('outline',b['p'])) for b in buildings]
walls=STRtree(polys)
roads=town['roads']+read('data/street_spans.json')['extra']
travel=STRtree([LineString(r['p']).buffer(.5*r['w']+.79) for r in roads]+
               [Point(p).buffer(4) for p in town['stops']]+
               [LineString(p).buffer(.79) for p in town['fences']])
lines=[]
mapped={}
barriers={tuple(p[0]):tags for _,tags,p in read('.work/area.json')[0] if tags.get('barrier') and p}
types={i:tags.get('fence_type',tags['barrier']) for i,p in enumerate(town['fences'])
       if (tags:=barriers.get(tuple(p[0])))}
def fit(xy,profile):
        centre=xy.mean(axis=0)
        _,axis=np.linalg.eigh(np.cov((xy-centre).T))
        v,s=((xy-centre)@axis).T
        radius=np.quantile(abs(v),.90)
        length=np.ptp(s)
        if length<3.6 or radius>1.17 or radius>.148*length or len(xy)<2.33*length:return
        if np.std(profile)>.64*10 or np.quantile(profile,.74)<9:return
        if np.max(np.diff(np.sort(s)))>1.21:return
        a,b=centre+s.min()*axis[:,1],centre+s.max()*axis[:,1]
        line=LineString([a,b])
        if len(travel.query(line,predicate='intersects')):return
        dist=line.distance(polys[walls.nearest(line)])
        if dist<.94 or dist>24:return
        if abs(centre[0]-15)<38 and abs(centre[1]+805)<35:return
        height=round(float(np.quantile(profile,.78))*.1,2)
        lines.append([*np.round(a,2),*np.round(b,2),height,round(float(np.clip(radius,.33,.83)),2)])

for t in tiles:
    f=work/(t['name']+'.npy')
    if not f.exists():continue
    h=np.load(f)
    # Discard fragments of tree canopies and returns below 70 cm.
    mask=((h>=7)&(h<=30)).astype('uint8')
    mask[cv2.dilate((h>36).astype('uint8'),np.ones((3,3),'uint8'))>0]=0
    close=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((3,3),'uint8'))
    _,label,stats,centres=cv2.connectedComponentsWithStats(close,8)
    for i,(l,u,w,d,area) in enumerate(stats):
        if i==0 or area<13 or max(w,d)<8 or area>1000:continue
        z,x=np.where((label[u:u+d,l:l+w]==i)&mask[u:u+d,l:l+w])
        if len(x)<13:continue
        x+=l;z+=u
        xy=np.column_stack([x,z])*.5+[t['e']-351300+.25,257600-t['n']-999.75]
        centre=xy.mean(axis=0)
        _,axis=np.linalg.eigh(np.cov((xy-centre).T))
        v,s=((xy-centre)@axis).T
        # Along long rows a driveway, bend or branch can defeat a single fit.
        bins=np.floor((s-s.min())/10).astype(int) if np.ptp(s)>18 else np.zeros(len(s))
        for band in np.unique(bins):
            keep=bins==band
            if keep.sum()>=12:fit(xy[keep],h[z,x][keep])
    # Some mapped barriers are vegetation. Keep the existing polyline and
    # require continuous low plant support before changing its material.
    for i,points in enumerate(town['fences']):
        line=LineString(points)
        if line.length<4:continue
        samples=np.array([line.interpolate(j).coords[0] for j in np.arange(.25,line.length,.5)])
        pixels=((samples-[t['e']-351300,257600-t['n']-1000])*2).astype(int)
        if pixels.min()<1 or pixels.max()>=1999:continue
        x,z=pixels.T
        profile=np.max([h[z+dz,x+dx] for dz in range(-1,2) for dx in range(-1,2)],axis=0)
        valid=profile[(profile>=7)&(profile<26)]
        if len(valid)>.72*len(x) and np.std(valid)<5:
            mapped[str(i)]=round(float(np.median(valid))/10,2)
print('Mapped OSM',mapped)
print('rows',len(lines),'length (m)',round(sum(np.linalg.norm(np.subtract(r[:2],r[2:4])) for r in lines)))
print('nearby', [r for r in lines if abs(r[0]+174)<9 and abs(r[1]+1054)<20 or abs(r[0]+278)<21 and abs(r[1]-62)<21])
Path('data/plant_rows.json').write_text(json.dumps(dict(rows=lines,mapped=mapped,barriers=types),separators=(',',':')),'utf-8')
