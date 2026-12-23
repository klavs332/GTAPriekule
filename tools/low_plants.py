"""Low plant height grids near houses for the Priekule model, LĢIA CC BY 4.0.
Requires the completed read-only 1 m terrain cache from lidar.py. The LAS
files are downloaded into a separate temporary directory, one at a time.
"""
import json, tempfile
from pathlib import Path
import lidar
import laspy
import numpy as np
from collections import Counter

work=Path('.work/lowplants')
work.mkdir(parents=True,exist_ok=True)
def read(path):
    return json.loads(Path(path).read_text('utf-8'))

tiles=read('.work/claude_lidar/tiles.json')
houses=read('data/town.json')['buildings']
index=Counter((int((h['x']+351300)//1000),int((257600-h['z'])//1000)) for h in houses)
def grid(t):
    target=work/(t['name']+'.npy')
    if target.exists():return
    dtm=np.fromfile(lidar.DTM/(t['name']+'.f32'),'<f4').reshape((1000,1000))
    cells=np.zeros((2000,2000),np.uint8)
    with tempfile.TemporaryDirectory(dir=work) as folder:
        lidar.LAS=Path(folder)
        with laspy.open(lidar.download(t)) as las:
            for p in las.chunk_iterator(600000):
                c=np.asarray(p.classification)
                ok=(c>=3)&(c<=5)
                x=((np.asarray(p.x)[ok]-t['e'])*2).astype(int).clip(0,1999)
                z=((1000+t['n']-np.asarray(p.y)[ok])*2).astype(int).clip(0,1999)
                h=np.asarray(p.z)[ok]-dtm[z//2,x//2]
                np.maximum.at(cells,(z,x),np.round(10*h).clip(0,255).astype(np.uint8))
    np.save(target,cells)
    print(t['name'],np.sum((cells>7)&(cells<28)),flush=True)
if __name__=='__main__':
    for t in tiles:
        if index[t['e']//1000,t['n']//1000]>=10:grid(t)
