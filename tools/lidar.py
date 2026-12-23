"""LĢIA LiDAR -> building heights and tree crowns for the game.

Source: Latvijas Ģeotelpiskās informācijas aģentūra (LĢIA), aerial laser
scanning point clouds, CC BY 4.0.
https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/las/LGIA_OpenData_las_saites.txt

Run from the project root:  python tools/lidar.py
Tiles are processed one at a time, nearest to the town centre first. Each LAS
file is deleted after processing (only small per-tile summaries are kept in
.work/claude_lidar/), so the run can be stopped and resumed. After every tile
data/building_heights.json and data/lidar_trees.json are rewritten atomically
with everything that is complete so far.

Outputs
  data/building_heights.json  {"<osm id>": {"height": m, "eaves": m|null, "roof": "flat"|"pitched"|null}}
  data/lidar_trees.json       {"tiles": [[xMin,zMin,xMax,zMax],...], "trees": [[x,z,h],...]}
Game frame: x = E - 351300, z = 257600 - N (LKS-92 / EPSG:3059 metres).
"""
import json
import os
import struct
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, ".work/python")
import laspy  # noqa: E402
import numpy as np  # noqa: E402
import shapely as s  # noqa: E402

E0, N0 = 351300, 257600
LINKS = "https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/las/LGIA_OpenData_las_saites.txt"
WORK = Path(".work/claude_lidar")
LAS = Path(".work/las")
OUT_B = Path("data/building_heights.json")
OUT_T = Path("data/lidar_trees.json")
GROUND, LOW, MID, HIGH, BUILDING = 2, 3, 4, 5, 6


def game(e, n):
    return e - E0, N0 - n


def write_json(path, obj):
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.replace(tmp, path)


def header(url):
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"Range": "bytes=0-374"})
            b = urllib.request.urlopen(req, timeout=40).read()
            maxx, minx, maxy, miny = struct.unpack("<4d", b[179:211])
            return url, (minx, miny, maxx, maxy)
        except Exception:
            time.sleep(2 + attempt * 3)
    return url, None


def tile_index(bounds):
    """1 km tiles overlapping the game bounds (LKS-92), cached."""
    cache = WORK / "tiles.json"
    if cache.exists():
        return json.loads(cache.read_text())
    e_min, n_min, e_max, n_max = bounds
    links = urllib.request.urlopen(LINKS, timeout=60).read().decode().split()
    # Sheet names don't map simply to coordinates; probe the 50k sheets nearby.
    sheets = {}
    for u in links:
        sheets.setdefault(u.split("/")[-2], []).append(u)
    with ThreadPoolExecutor(16) as ex:
        firsts = dict(ex.map(header, [v[0] for v in sheets.values()]))
    near = [k for k, v in sheets.items()
            if firsts[v[0]] is None or (firsts[v[0]][0] < e_max + 30000 and firsts[v[0]][2] > e_min - 30000
                                        and firsts[v[0]][1] < n_max + 30000 and firsts[v[0]][3] > n_min - 30000)]
    with ThreadPoolExecutor(24) as ex:
        heads = dict(ex.map(header, [u for k in near for u in sheets[k]]))
    tiles = []
    for u, b in heads.items():
        if b and b[0] < e_max and b[2] > e_min and b[1] < n_max and b[3] > n_min:
            e, n = round(b[0] / 1000) * 1000, round(b[1] / 1000) * 1000
            tiles.append({"url": u, "name": u.split("/")[-1][:-4], "e": e, "n": n})
    tiles.sort(key=lambda t: (t["e"] + 500 - E0) ** 2 + (t["n"] + 500 - N0) ** 2)
    cache.write_text(json.dumps(tiles, indent=1))
    return tiles


def download(tile):
    path = LAS / f"{tile['name']}.las"
    if path.exists():
        return path
    part = path.with_suffix(".part")
    url = tile["url"]
    head = urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=60)
    size = int(head.headers["Content-Length"])
    step = 8 << 20
    with open(part, "wb") as f:
        f.truncate(size)

    def chunk(start):
        end = min(start + step, size) - 1
        for attempt in range(8):
            try:
                req = urllib.request.Request(url, headers={"Range": f"bytes={start}-{end}"})
                with urllib.request.urlopen(req, timeout=120) as r:
                    cr = r.headers.get("Content-Range", "")
                    if r.status != 206 or not cr.startswith(f"bytes {start}-{end}/"):
                        raise IOError(f"bad Content-Range {r.status} {cr!r}")
                    data = r.read()
                if len(data) != end - start + 1:
                    raise IOError(f"short read {len(data)}")
                with open(part, "r+b") as f:
                    f.seek(start)
                    f.write(data)
                return
            except Exception as e:
                print(f"  retry {tile['name']} @{start >> 20}MiB: {e}", flush=True)
                time.sleep(2 + attempt * 4)
        raise RuntimeError(f"download failed: {tile['name']} @{start}")

    with ThreadPoolExecutor(6) as ex:
        list(ex.map(chunk, range(0, size, step)))
    os.replace(part, path)
    return path


