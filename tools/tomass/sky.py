"""Bake cloud light for the lower layer of the sunset."""
import bpy as b, numpy as np, os
from pathlib import Path
D=Path(os.getenv('TOMASS_DIR','.work/t1')).resolve()
def save(name,rgb):
    h,w,_=rgb.shape
    i=b.data.images.new(name,w,h,float_buffer=True)
    i.pixels.foreach_set(np.dstack((rgb,np.ones((h,w)))).astype('f').ravel())
    i.filepath_raw=str(D/(name+'.exr'))
    i.file_format='OPEN_EXR'
    i.save()
def mix(a,c,k):
    return np.asarray(a)+(np.asarray(c)-np.asarray(a))*k[...,None]
def deck():
    # Periodic noise, integrated optical depth along the sun direction.
    n=1792
    rng=np.random.default_rng(42)
    def layer(k):
        x=np.arange(n)*k/n
        i=x.astype(int)
        f=x-i
        f=f*f*(3-2*f)
        v=rng.normal(size=(k,k))
        a=v[:,i]*(1-f)+v[:,(i+1)%k]*f
        return (a[i]*(1-f[:,None])+a[(i+1)%k]*f[:,None]).astype('f')
    h=sum(layer(7*2**i)*.59**i for i in range(9))
    h=(h*.19+.51).clip(.015,1.18)
    np.save(D/'height.npy',h)
    shadow=np.zeros_like(h)
    for i in list(range(1,28,2))+list(range(28,220,7)):
        shadow+=np.clip(np.roll(h,(-int(i*.84),-i),(0,1))-h-i*.00142,0,.036)
    light=np.exp(-shadow*4.9)*.95+.05
    rgb=mix([.079,.145,.266],[2.71,1.48,.69],light*(.22+.76*h))
    rgb+=np.array([.223,.232,.305])*(h**1.4)[...,None]
    save('Slanis',mix([.13,.205,.28],rgb,np.clip(h*4,0,1)))
deck()