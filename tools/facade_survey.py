"""Join the open VZD building-element and footprint records to the local game.
No street imagery is read by this tool. Run after cadastre.py and annexes.py.
"""
from pathlib import Path
import collections, json, zipfile, math, sys
sys.path.insert(0,'.work/python')
from lxml import etree
import shapely as geo
from shapely import Polygon,LineString,STRtree,Point
from shapely.affinity import translate

def read(path):
    return json.loads(Path(path).read_text('utf-8'))

town=read('data/town.json')
buildings=town['buildings']+read('data/annexes.json')
registry=read('data/cadastre.json')
shapes={k['source']:k for k in read('.work/cadastre/priekule.json')}
for b in buildings:
    if b['i']>0:b['cad']=registry.get(str(b['i']),{})
wanted={h['cad']['source'] for h in buildings if h['cad']}
def raw_building_data():
    fields={}
    with zipfile.ZipFile('.work/cadastre/0027000_building.zip') as archive:
        for member in archive.namelist():
            if not member.endswith('.xml'):continue
            with archive.open(member) as f:
                for _,obj in etree.iterparse(f,events=('end',),tag='{*}BuildingItemData'):
                    n=obj.findtext('.//{*}BuildingCadastreNr')
                    if n in wanted:
                        entry={'name':(obj.findtext('.//{*}BuildingName') or '').strip().lower()}
                        for e in obj.findall('.//{*}ConstructionDataList'):
                            k=e.findtext('{*}BuildingElementName')
                            materials=[m.text for m in e.findall('.//{*}MaterialKindName') if m.text]
                            if k=='Fasāde':entry['finish']=materials
                            if k=='Pamati':entry['base']=materials
                        fields[n]=entry
                    obj.clear()
                    while obj.getprevious() is not None: del obj.getparent()[0]
    return fields

def category(h,name):
    use=h['cad'].get('use')
    for key,words in {
       'greenhouse':['siltumnīc'],'garage':['garāž','garaž','garāz'],
       'cellar':['pagrab'],'barn':['kūts','klēts','šķūn','nojume','lopu'],
       'utility':['transformator','katlu māj','sūkņu','ūdenstorn'],
       'shop':['veikal','kafejn','aptiek','tirgotav','ēdnīc'],
       'workshop':['darbnīc','noliktav','ražotn','fabrik','angār','ceptuv']
    }.items():
        if any(s in name for s in words):return key
    if use in ('1110','1121'):return 'house'
    if use in ('1122','1130'):return 'flats'
    if use in ('1263','1264','1261','1220','1265','1262'):return 'public'
    if use in ('1230','1211'):return 'shop'
    if use in ('1251','1252','1271'):return 'workshop'
    if use=='1242':return 'garage'
    if use=='1274' or h['shed']:return 'outbuilding'
    if h.get('kind')=='apartments' or h['n']>2:return 'flats'
    return 'house' if h['l']*h['w']>=56 else 'outbuilding'

def finish(mats):
    s=' '.join(mats).lower()
    for word,kind in [('apmetum','plaster'),('koka','wood'),('metāla','metal'),('ruberoīd','felt'),('krāsojum','paint')]:
        if word in s:return kind

def base(mats):
    s=' '.join(mats).lower()
    for word,kind in [('akmens','stone'),('beton','concrete'),('ķieģ','brick'),('koka','wood')]:
        if word in s:return kind

def edges(p):return zip(p,p[1:]+p[:1])
objects=[Polygon(h['p']) for h in buildings]
existing=STRtree(objects)
roads=STRtree([LineString(r['p']).buffer(r['w']*.5+(.57 if r['w']>2 else .16)) for r in town['roads']+read('data/street_spans.json')['extra']])
oldShapes=set([627441591,627441600,627441605,198035673,627762239,627762242,659613528,1557309772,
               627441601,627441594,627441603,663984062,170649898,659223427,
               627441583,627441582,627441579,627441576,627441577,627441584,627441578,627441588,
               627441587,654335476,654335481,654335486,654335461,654335469])
def refine(h,index):
    # Reject ambiguous many-to-one joins. Preserve survey orientation/scale,
    # allowing only bounded translations for map registration. Simplify
    # sub-brick steps and require actual changes in the facade profile.
    row=shapes.get(h['cad'].get('source'))
    if not row or h['i']<0 or h['i'] in oldShapes or row['holes'] or len(row['matched'])!=1:return
    p=objects[index];q=Polygon(row['p']).simplify(.22)
    if not q.is_valid or not p.is_valid or not .63<q.area/p.area<1.38:return
    if len(q.exterior.coords)<=len(h['p'])+1:return
    if q.intersection(p).area/min(p.area,q.area)<.53:return
    sx,sz=p.centroid.x-q.centroid.x,p.centroid.y-q.centroid.y
    if math.hypot(sx,sz)>3.8:return
    choices=[translate(q,f*sx,f*sz) for f in (0,.5,1)]
    q=max(choices,key=lambda a:a.intersection(p).area-.1*a.centroid.distance(choices[0].centroid))
    if q.hausdorff_distance(p)>min(4.5,max(h['w']*.42,2.1)):return
    if len(roads.query(q,predicate='intersects')):return
    if any(i!=index for i in existing.query(q.buffer(.23),predicate='intersects')):return
    if any(q.distance(k)<.22 for k in accepted):return
    outline=[[round(x,2),round(z,2)] for x,z in q.exterior.coords[:-1]]
    if any(math.dist(a,b)<.31 for a,b in edges(outline)):return
    if not Polygon(outline).is_valid:return
    accepted.append(q)
    return outline

