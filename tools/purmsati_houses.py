"""Purmsāti, run after purmsati.py, purmsati_land.py terrain and purmsati_photo.py.
VZD and LĢIA (CC BY 4.0), © OpenStreetMap contributors (ODbL 1.0).
"""
from pathlib import Path
from math import cos, sin

import numpy as np
from PIL import Image

import cadastre as cad
import purmsati as village
import purmsati_land as land
from vainode_houses import outlines, measure, rooftops

SCHOOL = 796279851


def stairs():
    # The four entrance steps in src/mezupes.js extend beyond the VZD wall.
    a = 1.89972
    return [[round(-3198.44+x*cos(a)+z*sin(a), 2), round(3003.815-x*sin(a)+z*cos(a), 2)]
            for x, z in [(-2.2, 9.63), (-2.2, 12.26), (2.2, 12.26), (2.2, 9.63)]]


def make():
    buildings = list(outlines(village.AREA, village.extract, village.WORK, land.E0, land.N0))
    for b in buildings:
        # The manor and its southern wing form one registered school building.
        if b.get('cad', {}).get('source') == '64980040149001':
            b.update(i=SCHOOL, name='Mežupes pamatskola', kind='school',
                     projections=[dict(kind='stair', p=stairs())])
    # Registered names for the school, its dormitory, the shop and lodging.
    # Exclude named private residences and auxiliary buildings.
    places = {b['cad']['source']: b for b in buildings
              if b.get('cad', {}).get('use') in ('1263', '1130', '1230', '1212')}
    for row in cad.records('Address'):
        b = places.get(row.findtext('.//{*}ObjectCadastreNr'))
        if b and row.findtext('.//{*}Village') == 'Purmsāti':
            b['address'] = row.findtext('.//{*}House') or b['address']
    image = np.asarray(Image.open(village.WORK / 'ortho/mosaic.png').convert('RGB'))
    points = rooftops(land.TILES, village.WORK, land.E0, land.N0)
    out = measure(buildings, points, land.mosaic('dtm'), image, land.X0, land.Z0)
    assert sum(b['i'] == SCHOOL for b in out) == 1
    cad.save(Path('data/purmsati_houses.json'), out)


if __name__ == '__main__':
    make()
