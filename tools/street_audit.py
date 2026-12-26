"""Reproduce the Latvian street-length audit from the project root.

python tools/street_audit.py [--refresh]
Dependencies: requests, pyproj, pyshp, shapely >= 2.1.
The first run pins the imported road geometry in .work/streets/before.json.
Refresh only updates external reference data, not this baseline.
"""
import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import heapq
import io
import json
import math
from pathlib import Path
import sys
import zipfile

sys.path.insert(0, ".work/python")
import pyproj
import requests
import shapefile
import shapely as geo

CACHE = Path(".work/streets")
VZD = "https://data.gov.lv/dati/dataset/varis-atvertie-dati"
CATALOG = "https://data.gov.lv/dati/api/3/action/package_show?id=varis-atvertie-dati"
GRID = "lv_lgia_lks92to2020.tif"
GRID_URL = "https://cdn.proj.org/" + GRID
OSM = "https://api.openstreetmap.org/api/0.6/"
TOWN = 100003341
headers = {"User-Agent": "Priekule-Latvia-open-road-audit/1.0"}


def load(filename):
    return (CACHE/filename).read_text(encoding="utf-8")


def dump(filename, value):
    (CACHE/filename).write_text(json.dumps(value, separators=(",", ":"), ensure_ascii=False),
                                encoding="utf-8")


def fetch(url):
    response = requests.get(url, timeout=60, headers=headers)
    response.raise_for_status()
    return response


def download(filename, url, refresh):
    target = CACHE/filename
    if refresh or not target.exists():
        tmp = CACHE/(filename+".part")
        with requests.get(url, stream=True, timeout=70, headers=headers) as response:
            response.raise_for_status()
            with tmp.open("wb") as stream:
                for block in response.iter_content(256*1024):
                    stream.write(block)
        tmp.replace(target)
    return target


def baseline():
    if not (CACHE/"before.json").exists():
        town = json.loads(Path("data/town.json").read_text(encoding="utf-8"))
        dump("before.json", {k: town[k] for k in ("bounds", "roads")})
    return json.loads(load("before.json"))


def original_nodes(named, refresh):
    """Fetch just the named ways and coordinates. Discard contributor metadata."""
    ids = sorted({w["i"] for w in named})
    if refresh or not (CACHE/"ways.json").exists():
        items = fetch(OSM+"ways.json?ways="+",".join(map(str, ids))).json()["elements"]
        dump("ways.json", {"elements": [
            {"id": o["id"], "nodes": o["nodes"], "version": o["version"],
             "name": o["tags"].get("name", "")} for o in items]})
    ways = {o["id"]: o for o in json.loads(load("ways.json"))["elements"]}
    if set(ways) != set(ids):
        raise ValueError("OSM references differ from the stored baseline")
    keys = sorted({i for w in ways.values() for i in w["nodes"]})
    coords = {}
    for k in range(0, len(keys), 260):
        batch = f"nodes{k}.json"
        if refresh or not (CACHE/batch).exists():
            url = OSM+"nodes.json?nodes="+",".join(map(str, keys[k:k+260]))
            dump(batch, {str(n["id"]): [n["lon"], n["lat"]]
                         for n in fetch(url).json()["elements"]})
        coords.update(json.loads(load(batch)))
    return {i: [coords[str(n)] for n in w["nodes"]] for i, w in ways.items()}, len(keys)