raw=raw_building_data()
accepted=[]
result={}
for i,h in enumerate(buildings):
    ref=h['cad'].get('source')
    data=raw.get(ref,{})
    item={'role':category(h,data.get('name',''))}
    if data.get('name'):item['vzd']=True
    if h['i']<0 and ref.startswith('6415') and h['cad'].get('use') in ('1110','1121','1122','1130','1211','1261','1264','1272'):
        if shapes[ref].get('address'):item['address']=shapes[ref]['address']
    for name,get in [('base',base),('finish',finish)]:
        value=get(data.get(name,[]))
        if value:item[name]=value
    shape=refine(h,i)
    if shape:item['outline']=shape
    result[str(h['i'])]=item

# Find party walls so windows and outside entrances don't face another
# wall in a narrow gap. Keep this in the original (unreversed) indexing.
polys=[Polygon(result[str(h['i'])].get('outline',h['p'])) for h in buildings]
neighbours=STRtree(polys)
for i,h in enumerate(buildings):
    item=result[str(h['i'])]
    p=item.get('outline',h['p'])
    sign=-1 if polys[i].exterior.is_ccw else 1
    for k,(a,b) in enumerate(edges(p)):
        l=math.dist(a,b)
        if l<1.5:continue
        nx=sign*(a[1]-b[1])/l
        nz=sign*(b[0]-a[0])/l
        hidden=0
        for t in (.2,.5,.8):
            x=a[0]+(b[0]-a[0])*t
            z=a[1]+(b[1]-a[1])*t
            s=LineString([(x,z),(x+nx*1.35,z+nz*1.35)])
            if any(j!=i for j in neighbours.query(s,predicate='intersects')):hidden+=1
        if hidden>=2:item.setdefault('party',[]).append(k)

# A low wing can make the tenth percentile too low for the main building.
# Require a real gap in the vertical distribution and a majority high roof.
from chimneys import source as lidar_samples
import numpy as np
meas=read('data/survey.json')['buildings']
corrected=[]
for h,fit,points in lidar_samples():
    key=str(h['i'])
    m=meas.get(key,h.get('measure',{}))
    levels=(registry.get(key) or h.get('cad') or {}).get('floors') or 1
    if fit or len(points)<90 or h['i'] in oldShapes or h['i']==-64150030024001 or levels<2:continue
    threshold=levels*2.39+.575
    if not m.get('eaves') or m['eaves']>=threshold:continue
    y=np.sort(points[:,2]);n=len(y)
    # Reject isolated low returns and small rooftop structures.
    a,b=int(.065*n),int(.485*n)
    k=a+np.argmax(np.diff(y[a:b]))+1
    if y[k]-y[k-1]<.81:continue
    eave=round(float(np.quantile(y[k:],.056)),2)
    if threshold<eave<m['height'] and eave-m['eaves']>1.3:
        result[key]['mainEave']=eave
        if h['i']==658620068:result[key]['hip']=True
        corrected.append((key,eave))
print('Upper roofs',corrected)

print('Entries',len(result),'roles',collections.Counter(d['role'] for d in result.values()))
for field in ('outline','base','vzd','finish','party'):
    print(field,sum(field in d for d in result.values()))
Path('data/facade_survey.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),'utf-8')

# Omitted by the automated annex screen as the paved service way lies
# 0.70 m from its wall. The 4,131 interior LAS roof returns confirm the wing.
wing=shapes['64150080012002']
assert not len(roads.query(Polygon(wing['p']),predicate='intersects'))
Path('data/hospital_wing.json').write_text(json.dumps(dict(
    i=-64150080012002,x=-268.7,z=-248.5,l=51.3,w=24.5,a=.167,n=3,
    name='Priekules slimnīca · dienvidu korpuss',kind='hospital',address=wing['address'],
    shop='',shed=False,p=wing['p'],measure=dict(height=16.22,eaves=13.1,roof='pitched'),
    cad={k:wing[k] for k in ('source','year','floors','wall','roof','use')}),
    ensure_ascii=False,separators=(',',':')),'utf-8')
