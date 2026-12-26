"""Izmēra ainas bildi: cik tumšs, cik gaišs, cik krāsu. `kadrs.py bilde.jpg [paraugs.jpg]`; `kadrs.py k*.jpg --lec` atrod gaismas lēcienu starp blakus kadriem."""
import sys
import numpy as np
from PIL import Image

def measure(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float); rows = a.max((1, 2)) > 12; a = a[rows] if rows.any() else a   # bez melnajām joslām
    l = a @ [.2126, .7152, .0722]; top = a.max(-1); s = np.where(top > 8, (top - a.min(-1)) / np.maximum(top, 1), 0)
    dark, light = l < np.percentile(l, 25), l > np.percentile(l, 75); warm = lambda m: float(a[m][:, 0].mean() - a[m][:, 2].mean())
    return dict(zip(('tumšais 1%', 'vidus', 'gaišais 1%', 'krāsa', 'ēnu siltums', 'gaismas siltums'), (*np.percentile(l, (1, 50, 99)), 100 * s.mean(), warm(dark), warm(light)))), a.mean((0, 1))

if __name__ == '__main__':
    files = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not files: sys.exit(__doc__)
    all_ = [measure(f) for f in files]
    if '--lec' in sys.argv:
        m = np.array([c.mean() for _, c in all_]); step = np.abs(np.diff(m)); usual = max(1., np.median(step) if len(step) else 0)
        for i, d in enumerate(step): print(f'{files[i + 1]}: {m[i + 1]:.1f}' + (f'  LEC par {d:.1f}' if d > 4 * usual else ''))
    else:
        print(f"{'':18}" + ''.join(f'{f.split("/")[-1][:20]:>22}' for f in files))
        for k in all_[0][0]: print(f'{k:18}' + ''.join(f'{r[k]:22.1f}' for r, _ in all_))
