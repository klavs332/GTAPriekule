"""Join Valsts zemes dienests building records to Priekule's OSM polygons.

Run from the project root using python tools/cadastre.py [--refresh].
Requires requests, lxml, pyshp, and shapely 2. Source archives are cached
under .work/cadastre, never included in the game bundle.

VZD, Kadastra informācijas sistēmas atvērtie dati, CC BY 4.0
https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atvertie-dati
https://data.gov.lv/dati/dataset/kadastra-informacijas-sistemas-atverti-telpiskie-dati
Footprints and addresses used for matching © OpenStreetMap contributors.
"""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
import io
import json
from pathlib import Path
import re
import shutil
import struct
import sys
import zipfile

sys.path.insert(0, ".work/python")
import requests
from lxml import etree
import shapefile
import shapely as geo

CACHE = Path(".work/cadastre")
TEXT = "kadastra-informacijas-sistemas-atvertie-dati"
MAP = "kadastra-informacijas-sistemas-atverti-telpiskie-dati"
DISTRICT = "0027000"
SURVEY = DISTRICT + "_kk_shp.zip"
ORIGIN = (351300, 257600)


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save(path, data):
    # Keep partially written exports out of subsequent processing steps.
    tmp = CACHE / (path.name + ".part")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"),
                              allow_nan=False), encoding="utf-8")
    tmp.replace(path)


def archive_path(name):
    return CACHE / (name if name == SURVEY else DISTRICT+"_"+name)


def keep_district(tmp, name):
    # Keep only Dienvidkurzeme in the local XML caches. The nationwide
    # archives are much larger than the regional subset we actually use.
    target = archive_path(name)
    if name == SURVEY:
        tmp.replace(target)
        return
    local_zip = target.with_suffix(".part")
    with zipfile.ZipFile(tmp) as src, zipfile.ZipFile(
            local_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=3) as dst:
        members = [f for f in src.namelist()
                   if f"/{DISTRICT}_" in f and f.endswith(".xml")]
        if not members:
            raise ValueError(f"{DISTRICT} not found in VZD {name}")
        for member in members:
            with src.open(member) as reader, dst.open(member, "w") as writer:
                shutil.copyfileobj(reader, writer, length=512*1024)
    local_zip.replace(target)
    tmp.unlink()


def fetch_inputs(refresh):
    files = ("building.zip", "address.zip", SURVEY)
    needed = [name for name in files if refresh or not zipfile.is_zipfile(archive_path(name))]
    if not needed:
        return
    urls = {}
    for package in (TEXT, MAP):
        response = requests.get("https://data.gov.lv/dati/api/3/action/package_show",
                                params={"id": package}, timeout=35)
        response.raise_for_status()
        for resource in response.json()["result"]["resources"]:
            url = resource["url"]
            urls[url.rsplit("/", 1)[-1].lower()] = url

    def fetch(name):
        tmp = CACHE / (name + ".part")
        print("Downloading", urls[name])
        with requests.get(urls[name], stream=True, timeout=90) as response:
            response.raise_for_status()
            with tmp.open("wb") as file:
                for chunk in response.iter_content(512 * 1024):
                    file.write(chunk)
        if not zipfile.is_zipfile(tmp):
            raise ValueError(f"{name} is not a ZIP archive")
        keep_district(tmp, name)

    with ThreadPoolExecutor(3) as pool:
        list(pool.map(fetch, needed))


def geographic(lx, lz):
    return ORIGIN[0]+lx, ORIGIN[1]-lz


def local(x, y):
    return [round(x-ORIGIN[0], 2), round(ORIGIN[1]-y, 2)]


def polygons(bounds):
    x, z, X, Z = bounds
    a, b = geographic(x-30, Z+30)
    c, d = geographic(X+30, z-30)
    # Read the SHP bounding boxes first. Only the groups near the town need
    # to be decoded. Keep the original EPSG:3059 axes for the spatial join.
    parts = defaultdict(list)
    with zipfile.ZipFile(CACHE/SURVEY) as archive:
        for name in archive.namelist():
            if not name.endswith("/KKBuilding.shp"):
                continue
            with archive.open(name) as stream:
                x0, y0, x1, y1 = struct.unpack_from("<dddd", stream.read(68), 36)
            if x1 < a or y1 < b or x0 > c or y0 > d:
                continue
            files = {ext: io.BytesIO(archive.read(name[:-3]+ext))
                     for ext in ("shp", "shx", "dbf")}
            with shapefile.Reader(**files) as reader:
                for item in reader.iterShapeRecords(bbox=(a, b, c, d)):
                    shape = geo.geometry.shape(item.shape.__geo_interface__)
                    if not shape.is_valid:
                        shape = shape.buffer(0)
                    if shape.area > 0:
                        parts[item.record.CODE].append(shape)
    return {code: geo.union_all(items) for code, items in parts.items()}


