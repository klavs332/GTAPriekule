"""Run python tools/vainode_photo.py from the project root (Pillow).
LĢIA 6th cycle orthophoto, © LĢIA, CC BY 4.0, LKS-92 TM metres.
The one-metre mosaic also supplies roof colours for vainode_houses.py.
"""
from vainode import VAINODE
from shutil import copyfileobj
from urllib.request import urlopen

from PIL import Image

Image.MAX_IMAGE_PIXELS = 10000**2
SOURCE = "https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/ortofoto_rgb_v6/"


def fetch(work, name):
    target = work / name
    if not target.is_file():
        temp = work / (name + ".part")
        with urlopen(SOURCE + name[:4] + "/" + name, timeout=180) as response, temp.open("wb") as file:
            copyfileobj(response, file)
        temp.replace(target)
    return target


def mosaic(site):
    WORK = site.work / "ortho"
    WEST, NORTH, SIZE = site.origin[0]+site.corner[0], site.origin[1]-site.corner[1], 4000
    WORK.mkdir(parents=True, exist_ok=True)
    result = Image.new("RGB", (SIZE, SIZE))
    covered = 0
    for name in site.sheets:
        # World files give the centre of the north-west pixel, not its edge.
        dx, ry, rx, dy, e, n = map(float, fetch(WORK, name + ".tfw").read_text().split())
        if (dx, ry, rx, dy) != (.25, 0, 0, -.25):
            raise ValueError(f"{name}: expected north-up 25 cm pixels")
        x, y = round(e - dx / 2 - WEST), round(NORTH - n + dy / 2)
        with Image.open(fetch(WORK, name + ".tif")) as image:
            if image.size != (10000, 10000):
                raise ValueError(f"{name}: unexpected sheet size {image.size}")
            left, top = max(x, 0), max(y, 0)
            right, bottom = min(x + 2500, SIZE), min(y + 2500, SIZE)
            box = ((left - x) * 4, (top - y) * 4, (right - x) * 4, (bottom - y) * 4)
            tile = image.reduce(4, box)
            result.paste(tile, (left, top))
            covered += tile.width * tile.height
    if covered != SIZE**2:
        raise ValueError("Incomplete coverage")
    result.save(WORK / "mosaic.png", compress_level=1)
    return result


def photo(site=VAINODE):
    # Ground tint only. At half a pixel per metre the game can reuse this
    # one file at all graphics levels instead of requesting a second atlas.
    photo = mosaic(site).resize((2000, 2000), Image.Resampling.LANCZOS)
    photo.save(f"data/materials/{site.slug}.jpg", quality=86, optimize=True, progressive=True)
    photo.save(f"data/web/{site.slug}.webp", quality=82, method=6)


if __name__ == "__main__":
    photo()
