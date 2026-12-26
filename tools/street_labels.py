"""Join the Priekule VZD street axes to the existing road network.
Run after tools/street_audit.py. Keep all original bends and road references.
CC BY 4.0, VZD Valsts adrešu reģistrs. OSM geometry © OpenStreetMap contributors.
"""
from pathlib import Path
from collections import defaultdict
import json
import sys
sys.path.insert(0,".work/python")
from shapely.geometry import LineString, Point
from shapely.ops import substring

def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))

axes = read(".work/streets/segments.json")
roads = read("data/town.json")["roads"]
def street(name):
    return name+" iela" if name else ""

lengths = defaultdict(float)
for axis in axes:
    lengths[axis["name"]] += LineString(axis["p"]).length
def endpoint(name, end):
    return max((t for t in axes if t["name"]==street(name)),key=lambda t: LineString(t["p"]).length)["p"][end]

# Reviewed correspondence. A road may run past its named section, or turn
# into another street. Split in chainage order at a shared junction node
# (index) or perpendicular projection of a terminal VZD survey point.
rules = {
    44634057:"", 251801676:"Smilšu", 251816343:"Uguns",
    251801677:("Ķieģeļu",endpoint("Ķieģeļu",0),""),
    251816347:("Dārza",1,"Raiņa"), 251816350:("Dārza",13,""),
    251816361:("Smilšu",2,"Bērzu"), 251816368:("Saules",4,"Bānīša"),
    627441545:("Rietumu",5,""), 683805938:("Brīvības",7,""),
    683806680:"Zāļu",754049632:("Miera",7,"Vaļņu"),
    873164200:("Vaiņodes",endpoint("Vaiņodes",0),""),
    873164206:"",873164207:("Aizputes",endpoint("Aizputes",0),""),
    873164213:"Brīvības",873164215:"Brīvības",912168640:"Peldu",
    912168649:"Brīvības",944265920:"Zviedru vārtu",970019561:("",1,"Ceriņu"),
    1178127092:("",3,"Vaļņu"),1209153245:("Ceriņu",2,""),
    1209153289:("",endpoint("Kalēju",0),"Kalēju"),
    1242963306:("",4,"Lībju"),1257222110:("Lauku",endpoint("Lauku",-1),""),
    1257222111:"Dīķa",1307110026:"Smilšu",1307192030:("Lāčplēša",5,""),
    1307192035:"",1307192036:"",1424833074:("Paplakas",[-516.06,-752.2],""),
    1424860064:"",1424860067:"",1424860073:"Liepu",
    1424860097:"",1424860098:"",1424860113:("Baznīcas",endpoint("Baznīcas",-1),""),
    1424860117:""
}
# Roads to the west have namesakes. Keep their OSM street names
# on the ground, but never offer these as starts in Priekule.
outside = {251816357,251816358,251816380,1424833064,1424833065}
edits={}
totals=defaultdict(float)
for index,r in enumerate(roads):
    code=r["i"]
    way=LineString(r["p"])
    if code in outside:
        edits[index]=dict(i=code,parts=[dict(outside=True)])
        continue
    if code not in rules:
        if r["name"] in lengths and r["w"]>2:
            totals[r["name"]]+=way.length
        continue
    rule=rules[code]
    if code==1257222111 and way.is_ring:
        rule=("Dīķa",8,"")
    if isinstance(rule,str):
        parts=[dict(name=street(rule))]
    else:
        a,cut,b=rule
        if isinstance(cut,int):
            p,q=r["p"][:cut+1],r["p"][cut:]
        else:
            d=way.project(Point(cut))
            assert 0<d<way.length and way.distance(Point(cut))<10
            p,q=[list(substring(way,u,v).coords) for u,v in [(0,d),(d,way.length)]]
        assert abs(way.length-LineString(p).length-LineString(q).length)<1e-6
        parts=[dict(name=street(a),p=p),dict(name=street(b),p=q)]
    edits[index]=dict(i=code,parts=parts)
    for part in parts:
        if part["name"]:
            assert part["name"] in lengths
            totals[part["name"]]+=LineString(part.get("p",r["p"])).length

