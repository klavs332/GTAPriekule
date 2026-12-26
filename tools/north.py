"""Data for the land north and west of the first map: Knīveri crossroads, Dobeļi
pond, Judu kapi and the gravel roads between them.

Two blocks in the frame of the game (x = E-351300, z = 257600-N, LKS-92 /
EPSG:3059 metres):  north  x -3700..2500,  z -4100..-2500
                    west   x -3700..-1500, z -2500..-1400

Run from the project root:  python tools/north.py [heights|photo|town]
Needs numpy, pillow, tifffile, laspy, shapely, scipy, pyproj, requests, lxml,
pyshp and 7z. Downloads stay in .work/ and are reused on the next run.

Sources
  Roads, forest, water  (c) OpenStreetMap contributors, ODbL, Overpass API
  Terrain, orthophoto (6th cycle, 2016-2018) and lidar
                        Latvijas Ģeotelpiskās informācijas aģentūra, CC BY 4.0
  Building outlines     Valsts zemes dienests, Kadastra informācijas sistēmas
                        atvērtie dati, CC BY 4.0 (OSM has no buildings here)
Outputs
  data/heights.json                      341 x 321 at 20 m, x -3800..2600, z -4200..2600
  data/materials/priekule_ziemeli.jpg    6200 x 1600 at 1 m, x -3700..2500, z -4100..-2500
  data/materials/priekule_rietumi.jpg    2200 x 1300 at 1 m, x -3700..-1500, z -2500..-1200
  data/north.json                        shapes as in town.json, plus "heights" of the buildings
"""
import io
import json
import math
import random
import re
import shutil
import statistics
import subprocess
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.path.insert(0, ".work/python")
import numpy as np  # noqa: E402
import shapely as s  # noqa: E402
from PIL import Image  # noqa: E402

E0, N0 = 351300, 257600
X0, Z0, X1, Z1 = BOUNDS = -3700, -4100, 2500, -1400
W, H = X1 - X0, Z1 - Z0
NORTH, WEST = s.box(-3700, -4100, 2500, -2500), s.box(-3700, -2500, -1500, -1400)
AREA = s.union_all([NORTH, WEST])
WORK = Path(".work/north")
CLOUD = "https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/"
SHEETS = ["3132/3132-25_4", "3132/3132-35_2", "3141/3141-21_3", "3141/3141-21_4",
          "3141/3141-31_1", "3141/3141-31_2"]  # 2.5 km at 0.25 m
# Lidar sheets by their south-west corner, kilometres
LAS = {**{f"3132-{25 if r == 0 else 35}-{5 if r == 0 else r}{c + 3}": (347 + c, 259 + r)
          for r in range(3) for c in range(3)},
       **{f"3141-31-{r + 1}{c + 1}": (350 + c, 260 + r) for r in range(2) for c in range(4)}}
OVERPASS = """[out:json][timeout:90];
(way(56.405,21.51,56.49,21.67);relation(56.405,21.51,56.49,21.67)[type=multipolygon];);
out body geom;"""
POND = 837861501  # Dobeļi, on both sides of z=-2500
WIDTH = {"primary": 7.4, "secondary": 7, "secondary_link": 7, "unclassified": 5.7, "residential": 5.6,
         "living_street": 4.8, "service": 3.7, "track": 3.5}
DIRT = {"unpaved", "compacted", "gravel", "fine_gravel", "grass", "dirt", "ground"}
# These have no surface in OSM, but are plainly gravel on the orthophoto.
GRAVEL_WAYS = {251801677, 251816351, 256949608, 256949609, 256949615, 256949618, 87253356, 1257222095}
# A point in every pond that OSM lacks, picked by eye on the orthophoto, some with their own range of colour.
WATER = [(26, -3559), (1852, -3525), (164, -3384), (975, -3387), (1674, -3310), (999, -3287), (262, -3190),
         (1762, -3076), (1726, -3110), (1706, -3142), (1680, -2900), (1600, -3044), (1630, -3031), (1444, -2823),
         (-58, -2912), (1276, -2885, 10), (1690, -3020), (1608, -2727), (1488, -2679), (1591, -2616), (-66, -3767),
         (-777, -3274), (-702, -3396, 9), (-682, -3510), (-3158, -1454, 34), (-3065, -1561, 14), (-3020, -1461, 14)]
