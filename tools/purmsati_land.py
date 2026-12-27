"""LĢIA bare earth and crown tops at Purmsāti. © LĢIA, CC BY 4.0.
Run terrain before purmsati_houses.py, trees afterwards.
"""
import sys
from pathlib import Path

import vainode_land as land

WORK = Path(".work/purmsati")
E0, N0 = 350500, 256900
X0, Z0 = -4500, 1900
TILES = [dict(name=f"3132-15-{n % 5 + 1}{e % 5 + 1}", e=e * 1000, n=n * 1000)
         for n in (253, 254) for e in (346, 347)]


def mosaic(folder):
    return land.mosaic(folder, TILES, E0+X0, N0-Z0, 2000, WORK)


if __name__ == "__main__":
    if len(sys.argv) == 1 or "terrain" in sys.argv[1:]:
        land.terrain(TILES, WORK, mosaic, "purmsati")
    if len(sys.argv) == 1 or "trees" in sys.argv[1:]:
        # Keep trees clear of the steps at Mežupes pamatskola.
        # Smaller windows retain more of the park and wooded banks by the pond.
        land.trees("purmsati", mosaic, X0, Z0, clearances={796279851: 3},
                   windows=((40, 9), (120, 15), (400, 25)))