def registers(refresh):
    if refresh or not (CACHE/"ckan.json").exists():
        dump("ckan.json", fetch(CATALOG).json()["result"])
    resources = {o["url"].split("/")[-1]: o
                 for o in json.loads(load("ckan.json"))["resources"]}
    entry = resources["aw_shp.zip"]
    archive = download("aw_shp.zip", entry["url"], refresh)
    table = download("aw_iela.csv", resources["aw_iela.csv"]["url"], refresh)
    with table.open(encoding="utf-8-sig") as file:
        streets = {r["KODS"]: r["NOSAUKUMS"] for r in csv.DictReader(file)
                   if r["VKUR_CD"] == str(TOWN) and r["STATUSS"] == "EKS"}
    grid = download(GRID, GRID_URL, False)
    if hashlib.sha256(grid.read_bytes()).hexdigest() != (
            "6be363d4796bb3038e751da00e2344593edbb149ed193fc31b9c200688b31498"):
        raise ValueError("Unexpected LĢIA transformation grid")
    pyproj.datadir.append_data_dir(str(CACHE.resolve()))
    # PROJ's WGS84 fallback can silently give a no-op. Use the inverse
    # LĢIA horizontal transformation between the two Latvian TM grids.
    tm = "+proj=tmerc +lat_0=0 +lon_0=24 +k=0.9996 +x_0=500000 +y_0=-6000000 +ellps=GRS80"
    transform = pyproj.Transformer.from_pipeline(
        "+proj=pipeline +step +inv "+tm+" +step +inv +proj=hgridshift +grids="+GRID+" +step "+tm)
    def convert(x, y):
        a, b = transform.transform(x, y, errcheck=True)
        return a-351300, 257600-b

    def local_points(line):
        return [[round(x, 3), round(z, 3)] for x, z in line.coords]

    lines, border = [], None
    with zipfile.ZipFile(archive) as source:
        def features(layer):
            if b"LKS-2020" not in source.read(layer+".prj"):
                raise ValueError("Unexpected VZD source coordinate system")
            files = {ext: io.BytesIO(source.read(layer+"."+ext)) for ext in ("dbf","shp","shx")}
            with shapefile.Reader(**files, encoding="utf-8") as reader:
                for o in reader.iterShapeRecords(bbox=(349800,256250,353800,260100)):
                    shape = geo.geometry.shape(o.shape.__geo_interface__)
                    yield str(o.record.KODS), geo.transform(shape, convert, interleaved=False)
        for key, shape in features("Ielas"):
            if key in streets:
                for part in geo.get_parts(shape):
                    lines.append(dict(id=key, name=streets[key], p=local_points(part)))
        for key, shape in features("Pilsetas"):
            if key == str(TOWN):
                border = local_points(shape.exterior)
    if set(streets) != {o["id"] for o in lines} or border is None:
        raise ValueError("VZD spatial and tabular street lists differ")
    dump("segments.json", lines)
    dump("border.json", border)
    return streets, lines, geo.Polygon(border), entry["last_modified"][:10]


def geometry(r):
    return geo.LineString(r["p"])


def reference(roads, bounds, refresh):
    # Clip each WGS84 segment to the same map limits as tools/city.py did.
    # Geodesics are evaluated on original lon/lat pairs except at a new
    # boundary intersection where a coordinate must be interpolated.
    project = pyproj.Transformer.from_crs(4326, 3059, always_xy=True).transform
    inverse = pyproj.Transformer.from_crs(3059, 4326, always_xy=True).transform
    geod = pyproj.Geod(ellps="WGS84")
    raw, count = original_nodes(roads, refresh)
    box = geo.box(*bounds)
    result = {}
    for key, coords in raw.items():
        xy = [(x-351300,257600-y) for x,y in (project(*q) for q in coords)]
        raw_line = geo.LineString(xy)
        whole = geod.line_length(*zip(*coords))
        target = raw_line.intersection(box)
        selected = whole
        if not box.covers(raw_line):
            selected = 0.
            for a,b,ll,rl in zip(xy,xy[1:],coords,coords[1:]):
                part = geo.LineString([a,b]).intersection(box)
                if part.length == 0:
                    continue
                u,v = part.coords[0],part.coords[-1]
                start = ll if u == a else inverse(u[0]+351300,257600-u[1])
                end = rl if v == b else inverse(v[0]+351300,257600-v[1])
                selected += geod.inv(*start,*end)[-1]
        game = geo.union_all([geometry(w) for w in roads if w["i"] == key])
        gap = geo.hausdorff_distance(game, target)
        result[key] = whole, selected, gap
    return result, count


