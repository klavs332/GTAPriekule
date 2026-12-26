"""Fetch the CC0 Poly Haven scans for the houses of the ultra graphics and pack them for src/house-skins.js.
<name>_v.jpg: how each point differs from the mean colour (linear ratio, 1 = 115), so that every house keeps its own paint.
<name>_r.jpg: slope to the right, slope downwards, ambient light in the hollows.   python tools/house_scans.py [raw folder]"""
import hashlib,io,json,pathlib,sys,urllib.request
import numpy as np
from PIL import Image
OUT=pathlib.Path('data/materials');RAW=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else None
# How much of the colour that is left of the scan's own paint is kept, and of its contrast.
KEEP={'sk_apmetums':(1.,2.2),'sk_deli':(.35,.8),'sk_kiegelis':(.22,.85),'sk_dakstins':(.16,.75),'sk_stavdeli':(.35,.75)}
SCANS={'sk_apmetums':'plastered_wall','sk_deli':'weathered_plank_siding','sk_kiegelis':'red_brick','sk_dakstins':'ceramic_roof_01','sk_stavdeli':'wood_planks_dirt'}
def get(url,md5):
    file=RAW and RAW/url.rsplit('/',1)[1]
    if file and file.exists():return file.read_bytes()
    r=urllib.request.Request(url,headers={'User-Agent':'Priekule local driving game/0.1'})
    data=urllib.request.urlopen(r,timeout=120).read();assert hashlib.md5(data).hexdigest()==md5
    if file:file.write_bytes(data)
    return data
def soft(a,r):
    """Blurred across the edges of the repeat."""
    f=np.fft.fftfreq(a.shape[0]);g=np.exp(-2*(np.pi*r)**2*(f[:,None]**2+f[None]**2))
    return np.fft.ifft2(np.fft.fft2(a)*g).real
for out,name in SCANS.items():
    r=urllib.request.Request('https://api.polyhaven.com/files/'+name,headers={'User-Agent':'Priekule local driving game/0.1'})
    files=json.load(urllib.request.urlopen(r,timeout=30))
    def pic(kind):
        f=files[kind]['1k']['jpg'];return np.asarray(Image.open(io.BytesIO(get(f['url'],f['md5']))).convert('RGB').resize((1024,1024),Image.LANCZOS)).astype('f')/255
    c=pic('Diffuse');c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);n=pic('nor_gl');arm=pic('arm')
    light=c@np.array([.3,.59,.11],'f');mean=np.median(c.reshape(-1,3),0)
    # Large blots would show the repeat on a long wall, the weather in house-finish.js has its own.
    flat=(soft(light,110)/light.mean())[...,None]**.95
    ratio=np.clip(c/mean/flat,.02,2.2)
    grey=(ratio@np.array([.3,.59,.11],'f'))[...,None];keep,contrast=KEEP[out];ratio=(grey+(ratio-grey)*keep)*(grey+.02)**(contrast-1)
    v=np.clip(ratio*115,0,255).astype('uint8')
    hollow=arm[...,0]
    if out=='sk_kiegelis':
        # The mortar is grey, the bricks are red. The blue channel holds it as well: below the middle is mortar.
        c2=pic('Diffuse');red=c2[...,0]-c2[...,2];mortar=np.clip((.17-red)/.06,0,1);hollow=np.where(mortar>.5,hollow*.42,.58+hollow*.42)
    r_=np.stack([n[...,0],1-n[...,1],hollow],-1);r_=np.clip(r_*255,0,255).astype('uint8')
    for kind,a,q in (('v',v,80),('r',r_,82)):
        p=OUT/f'{out}_{kind}.jpg';Image.fromarray(a).save(p,quality=q,subsampling=0 if kind=='r' else 2,optimize=True);print(p,p.stat().st_size//1024,'KB')
