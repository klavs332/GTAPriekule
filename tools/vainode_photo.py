"""Run python tools/vainode_photo.py from the project root (Pillow).
LĢIA 6th cycle orthophoto, © LĢIA, CC BY 4.0, LKS-92 TM metres.
The one-metre mosaic also supplies roof colours for vainode_houses.py.
"""
from pathlib import Path
from shutil import copyfileobj
from urllib.request import urlopen

from PIL import Image

Image.MAX_IMAGE_PIXELS = 10000**2
SOURCE = "https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/ortofoto_rgb_v6/3141/"
WORK = Path(".work/vainode/ortho")
SHEETS = ("3141-24_1", "3141-24_2", "3141-14_3", "3141-14_4")
WEST, NORTH, SIZE = 366000, 257000, 4000


def fetch(name, source=SOURCE, work=WORK):
    target = work / name
    if not target.is_file():
        temp = work / (name + ".part")
        with urlopen(source + name, timeout=180) as response, temp.open("wb") as file:
            copyfileobj(response, file)
        temp.replace(target)
    return target


def mosaic(source=SOURCE, work=WORK, sheets=SHEETS, west=WEST, north=NORTH, size=SIZE):
    work.mkdir(parents=True, exist_ok=True)
    result = Image.new("RGB", (size, size))
    covered = 0
    for name in sheets:
        # World files give the centre of the north-west pixel, not its edge.
        dx, ry, rx, dy, e, n = map(float, fetch(name + ".tfw", source, work).read_text().split())
        if (dx, ry, rx, dy) != (.25, 0, 0, -.25):
            raise ValueError(f"{name}: expected north-up 25 cm pixels")
        x, y = round(e - dx / 2 - west), round(north - n + dy / 2)
        with Image.open(fetch(name + ".tif", source, work)) as image:
            if image.size != (10000, 10000):
                raise ValueError(f"{name}: unexpected sheet size {image.size}")
            left, top = max(x, 0), max(y, 0)
            right, bottom = min(x + 2500, size), min(y + 2500, size)
            box = ((left - x) * 4, (top - y) * 4, (right - x) * 4, (bottom - y) * 4)
            tile = image.reduce(4, box)
            result.paste(tile, (left, top))
            covered += tile.width * tile.height
    if covered != size**2:
        raise ValueError("Incomplete orthophoto coverage")
    result.save(work / "mosaic.png", compress_level=1)
    return result


def save(name, image):
    # Ground tint only. At half a pixel per metre the game can reuse this
    # one file at all graphics levels instead of requesting a second atlas.
    photo = image.resize((image.width // 2, image.height // 2), Image.Resampling.LANCZOS)
    photo.save(f"data/materials/{name}.jpg", quality=86, optimize=True, progressive=True)
    photo.save(f"data/web/{name}.webp", quality=82, method=6)


if __name__ == "__main__":
    save("vainode", mosaic())