# Roads visible in LĢIA cycle 6, clear of mapped buildings and trunks.
# Width and surface approximate. Do not pave the unconfirmed field axes.
extra=[]
for a in axes:
    if a["name"] in ("Klusā iela","Mazā iela"):
        extra.append(dict(i=-int(a["id"]),name=a["name"],p=a["p"],w=3.6,k="living_street",
                          ref="",dirt=True,circle=False,one=False,bridge=False))
        totals[a["name"]]+=LineString(a["p"]).length
assert len(lengths)==46 and len(extra)==2
result=dict(edits=edits,extra=extra,metres={k:round(v,1) for k,v in lengths.items()})
Path("data/street_spans.json").write_text(json.dumps(result,separators=(",",":"),ensure_ascii=False),"utf-8")
for k in sorted(lengths):
    print(f"{k:24} {lengths[k]:6.1f} {totals[k]:6.1f} {totals[k]-lengths[k]:+6.1f}")
print(len(edits), "corrected roads,",sum(x>0 for x in totals.values()),"names")

def metres(d):
    return f"{d:.1f}".replace(".",",")

previous=defaultdict(float)
for r in roads:
    if r["w"]>2 and r["name"] in lengths:
        previous[r["name"]]+=LineString(r["p"]).length
notes={
    "Aizputes":"Divas paralēlas piebrauktuves aplim.",
    "Vaiņodes":"Bez otrā atzara pie apļa VZD maršruts ir 811,4 m. Tālāk turpinās P135.",
    "Uzvaras":"VZD ieskaita abus zarus pie apļa. Garākais maršruts ir 685,1 m.",
    "Dambja":"Daļu savieno 124,6 m gara taka, ko brauktuvju summā neieskaita.",
    "Dārza":"Robeža ar Raiņa ielu un otrs gals pie Brīvības ielas precizēts.",
    "Bērzu":"Sākotnējais nosaukums attiecās uz citu ceļu ārpus Priekules.",
    "Lauku":"Starta vieta tagad ir uz reģistrētās ielas pie Aizputes ielas.",
    "Ozolu":"Ārpus pilsētas ir vēl viena tāda paša nosaukuma iela.",
    "Parka":"Īsais savienojums pie krustojuma ir daļa no Brīvības ielas.",
    "Rīta":"VZD summā ir atzars. Garākais maršruts ir 369,6 m.",
    "Saules":"Agrāk iekļauta Bānīša ielā.",
    "Klusā":"Papildu ceļš pēc VZD ass un LĢIA ortofoto. Segums aplēsts.",
    "Mazā":"Papildu strupceļš pie Jaunās ielas. Segums aplēsts.",
}
rows=[
    "# Priekules ielu garumi pēc labojumiem",
    "",
    "No 46 reģistrētajām ielām 43 kartē var izvēlēties braucienam. "
    "Skaitļi rāda visu vienādi nosaukto brauktuvju asu garumu summu metros, ieskaitot atzarus. "
    "Pirms labojumiem summā varēja iekļūt arī citu apdzīvotu vietu ielas. "
    "Tagad spēlē vienāda nosaukuma ielas ārpus pilsētas ir nošķirtas. "
    "Domuzīme norāda, ka nav atbilstošas nosauktas brauktuves. "
    "Precīzam braucienam no viena krustojuma līdz otram skatīt [piecus pārbaudītos posmus](Ielu_parbaude.md).",
    "",
    "| Iela | Pirms, m | Tagad, m | VZD, m | Piezīme |",
    "| --- | ---: | ---: | ---: | --- |"
]
for name in sorted(lengths):
    note=notes.get(name.removesuffix(" iela"),"")
    if not totals[name]:
        note="Reģistrēta ass. Brauktuve nav apstiprināta."
    elif not note and lengths[name]-totals[name]>25:
        note="Kartē ir tikai daļa reģistrētās ielas."
    rows.append("| "+" | ".join([name,metres(previous[name]) if previous[name] else "—",
        metres(totals[name]) if totals[name] else "—",metres(lengths[name]),note])+" |")
rows.extend(["","[Valsts zemes dienesta Valsts adrešu reģistrs](https://data.gov.lv/dati/dataset/varis-atvertie-dati), CC BY 4.0. "
             "[OpenStreetMap līdzautori](https://www.openstreetmap.org/copyright), ODbL 1.0. "
             "[LĢIA ortofoto](https://www.lgia.gov.lv/lv/atvertie-dati), CC BY 4.0."])
Path("docs/parskati/Ielu_garumi.md").write_text("\n".join(rows)+"\n","utf-8")
