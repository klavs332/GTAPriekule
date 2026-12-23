"""Use a georeferenced, one-metre LĢIA WMS layer for ground and roof colours."""
from pathlib import Path
import requests, json, statistics, io
from PIL import Image

out=Path('data/materials/priekule_2016_2018.jpg')
if not out.is_file():
    params=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='public:Orto_6cikls',
        STYLES='',CRS='EPSG:3059',BBOX='256250,349800,260100,353800',WIDTH=4000,HEIGHT=3850,FORMAT='image/jpeg')
    uri='https://geoserver.lvmgeo.lv/wms62531a9bfcfa4015856924e94076a178'
    r=requests.get(uri,params=params,timeout=60)
    r.raise_for_status()
    if not r.content.startswith(b'\xff\xd8'):raise ValueError(r.content[:500])
    img=Image.open(io.BytesIO(r.content))
    assert img.size==(4000,3850) and len(r.content)>350000
    out.write_bytes(r.content)
# Sample pixels within the interior of mapped roofs, ignoring vegetation and deep shadow.
from shapely.geometry import Polygon, Point
img=Image.open(out).convert('RGB')
town=json.loads(Path('data/town.json').read_text(encoding='utf-8'))
roofs={}
for b in town['buildings']:
    roof=Polygon(b['p']).buffer(-1.35)
    if roof.is_empty:continue
    a,c,d,e=map(int,roof.bounds)
    samples=[]
    for z in range(c,e+1):
        for x in range(a,d+1):
            if not (0<=x+1500<4000 and 0<=z+2500<3850 and roof.contains(Point(x+.5,z+.5))):continue
            R,G,B=img.getpixel((x+1500,z+2500))
            if G-R>13 and G>B+3 or max(R,G,B)<68:continue
            samples.append((R,G,B))
    if len(samples)<8:continue
    col=[int(statistics.median(a)) for a in zip(*samples)]
    roofs[b['i']]=col
print('Mapped roofs',len(roofs),'sample',roofs.get(627762242),roofs.get(659613528))
Path('data/roof_colors.json').write_text(json.dumps(roofs,separators=(',',':')),encoding='utf-8')
