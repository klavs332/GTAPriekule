"""Build the small independent ODbL database bundled with the game."""
from extract import *
import math,random
random.seed(114)
bounds=(-1500,-2500,2500,1350)
clip=s.box(*bounds)
# Relation 1898604 contains 2 outer ways (with no highway/landuse keys).
if not os.path.exists('.work/boundary.json'):
    ids=[]
    for o in osmium.FileProcessor('.work/latvia.osm.pbf',osmium.osm.WAY).with_filter(osmium.filter.IdFilter([140227705,1113203107])):
        ids.append([n.ref for n in o.nodes])
    pts={o.id:local(o.lon,o.lat) for o in osmium.FileProcessor('.work/latvia.osm.pbf',osmium.osm.NODE).with_filter(osmium.filter.IdFilter(sum(ids,[])))}
    b=s.line_merge(s.MultiLineString([[pts[j] for j in i] for i in ids]))
    json.dump(s.geometry.mapping(b),open('.work/boundary.json','w'))
border=s.Polygon(json.load(open('.work/boundary.json'))['coordinates'])
assert clip.contains(border)
roads=[]; buildings=[]; zones=[]; fences=[]; trees=[]; stops=[]; walls=[]; blockers=[]; streams=[]
def line(g):
    return [[round(x,2),round(y,2)] for x,y in g.coords]
def parts(geom,types):
    for g in s.get_parts(geom):
        if not g.is_empty and g.geom_type in types:yield g

for ident,t,p in ways:
    if len(p)<2:continue
    path=s.LineString(p)
    if not clip.intersects(path):continue
    road=t.get('highway')
    if t.get('building') and len(p)>3:
        footprint=s.Polygon(p).buffer(0)
        if footprint.area<5:continue
        g=max(s.get_parts(footprint),key=lambda q:q.area)
        rect=list(g.minimum_rotated_rectangle.exterior.coords)
        x,z=g.centroid.coords[0]
        u,v,w=rect[:3]
        if math.dist(u,v)<math.dist(v,w):u,v,w=v,w,rect[3]
        ang=math.atan2(v[1]-u[1],v[0]-u[0])
        long,short=math.dist(u,v),math.dist(v,w)
        kind=t.get('building')
        floors=int(t.get('building:levels',0))
        if not floors:
            if kind=='apartments' or (kind=='yes' and 26<long<82 and 9<short<16 and g.area>330):floors=3 if long<48 else 4
            elif short>15 or long>24 or 'name' in t:floors=2
            else:floors=1
        props=dict(i=ident,x=round(x,2),z=round(z,2),a=round(ang,5),l=round(long,2),w=round(short,2),p=line(g.simplify(.18,preserve_topology=True).exterior)[:-1],n=floors,
            shed=(g.area<53 or kind in ['garages','shed','barn','warehouse','industrial','sports_centre','service']),name=t.get('name',''))
        buildings.append(props)
        walls.append(g)
        blockers.append(g.buffer(.9))
    elif road or t.get('waterway') in ('river','stream','ditch') or t.get('natural')=='tree_row' or 'barrier' in t or t.get('railway') in ['rail','disused']:
        for g in parts(clip.intersection(path),'LineString'):
            if g.length<.2: continue
            if road:
                circle=t.get('junction')=='roundabout'
                width={'primary':7.4,'secondary':7,'unclassified':5.7,'residential':5.6,'living_street':4.8,'service':3.7,'track':3.5,'raceway':12}.get(road,1.55)
                if circle:width=7.8
                elif t.get('oneway')=='yes':width=4.8
                dirt=t.get('surface') in ('unpaved','compacted','gravel','grass','dirt','ground') or road in ('track','raceway')
                roads.append(dict(i=ident,p=line(g),k=road,w=width,name=t.get('name',''),ref=t.get('ref',''),circle=circle,dirt=dirt,bridge=t.get('bridge')=='yes',one=t.get('oneway')=='yes' or circle))
                blockers.append(g.buffer(width*.5+(2.6 if width>=6 else 1.15)))
            elif t.get('natural')=='tree_row':
                for d in range(0,int(g.length),8):trees.append([*map(lambda a:round(a,1),g.interpolate(d).coords[0]),9])
            elif t.get('barrier'):fences.append(line(g))
            else:
                width={'river':5.3,'stream':2.8,'ditch':1.4}.get(t.get('waterway'),0)
                streams.append([line(g),width])
                blockers.append(g.buffer(width/2+1.6))
    elif len(p)>3:
        kind=t.get('landuse') or t.get('natural') or t.get('leisure') or t.get('amenity')
        if kind not in ['wood','scrub','water','forest','park','cemetery','industrial','stadium','pitch','parking','grass','residential','allotments','farmland']:continue
        for g in parts(s.Polygon(p).buffer(0).intersection(clip),'Polygon'):
            if g.area<3:continue
            if kind in ['parking','water','pitch']:blockers.append(g)
            zones.append([kind,line(g.exterior)[:-1]])
for _,t,p in nodes:
    if t.get('natural')=='tree':trees.append(p+[9])
    if t.get('highway')=='bus_stop' and clip.contains(s.Point(p)):stops.append(p)
# Seed incidental vegetation only on clear ground, never on a road or inside a building.
avoid=s.STRtree(blockers)
def clear(point):
    return len(avoid.query(point,predicate='intersects'))==0 and point.distance(s.Point(-300,74))>39
def plant(p,h):
    if clear(p):trees.append([round(p.x,1),round(p.y,1),round(h,1)])
for kind,p in zones:
    if kind not in ['forest','wood','park','residential','cemetery','scrub','allotments']:continue
    g=s.Polygon(p)
    a,b,c,d=g.bounds
    step={'park':11,'residential':20,'scrub':11,'cemetery':16,'allotments':16}.get(kind,10)
    s.prepare(g)
    for _ in range(min(8500,int((c-a)*(d-b)/step**2))):
        x,z=random.uniform(a,c),random.uniform(b,d)
        if s.contains_xy(g,x,z):plant(s.Point(x,z),random.uniform(5,11) if step>=16 else random.uniform(8,16))
for road in roads:
    if road['w']<4 or road['circle'] or road['bridge'] or road['k']=='raceway':continue
    g=s.LineString(road['p'])
    for k in (-1,1):
        for d in range(7,int(g.length),random.choice([14,18,24,30])):
            if random.random()<.30:continue
            q=g.interpolate(d);q2=g.interpolate(d+1)
            a=math.atan2(q2.y-q.y,q2.x-q.x)
            side=k*(road['w']/2+random.uniform(3.2,6.6))
            plant(s.Point(q.x-side*math.sin(a),q.y+side*math.cos(a)),random.uniform(5.5,12))
data=dict(bounds=bounds,roads=roads,zones=zones,buildings=buildings,trees=trees,fences=fences,stops=stops,streams=streams,border=line(border.exterior))
for k,v in data.items():print(k,len(v))
print('Driveable kilometres',round(sum(s.LineString(r['p']).length for r in roads if r['w']>2)/1000,1))
print('Streets',len({r['name'] for r in roads if r['w']>2 and r['name'].endswith(' iela')}))
json.dump(data,open('data/town.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
