"""Attach the user's own facade photos in foto/ to buildings in the game.

Run from the project root:  python tools/photos.py
See foto/LASI_MANI.md for how to take and name the photos.

Each photo is matched to a building and one wall of its footprint:
  1. file name = address or landmark name ("Vaiņodes iela 5 - sāns.jpg"), else
  2. phone GPS position + compass direction from EXIF: the first wall hit by
     the viewing ray, else the nearest building's wall facing the camera.

Outputs (rewritten atomically on every run):
  data/photos/<sha1>.jpg   resized copy, max 1600 px, no EXIF/GPS
  data/photos.json         {"photos": [{...}]}, newest photo first per wall
  foto/parskats.md         human-readable report in Latvian

data/photos.json entry:
  file      "data/photos/<sha1>.jpg"
  building  building id (town.json "i", or annexes.json "i" for extra outlines)
  wall      index k: the wall from p[k] to p[(k+1) % len(p)] of that building
  width, height   image pixels after resize
  taken     "YYYY-MM-DD" or null
  match     "name" | "gps-heading" | "gps-nearest"
  camera    [x, z] game metres or null
  address   address or landmark name, or ""
Game frame: x = E - 351300, z = 257600 - N (LKS-92, EPSG:3059).
"""
import hashlib
import json
import math
import os
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, ".work/python")
from PIL import Image, ImageOps  # noqa: E402
from pyproj import Transformer  # noqa: E402

E0, N0 = 351300, 257600
SRC = Path("foto")
OUT_DIR = Path("data/photos")
OUT = Path("data/photos.json")
REPORT = SRC / "parskats.md"
EXTS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_SIDE = 1600
RAY = 80        # m, how far a photo can look
NEAREST = 35    # m, fallback search radius without a compass heading

to_lks = Transformer.from_crs(4326, 3059, always_xy=True).transform


def norm(text):
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def load_buildings():
    town = json.loads(Path("data/town.json").read_text(encoding="utf-8"))
    records = json.loads(Path("data/addresses.json").read_text(encoding="utf-8"))["records"]
    out = []
    for b in town["buildings"]:
        address = (records.get(str(b["i"])) or ["", "", ""])[1]
        out.append({"i": b["i"], "p": b["p"], "address": address, "name": b.get("name", "")})
    annexes = Path("data/annexes.json")
    if annexes.exists():
        for b in json.loads(annexes.read_text(encoding="utf-8")):
            out.append({"i": b["i"], "p": b["p"], "address": b.get("address", ""), "name": b.get("name", "")})
    return out


def exif_info(img):
    """(lat, lon, heading or None, 'YYYY-MM-DD' or None) from EXIF."""
    exif = img.getexif()
    taken = exif.get_ifd(0x8769).get(0x9003) or exif.get(0x0132)
    date = None
    if taken and re.match(r"\d{4}:\d{2}:\d{2}", str(taken)):
        date = str(taken)[:10].replace(":", "-")
    gps = exif.get_ifd(0x8825)
    if not gps or 2 not in gps or 4 not in gps:
        return None, None, None, date

    def deg(v, ref):
        d = float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
        return -d if ref in ("S", "W") else d

    try:
        lat = deg(gps[2], gps.get(1, "N"))
        lon = deg(gps[4], gps.get(3, "E"))
    except Exception:
        return None, None, None, date
    heading = float(gps[17]) if 17 in gps else None  # GPSImgDirection
    return lat, lon, heading, date


def game_xy(lat, lon):
    e, n = to_lks(lon, lat)
    return e - E0, N0 - n


def walls(p):
    for k in range(len(p)):
        yield k, p[k], p[(k + 1) % len(p)]


def signed_area(p):
    return sum(a[0] * b[1] - b[0] * a[1] for _, a, b in walls(p)) / 2


