"""Bildes aiz bosa kārtīm: katra bosa auto slīpi uz neitrāla fona, data/bosi/<sacīkste>.webp.

    python3 tools/bosu_auto.py            visi bosi
    python3 tools/bosu_auto.py velta      tikai Velta

Palaid, kad mainās bosa auto, krāsa, zīmējums vai numurs. Vajag Pillow.
"""
import subprocess
import sys
from pathlib import Path
from PIL import Image

BOSSES = 'arvids velta eduards anda dubults eriks ligo gatis klavs barons ralfs skaidrite komandieris'.split()
VIEW = 'angle=35&w=1600&h=900&distance=8&ty=0.3'
OUT, WORK = Path('data/bosi'), Path('.work/bosi')

ids = sys.argv[1:] or BOSSES
OUT.mkdir(parents=True, exist_ok=True)
for at in range(0, len(ids), 4):
    some = ids[at:at + 4]
    subprocess.run(['node', 'tools/shot.mjs', 'tools/showroom.js', str(WORK), *(f'boss={b}&name={b}&{VIEW}' for b in some)], check=True)
    for b in some:
        file = OUT / f'{b}.webp'
        Image.open(WORK / f'{b}.png').convert('RGB').resize((1280, 720), Image.LANCZOS).save(file, quality=68, method=6)
        print(file, file.stat().st_size // 1024, 'KB')
