"""Decode and check the whole preview including both soundtrack channels."""
import numpy as np,subprocess,os,re
from pathlib import Path
d=Path(os.environ.get('TOMASS_DIR','.work/t1')).resolve()
ff=os.environ.get('FFMPEG','ffmpeg')
path=d/'Tomasa-leciens.mp4'
def decode(*args):
    return subprocess.check_output([ff,'-v','error','-xerror','-i',str(path),*args,'-'])
info=subprocess.run([ff,'-hide_banner','-i',str(path)],capture_output=True,encoding='utf8',errors='replace').stderr
for line in info.splitlines():
    if 'Stream #' in line or 'Duration:' in line:print(line)
assert re.search(r'(?:1920x1080|1280x720).*24 fps',info)
frames=np.frombuffer(decode('-an','-vf','scale=160:90','-pix_fmt','rgb24','-f','rawvideo'),'u1').reshape(-1,90,160,3)
assert len(frames)==312 and frames[3:-3].mean(axis=(1,2,3)).min()>4
diff=np.abs(np.diff(frames.astype('f'),axis=0)).mean(axis=(1,2,3))
print(len(frames),'frames. Largest cuts:',np.argsort(diff)[-12:]+2)
assert (diff[4:-4]>.13).all()
snd=np.frombuffer(decode('-vn','-ar','48000','-ac','2','-f','f32le'),'<f').reshape(-1,2)
assert 13*48000<=len(snd)<13*48000+1024
print('Audio RMS',np.sqrt(np.mean(snd**2,axis=0)),'peak',np.abs(snd).max())
assert np.isfinite(snd).all() and np.abs(snd).max()<1
for f in [81,176,248,285]:
    centre=(f-1)*2000
    assert np.abs(snd[centre:centre+4000]).max()>.22
subprocess.run([ff,'-y','-v','error','-i',str(path),'-vf',
                "select='eq(n,17)+eq(n,59)+eq(n,87)+eq(n,100)+eq(n,128)+eq(n,151)+eq(n,159)+eq(n,177)+eq(n,195)+eq(n,233)+eq(n,253)+eq(n,298)',scale=448:252,tile=3x4",
                '-frames:v','1','-q:v','2',str(d/'Kadri.jpg')],check=True)