def topology(items):
    """Node real crossings, suppress duplicate linework, measure branches.

    Diameter is the longest shortest path between junctions/endpoints in a
    single connected component, never the sum of both sides of a fork.
    """
    total = sum(geometry(w).length for w in items)
    merged = geo.union_all([geometry(w) for w in items])
    graph = defaultdict(dict)
    for part in geo.get_parts(merged):
        pts = list(part.coords)
        for a,b in zip(pts,pts[1:]):
            length = math.dist(a,b)
            if length:
                graph[a][b] = graph[b][a] = length
    diameter = 0
    pending = set(graph)
    components = 0
    while pending:
        todo, component = [next(iter(pending))], set()
        while todo:
            key = todo.pop()
            if key not in component:
                component.add(key)
                todo.extend(graph[key])
        pending -= component
        components += 1
        # Include every sampled point for closed loops and branches.
        for origin in component:
            heap, found = [(0.,origin)], {}
            while heap:
                distance, node = heapq.heappop(heap)
                if node in found:
                    continue
                found[node] = distance
                for other, length in graph[node].items():
                    if other not in found:
                        heapq.heappush(heap,(distance+length,other))
            diameter = max(diameter,max(found.values()))
    return dict(shape=merged, length=merged.length, total=total,
                components=components, forks=sum(len(row)>2 for row in graph.values()),
                diameter=diameter, repeated=max(0,total-merged.length))


def links(lines):
    for row in lines:
        for a,b in zip(row["p"],row["p"][1:]):
            if a != b:
                yield row,geo.LineString([a,b])


def alignment(roads, official):
    # Compare each metre of VZD axis once. A crossing road or a turning
    # circle by itself does not establish that the registered street exists.
    edges = list(links([w for w in roads if w["w"] > 2]))
    tree = geo.STRtree([g for _,g in edges])
    cutoff = math.cos(math.radians(35))
    for key, data in official.items():
        samples, detected, same = 0., 0., 0.
        nearest = Counter()
        for segment in geo.get_parts(data["shape"]):
            for _, line in links([dict(p=list(segment.coords))]):
                count = max(1,math.ceil(line.length))
                step = line.length/count
                (x,y),(X,Y) = line.coords
                ux,uy = (X-x)/line.length,(Y-y)/line.length
                candidates = []
                for index in tree.query(line,predicate="dwithin",distance=8):
                    road,g = edges[index]
                    (a,b),(c,d) = g.coords
                    dx,dy = (c-a)/g.length,(d-b)/g.length
                    if abs(dx*ux+dy*uy) >= cutoff:
                        candidates.append((a,b,dx,dy,g.length,road))
                for i in range(count):
                    u,v = x+(i+.5)*step*ux, y+(i+.5)*step*uy
                    best, distance, exact = None, 9, False
                    for a,b,dx,dy,length,road in candidates:
                        along=(u-a)*dx+(v-b)*dy
                        lateral=abs((u-a)*dy-(v-b)*dx)
                        if -1 <= along <= length+1 and lateral <= 8:
                            if road["name"] == key:
                                exact=True
                            if lateral < distance:
                                best,distance=road,lateral
                    if best is not None:
                        detected += step
                        nearest[best["i"]] += step
                    if exact:
                        same += step
                    samples += step
        assert abs(data["length"]-samples)<1e-5
        data.update(found=detected, same=same, nearest=nearest)


