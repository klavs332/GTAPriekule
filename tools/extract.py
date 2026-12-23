"""One-time regional OSM import. Run from the repository root."""
import sys,json,os
sys.path.insert(0,'.work/python')
import osmium
from pyproj import Transformer
from collections import Counter
import shapely as s

# LKS-92 metres; +x east +z south. Stay well outside administrative limits.
origin=(351300,257600)
project=Transformer.from_crs(4326,3059,always_xy=True).transform
def local(lon,lat):
    x,y=project(lon,lat)
    return [round(x-origin[0],2),round(origin[1]-y,2)]
def near(p):
    return 56.407<p.lat<56.472 and 21.535<p.lon<21.648

def read_osm():
    ways=[]; nodes=[]
    source='.work/latvia.osm.pbf'
    data=osmium.FileProcessor(source).with_locations('sparse_mem_array').with_filter(osmium.filter.KeyFilter('highway','building','boundary','waterway','landuse','natural','railway','barrier','amenity','leisure','man_made','historic','tourism','water','place'))
    for o in data:
        if o.is_way():
            if len(o.nodes)<2 or not o.nodes[0].location.valid():continue
            if not near(o.nodes[0]) and not (len(o.nodes)>5 and any(near(n) for n in list(o.nodes)[::8] if n.location.valid())):continue
            ways.append([o.id,dict(o.tags),[local(n.lon,n.lat) for n in o.nodes if n.location.valid()]])
        elif o.is_node() and near(o):
            nodes.append([o.id,dict(o.tags),local(o.lon,o.lat)])
        elif o.is_relation() and o.tags.get('name')=='Priekule' and o.tags.get('boundary'):
            print(o.id,dict(o.tags),[m.ref for m in o.members])
    with open('.work/area.json','w',encoding='utf-8') as f:json.dump([ways,nodes],f,ensure_ascii=False)

if __name__=='__main__' and not os.path.exists('.work/area.json'):read_osm()
ways,nodes=json.load(open('.work/area.json',encoding='utf-8'))
if __name__=='__main__':
    print(len(ways),len(nodes))
    for k in ['building','highway','landuse','natural','barrier']:
        print(k,Counter(t[k] for _,t,p in ways if k in t))
    print(sorted(set(t['name'] for _,t,p in ways if 'highway' in t and 'name' in t)))
    for i,t,p in ways:
        if t.get('building') and ('name' in t or t.get('amenity')):print(i,t['building'],t.get('name'),p[0])
