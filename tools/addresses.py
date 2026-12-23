"""Join the existing OSM outline attributes and fit a local coordinate conversion."""
from pathlib import Path
import numpy as np
from pyproj import Transformer
import json
town=json.loads(Path('data/town.json').read_text(encoding='utf-8'))
ways,_=json.loads(Path('.work/area.json').read_text(encoding='utf-8'))
tags={i:t for i,t,_ in ways}
records={}
for b in town['buildings']:
    t=tags[b['i']]
    house=t.get('addr:housenumber','')
    street=t.get('addr:street','')
    records[b['i']]=[t.get('building','yes'),(street+' '+house).strip(),t.get('shop','')]
to_wgs=Transformer.from_crs(3059,4326,always_xy=True).transform
X,Z=np.meshgrid(np.linspace(-1.5,2.5,29),np.linspace(-2.5,1.35,29))
x,z=X.ravel(),Z.ravel()
lon,lat=to_wgs(351300+1000*x,257600-1000*z)
m=np.array([np.ones_like(x),x,z,x*x,x*z,z*z]).T
p=np.linalg.lstsq(m,np.array([lat,lon]).T,rcond=None)[0]
error=np.linalg.norm((m@p-np.array([lat,lon]).T)*[111300,61700],axis=1)
assert error.max()<.01
print('Maximum calibration error',error.max(),'m',len(records),'outlines')
Path('data/addresses.json').write_text(json.dumps(dict(records=records,geo=p.tolist()),ensure_ascii=False,separators=(',',':')),encoding='utf-8')
for b in town['buildings']:
    if b['i'] in [627441594,627441601,627441602,663984062,1557309772] or records[b['i']][1] in ['Liepājas iela 11B','Dārza iela 16']:
        print(b['i'],records[b['i']],b['x'],b['z'])
for x,z in [(36.91,-824.23),(-282,77)]:
    lo,la=to_wgs(351300+x,257600-z)
    print(x,z,la,lo)