def outward(p, a, b):
    """Unit outward normal of wall a->b."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dz) or 1
    nx, nz = dz / length, -dx / length
    return (nx, nz) if signed_area(p) > 0 else (-nx, -nz)


def facing_wall(b, x, z):
    """Wall of b whose outside faces point (x, z) most squarely, weighted by width."""
    best, score = None, -1e9
    for k, a, c in walls(b["p"]):
        mx, mz = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2
        vx, vz = x - mx, z - mz
        d = math.hypot(vx, vz) or 1
        nx, nz = outward(b["p"], a, c)
        s = (nx * vx + nz * vz) / d * math.log1p(math.hypot(c[0] - a[0], c[1] - a[1]))
        if s > score:
            best, score = k, s
    return best


def ray_hit(buildings, x, z, heading):
    """First wall hit looking along the compass heading (0 = north, 90 = east)."""
    rad = math.radians(heading)
    dx, dz = math.sin(rad), -math.cos(rad)  # north is -z in the game frame
    best = None
    for b in buildings:
        for k, a, c in walls(b["p"]):
            ex, ez = c[0] - a[0], c[1] - a[1]
            den = dx * ez - dz * ex
            if abs(den) < 1e-9:
                continue
            t = ((a[0] - x) * ez - (a[1] - z) * ex) / den
            u = ((a[0] - x) * dz - (a[1] - z) * dx) / den
            if 0.5 < t < RAY and 0 <= u <= 1:
                nx, nz = outward(b["p"], a, c)
                if nx * dx + nz * dz < 0 and (best is None or t < best[0]):  # front side only
                    best = (t, b, k)
    return best


def contains(p, x, z):
    inside = False
    for _, a, c in walls(p):
        if (a[1] > z) != (c[1] > z) and x < (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) + a[0]:
            inside = not inside
    return inside


def nearest(buildings, x, z):
    """Closest building, skipping one the camera seems to stand in (GPS error ~5 m)."""
    best = None
    for b in buildings:
        if contains(b["p"], x, z):
            continue
        for _, a, c in walls(b["p"]):
            ex, ez = c[0] - a[0], c[1] - a[1]
            t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / ((ex * ex + ez * ez) or 1)))
            d = math.hypot(x - a[0] - t * ex, z - a[1] - t * ez)
            if d < NEAREST and (best is None or d < best[0]):
                best = (d, b)
    return best


def by_name(buildings, stem):
    key = norm(stem.split(" - ")[0])
    if not key:
        return None
    for field in ("address", "name"):
        hits = [b for b in buildings if b[field] and norm(b[field]) == key]
        if hits:
            return max(hits, key=lambda b: abs(signed_area(b["p"])))
    return None


def write_json(path, obj):
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, path)


def main():
    buildings = load_buildings()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    photos, problems, keep = [], [], set()
    files = sorted(f for f in SRC.iterdir() if f.suffix.lower() in EXTS)
    for f in files:
        try:
            img = Image.open(f)
            lat, lon, heading, date = exif_info(img)
            img = ImageOps.exif_transpose(img).convert("RGB")
        except Exception as e:
            problems.append((f.name, f"neizdevās atvērt ({e})"))
            continue

        camera = game_xy(lat, lon) if lat is not None else None
        building, wall, how = by_name(buildings, f.stem), None, None
        if building:
            how = "name"
            wall = facing_wall(building, *camera) if camera else None
        elif camera and heading is not None and (hit := ray_hit(buildings, *camera, heading)):
            _, building, wall = hit
            how = "gps-heading"
        elif camera and (hit := nearest(buildings, *camera)):
            building = hit[1]
            wall = facing_wall(building, *camera)
            how = "gps-nearest"

        if building is None:
            why = "nav GPS, un nosaukums neatbilst nevienai adresei" if camera is None else "tuvumā nav ēkas"
            problems.append((f.name, why))
            continue
        if wall is None:
            # Named but no GPS: use the wall facing the nearest street side, i.e. the longest wall.
            p = building["p"]
            wall = max(range(len(p)), key=lambda k: math.dist(p[k], p[(k + 1) % len(p)]))

        img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        digest = hashlib.sha1(f.read_bytes()).hexdigest()[:16]
        out = OUT_DIR / f"{digest}.jpg"
        if not out.exists():
            tmp = out.with_suffix(".tmp")
            img.save(tmp, "JPEG", quality=85, optimize=True)  # no exif= -> metadata dropped
            os.replace(tmp, out)
        keep.add(out.name)
        photos.append({
            "file": out.as_posix(), "building": building["i"], "wall": wall,
            "width": img.width, "height": img.height, "taken": date, "match": how,
            "camera": [round(camera[0], 1), round(camera[1], 1)] if camera else None,
            "address": building["address"] or building["name"], "source": f.name,
        })

    for old in OUT_DIR.glob("*.jpg"):
        if old.name not in keep:
            old.unlink()
    photos.sort(key=lambda r: (str(r["building"]), r["wall"], r["taken"] or ""), reverse=False)
    newest = {}
    for r in photos:
        newest[(r["building"], r["wall"])] = r  # later date wins
    public = [{k: v for k, v in r.items() if k != "source"} for r in newest.values()]
    write_json(OUT, {"photos": public})

    lines = ["# Foto piesaiste", "", f"Bildes: {len(files)}, piesaistītas: {len(photos)}, spēlē (jaunākā katrai sienai): {len(public)}.", ""]
    how_lv = {"name": "pēc faila nosaukuma", "gps-heading": "pēc GPS un kompasa", "gps-nearest": "pēc GPS (tuvākā ēka)"}
    if photos:
        lines += ["| Bilde | Māja | Siena | Kā atrasts | Datums |", "| --- | --- | --- | --- | --- |"]
        for r in photos:
            lines.append(f"| {r['source']} | {r['address'] or 'ēka ' + str(r['building'])} | {r['wall']} | {how_lv[r['match']]} | {r['taken'] or '?'} |")
    if problems:
        lines += ["", "## Neizdevās", "", "Pārsauc šīs bildes pēc adreses, piem. `Vaiņodes iela 5.jpg`.", ""]
        lines += [f"- {name}: {why}" for name, why in problems]
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"{len(files)} bildes, {len(photos)} piesaistītas, {len(public)} spēlē, {len(problems)} neizdevās -> {REPORT}")


if __name__ == "__main__":
    main()