NOTES = {
    "Aizputes": "Pie apļa ir divi zari. Vienam braucienam izvēlas vienu no tiem.",
    "Baznīcas": "Daļu VZD ass sedz ceļš bez nosaukuma.",
    "Brīvības": "Spēlē ar šo nosaukumu apzīmēti divi nesaistīti posmi. VZD ass turpinās pa ceļiem bez nosaukuma.",
    "Bānīša": "Daļu spēles posma VZD reģistrējis kā Saules ielu. Jāpārbauda Bānīša ielas turpinājums.",
    "Bērzu": "Tā paša nosaukuma ceļš ir ārpus pilsētas. Pilsētas iela atbilst daļai no cita ceļa bez nosaukuma.",
    "Ceriņu": "Daļa ielas spēlē nav nosaukta.",
    "Dambja": "Divus brauktuves posmus savieno šaurs ceļš ar OSM tipu path. Auto garumā tas nav ietverts.",
    "Dzirnavu": "Abos avotos ir atzarojums.",
    "Dārza": "Posms turpinās ārpus pilsētas. Daļu dienvidu galā VZD pieskaita Raiņa ielai.",
    "Dīķa": "Lielākā daļa trases pastāv kā piebraucamais ceļš bez nosaukuma.",
    "Graudu": "Posms atrodas ārpus Priekules pilsētas. Pilsētas VZD sarakstā šā nosaukuma nav.",
    "Kalēju": "Divi atsevišķi spēles posmi. Vienā no tiem ir arī piebraucamais ceļš.",
    "Kanālu": "Nav atrasta atbilstoša brauktuve. Jāpārbauda faktiskā caurbraukšana.",
    "Klusā": "Nav atrasta atbilstoša brauktuve. Jāpārbauda faktiskā caurbraukšana.",
    "Lauku": "Tā paša nosaukuma ceļš ir citur. Pilsētā atbilst piebraucamais ceļš bez nosaukuma.",
    "Liepu": "Spēlē ir atzarojums. Daļa VZD ass atbilst nenosauktai brauktuvei.",
    "Lāčplēša": "Spēlē daļa ārpus pilsētas. Jāpārbauda ielas galu novietojums.",
    "Lībju": "Tikai īss posms atbilst piebraucamajam ceļam bez nosaukuma.",
    "Mazā": "Nav atrasta atbilstoša brauktuve. Iela ir ļoti īsa.",
    "Miera": "Daļu spēles atzara VZD pieskaita Vaļņu ielai.",
    "Ozolu": "Spēlē ir trīs nesaistīti posmi, divi ir ārpus pilsētas.",
    "Paplakas": "VZD uzrāda divus atsevišķus posmus. Viens spēlē nav nosaukts.",
    "Parka": "VZD ģeometrijā ir divas nesaistītas daļas.",
    "Peldu": "Spēlē pie tā paša nosaukuma ieskaitīti arī piebraucamie ceļi.",
    "Pumpura": "Spēlē piebraucamie ceļi veido divas atsevišķas daļas un atzaru.",
    "Pļavu": "Nav atrasta atbilstoša brauktuve. Jāpārbauda faktiskā caurbraukšana.",
    "Raiņa": "VZD ass turpinās pa daļu no spēles Dārza ielas.",
    "Rīta": "Abos avotos ir atzarojums. Visu zaru summa pārsniedz viena maršruta garumu.",
    "Saules": "Atbilst daļai no spēles Bānīša ielas.",
    "Smilšu": "Daļu ass sedz ceļi bez nosaukuma. Reģistrā ir arī atzarojums.",
    "Tirgus": "Abos avotos ir atzarojums.",
    "Uguns": "Gandrīz visu asi sedz ceļš bez nosaukuma.",
    "Upes": "Nav atrasta atbilstoša brauktuve. Jāpārbauda faktiskā caurbraukšana.",
    "Uzvaras": "VZD ieskaita atzaru pie apļa.",
    "Vaiņodes": "Nosaukums spēlē turpinās ārpus pilsētas. VZD kopgarums ietver atzaru pie apļa.",
    "Vaļņu": "Daļu VZD ass spēlē sedz Miera iela un nenosaukts ceļš.",
    "Ķieģeļu": "Ielas nosaukums turpinās ārpus pilsētas. Spēles kartes mala šķērso OSM līniju.",
}


def fmt(value, digits=1):
    if value is None:
        return ""
    if abs(value) < .5*10**(-digits):
        value=0.
    return f"{value:.{digits}f}".replace(".", ",")


