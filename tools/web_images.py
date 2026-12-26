"""Pictures for the page in the internet: python tools/web_images.py (needs Pillow). tools/build.mjs sends these
instead of the originals in data/materials, which the other tools and the ultra graphics go on using.
Run it again after a change of an original."""
from pathlib import Path
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
SOURCE, OUT = Path("data/materials"), Path("data/web")
OUT.mkdir(exist_ok=True)
for name in ("asphalt_01", "concrete_pavers", "gravel_road"):
    Image.open(SOURCE / f"{name}.jpg").save(OUT / f"{name}.webp", quality=90, method=6)
# Below ultra the view from the air never has more than .66 pixels a metre, see `ready` in src/ground.js.
for name in ("priekule_2016_2018", "priekule_ziemeli", "priekule_rietumi"):
    image = Image.open(SOURCE / f"{name}.jpg")
    image = image.resize([round(v * .66) for v in image.size], Image.LANCZOS)
    image.save(OUT / f"{name}.webp", quality=85, method=6)
for file in sorted(OUT.glob("*.webp")):
    print(file, file.stat().st_size, "bytes, was", (SOURCE / f"{file.stem}.jpg").stat().st_size)
