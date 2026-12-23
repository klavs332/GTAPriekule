"""Numerical roof colour estimates from open LĢIA cycle 6, 25 cm ETRS89 / LKS92 pixels."""
import io,json,sys,time
from pathlib import Path
import numpy as np
from PIL import Image
import requests,shapely
from shapely.geometry import Polygon

cache=Path('.work/ortho6')
cache.mkdir(parents=True,exist_ok=True)
step=600
s=requests.Session()
def tile(i,j):
    file=cache/f'{i}-{j}.jpg'
    if not file.exists():
        a,b=351300+i*step,257600-j*step
        url='https://geoserver.lvmgeo.lv/wms62531a9bfcfa4015856924e94076a178'
        # Background texture stays at 1 m resolution. The fine pixels here
        # are used to reject tree cover and recognise the dominant finish.
        params=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='public:Orto_6cikls',
            STYLES='',CRS='EPSG:3059',BBOX=f'{b-step-60},{a-60},{b+60},{a+step+60}',
            WIDTH=(step+120)*4,HEIGHT=(step+120)*4,FORMAT='image/jpeg')
        for attempt in range(3):
            try:
                r=s.get(url,params=params,timeout=44)
                r.raise_for_status()
                img=Image.open(io.BytesIO(r.content))
                if img.size!=((step+120)*4,)*2:raise ValueError(img.size)
                img.verify()
                file.write_bytes(r.content)
                break
            except Exception:
                if attempt==2:raise
                time.sleep(2**attempt)
    return np.asarray(Image.open(file).convert('RGB'))
def sample(im,i,j,b):
    poly=Polygon(b['p']).buffer(-.83)
    if poly.is_empty or poly.area<3:return
    x,z=i*step-60,j*step-60
    a,c,d,e=poly.bounds
    l,r=max(0,int((a-x)*4)),min(im.shape[1],int((d-x)*4)+1)
    t,f=max(0,int((c-z)*4)),min(im.shape[0],int((e-z)*4)+1)
    if r<=l or f<=t:return
    xx=x+(np.arange(l,r)+.5)/4;zz=z+(np.arange(t,f)+.5)/4
    rgb=im[t:f,l:r][shapely.contains_xy(poly,xx[None,:],zz[:,None])].astype(float)
    if len(rgb)<32:return
    R,G,B=rgb.T
    valid=rgb[(G-R<11)&((G-B<14)|(R>G+4))&(rgb.mean(1)>53)&(rgb.mean(1)<231)]
    if len(valid)<max(30,len(rgb)*.36):return
    # Match the hue of well-exposed roof pixels rather than mixing a sunlit
    # face with its dark side. Correct only the bluish cast in shadow.
    luma=valid.mean(1)
    core=valid[(luma>=np.percentile(luma,39))&(luma<=np.percentile(luma,86))]
    if len(core)<12:return
    median=np.median(core,axis=0)
    return np.round(median).astype(int).tolist()
def main():
    bld=json.loads(Path('data/town.json').read_text('utf-8'))['buildings']
    extra=Path('data/annexes.json')
    if extra.exists():bld+=json.loads(extra.read_text('utf-8'))
    groups={}
    for b in bld:groups.setdefault((int(b['x']//step),int(b['z']//step)),[]).append(b)
    result={}
    for (i,j),g in sorted(groups.items(),key=lambda z:-len(z[1])):
        try:im=tile(i,j)
        except Exception as e:
            print('skipping',i,j,str(e)[:100]);continue
        for b in g:
            c=sample(im,i,j,b)
            if c:result[str(b['i'])]=c
        print(i,j,len(result),flush=True)
    assert len(result)>850
    Path('data/aerial_roofs.json').write_text(json.dumps(result,separators=(',',':')),'utf-8')
if __name__=='__main__':main()