def table(streets, official, game, named, reference_data, border):
    rows = []
    empty = topology([])
    for code, name in list(streets.items()) + [("", n) for n in sorted(game.keys()-official.keys())]:
        r, g = official.get(name, empty), game.get(name, empty)
        paths = [w for w in named if w["name"] == name]
        drivable = {w["i"] for w in paths if w["w"] > 2}
        wgs = sum(reference_data[i][1] for i in drivable)
        text = NOTES.get(name.removesuffix(" iela"), "")
        found, same = r.get("found",0), r.get("same",0)
        ids = " ".join(str(i) for i in sorted(drivable))
        nearest = " ".join(str(i) for i,v in r.get("nearest",Counter()).most_common() if v >= 5)
        rows.append({
            "Iela": name,
            "VZD kods": code,
            "VZD kopgarums m": fmt(r["length"] if code else None),
            "Spēlē ar šo nosaukumu m": fmt(g["length"]),
            "No tā pilsētā m": fmt(g["shape"].intersection(border).length),
            "No tā ārpus pilsētas m": fmt(g["shape"].difference(border).length),
            "Spēle mīnus VZD m": fmt(g["length"]-r["length"] if code and paths else None),
            "OSM WGS84 spēles robežās m": fmt(wgs if drivable else None,3),
            "Spēles posmu summa m": fmt(g["total"],3),
            "Spēles summa mīnus WGS84 m": fmt(g["total"]-wgs if drivable else None,3),
            "OSM WGS84 pirms apgriešanas m": fmt(sum(reference_data[i][0] for i in drivable) if drivable else None,3),
            "Neieskaitītie šaurie ceļi m": fmt(sum(geometry(w).length for w in paths if w["w"] <= 2)),
            "OSM brauktuvju līniju skaits": len(drivable),
            "Spēles nesaistītās daļas": g["components"],
            "Spēles sazarojumi": g["forks"],
            "Pārklājumi spēlē m": fmt(g["repeated"],3),
            "Garākais tiešais maršruts spēlē m": fmt(g["diameter"]),
            "VZD nesaistītās daļas": r["components"] if code else "",
            "VZD sazarojumi": r["forks"] if code else "",
            "Pārklājumi VZD m": fmt(r["repeated"] if code else None,3),
            "Garākais tiešais maršruts VZD m": fmt(r["diameter"] if code else None),
            "VZD ass līdzās tās pašas ielas brauktuvei m": fmt(same if code else None),
            "VZD ass līdzās citai vai nenosauktai brauktuvei m": fmt(found-same if code else None),
            "VZD ass bez atbilstošas brauktuves m": fmt(r["length"]-found if code else None),
            "VZD ass ar atbilstošu brauktuvi %": fmt(100*found/r["length"] if code else None),
            "Spēles ielas OSM ID": ids,
            "Pie VZD ass atrastie OSM ID": nearest,
            "Piezīme": text
        })
    with Path("docs/parskati/Ielu_attalumi.csv").open("w",encoding="utf-8-sig",newline="") as file:
        out = csv.DictWriter(file,fieldnames=rows[0].keys(),delimiter=";")
        out.writeheader()
        out.writerows(rows)


