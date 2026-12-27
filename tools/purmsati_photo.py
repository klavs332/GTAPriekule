"""LĢIA 6. cikla ortofoto mozaīka Purmsātiem. © LĢIA, CC BY 4.0."""
from pathlib import Path

from vainode_photo import mosaic, save

SOURCE = "https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/ortofoto_rgb_v6/3132/"
WORK = Path(".work/purmsati/ortho")
SHEETS = ("3132-15_3", "3132-15_4")


if __name__ == "__main__":
    save("purmsati", mosaic(SOURCE, WORK, SHEETS, west=346000, north=255000, size=2000))
