"""Fetch the CC0 Poly Haven resources at their supplied resolutions."""
import requests, hashlib, pathlib
root=pathlib.Path('data/materials')
root.mkdir(exist_ok=True)
for name in ['asphalt_01','grass_ground','concrete_pavers','gravel_road','kloofendal_38d_partly_cloudy_puresky']:
    hdr='puresky' in name
    http=requests.Session()
    http.headers['User-Agent']='Priekule local driving game/0.1'
    files=http.get('https://api.polyhaven.com/files/'+name,timeout=15).json()
    f=files['hdri']['2k']['hdr'] if hdr else files['Diffuse']['1k']['jpg']
    buf=http.get(f['url'],timeout=60).content
    assert hashlib.md5(buf).hexdigest()==f['md5']
    (root/(name+('.hdr' if hdr else '.jpg'))).write_bytes(buf)
    print(name,len(buf))