def records(name):
    # Stream individual records and release parsed nodes immediately.
    with zipfile.ZipFile(archive_path(name.lower()+".zip")) as archive:
        members = [f for f in archive.namelist()
                   if f"/{DISTRICT}_" in f and f.endswith(".xml")]
        if not members:
            raise ValueError(f"{DISTRICT} not found in VZD {name}")
        for member in members:
            print("Reading", member)
            with archive.open(member) as stream:
                for _, obj in etree.iterparse(stream, events=("end",),
                                              tag="{*}"+name+"ItemData",
                                              resolve_entities=False):
                    yield obj
                    obj.clear()
                    parent = obj.getparent()
                    while obj.getprevious() is not None:
                        del parent[0]


def number(value):
    return int(value) if value and value.isdigit() else None


def attributes(polys):
    # House + street are only used to confirm overlapping geometries.
    # No household or owner information is requested or copied.
    address = defaultdict(set)
    for obj in records("Address"):
        code = obj.findtext(".//{*}ObjectCadastreNr")
        if code in polys:
            for entry in obj.findall("{*}AddressData"):
                street = entry.findtext("{*}Street")
                house = entry.findtext("{*}House")
                if street and house:
                    address[code].add(street+" "+house)

    rows = {}
    for obj in records("Building"):
        basic = obj.find("{*}BuildingBasicData")
        if basic is None:
            continue
        code = basic.findtext("{*}BuildingCadastreNr")
        if code not in polys:
            continue
        materials = defaultdict(list)
        for element in obj.findall(".//{*}ConstructionDataList"):
            kind = element.findtext("{*}BuildingElementName")
            materials[kind].extend(q.text for q in element.findall(".//{*}MaterialKindName")
                                   if q.text)
        # Older records put the outside wall type directly under BasicData.
        exterior = [node.text for node in basic.findall(
            "{*}BuildingMaterialKind/{*}MaterialKindName") if node.text]
        rows[code] = dict(
            address=sorted(address[code]),
            use=basic.findtext(".//{*}BuildingUseKindId"),
            floors=number(basic.findtext("{*}BuildingGroundFloors")),
            year=number(basic.findtext("{*}BuildingExploitYear")),
            walls=exterior or materials["Sienas (vertikālā konstrukcija)"],
            roofing=materials["Jumta segums"],
        )
    return rows


def cached_attributes(polys):
    stamp = {name: archive_path(name).stat().st_mtime_ns
             for name in (SURVEY, "address.zip", "building.zip")}
    target = CACHE/"attributes.json"
    if target.exists():
        old = load(target)
        if old.get("stamp") == stamp and old["rows"].keys() == polys.keys():
            return old["rows"]
    result = attributes(polys)
    if len(result) < .95*len(polys):
        raise ValueError("Too few VZD buildings matched the district's map")
    save(target, dict(stamp=stamp, rows=result))
    return result


WALLS = {
    "Koka ": "wood",
    "Ķieģeļu mūris": "brick",
    "Akmens mūris": "masonry",
    "Keramikas bloku": "masonry",
    "Skaidbetona mūris": "masonry",
    "Vieglbetona bloki": "masonry",
    "Arbolīta bloki": "masonry",
    "Metāla karkasa": "metal",
    "Tērauda (skārda)": "metal",
    "Dzelzsbetona paneļi": "panel",
    "Monolītais dzelzsbetons": "concrete",
    "Dzelzsbetona gatavelementu": "concrete",
}
# The game's "slate" material represents Latvian corrugated šīferis.
# The register distinguishes asbestos cement from modern fibre cement.
ROOFS = {
    "Azbestcementa loksnes": "slate",
    "Šķiedrcementa loksnes": "slate",
    "Betona, slānekļa, māla kārniņi": "tile",
    "Metāla loksnes": "metal",
    "Ruberoīds": "bitumen",
    "Bitumena loksnes": "bitumen",
}


def material(values, kinds):
    classified = {next((category for prefix, category in kinds.items()
                        if raw.startswith(prefix)), None) for raw in values}
    if len(classified) == 1:
        return classified.pop()
    if classified == {"brick", "masonry"}:
        return "masonry"
    # VZD supplies no proportions, so genuinely mixed finishes stay unknown.
    return None


def compact(code, row):
    return dict(floors=row.get("floors"), wall=material(row.get("walls", []), WALLS),
                roof=material(row.get("roofing", []), ROOFS),
                year=row.get("year"), source=code, use=row.get("use") if row.get("use") != "0" else None)


def normal(s):
    return re.sub(r"[\W_]", "", s.casefold())


