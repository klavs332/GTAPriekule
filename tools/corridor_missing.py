"""Verify three disputed Baznīcas iela sites and emit new footprints only.

Run python -B tools/corridor_missing.py after the cached VZD import,
the aerial imagery pass and corridor_porches.py --sample. All inputs are
local. The game receives an array compatible with annexes.json. Evidence
is kept separately to avoid publishing the raw orthophotography or LAS.

VZD building/parcel/address data: data.gov.lv, Kadastra informācijas
sistēmas atvērtie dati. LĢIA class 6 laser samples and 25 cm orthophotos
from cycle 6. Existing object 659613556 is from OpenStreetMap.
"""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import io
import json
import math
import struct
import sys
import zipfile
from pathlib import Path
sys.path.insert(0,'.work/python')
import numpy as np
import shapefile
import shapely as geo
from shapely.affinity import affine_transform
from PIL import Image
from cadastre import records

OUT=Path('data/corridor_missing.json')
WORK=Path('.work/corridor-missing')
CACHE=Path('.work/cadastre')
def read(path):
    return json.loads(Path(path).read_text('utf-8'))


def register():
    """Keep structural and geometrical fields only."""
    data={}
    for row in records('Address'):
        code=row.findtext('.//{*}ObjectCadastreNr')
        if code!='64150060136':
            continue
        if any(a.findtext('{*}Street')=='Baznīcas iela' and
               a.findtext('{*}House')=='17' for a in row.findall('{*}AddressData')):
            data['17']={'parcel':code}
    for row in records('Building'):
        code=row.findtext('.//{*}BuildingCadastreNr')
        if code not in ('64150060024001','64150060184001'):
            continue
        fields={tag:row.findtext('.//{*}'+tag) for tag in
                ('BuildingName','BuildingSurveyDate','BuildingConstrArea','NonlivingInteriorArea')}
        names=row.findall('.//{*}AmountKindName')
        quantities=row.findall('.//{*}BuildingAmountQuantity')
        for field,amount in zip(names,quantities,strict=True):
            if field.text in ('Augstums','Būvtilpums'):
                fields[field.text]=float(amount.text)
        data['3' if code=='64150060024001' else '13']=fields
    return data


def parcel(code):
    """The address at 17 is attached to the parcel rather than a building."""
    with zipfile.ZipFile(CACHE/'0027000_kk_shp.zip') as archive:
        for name in archive.namelist():
            if not name.endswith('/KKParcel.shp'):
                continue
            with archive.open(name) as stream:
                x,y,X,Y=struct.unpack_from('<dddd',stream.read(68),36)
            if not x<351408<X or not y<258021<Y:
                continue
            parts={e:io.BytesIO(archive.read(name[:-3]+e)) for e in ('shp','shx','dbf')}
            with shapefile.Reader(**parts) as reader:
                for item in reader.iterShapeRecords(bbox=[351400,258010,351420,258030]):
                    if item.record.CODE==code:
                        poly=geo.geometry.shape(item.shape.__geo_interface__)
                        return affine_transform(poly,[1,0,0,-1,-351300,257600])
    raise ValueError('Parcel not found')


def measure(shape,clouds):
    x,z=shape.centroid.coords[0]
    cloud=np.vstack([q[(abs(q[:,0]-x)<24)&(abs(q[:,1]-z)<24)] for q in clouds])
    inside=geo.contains_xy(shape,*cloud[:,:2].T)
    ground=cloud[~inside&(cloud[:,3]==2),2]
    samples=cloud[inside]
    if not len(ground) or not len(samples):
        raise ValueError('Incomplete corridor LAS coverage')
    roof=samples[samples[:,3]==6,2]-np.median(ground)
    # Numerical check of vegetation in the same footprint. The canopy
    # can partly hide a roof, so this is not used as a demolition test.
    i,j=math.floor(x/600),math.floor(z/600)
    origin=np.array([i*600-60,j*600-60])
    l,t=np.floor((shape.bounds[:2]-origin)*4).astype(int)
    r,b=np.ceil((shape.bounds[2:]-origin)*4).astype(int)
    with Image.open(f'.work/ortho6/{i}-{j}.jpg') as tile:
        rgb=np.array(tile.crop((l,t,r,b)).convert('RGB')).astype('int16')
    xx=origin[0]+(np.arange(l,r)+.5)/4
    zz=origin[1]+(np.arange(t,b)+.5)/4
    red,green,blue=rgb[geo.contains_xy(shape,xx[None,:],zz[:,None])].T
    result={'classes':{str(k):int(sum(samples[:,3]==k)) for k in range(2,7)},
            'greenFraction':round(float(np.mean((green-red>9)&(green-blue>1))),3)}
    if len(roof):
        result['roofHeightP05P50P95']=np.percentile(roof,[5,50,95]).round(2).tolist()
    return result