SHED_USE = {"1242", "1251", "1252", "1271", "1274"}
MAX_TREES = 29500
# The cadastre still lists ruins and houses long gone, so a building needs a roof in the lidar. These
# have none there, but the orthophoto shows a roof. The large flat one was taken for ground.
SEEN = {-64820020003002, -64820030005004, -64820030009013, -64820030014004, -64820030014006, -64820030014009,
        -64820030032003, -64820030096001, -64820060079001}
FLAT = {-64820030075001: {"height": 2.9, "eaves": 2.9, "roof": "flat"}}
# Judu kapi, the parish cemetery: its parcel in the cadastre, the graves and the sandy way in.
PARCEL = s.Polygon([[-3289.6, -1979.2], [-3264.2, -2204.4], [-3242, -2273.8], [-3172.8, -2293.6], [-3080.6, -2300.3],
                    [-2858.5, -2232.2], [-2918.9, -2097.4], [-3007.6, -2066], [-3079.3, -2078.6], [-3125.3, -2085.8],
                    [-3179.8, -2080], [-3213.6, -2048.9], [-3244.3, -2003.2]])
# The graves lie in rows of framed plots in the thin middle of the wood. A bank or fence runs along their
# south side and another along the east side, beside an old sand pit; both show in the lidar.
GRAVES = [[-3196, -2208], [-3129, -2207], [-3078, -2208], [-3070, -2216], [-3068, -2238], [-3078, -2252],
          [-3100, -2262], [-3150, -2266], [-3180, -2262], [-3197, -2245], [-3200, -2226]]
# From the road to the sandy clearing by the south-west corner. The first point becomes a vertex of the road.
ENTRY = [[-3130.1, -2091.65], [-3132, -2099], [-3135.6, -2110], [-3142.5, -2125], [-3148.1, -2137], [-3155, -2155],
         [-3161, -2164.5], [-3168, -2177], [-3175, -2188], [-3183, -2196], [-3190, -2201]]
ENTRY_ROAD = 256949609


def fetch(url, path, data=None):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        part = path.with_name(path.name + ".part")
        with urllib.request.urlopen(url, data, timeout=300) as r, open(part, "wb") as f:
            shutil.copyfileobj(r, f, 1 << 20)
        part.replace(path)
    return path


def write(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False),
                          encoding="utf-8")
    print(path, Path(path).stat().st_size)


# ---------------------------------------------------------------- terrain