def join(town, addresses, polys, rows):
    codes = list(polys)
    tree = geo.STRtree(list(polys.values()))
    groups, overlaps = defaultdict(list), defaultdict(list)
    for b in town["buildings"]:
        osm = b["i"]
        g = geo.Polygon([geographic(*xy) for xy in b["p"]]).buffer(0)
        label = normal(addresses.get(str(osm), ["", ""])[1])
        ranked = []
        for idx in tree.query(g, predicate="intersects"):
            code = codes[idx]
            h = polys[code]
            area = h.intersection(g).area
            if area <= 0:
                continue
            overlaps[code].append(osm)
            iou = area / (g.area+h.area-area)
            ranked.append((iou, area/g.area, area/h.area, code))
        if not ranked:
            continue
        ranked.sort(reverse=True)
        score, cover, share, code = ranked[0]
        official = [normal(a) for a in rows.get(code, {}).get("address", [])]
        exact = bool(label and label in official)
        if label and official and not exact:
            continue
        # A map outline spanning neighbouring buildings has no single
        # exterior type. Skip close ties even if the addresses are shared.
        if len(ranked) > 1:
            competitor, second_cover, _, other = ranked[1]
            other_labels = [normal(a) for a in rows.get(other, {}).get("address", [])]
            # One broad OSM outline can straddle identical semi-detached
            # homes with separate numbers. Accept only the named half
            # if both cadastral entries describe the same construction.
            twins = (exact and label not in other_labels and other_labels and
                     score > .4 and cover > .5 and
                     compact("", rows.get(code, {})) == compact("", rows.get(other, {})))
            if not twins and (competitor > .55*score or second_cover > .26):
                continue
            if not exact and second_cover > .18 and rows.get(code, {}).get("use") != rows.get(other, {}).get("use"):
                continue
        centre_gap = g.centroid.distance(polys[code].centroid)
        corroborated = exact and score >= .20 and (
            max(cover, share) >= .53 or (len(ranked) == 1 and min(cover, share) >= .32))
        isolated = score >= .26 and max(cover, share) >= .62 and centre_gap <= 3.4
        # A nearby shed or small house may have an offset outline in OSM.
        # With one intersecting candidate, require both centres to fall
        # inside (or within one metre of) the opposite footprint.
        h = polys[code]
        centred = (len(ranked) == 1 and score >= .235 and
                   centre_gap < .50*g.area**.5 and h.distance(g.centroid) <= 1 and
                   g.covers(h.centroid))
        wing = exact and cover >= .80 and share >= .12
        if score >= .38 or corroborated or isolated or centred or wing:
            groups[code].append((osm, g, cover, exact))

    matched = {}
    for code, parts in groups.items():
        if len(parts) > 1:
            # Dzirnavu 4, Smilšu 1 and Saules 1 are single registered buildings
            # drawn as several wings in OSM. Require collective agreement.
            aggregate = geo.union_all([part[1] for part in parts])
            h = polys[code]
            if not all(exact and cover >= .75 for _, _, cover, exact in parts):
                continue
            if aggregate.intersection(h).area < h.area*.77:
                continue
        matched[code] = [part[0] for part in parts]
    return matched, overlaps


def cache_geometry(polys, rows, matched, overlaps):
    def ring(coords):
        return [local(x, y) for x, y in coords[:-1]]

    output = []
    for code, footprint in polys.items():
        row = rows.get(code, {})
        # Snapping rings topologically avoids self-intersections when a
        # surveyed corner contains consecutive points under 1 cm apart.
        snapped = geo.set_precision(footprint, .01)
        for geom in geo.get_parts(snapped):
            if geom.geom_type != "Polygon":
                continue
            x, z = local(geom.centroid.x, geom.centroid.y)
            output.append(dict(**compact(code, row), p=ring(geom.exterior.coords),
                               holes=[ring(h.coords) for h in geom.interiors],
                               x=x, z=z, area=round(geom.area, 2),
                               address=" / ".join(row.get("address", [])),
                               matched=matched.get(code, []),
                               overlaps=overlaps.get(code, [])))
    save(CACHE/"priekule.json", output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="Download the latest VZD archives")
    args = parser.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    fetch_inputs(args.refresh)
    town = load("data/town.json")
    addresses = load("data/addresses.json")["records"]
    polys = polygons(town["bounds"])
    rows = cached_attributes(polys)
    matched, overlaps = join(town, addresses, polys, rows)
    data = {}
    for code, ids in matched.items():
        item = compact(code, rows.get(code, {}))
        if any(value is not None for key, value in item.items() if key != "source"):
            for osm in ids:
                data[str(osm)] = item
    if not data:
        raise ValueError("No matching records, check VZD schema and map extent")
    save(Path("data/cadastre.json"), data)
    cache_geometry(polys, rows, matched, overlaps)
    print(len(polys), "VZD shapes,", len(matched), "confirmed matches,",
          len(data), "OSM footprints with attributes")
    for field in ("floors", "wall", "roof", "year", "use"):
        values = [entry[field] for entry in data.values() if entry[field] is not None]
        print(field, len(values), Counter(values).most_common(10))


if __name__ == "__main__":
    main()