def fill(grid):
    """Fill NaN cells from neighbours (repeated 3x3 mean), then the median."""
    g = grid.copy()
    for _ in range(40):
        m = np.isnan(g)
        if not m.any():
            break
        p = np.pad(g, 1, constant_values=np.nan)
        stack = np.stack([p[i:i + g.shape[0], j:j + g.shape[1]] for i in range(3) for j in range(3)])
        with np.errstate(all="ignore"):
            mean = np.nanmean(stack, 0)
        g[m] = mean[m]
    g[np.isnan(g)] = np.nanmedian(grid) if np.isfinite(grid).any() else 0
    return g


def raster(x, y, v, e, n, how):
    """1 m grid over the tile; row 0 = south."""
    ix = np.clip((x - e).astype(int), 0, 999)
    iy = np.clip((y - n).astype(int), 0, 999)
    g = np.full((1000, 1000), np.nan)
    order = np.argsort(v) if how == "max" else np.argsort(-v)
    g[iy[order], ix[order]] = v[order]
    return g


DTM = WORK / "dtm"


def save_dtm(tile, dtm):
    """1 m bare-earth grid: float32 LE, 1000x1000, row 0 = north edge, col 0 = west edge."""
    DTM.mkdir(exist_ok=True)
    path = DTM / f"{tile['name']}.f32"
    tmp = path.with_suffix(".tmp")
    np.flipud(dtm).astype("<f4").tofile(tmp)
    os.replace(tmp, path)


def write_dtm_index(tiles_done):
    index = [{"file": f"{t['name']}.f32", "bounds": [t["e"] - E0, N0 - (t["n"] + 1000), t["e"] + 1000 - E0, N0 - t["n"]]}
             for t in tiles_done if (DTM / f"{t['name']}.f32").exists()]
    write_json(DTM / "index.json", {"cell": 1, "size": 1000, "dtype": "float32-le", "rows": "north-to-south (game z ascending)",
                                    "cols": "west-to-east (game x ascending)", "height": "LAS-2000,5 metres", "tiles": index})


def process(tile, footprints):
    """Per-tile summary: roof/ground samples per building and tree tops."""
    las = laspy.read(download(tile))
    x, y, z = np.asarray(las.x), np.asarray(las.y), np.asarray(las.z)
    c = np.asarray(las.classification)
    e, n = tile["e"], tile["n"]
    box = s.box(e, n, e + 1000, n + 1000)

    gm = c == GROUND
    dtm = fill(raster(x[gm], y[gm], z[gm], e, n, "min"))
    save_dtm(tile, dtm)

    samples = {}
    roofs = (c == BUILDING)
    rx, ry, rz = x[roofs], y[roofs], z[roofs]
    gx, gy, gz = x[gm], y[gm], z[gm]
    for ident, poly in footprints:
        if not poly.intersects(box):
            continue
        b = poly.bounds
        sel = (rx >= b[0]) & (rx <= b[2]) & (ry >= b[1]) & (ry <= b[3])
        inner = poly.buffer(-0.5)
        if inner.is_empty:
            inner = poly
        k = np.nonzero(sel)[0]
        k = k[s.contains_xy(inner, rx[k], ry[k])]
        ring = poly.buffer(6).difference(poly.buffer(1))
        rb = ring.bounds
        sg = (gx >= rb[0]) & (gx <= rb[2]) & (gy >= rb[1]) & (gy <= rb[3])
        j = np.nonzero(sg)[0]
        j = j[s.contains_xy(ring, gx[j], gy[j])]
        if len(k) or len(j):
            samples[str(ident)] = {
                "roof": np.round(np.column_stack([rx[k], ry[k], rz[k]]), 2).tolist(),
                "ground": np.round(gz[j], 2).tolist(),
            }

    # Canopy height model from vegetation returns, tops = local maxima.
    vm = (c == HIGH) | (c == MID)
    chm = raster(x[vm], y[vm], z[vm], e, n, "max")
    chm = chm - dtm
    chm[np.isnan(chm)] = 0
    r = 2
    p = np.pad(chm, r, constant_values=0)
    local = np.max(np.stack([p[i:i + 1000, j:j + 1000] for i in range(2 * r + 1) for j in range(2 * r + 1)]), 0)
    iy, ix = np.nonzero((chm >= local) & (chm >= 4) & (chm <= 45))
    trees = [[float(e + i + 0.5), float(n + j + 0.5), round(float(chm[j, i]), 1)] for j, i in zip(iy, ix)]

    # Footprint sanity: building points per covered area, for quality notes.
    return {"name": tile["name"], "e": e, "n": n, "buildings": samples, "trees": trees,
            "points": int(len(x)), "classes": {int(k): int(v) for k, v in zip(*np.unique(c, return_counts=True))}}


