"""Rebuild data/vecpils.bin from © LĢIA class 2 ground points, CC BY 4.0.
Save https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/las/3134/3134-15-15.las
as .work/3134-15-15.las, then run python tools/vecpils.py from the project root.
"""
import laspy
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter

las = laspy.read('.work/3134-15-15.las')
ground = las.classification == 2
# Same frame and uniform plan scale as src/vecpils.js.
x = (np.array(las.x)[ground] - 349260) * 1.1014
z = (275450 - np.array(las.y)[ground]) * 1.1014
h = np.array(las.z)[ground]


def smooth(weights):
    counts, _, _ = np.histogram2d(z, x, bins=[521, 361],
                                  range=[[-260.5, 260.5], [-180.5, 180.5]], weights=weights)
    return gaussian_filter(counts, 4)


# Nearest valid height in gaps over the pond. Sample every 4 m, in 5 cm steps.
weight = smooth(None)
valid = tuple(distance_transform_edt(weight == 0, return_distances=False, return_indices=True))
heights = smooth(h)[valid] / weight[valid]
grid = heights[4:-4:4, 4:-4:4]
assert grid.shape == (129, 89)
np.clip(np.round((grid - 82) * 20), 0, 255).astype('uint8').tofile('data/vecpils.bin')