def report(official, game, named, raw, nodes, border, date):
    def between(net, road, start, end):
        path = max(geo.get_parts(geo.line_merge(net[road+" iela"]["shape"])),
                   key=lambda line: line.length)
        a = path.intersection(net[start+" iela"]["shape"])
        b = path.intersection(net[end+" iela"]["shape"])
        if a.geom_type != "Point" or b.geom_type != "Point" or a.is_empty or b.is_empty:
            raise ValueError(f"No unique crossing for {road} between {start} and {end}")
        return abs(path.project(b)-path.project(a))

    tests = [("Galvenā","Aizputes","Skolas"), ("Aizputes","Brīvības","Galvenā"),
             ("Aizputes","Galvenā","Baznīcas"), ("Skolas","Brīvības","Galvenā"),
             ("Ganību","Ķieģeļu","Parka")]
    test_table = []
    for road, start, end in tests:
        g = between(game,road,start,end)
        r = between(official,road,start,end)
        test_table.append(f"| {road} iela | {start} iela | {end} iela | {fmt(g)} | "
                          f"{fmt(r)} | {fmt(g-r)} | {fmt(g*3.6/50)} |")
    checks = "\n".join(test_table)

    def item(name):
        return official[name+" iela"],game[name+" iela"]

    def outside(name):
        return fmt(item(name)[1]["shape"].difference(border).length)

    def row(name):
        v,g = item(name)
        return (f"| {name} iela | {fmt(g['length'])} | {fmt(v['length'])} | "
                f"{fmt(g['shape'].intersection(border).length)} | "
                f"{fmt(g['diameter'])} | {fmt(v['diameter'])} |")

    def subrow(name):
        v=official[name+" iela"]
        return (f"| {name} iela | {fmt(v['length'])} | {fmt(v['found'])} | "
                f"{fmt(v['length']-v['found'])} | {NOTES[name]} |")

    def union_size(items):
        return geo.union_all([v["shape"] for v in items]).length

    examples = ["Ganību","Skolas","Galvenā","Liepājas","Aizputes","Uzvaras",
                "Vaiņodes","Ķieģeļu","Dārza","Brīvības","Bērzu","Lauku","Rīta"]
    main_table = "\n".join(row(n) for n in examples)
    missing = "\n".join(subrow(n.removesuffix(" iela")) for n in official if n not in game)
    drivable = {w["i"] for w in named if w["w"]>2}
    distance = sum(raw[i][1] for i in drivable)
    metres = sum(g["total"] for g in game.values())
    max_error = max(abs(g["total"]-sum(raw[i][1] for i in drivable
        if any(w["i"]==i and w["name"]==name for w in named))) for name,g in game.items())
    max_shift = max(v[2] for v in raw.values())
    total = sum(v["length"] for v in official.values())
    same = sum(v["same"] for v in official.values())
    found = sum(v["found"] for v in official.values())
    common = len(game.keys() & official.keys())
    overlaps = metres - union_size(game.values())
    overwritten = total - union_size(official.values())
    if abs(overlaps) < 1e-6:
        overlaps=0
    if abs(overwritten) < 1e-6:
        overwritten=0
    text = f"""# Priekules ielu garumu pārbaude

**Spēles ielu mērogs atbilst attiecībai 1 pret 1.** Sākotnējā kartē nosaukto ielu brauktuvju kopgarums ir {fmt(metres,2)} m. Tiem pašiem posmiem, rēķinot attālumu pa Zemes elipsoīdu, iegūst {fmt(distance,2)} m. Starpība ir {fmt(metres-distance,2)} m jeb {fmt(100*(metres/distance-1),3)} %. Nevienai ielai tā nepārsniedz {fmt(math.ceil(max_error*100)/100,2)} m.

Pārbaude attiecas uz sākotnēji importēto karti **pirms ielu nosaukumu un posmu labojumiem**. [Tabulā ar visiem rezultātiem](Ielu_attalumi.csv) ir katras ielas mērījumi, avotu identifikatori un paskaidrojumi. Braukšanas laiks, kameras perspektīva un spidometra darbība šeit nav mērīti.

## Attālumi starp tiem pašiem krustojumiem

Šie pieci posmi ļauj pārbaudīt mērogu neatkarīgi no tā, kur beidzas ielas nosaukums. Spēles kartē un Valsts zemes dienesta (VZD) datos atsevišķi izmērīts attālums pa ielas asi no viena krustojuma centra līdz otram. Starpību rēķina pirms noapaļošanas. Pēdējā kolonnā dots aprēķinātais laiks spēlē pie nemainīgiem 50 km/h bez ieskriešanās, bremzēšanas un pieturām.

| Iela | Sākums | Beigas | Spēlē, m | VZD, m | Starpība, m | Laiks, s |
|---|---|---|---:|---:|---:|---:|
{checks}

## Kāpēc iela var šķist garāka

* **Vaiņodes ielai** spēlē pieskaitīti {outside("Vaiņodes")} m aiz pilsētas robežas. Posms pilsētā ir {fmt(item("Vaiņodes")[1]["shape"].intersection(border).length)} m. VZD kopgarumā ieskaitīts arī atzars pie apļa.
* **Ķieģeļu un Dārza ielai** ārpus pilsētas pieskaitīti attiecīgi {outside("Ķieģeļu")} un {outside("Dārza")} m. Daļa spēles Dārza ielas pēc adrešu reģistra pieder Raiņa ielai. Ar vienkāršu apgriešanu pie pilsētas robežas nosaukumus pilnībā izlabot nevar.
* **Bērzu un Lauku ielas** sākotnējie nosaukumi ir uz citām trasēm. Reģistrētajām asīm pilsētā atbilst citas spēles brauktuves bez nosaukuma.
* **Brīvības ielai** ar vienu nosaukumu apzīmētas divas atsevišķas daļas. Pieskaitot ceļus bez nosaukuma, atbilstoša brauktuve atrodama gar {fmt(item("Brīvības")[0]["found"])} m no {fmt(item("Brīvības")[0]["length"])} m.
* **Rīta ielas** kopgarumā ir atzars. Viena brauciena garums starp tālākajiem savienotajiem punktiem pa īsāko ceļu ir ap {fmt(item("Rīta")[1]["diameter"],0)} m.

## Ielu salīdzinājums metros

Spēles kopgarumā summētas tā paša nosaukuma brauktuves visā kartē. VZD kopgarums ir visu attiecīgās ielas reģistrēto ass līniju garums. Kolonnā «Pilsētā» ir spēles nosaukto brauktuvju daļa VZD noteiktajās Priekules robežās. Maršruta kolonnās parādīts garākais attālums starp savienotiem vienas ielas punktiem, izvēloties īsāko ceļu pa šo ielu. Tādējādi vienā braucienā neieskaita visus atzarus.

| Iela | Spēlē | VZD | Pilsētā | Maršruts spēlē | Maršruts VZD |
|---|---:|---:|---:|---:|---:|
{main_table}

## Kuri nosaukumi trūka

VZD sarakstā ir {len(official)} ielas. Spēles importā ir {len(game)} atšķirīgi ielu nosaukumi, no kuriem {common} sakrīt ar reģistra sarakstu. Papildu nosaukums spēlē ir Graudu iela ārpus pilsētas. No desmit trūkstošajām ielām piecām spēlē jau bija vismaz daļa brauktuves ar citu nosaukumu vai bez tā.

| Iela | VZD, m | Atrasta brauktuve, m | Bez atbilstības, m | Novērojums |
|---|---:|---:|---:|---|
{missing}

Visu reģistrēto ielu ass līniju kopgarums ir {fmt(total/1000,3)} km. Aptuveni {fmt(same/1000,3)} km līdzās ir spēles brauktuve ar to pašu nosaukumu, vēl {fmt((found-same)/1000,3)} km līdzās ir cita vai nenosaukta brauktuve. Atlikušajiem {fmt((total-found)/1000,3)} km ar zemāk aprakstīto metodi atbilstība nav atrasta. Reģistrēta ielas ass pati par sevi neapliecina, ka posms dabā ir izbūvēts vai izbraucams ar automašīnu.

## Kā mērīts

1. No [OpenStreetMap datu saskarnes](https://wiki.openstreetmap.org/wiki/API_v0.6) iegūtas {len(raw)} ielu līnijas un {nodes} to punkti WGS84 sistēmā. No šīm līnijām {len(drivable)} atbilst brauktuvēm. Dambja ielas {fmt(sum(geometry(w).length for w in named if w['w']<=2))} m garais šaurais ceļš ar tipu `path` norādīts atsevišķi. Iekļauti nosaukumi, kas beidzas ar «iela». Brauktuves platuma slieksnis spēles datos ir vairāk nekā 2 m.
2. Sākotnējās koordinātas pārrēķinātas LKS-92 TM sistēmā un apgrieztas pie spēles kartes robežām. Ķieģeļu ielas avota līnija turpinās ārpus kartes. Starp secīgajiem punktiem attālums aprēķināts gan plaknē, gan uz WGS84 elipsoīda. Lielākā novirze starp spēles un projicētajām OSM līnijām ir {fmt(max_shift*100,2)} cm. Šādi pārbauda importu, jo abiem aprēķiniem ir viena un tā pati OSM trase.
3. Neatkarīgai pārbaudei izmantoti [VZD Valsts adrešu reģistra atvērtie dati](https://data.gov.lv/dati/dataset/varis-atvertie-dati) ({date}, CC BY 4.0). Ielu saraksts ir datnē `aw_iela.csv`, ass līnijas un pilsētas robeža ir `aw_shp.zip` slāņos `Ielas` un `Pilsetas`. Priekules kods ir 100003341. No LKS-2020 TM uz LKS-92 TM pārrēķināts ar [LĢIA pārejas virsmu](https://www.lgia.gov.lv/lv/par-parrekinu-starp-lks-92-un-lks-2020-noteiktibu), izmantojot [PROJ režģi]({GRID_URL}).
4. Identiskus līniju pārklājumus garuma summā ieskaita vienu reizi. Atkārtoti posmi spēlē veido {fmt(overlaps,2)} m un VZD datos {fmt(overwritten,2)} m. Paralēlas brauktuves un atzarus skaita atsevišķi. Līniju krustošanās vienā punktā garumu nepalielina. Savienojumus vērtē plaknē pēc līniju krustpunktiem, nepārbaudot kustības virzienus un piekļuves ierobežojumus.
5. Aptuveno pārklājumu pārbauda, sadalot katru VZD ass nogriezni līdz 1 m garās daļās. Daļas viduspunktam meklē brauktuvi ne tālāk par 8 m ar virziena atšķirību līdz 35° abos braukšanas virzienos. Garenvirzienā pie posma gala pieļauj 1 m rezervi. Katru daļu ieskaita tikai vienreiz. Tas mazina šķērsielu ietekmi. Tuvu esošas paralēlas brauktuves var sakrist arī nejauši.

## Atkārtošana

No projekta mapes palaid `python tools/street_audit.py`. Skripts saglabā ielu mērījumus CSV tabulā un šo pārskatu. Pirmreizējai datu iegūšanai vajadzīgs internets. Sākotnējais ceļu saraksts glabājas `.work/streets/before.json`. Atsauces datus iespējams atjaunot ar `--refresh`, saglabājot šo sākuma stāvokli.

Kartes dati © [OpenStreetMap autori](https://www.openstreetmap.org/copyright), ODbL 1.0. VZD dati pārveidoti vietējās koordinātās un izmantoti attālumu aprēķiniem saskaņā ar [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
"""
    Path("docs/parskati/Ielu_parbaude.md").write_text(text, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true")
    args = parser.parse_args()
    CACHE.mkdir(parents=True,exist_ok=True)
    town = baseline()
    roads = town["roads"]
    named = [w for w in roads if w["name"].endswith(" iela")]
    raw, count = reference(named,town["bounds"],args.refresh)
    streets, lines, border, date = registers(args.refresh)
    official = {n:topology([w for w in lines if w["name"] == n]) for n in streets.values()}
    game = {n:topology([w for w in named if w["name"] == n and w["w"] > 2])
            for n in {w["name"] for w in named}}
    alignment(roads,official)
    table(streets,official,game,named,raw,border)
    report(official,game,named,raw,count,border,date)
    print(len(streets), "registered streets,", len(game), "game labels,",
          len(raw), "OSM ways,", count, "WGS84 points")


if __name__ == "__main__":
    main()