def building_result(poly, roof, ground):
    if len(roof) < 8 or len(ground) < 3:
        return None
    roof = np.asarray(roof)
    g = float(np.median(ground))
    h = roof[:, 2] - g
    h = h[(h > 0.5) & (h < 70)]
    if len(h) < 8:
        return None
    cells = len({(int(a), int(b)) for a, b in roof[:, :2]})
    if cells < 0.25 * poly.area and cells < 40:
        return None  # too little of the roof seen
    top = float(np.percentile(h, 95))  # drops chimneys/antennas
    low = float(np.percentile(h, 8))
    spread = float(np.percentile(h, 90) - np.percentile(h, 10))
    rect = poly.minimum_rotated_rectangle
    xs, ys = rect.exterior.coords.xy
    short = min(np.hypot(xs[1] - xs[0], ys[1] - ys[0]), np.hypot(xs[2] - xs[1], ys[2] - ys[1]))
    if top < 2:
        return None
    if spread > 1.0 and spread / max(short, 1) > 0.1:
        roof_type, eaves = "pitched", round(max(low, 1.8), 1)
    elif spread < 0.8:
        roof_type, eaves = "flat", round(top, 1)
    else:
        roof_type, eaves = None, None
    return {"height": round(top, 1), "eaves": eaves, "roof": roof_type}


def publish(tiles_done, footprints, bounds_game):
    done = {(t["e"], t["n"]) for t in tiles_done}
    covered = s.union_all([s.box(e, n, e + 1000, n + 1000) for e, n in done]) if done else s.Polygon()
    roof, ground = {}, {}
    for t in tiles_done:
        for ident, v in t["buildings"].items():
            roof.setdefault(ident, []).extend(v["roof"])
            ground.setdefault(ident, []).extend(v["ground"])
    heights = {}
    for ident, poly in footprints:
        key = str(ident)
        if key in roof and covered.contains(poly.buffer(6)):
            r = building_result(poly, roof[key], ground[key])
            if r:
                heights[key] = r
    write_json(OUT_B, heights)

    # Trees: suppress duplicates (tile edges, multi-top crowns), tallest first.
    xmin, zmin, xmax, zmax = bounds_game
    pts = [tr for t in tiles_done for tr in t["trees"]]
    pts.sort(key=lambda t: -t[2])
    kept, grid = [], {}
    for e, n, h in pts:
        x, z = e - E0, N0 - n
        if not (xmin <= x <= xmax and zmin <= z <= zmax):
            continue
        rad = max(2.5, 0.18 * h)
        cx, cz = int(x // 5), int(z // 5)
        ok = True
        for i in range(cx - 2, cx + 3):
            for j in range(cz - 2, cz + 3):
                for ox, oz, orad in grid.get((i, j), ()):
                    if (ox - x) ** 2 + (oz - z) ** 2 < max(rad, orad) ** 2:
                        ok = False
                        break
                if not ok:
                    break
            if not ok:
                break
        if ok:
            grid.setdefault((cx, cz), []).append((x, z, rad))
            kept.append([round(x, 1), round(z, 1), h])
    tiles = [[e - E0, N0 - (n + 1000), e + 1000 - E0, N0 - n] for e, n in sorted(done)]
    write_json(OUT_T, {"tiles": tiles, "trees": kept})
    return len(heights), len(kept)


def main():
    WORK.mkdir(parents=True, exist_ok=True)
    LAS.mkdir(parents=True, exist_ok=True)
    town = json.loads(Path("data/town.json").read_text(encoding="utf-8"))
    xmin, zmin, xmax, zmax = town["bounds"]
    bounds = (E0 + xmin, N0 - zmax, E0 + xmax, N0 - zmin)
    footprints = []
    for b in town["buildings"]:
        poly = s.Polygon([(E0 + px, N0 - pz) for px, pz in b["p"]]).buffer(0)
        if not poly.is_empty:
            footprints.append((b["i"], poly))
    tiles = tile_index(bounds)
    only = int(sys.argv[1]) if len(sys.argv) > 1 else len(tiles)
    print(f"{len(tiles)} tiles, {len(footprints)} buildings")
    done = []
    with ThreadPoolExecutor(1) as prefetch:
        nxt = None
        for k, tile in enumerate(tiles[:only]):
            summary = WORK / f"{tile['name']}.json"
            if summary.exists() and (DTM / f"{tile['name']}.f32").exists():
                done.append(json.loads(summary.read_text()))
                continue
            if nxt is None or nxt[0] != tile["name"]:
                nxt = (tile["name"], prefetch.submit(download, tile))
            nxt[1].result()
            later = [t for t in tiles[k + 1:only] if not (DTM / f"{t['name']}.f32").exists()]
            if later:
                nxt = (later[0]["name"], prefetch.submit(download, later[0]))
            t0 = time.time()
            res = process(tile, footprints)
            write_json(summary, res)
            (LAS / f"{tile['name']}.las").unlink(missing_ok=True)
            done.append(res)
            write_dtm_index(done)
            nb, nt = publish(done, footprints, (xmin, zmin, xmax, zmax))
            print(f"[{len(done)}/{len(tiles)}] {tile['name']} {time.time() - t0:.0f}s -> {nb} buildings, {nt} trees", flush=True)
    nb, nt = publish(done, footprints, (xmin, zmin, xmax, zmax))
    print(f"done: {len(done)} tiles, {nb} buildings, {nt} trees")


if __name__ == "__main__":
    main()
