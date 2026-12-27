"""LKS-92 TM kartes robežas un salīdzinājuma saites. Google attēlus neielādē."""
import argparse
import base64
from html import escape
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlencode

sys.path.insert(0, ".work/python")
from pyproj import Transformer


def numbers(values, count):
    if (not isinstance(values, list) or len(values) != count or
            not all(type(v) in (float, int) and math.isfinite(v) for v in values)):
        raise ValueError(f"Gaidīti {count} galīgi skaitļi, saņemts {values!r}")
    return values


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path, help="Pilsētas JSON fails, sk. vainode.json")
    parser.add_argument("--render", action="store_true", help="Uzņemt un pievienot spēles kadrus")
    args = parser.parse_args()
    plan = json.loads(args.plan.read_text(encoding="utf-8"))
    slug = plan["id"]
    if not re.fullmatch(r"[a-z][a-z0-9_-]*", slug):
        raise ValueError("Pārbaudi pilsētas id")
    e, n = numbers(plan["origin"], 2)
    x0, z0, x1, z1 = numbers(plan["bounds"], 4)
    if x0 >= x1 or z0 >= z1 or not plan["views"]:
        raise ValueError("Vajag augošas x un z robežas un vismaz vienu skatu")
    gps = Transformer.from_crs(3059, 4326, always_xy=True)
    bbox = gps.transform_bounds(e+x0, n-z1, e+x1, n-z0, errcheck=True)
    bounds = ",".join(f"{v:.8f}" for v in bbox)
    print("OSM bbox (rietumi, dienvidi, austrumi, ziemeļi)", bounds)

    folder = Path(".work") / slug / "salidzini"
    folder.mkdir(parents=True, exist_ok=True)
    queries, cards = [], []
    for i, (name, x, z, head) in enumerate(plan["views"]):
        numbers([x, z, head], 3)
        if not (x0 <= x <= x1 and z0 <= z <= z1 and 0 <= head < 360):
            raise ValueError(f"{name} — punkts ārpus kartes vai nederīgs azimuts")
        lon, lat = gps.transform(e+x, n-z, errcheck=True)
        point = f"{lat:.7f},{lon:.7f}"
        print(i, name, point, f"{head}°")
        queries.append(urlencode(dict(name=f"v{i}", x=x, z=z, head=head, pitch=0, w=960, h=580)))
        links = {
            "Street View": "https://www.google.com/maps/@?" + urlencode(
                dict(api=1, map_action="pano", viewpoint=point, heading=head, pitch=0, fov=86)),
            "Google Maps": "https://www.google.com/maps/search/?" + urlencode(dict(api=1, query=point)),
            "OpenStreetMap": f"https://www.openstreetmap.org/?mlat={lat:.7f}&mlon={lon:.7f}#map=18/{lat:.7f}/{lon:.7f}",
        }
        nav = " · ".join(f'<a href="{escape(url)}" target="_blank" rel="noopener">{label}</a>'
                         for label, url in links.items())
        cards.append(f"<h2>{escape(name)}</h2><p>{point} · {head}° · {nav}</p>")

    if args.render:
        env = os.environ.copy()
        env.setdefault("SHOT_LIMIT", str(180 + 15*len(queries)))
        subprocess.run(["node", "tools/shot.mjs", "tools/scenes.js", str(folder), *queries],
                       env=env, check=True)
    title = escape(plan["name"])
    page = [f"""<!doctype html><html lang="lv"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title>
<style>body{{margin:2em auto;padding:0 1em;max-width:960px;font:17px/1.5 system-ui;color:#192838}}
h2{{border-top:1px solid #ccc;padding-top:1em}}a{{color:#06569b}}img{{width:100%}}</style>
<h1>{title}</h1><p>OSM bbox · {bounds}</p>
<p>Saites rāda izvēlēto vietu. Street View var atvērt tuvāko pieejamo panorāmu.
Pārbaudi vietu, virzienu un uzņemšanas gadu.</p>"""]
    for i, card in enumerate(cards):
        page.append(card)
        if args.render:
            image = base64.b64encode((folder / f"v{i}.png").read_bytes()).decode("ascii")
            page.append(f'<img loading="lazy" alt="Skats spēlē" src="data:image/png;base64,{image}">')
    out = folder / ("skati.html" if args.render else "saites.html")
    out.write_text("\n".join(page + ["</html>"]), encoding="utf-8")
    print(out)


if __name__ == "__main__":
    main()
