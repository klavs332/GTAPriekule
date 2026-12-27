// Cik ļoti atšķiras divas bildes: node tools/starpiba.mjs bija.png ir.png [starpiba.png]
// Vidējā starpība ir 0-255 soļos. Divas vienas versijas bildes parasti atšķiras mazliet (vējš, graudi), tāpēc salīdzini arī tās.
import {spawnSync} from 'node:child_process';
const [a,b,out='']=process.argv.slice(2);
const r=spawnSync(process.platform==='win32'?'python':'python3',['-c',`
import sys
from PIL import Image,ImageChops
import numpy as np
a,b=[Image.open(p).convert('RGB') for p in sys.argv[1:3]]
if a.size!=b.size: sys.exit('izmeri atskiras %s %s'%(a.size,b.size))
d=np.asarray(ImageChops.difference(a,b)).max(axis=2)
print('videji %.2f, 99. procentile %d, punkti virs 16: %.2f %%'%(d.mean(),np.percentile(d,99),(d>16).mean()*100))
if sys.argv[3]: Image.fromarray(np.minimum(255,d.astype(int)*4).astype('uint8')).save(sys.argv[3])
`,a,b,out],{stdio:'inherit'});
process.exit(r.status??1);