def heights():
    """The grid of terrain.py on a larger frame. The values already in the game stay as they are."""
    archive = fetch(CLOUD + "citi/dtm/DTM_Latvija_20m.7z", Path(".work/reljefs.7z"))
    west, east, north, south = -3800, 2600, -4200, 2600
    grid = {}
    with subprocess.Popen([shutil.which("7z") or r"C:\Program Files\7-Zip\7z.exe", "x", "-so", str(archive),
                           "DTM_Latvija_20m.txt"], stdout=subprocess.PIPE) as proc:
        # The source grid is offset a few metres from round numbers.
        e, n, _ = map(float, proc.stdout.readline().split())
        e0 = e + 20 * math.floor((E0 + west - e) / 20)
        n0 = n + 20 * math.floor((N0 - south - n) / 20)
        cols, rows = (east - west) // 20 + 2, (south - north) // 20 + 2

        def prefix(a, count):
            return "|".join(str(i) for i in range(int(a // 1000), int((a + count * 20) // 1000) + 1)).encode()
        row = re.compile(b"^((?:" + prefix(e0, cols) + rb")\S+) +((?:" + prefix(n0, rows) + rb")\S+) +(\S+)", re.M)
        while len(grid) < cols * rows and (chunk := proc.stdout.read(4 << 20)):
            if not chunk.endswith(b"\n"):
                chunk += proc.stdout.readline()
            for e, n, h in row.findall(chunk):
                c, r = round((float(e) - e0) / 20), round((float(n) - n0) / 20)
                if 0 <= c < cols and 0 <= r < rows:
                    grid[c, r] = float(h)
        proc.terminate()
    assert len(grid) == cols * rows, f"{len(grid)} of {cols * rows} source points"
    fx, fy = (E0 + west - e0) / 20, (N0 - south - n0) / 20
    out = []
    for z in range(north, south + 1, 20):
        r = (south - z) // 20
        for c in range(cols - 1):
            a = grid[c, r] * (1 - fx) + grid[c + 1, r] * fx
            b = grid[c, r + 1] * (1 - fx) + grid[c + 1, r + 1] * fx
            out.append(round(10 * (a * (1 - fy) + b * fy)))
    out = np.array(out).reshape(341, 321)
    old = np.array(json.loads(Path("data/heights.json").read_text()))
    old = old.reshape(341, 321)[80:, 60:] if old.size == out.size else old.reshape(261, 261)
    print("largest difference from the old grid:", np.abs(out[80:, 60:] - old).max(), "dm; range",
          out.min() / 10, out.max() / 10)
    out[80:, 60:] = old
    write("data/heights.json", out.ravel().tolist())


# ------------------------------------------------------------- orthophoto

def mosaic():
    """The sheets at 0.25 m, down to z=-1200."""
    import tifffile
    cache = WORK / "mosaic.npy"
    if not cache.exists():
        files = [fetch(f"{CLOUD}ortofoto_rgb_v6/{name}.{ext}", WORK / "tif" / f"{name[5:]}.{ext}")
                 for name in SHEETS for ext in ("tfw", "tif")]
        out = np.zeros(((-1200 - Z0) * 4, W * 4, 3), np.uint8)
        for tfw, tif in zip(files[::2], files[1::2]):
            v = [*map(float, tfw.read_text().split())]  # centre of the first pixel
            c, r = round((v[4] - .125 - E0 - X0) * 4), round((N0 - v[5] - .125 - Z0) * 4)
            img = tifffile.imread(tif)
            a, b, d, e = max(c, 0), min(c + img.shape[1], W * 4), max(r, 0), min(r + img.shape[0], len(out))
            out[d:e, a:b] = img[d - r:e - r, a - c:b - c, :3]
            tif.unlink()  # 300 MB each
        np.save(cache, out)
    return np.load(cache, mmap_mode="r")


def metre():
    img = mosaic()
    rows = [np.asarray(img[r:r + 400]).reshape(100, 4, W, 4, 3).mean((1, 3), dtype=np.float32)
            for r in range(0, len(img), 400)]
    return np.concatenate(rows)


def photo():
    img = metre()
    old = np.asarray(Image.open("data/materials/priekule_2016_2018.jpg").convert("RGB"), np.float32)[:1300]
    x, z = -1500 - X0, -2500 - Z0  # the first picture on ours

    # Means of 5 m squares: the pictures were sharpened and compressed differently.
    def block(a):
        return a.reshape(len(a) // 5, 5, -1, 5, 3).mean((1, 3))
    for c in range(3):
        gain, offset = np.polyfit(block(img[z:, x:])[..., c].ravel(), block(old)[..., c].ravel(), 1)
        img[..., c] = img[..., c] * gain + offset
        left = block(old)[..., c] - block(img[z:, x:])[..., c]
        print(f"{'RGB'[c]}: gain {gain:.3f} offset {offset:.1f}, left over +- {left.std():.2f}, north seam "
              f"{left[:10].mean():.2f}, west seam {left[:, :10].mean():.2f}")
    img = np.clip(img + .5, 0, 255).astype(np.uint8)
    for name, part, size in (("ziemeli", img[:1600], 2.4e6), ("rietumi", img[1600:, :2200], 1e6)):
        for quality in range(90, 40, -2):
            f = io.BytesIO()
            Image.fromarray(part).save(f, "JPEG", quality=quality, optimize=True, progressive=True)
            if f.tell() <= size:
                break
        Path(f"data/materials/priekule_{name}.jpg").write_bytes(f.getvalue())
        print(name, part.shape, "quality", quality, f.tell())


# ------------------------------------------------------------------ lidar

def lidar_module():
    import lidar
    lidar.WORK, lidar.LAS, lidar.DTM = WORK, WORK / "las", WORK / "dtm"
    lidar.OUT_B, lidar.OUT_T = WORK / "building_heights.json", WORK / "trees.json"
    return lidar


def summarise(name, footprints):
    """Roof samples and tree tops as in lidar.py, plus the height of the canopy."""
    lidar = lidar_module()
    import laspy
    e, n = (1000 * v for v in LAS[name])
    path = fetch(f"{CLOUD}las/{name[:4]}/{name}.las", lidar.LAS / f"{name}.las")
    result = lidar.process({"name": name, "e": e, "n": n}, footprints)
    las = laspy.read(path)
    kind = np.asarray(las.classification)
    k = (kind == lidar.HIGH) | (kind == lidar.MID)
    crowns = lidar.raster(np.asarray(las.x)[k], np.asarray(las.y)[k], np.asarray(las.z)[k], e, n, "max")
    ground = np.fromfile(lidar.DTM / f"{name}.f32", "<f4").reshape(1000, 1000)
    np.save(WORK / f"{name}.npy", np.nan_to_num(np.flipud(crowns) - ground).astype(np.float32))
    lidar.write_json(WORK / f"{name}.json", result)
    path.unlink()  # 150 MB each


def lidar_all(footprints):
    """Building heights, tree tops, and the canopy at 1 m from the north-west corner."""
    lidar = lidar_module()
    (WORK / "las").mkdir(parents=True, exist_ok=True)
    (WORK / "dtm").mkdir(exist_ok=True)
    todo = [k for k in LAS if not (WORK / f"{k}.json").exists()]
    with ProcessPoolExecutor(3) as pool:
        list(pool.map(summarise, todo, [footprints] * len(todo)))
    lidar.publish([json.loads((WORK / f"{k}.json").read_text()) for k in LAS], footprints, BOUNDS)
    crowns = np.zeros((H, W), np.float32)
    for k, (e, n) in LAS.items():
        c, r = e * 1000 - E0 - X0, N0 - n * 1000 - 1000 - Z0
        a, b, d, f = max(c, 0), min(c + 1000, W), max(r, 0), min(r + 1000, H)
        crowns[d:f, a:b] = np.load(WORK / f"{k}.npy")[d - r:f - r, a - c:b - c]
    return json.loads(lidar.OUT_B.read_text()), json.loads(lidar.OUT_T.read_text())["trees"], crowns


# ------------------------------------------------------------- the blocks

def line(g):
    return [[round(x, 2), round(z, 2)] for x, z in g.coords]


def parts(g, kind):
    return [q for q in s.get_parts(g) if q.geom_type == kind and not q.is_empty]


def rings(g, least=3):
    """Polygons without holes: one with an island is cut in two across the island."""
    out = []
    for q in parts(g, "Polygon"):
        q = s.Polygon(q.exterior, [r for r in q.interiors if s.Polygon(r).area > 150])
        if q.interiors:
            x, a, b = q.interiors[0].centroid.x, *q.bounds[1::2]
            out += rings(q.intersection(s.box(-1e5, a - 1, x, b + 1)), least)
            out += rings(q.intersection(s.box(x, a - 1, 1e5, b + 1)), least)
        elif q.area >= least:
            out.append(line(q.exterior)[:-1])
    return out


def outline(mask, simplify):
    """Mask at 1 m -> smooth polygons in game metres."""
    rows = []
    for r, row in enumerate(mask):
        edge = np.flatnonzero(np.diff(np.concatenate(([0], row, [0]))))
        rows += [s.box(X0 + a, Z0 + r, X0 + b, Z0 + r + 1) for a, b in zip(edge[::2], edge[1::2])]
    return s.union_all(rows).buffer(1.5).buffer(-1.5).simplify(simplify)


def ponds(img, crowns):
    """Water around the seeds: what touches the seed and has its colour."""
    from scipy import ndimage as nd
    out = []
    for x, z, *much in WATER:
        a, d = max(0, x - X0 - 190), max(0, z - Z0 - 190)
        part = nd.uniform_filter(img[d:z - Z0 + 190, a:x - X0 + 190], (3, 3, 1))
        c, r = x - X0 - a, z - Z0 - d
        tone = np.median(part[r - 2:r + 3, c - 2:c + 3], (0, 1))
        near = np.abs(part - tone).max(2) < (much or [13])[0]
        near = nd.binary_opening(near & (crowns[d:d + len(part), a:a + part.shape[1]] < 2), iterations=1)
        label, _ = nd.label(near)
        assert label[r, c], (x, z)
        mask = np.pad(label == label[r, c], 6)
        mask = nd.binary_closing(mask, iterations=4)[6:-6, 6:-6]
        full = np.zeros(img.shape[:2], bool)
        full[d:d + mask.shape[0], a:a + mask.shape[1]] = nd.binary_opening(mask, iterations=2)
        out += [q for q in parts(outline(full, 1), "Polygon") if q.area > 150]
    return s.union_all(out)


def groves(crowns):
    from scipy import ndimage as nd
    m = nd.binary_closing(crowns > 4, iterations=4)
    m = nd.binary_opening(m, iterations=6)
    label, _ = nd.label(m)
    size = np.bincount(label.ravel())
    size[0] = 0
    return outline((size > 2500)[label], 2.5)


def osm():
    from pyproj import Transformer
    path = fetch("https://overpass.kumi.systems/api/interpreter", WORK / "osm_wide.json",
                 urllib.parse.urlencode({"data": OVERPASS}).encode())
    project = Transformer.from_crs(4326, 3059, always_xy=True).transform
    items = json.loads(path.read_text(encoding="utf-8"))["elements"]
    ways, holes = {}, {}
    for o in items:
        if o["type"] == "way":
            p = [project(q["lon"], q["lat"]) for q in o["geometry"]]
            ways[o["id"]] = o.get("tags", {}), [[round(x - E0, 2), round(N0 - y, 2)] for x, y in p]
    for o in items:  # a multipolygon lends its tags to the outer way
        for m in o.get("members", []):
            if m["role"] == "outer" and m["ref"] in ways:
                tags, p = ways[m["ref"]]
                ways[m["ref"]] = {**o["tags"], **tags}, p
                holes[m["ref"]] = [ways[q["ref"]][1] for q in o["members"] if q["role"] == "inner" and q["ref"] in ways]
    return ways, holes


def roads_of(ways, town):
    roads = []
    south = {}
    for r in town["roads"]:
        south.setdefault(r["i"], []).append(r)
    p = ways[ENTRY_ROAD][1]
    k = min(range(1, len(p)), key=lambda k: s.LineString(p[k - 1:k + 1]).distance(s.Point(ENTRY[0])))
    p.insert(k, ENTRY[0])
    ways[-4000] = {"highway": "track"}, ENTRY
    for ident, (t, p) in ways.items():
        kind = t.get("highway")
        if not kind or not AREA.intersects(s.LineString(p)):
            continue
        for g in parts(s.line_merge(AREA.intersection(s.LineString(p))), "LineString"):
            q = line(g)
            if g.length < 60 and all(s.Point(e).distance(AREA.exterior) < .01 for e in (q[0], q[-1])):
                continue  # a corner of a road that is outside
            width = WIDTH.get(kind, 1.55)
            name, ref, surface = t.get("name", ""), t.get("ref", ""), t.get("surface")
            if ref == "P106":
                width = 7
            dirt = surface in DIRT or not surface and (kind in ("track", "service") or ident in GRAVEL_WAYS)
            for old in south.get(ident, []):  # continue exactly where the town stops
                for i in (0, -1):
                    for j in (0, -1):
                        if (q[i][1] == -2500 or q[i][0] == -1500) and math.dist(q[i], old["p"][j]) < .05:
                            q[i] = [*old["p"][j]]
                            kind, width, name, ref = (old[k] for k in ("k", "w", "name", "ref"))
            roads.append(dict(i=ident, p=q, k=kind, w=width, name=name, ref=ref, circle=False, dirt=dirt,
                              bridge=t.get("bridge") == "yes", one=t.get("oneway") == "yes"))
    return roads


def guessed(b, buildings, measured):
    """The middle height of the nine measured buildings most like this one, marked as a guess."""
    like = [measured[str(c["i"])] | {"w": c["w"]} for c in buildings if str(c["i"]) in measured and c["shed"] == b["shed"]]
    like = sorted((h for h in like if h["eaves"] and h["roof"] != "flat"), key=lambda h: abs(h["w"] - b["w"]))[:9]
    return dict(height=round(statistics.median(h["height"] for h in like), 1),
                eaves=round(statistics.median(h["eaves"] for h in like), 1), roof="pitched", guess=True)


def buildings_of():
    """Outlines from the cadastre, shaped as town.json. The id is the negative cadastre number, as in annexes.json."""
    import cadastre
    cadastre.CACHE.mkdir(parents=True, exist_ok=True)
    cadastre.fetch_inputs(False)
    shapes = {}
    for code, g in cadastre.polygons(BOUNDS).items():
        g = s.transform(g, lambda a: np.column_stack((a[:, 0] - E0, N0 - a[:, 1])))
        g = max(parts(g, "Polygon"), key=lambda q: q.area)
        if g.area >= 5 and AREA.contains(g.centroid):
            shapes[code] = g
    rows = cadastre.attributes(shapes)
    out = []
    for code, g in sorted(shapes.items()):
        u, v, w = list(g.minimum_rotated_rectangle.exterior.coords)[:3]
        if math.dist(u, v) < math.dist(v, w):
            u, v, w = v, w, u
        cad = cadastre.compact(code, rows.get(code, {}))
        out.append(dict(i=-int(code), x=round(g.centroid.x, 2), z=round(g.centroid.y, 2),
                        a=round(math.atan2(v[1] - u[1], v[0] - u[0]), 5), l=round(math.dist(u, v), 2),
                        w=round(math.dist(v, w), 2), p=line(g.simplify(.18).exterior)[:-1], n=cad["floors"] or 1,
                        shed=g.area < 53 or cad["use"] in SHED_USE, name="", cad=cad))
    return out


def trees_of(found, roads, buildings, wet, crowns):
    """All trees by roads and yards, on forest edges and at Judu kapi; the depths of the groves are thinned."""
    from scipy import ndimage as nd
    random.seed(106)
    blocked = s.union_all([*(s.LineString(r["p"]).buffer(r["w"] / 2 + 1.5) for r in roads),
                           *(s.Polygon(b["p"]).buffer(.5) for b in buildings), wet])
    points = s.points([t[:2] for t in found])
    s.prepare(blocked)
    s.prepare(AREA)
    # Lidar also has wires and poles among the plants: a crown is at least three metres wide.
    crown = nd.binary_dilation(nd.binary_opening(crowns > 2, np.ones((3, 3))), iterations=1)
    real = [crown[min(H - 1, max(0, int(t[1] - Z0))), min(W - 1, max(0, int(t[0] - X0)))] for t in found]
    good = np.array(real) & s.contains(AREA, points) & ~s.intersects(blocked, points)
    road = s.distance(points, s.union_all([s.LineString(r["p"]) for r in roads if r["w"] > 2]))
    yard = s.distance(points, s.union_all([s.Polygon(b["p"]) for b in buildings]))
    graves = s.distance(points, PARCEL)
    depth = nd.distance_transform_edt(nd.binary_closing(crowns > 4, iterations=3))
    keep, edge, deep = [], [], []
    for t, ok, a, b, c in zip(found, good, road, yard, graves):
        if ok:
            inner = depth[min(H - 1, int(t[1] - Z0)), min(W - 1, int(t[0] - X0))]
            (keep if a < 45 or b < 50 or c < 30 else edge if inner < 7 else deep).append(t)
    print(f"trees: {len(found)} found, {len(keep)} by roads, yards and graves, {len(edge)} on edges, {len(deep)} deeper")
    for more in (edge, deep):
        keep += random.sample(more, min(max(0, MAX_TREES - len(keep)), len(more)))
    return sorted(keep)


def town():
    old = json.loads(Path("data/town.json").read_text(encoding="utf-8"))
    ways, holes = osm()
    roads = roads_of(ways, old)
    buildings = buildings_of()
    footprints = [(b["i"], s.Polygon([(E0 + x, N0 - z) for x, z in b["p"]]).buffer(0)) for b in buildings]
    measured, found, crowns = lidar_all(footprints)
    measured.update({str(i): v for i, v in FLAT.items()})
    buildings = [b for b in buildings if str(b["i"]) in measured or b["i"] in SEEN]
    measured.update({str(b["i"]): guessed(b, buildings, measured) for b in buildings if str(b["i"]) not in measured})

    zones, water, wood = [], [], []
    for ident, (t, p) in ways.items():
        kind = t.get("landuse") or t.get("natural")
        # The CORINE outlines of 2006 are coarse and lie across fields. Lidar shows the real forest.
        if kind not in ("wood", "forest", "farmland", "water", "scrub", "cemetery") or len(p) < 4 or t.get("source") == "CLC_2006":
            continue
        g = s.Polygon(p, holes.get(ident)).buffer(0)
        if not g.intersects(AREA):
            continue
        if ident == POND:  # stays whole and replaces the half in town.json
            half = next((q for z, q in old["zones"] if z == "water" and [896.64, -2099.93] in q), [])
            assert all(q in p for q in half if q[1] != -2500)
            pond = g
            zones.append(["water", p[:-1]])
        elif kind == "water":
            water.append(g.intersection(AREA))
        elif kind in ("wood", "forest"):
            wood.append((kind, g.intersection(AREA)))
        else:
            zones += [[kind, r] for r in rings(g.intersection(AREA))]
    lanes = s.union_all([s.LineString(r["p"]).buffer(r["w"] / 2 + 1) for r in roads])
    known = s.union_all([pond, *water])
    water += [q for q in parts(ponds(metre()[:H], crowns).intersection(AREA).difference(lanes), "Polygon")
              if q.distance(known) > 4 and q.area > 150]
    zones += [["water", r] for q in water for r in rings(q)]
    wet = s.union_all([s.Polygon(p) for kind, p in zones if kind == "water"])
    zones.append(["cemetery", GRAVES])
    wood.append(("forest", PARCEL))
    taken = s.union_all([wet, lanes, s.Polygon(GRAVES)])
    mapped = s.union_all([g for _, g in wood])
    more = groves(crowns).intersection(AREA).difference(mapped).buffer(-3).buffer(3)
    for kind, g in [*wood, *(("forest", q) for q in parts(more, "Polygon") if q.area > 2500)]:
        zones += [[kind, r] for r in rings(g.difference(taken).simplify(.5), 400)]

    data = dict(roads=roads, zones=zones, buildings=buildings,
                trees=trees_of(found, roads, buildings, wet, crowns), streams=[], heights=measured)
    print({k: len(v) for k, v in data.items()})
    write("data/north.json", data)


if __name__ == "__main__":
    WORK.mkdir(parents=True, exist_ok=True)
    for step in (heights, photo, town):
        if len(sys.argv) < 2 or step.__name__ in sys.argv[1:]:
            step()