def new_building(row,details):
    """Only #13 is new. Use a simple gable as an explicit approximation."""
    p=geo.Polygon(row['p'])
    rect=p.minimum_rotated_rectangle
    sides=np.diff(np.asarray(rect.exterior.coords),axis=0)
    lengths=np.linalg.norm(sides,axis=1)
    u,v=sides[lengths.argmax()]
    height=details['Augstums']
    # Area and volume need not include the same parts of the roof. A
    # symmetric gable gives an approximate eave. Use the shed renderer's
    # minimum wall height plus plinth if that estimate is too low.
    eaves=max(2.04+.29,2*details['Būvtilpums']/float(details['BuildingConstrArea'])-height)
    return dict(i=-int(row['source']),p=row['p'],x=round(rect.centroid.x,2),
                z=round(rect.centroid.y,2),l=round(float(max(lengths)),2),
                w=round(float(min(lengths)),2),a=round(math.atan2(v,u),6),
                n=row['floors'],shed=True,name='',kind='annex',
                address=row['address'],shop='',
                cad={k:row[k] for k in ('source','year','floors','wall','roof','use')},
                measure=dict(height=height,eaves=round(eaves,2),roof='pitched'),
                survey=dict(role='outbuilding',vzd=True,base='concrete',finish='wood'))


def main():
    town=read('data/town.json')
    buildings=town['buildings']+read('data/annexes.json')
    vzd={b['source']:b for b in read(CACHE/'priekule.json')}
    three,thirteen=vzd['64150060024001'],vzd['64150060184001']
    existing=next(b for b in buildings if b['i']==659613556)
    shapes={n:geo.Polygon(b['p']) for n,b in
            [('3',three),('13',thirteen),('17',existing)]}
    full=register()
    assert parcel(full['17']['parcel']).covers(shapes['17'])
    clouds=[np.load(f)['p'] for f in Path('.work/corridor-porches').glob('3141-*.npz')]
    for n,p in shapes.items():
        full[n].update(measure(p,clouds))
    # These are decisions for the cited snapshots, not general rules.
    # Halt for a new review if the measured evidence has changed.
    assert full['3']['classes']['6']==0 and full['3']['classes']['2']>=40
    assert full['17']['classes']['6']>=200
    assert thirteen['year']==2025 and thirteen['use']=='1274'
    assert full['13']['BuildingName']=='Saimniecības ēka'
    assert full['13']['NonlivingInteriorArea']==full['13']['BuildingConstrArea']
    assert abs(float(full['13']['BuildingConstrArea'])-shapes['13'].area)<.2
    for b in buildings:
        assert not geo.Polygon(b['p']).intersects(shapes['13'])
    for road in town['roads']+read('data/street_spans.json')['extra']:
        assert geo.LineString(road['p']).distance(shapes['13'])>road['w']/2
    result=[new_building(thirteen,full['13'])]
    WORK.mkdir(exist_ok=True,parents=True)
    (WORK/'evidence.json').write_text(json.dumps(full,ensure_ascii=False,indent=2),'utf-8')
    OUT.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n','utf-8')
    print(result)


if __name__=='__main__':
    main()
