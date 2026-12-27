"""LĢIA classified laser scans (CC BY 4.0) -> Vaiņode terrain and tree tops.

Run python tools/vainode_land.py terrain before processing the buildings,
then python tools/vainode_land.py trees after roads, zones and buildings.
Needs laspy, numpy, scipy and shapely. Source and 1 m rasters are cached in
.work/vainode/ and shared with the building height calculations.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlretrieve

sys.path.insert(0, ".work/python")
import laspy
import numpy as np
import shapely as s
from scipy import ndimage as nd
from scipy.spatial import cKDTree

WORK = Path(".work/vainode")
E0, N0 = 362200, 255200
X0, Z0 = 3800, -1800
# South-west corners of the 1 km squares, EPSG:3059 metres.
TILES = [dict(name=f"3141-{1 if n < 255 else 2}4-{n % 5 + 1}{e % 5 + 1}",
              e=e * 1000, n=n * 1000) for n in range(253, 257) for e in range(366, 370)]


def raster(tile, work=WORK):
    """1 m grids, rows running north to south, in the same format as lidar.py."""
    name, e, n = tile["name"], tile["e"], tile["n"]
    las = work / "las" / (name + ".las")
    terrain = work / "dtm" / (name + ".f32")
    canopy = work / "canopy" / (name + ".f32")
    if not las.exists():
        url = f"https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/las/{name[:4]}/{name}.las"
        part = las.with_suffix(".part")
        urlretrieve(url, part)
        part.replace(las)
    if terrain.exists() and canopy.exists():
        return
    with laspy.open(las) as f:
        assert np.allclose(f.header.mins[:2], [e, n], atol=2, rtol=0), name
        ground = np.full((1000, 1000), np.inf, np.float32)
        tops = np.zeros_like(ground)
        for pts in f.chunk_iterator(500000):
            c = np.asarray(pts.classification)
            x = np.clip(np.asarray(pts.x) - e, 0, 999).astype(int)
            y = 999 - np.clip(np.asarray(pts.y) - n, 0, 999).astype(int)
            h = np.asarray(pts.z)
            soil = c == 2
            veg = (c == 4) | (c == 5)
            np.minimum.at(ground, (y[soil], x[soil]), h[soil])
            np.maximum.at(tops, (y[veg], x[veg]), h[veg])
    # Borrow the nearest ground height under houses and dense vegetation.
    holes = ~np.isfinite(ground)
    # Less than 40% of metre cells have returns in the dense NE forest of Gramzda.
    assert holes.mean() < (.75 if name == "3141-11-24" else .6), name
    nearest = nd.distance_transform_edt(holes, return_distances=False, return_indices=True)
    ground = ground[tuple(nearest)]
    np.maximum(0, tops - ground).astype("<f4").tofile(canopy)
    ground.astype("<f4").tofile(terrain.with_suffix(".tmp"))
    terrain.with_suffix(".tmp").replace(terrain)
    print(name, "ground", ground.min(), ground.max(), "holes", round(holes.mean(), 3), flush=True)


def mosaic(folder, tiles=TILES, west=366000, north=257000, size=4000, work=WORK):
    full = np.empty((size, size), np.float32)
    for tile in tiles:
        x = tile["e"] - west
        z = north - tile["n"] - 1000
        path = work / folder / (tile["name"] + ".f32")
        full[z:z+1000, x:x+1000] = np.fromfile(path, "<f4").reshape(1000, 1000)
    return full


def terrain(tiles=TILES, work=WORK, grid=mosaic, name="vainode"):
    for folder in ("las", "dtm", "canopy"):
        (work / folder).mkdir(parents=True, exist_ok=True)
    (work / "tiles.json").write_text(json.dumps(tiles))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda t: raster(t, work), tiles))
    # Centre each 8 m square on its grid point and smooth away short dips.
    dtm = grid("dtm")
    n = len(dtm) // 8 + 1
    bins = np.pad(dtm, 4, mode="edge").reshape(n, 8, n, 8)
    heights = nd.gaussian_filter(np.median(bins, axis=(1, 3)), .75)
    assert 0 < heights.min() < heights.max() < 200
    print("Terrain in metres:", heights.min(), heights.max())
    np.rint(heights * 25).astype("<u2").tofile(f"data/{name}_land.bin")


def trees(name="vainode", grid=mosaic, x0=X0, z0=Z0, *, area=None, clearances=None,
          windows=((40, 15), (120, 29), (400, 47))):
    """Detect crown tops on the complete 1 m raster, across all tile seams."""
    town = json.loads(Path(f"data/{name}.json").read_text(encoding="utf-8"))
    houses = json.loads(Path(f"data/{name}_houses.json").read_text(encoding="utf-8"))
    crowns = grid("canopy")
    # Reject isolated posts and wires. A crown has foliage at least 3 m across.
    full = nd.binary_opening(crowns > 2, np.ones((3, 3)))
    peaks = (crowns >= 4) & (crowns <= 45) & (crowns == nd.maximum_filter(crowns, 5))
    rows, cols = np.nonzero(peaks & nd.binary_dilation(full))
    points = s.points(x0 + cols + .5, z0 + rows + .5)
    # Match the widened asphalt in road-width.js and leave space for the sidewalk.
    width = dict(primary=9.4, secondary=9, unclassified=7.4, residential=7.4, living_street=5.4)
    roads, blocked = [], []
    for r in town["roads"]:
        path = s.LineString(r["p"])
        if r["w"] >= 2:
            roads.append(path)
        blocked.append(path.buffer(max(width.get(r["k"], 0), r["w"]) / 2 + 1.8))
    setbacks = clearances or {}
    blocked.extend(s.Polygon(b["p"]).buffer(setbacks.get(b["i"], 1.6)) for b in houses)
    blocked.extend(s.Polygon(p).buffer(1) for k, p in town["zones"] if k in ("parking", "water", "pitch"))
    blocked.extend(s.LineString(p).buffer(2.5) for p, w in town["streams"])
    hit, _ = s.STRtree(blocked).query(points, predicate="intersects")
    clear = np.ones(len(points), bool)
    clear[hit] = False
    if area is not None:
        clear &= s.contains(area, points)
    lanes = s.STRtree(roads)
    distance = s.distance(points, lanes.geometries.take(lanes.nearest(points)))
    # Keep detail by the roads. In the distance just the taller crowns in
    # each neighbourhood give the outline of the woods against the sky.
    heights = crowns[rows, cols]
    selected = clear & (distance < 13)
    for radius, window in windows:
        tallest = nd.maximum_filter(crowns, window)[rows, cols]
        selected |= clear & (distance < radius) & (heights == tallest)
    # Several nearly equal maxima may be part of a single broad crown.
    # Start with the tallest and discard lower neighbours within its radius.
    indices = np.flatnonzero(selected)
    sites = np.column_stack((cols[indices] + x0 + .5, rows[indices] + z0 + .5))
    tree = cKDTree(sites)
    free = np.ones(len(indices), bool)
    kept = []
    for k in np.argsort(-heights[indices], kind="stable"):
        if not free[k]:
            continue
        h = float(heights[indices[k]])
        kept.append([*sites[k].tolist(), round(h, 1)])
        free[tree.query_ball_point(sites[k], max(3.5, .22 * h))] = False
    kept.sort()
    print(len(kept), "trees")
    Path(f"data/{name}_trees.json").write_text(json.dumps(kept, separators=(",", ":")))


if __name__ == "__main__":
    for task in (terrain, trees):
        if len(sys.argv) == 1 or task.__name__ in sys.argv[1:]:
            task()
