"""Build the 4 m terrain mesh from completed LĢIA class 2 one-metre grids.

Only files in the atomic manifest are read, never partial rasters. The native
source used for this project is the LĢIA open classified point cloud, CC BY 4.0.
"""
import json
from pathlib import Path
import numpy as np

source=Path('.work/claude_lidar/dtm')
manifest=json.loads((source/'index.json').read_text(encoding='utf-8-sig'))
assert manifest['cell']==1 and manifest['size']==1000 and manifest['dtype']=='float32-le'
step=4
x0,z0=-1500,-2500
nx,nz=1001,964
height=np.zeros((nz,nx))
valid=np.zeros((nz,nx),bool)
for tile in manifest['tiles']:
    a,b,u,v=tile['bounds']
    assert u-a==1000 and v-b==1000
    name=Path(tile['file'])
    assert len(name.parts)==1 and name.suffix=='.f32'
    raw=np.fromfile(source/name,dtype='<f4').reshape(1000,1000)
    # The 4 m bin with centre at the lattice point (x,z) spans [x-2,x+2).
    # At block boundaries the adjacent half-bins are averaged below.
    finite=np.isfinite(raw)&(raw>15)&(raw<150)
    assert finite.mean()>.7
    loX=max(0,(a-x0)//step)
    loZ=max(0,(b-z0)//step)
    hiX=min(nx,(u-x0)//step+1)
    hiZ=min(nz,(v-z0)//step+1)
    if loX>=hiX or loZ>=hiZ:continue
    values=np.where(finite,raw,np.nan)
    values=np.pad(values,2,mode='edge').reshape(251,4,251,4)
    patch=np.nanmedian(values,axis=(1,3))
    ix=loX-(a-x0)//step
    iz=loZ-(b-z0)//step
    patch=patch[iz:iz+hiZ-loZ,ix:ix+hiX-loX]
    ok=np.isfinite(patch)
    region=height[loZ:hiZ,loX:hiX]
    known=valid[loZ:hiZ,loX:hiX]
    region[ok]=np.where(known[ok],(region[ok]+patch[ok])*.5,patch[ok])
    known[ok]=True

def around(arr):
    p=np.pad(arr.astype(float),1,mode='edge')
    return sum(p[j:j+nz,i:i+nx] for i in range(3) for j in range(3))
# Suppress isolated outliers and keep road grades continuous. Blend from
# the national model over a 60 m band wherever the LiDAR coverage ends.
for _ in range(3):
    near=around(height*valid)/np.maximum(around(valid),1)
    height=np.where(valid,.44*height+.56*near,near)
    valid|=around(valid)>=6
weight=np.zeros((nz,nx),dtype=np.uint16)
interior=valid.copy()
interior[[0,-1],:]=False
interior[:,[0,-1]]=False
for i in range(15):
    weight+=interior
    interior=around(interior)==9
assert valid.any()
print('Ground tiles',len(manifest['tiles']),'cover',round(100*valid.mean(),2),'% of 4 m lattice; metres',
    np.round([height[valid].min(),height[valid].max()],2))
# Height (0.04 m) and the edge blend weight fit in two bytes per vertex.
data=(np.round(height*25).astype(np.uint16)<<4)|weight
target=Path('data/center.bin')
if target.exists():
    old=np.fromfile(target,dtype='<u2')
    assert np.count_nonzero(old&15)<=np.count_nonzero(data&15)+4000,'Wait for full terrain export'
target.write_bytes(data.astype('<u2').tobytes())
