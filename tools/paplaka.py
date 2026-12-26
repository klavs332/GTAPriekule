"""V1210 and the gravel roads south of Judu kapi. Run python tools/paplaka.py, then tools/web_images.py.
OSM contributors (ODbL), LĢIA 6th orthophoto cycle and lidar (CC BY 4.0). Same dependencies as north.py.
"""
import json
from pathlib import Path

from north import CLOUD, E0, N0, fetch, line, outline, parts, rings, roads_of, save_photo, write
import lidar
import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy import ndimage as nd
import shapely as s
import tifffile

WORK = Path(".work/paplaka")
BOUNDS = X0, Z0, X1, Z1 = -3700, -1400, -1500, -200
AREA = s.box(*BOUNDS)


def photo():
    """Both western blocks, including the first 100 m from the sheet north of z=-2400."""
    def sheet(name, start):
        path = fetch(f"{CLOUD}ortofoto_rgb_v6/3132/{name}.tif", WORK / (name + ".tif"))
        # Sheet starts at E=347500. Average 4 by 4, keeping 200 m of overlap with the town.
        pixels = tifffile.imread(path)[start:, 400:, :3]
        return pixels.reshape(-1, 4, 2400, 4, 3).mean((1, 3), dtype=np.float32)

    img = np.concatenate([sheet("3132-35_2", 9600), sheet("3132-25_4", 0)])
    town = np.asarray(Image.open("data/materials/priekule_2016_2018.jpg").crop((0, 0, 200, 2600)))
    for c in range(3):
        def blocks(a):
            return a[..., c].reshape(520, 5, 40, 5).mean((1, 3)).ravel()
        gain, offset = np.polyfit(blocks(img[:, 2200:]), blocks(town), 1)
        img[..., c] = img[..., c] * gain + offset
    save_photo("rietumi", np.clip(img[:, :2200] + .5, 0, 255).astype(np.uint8), 1.7e6)


def ways():
    url = "https://api.openstreetmap.org/api/0.6/map.json?bbox=21.52,56.425,21.57,56.453"
    elements = json.loads(fetch(url, WORK / "osm.json").read_bytes())["elements"]
    project = Transformer.from_crs(4326, 3059, always_xy=True).transform
    nodes = {}
    for e in elements:
        if e["type"] == "node":
            x, y = project(e["lon"], e["lat"])
            nodes[e["id"]] = [round(x - E0, 2), round(N0 - y, 2)]
    return {e["id"]: (e.get("tags", {}), [nodes[n] for n in e["nodes"]])
            for e in elements if e["type"] == "way"}


def treetops():
    lidar.LAS, lidar.DTM = WORK / "las", WORK / "dtm"
    lidar.OUT_B, lidar.OUT_T = WORK / "buildings.json", WORK / "trees.json"
    tiles = []
    for row in (3, 4):
        for col in (3, 4, 5):
            name = f"3132-25-{row}{col}"
            path = WORK / (name + ".json")
            if not path.exists():
                fetch(f"{CLOUD}las/3132/{name}.las", lidar.LAS / (name + ".las"))
                tile = dict(name=name, e=1000 * (344 + col), n=1000 * (254 + row))
                lidar.write_json(path, lidar.process(tile, []))
            tiles.append(json.loads(path.read_bytes()))
    lidar.publish(tiles, [], BOUNDS)
    return json.loads(lidar.OUT_T.read_bytes())["trees"]


def town():
    mapped = ways()
    old = [r for name in ("town", "north") for r in json.loads(Path(f"data/{name}.json").read_bytes())["roads"]]
    roads = roads_of(mapped, {"roads": old}, AREA)
    streams = [[line(g), 5.3] for tags, p in mapped.values() if tags.get("waterway") == "river"
               for g in parts(AREA.intersection(s.LineString(p)), "LineString")]
    # Preserve the shared vertices at both junctions and at the three old map edges.
    def vertices(source, ident):
        return {tuple(p) for r in source if r["i"] == ident for p in r["p"]}
    for ident in (256949609, 256949615, 1315470130):
        points = vertices(roads, ident)
        assert points & vertices(old, ident) and points & vertices(roads, 87537129)

    # Keep roadside trees, thin the forest interior, and trace the groves from the density of crowns.
    trees = np.array(treetops())
    x, z = (trees[:, :2] - [X0, Z0]).astype(int).T
    mask = np.zeros((Z1 - Z0, X1 - X0), np.float32)
    mask[z, x] = 1
    dense = nd.gaussian_filter(mask, 8) > .009
    wood = outline(nd.binary_opening(dense, iterations=6), 3, X0, Z0)
    lanes = s.union_all([s.LineString(r["p"]).buffer(r["w"] / 2 + 2) for r in roads] +
                        [s.LineString(p).buffer(w / 2 + 1) for p, w in streams])
    zones = [["forest", p] for p in rings(wood.difference(lanes), 1500)]
    points = s.points(trees[:, :2])
    s.prepare(lanes)
    near = lanes.buffer(40)
    s.prepare(near)
    keep = ~s.intersects(lanes, points) & (s.contains(near, points) | ~dense[z, x] |
                                          (np.random.default_rng(1210).random(len(trees)) < .12))
    write("data/paplaka.json", dict(roads=roads, zones=zones, trees=trees[keep].tolist(), streams=streams))


if __name__ == "__main__":
    WORK.mkdir(parents=True, exist_ok=True)
    town()
    photo()
