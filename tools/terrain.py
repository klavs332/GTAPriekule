"""Resample LĢIA's 20 m DTM into the local game frame.

Source © Latvijas Ģeotelpiskās informācijas aģentūra, CC BY 4.0
https://www.lgia.gov.lv/lv/Digit%C4%81lais%20reljefa%20modelis
https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/citi/dtm/DTM_Latvija_20m.7z

Run python tools/terrain.py from the project root after saving the 7z
to .work/reljefs.7z. Only the small resampled grid ships with the game.
"""
import json
import math
import re
import shutil
import subprocess
from pathlib import Path

EAST, NORTH = 351300, 257600  # LKS-92 TM, metres
EXTENT = 2600
STEP = 20
SIZE = 2 * EXTENT // STEP + 1
ARCHIVE = Path(".work/reljefs.7z")


def extract():
    """Stream the national archive until every point bracketing the game is found."""
    seven_zip = shutil.which("7z") or r"C:\Program Files\7-Zip\7z.exe"
    # The source grid is offset by roughly 4 m southwest of a round 20 m grid.
    # Use the measured origin for accurate interpolation, including the edges.
    grid = {}
    with subprocess.Popen(
        [seven_zip, "x", "-so", str(ARCHIVE), "DTM_Latvija_20m.txt"],
        stdout=subprocess.PIPE,
    ) as proc:
        try:
            e, n, _ = map(float, proc.stdout.readline().split())
            def start(coordinate, target):
                return coordinate + STEP * math.floor((target - EXTENT - coordinate) / STEP)
            e0 = start(e, EAST)
            n0 = start(n, NORTH)
            def prefix(origin):
                return b"(?:" + b"|".join(
                    str(i).encode("ascii")
                    for i in range(int(origin // 1000), int((origin + SIZE * STEP) // 1000) + 1)
                ) + b")"
            row = re.compile(b"^(" + prefix(e0) + rb"\S+) +(" + prefix(n0)
                             + rb"\S+) +(\S+)", re.M)
            while chunk := proc.stdout.read(4 * 1024 * 1024):
                # Consume the end of the last row, including a split CRLF.
                if not chunk.endswith(b"\n"):
                    chunk += proc.stdout.readline()
                for e, n, h in row.findall(chunk):
                    col = round((float(e) - e0) / STEP)
                    line = round((float(n) - n0) / STEP)
                    if 0 <= col <= SIZE and 0 <= line <= SIZE:
                        grid[col, line] = float(h)
                if len(grid) == (SIZE + 1) ** 2:
                    return grid, e0, n0
            raise RuntimeError(f"Incomplete LĢIA grid: {len(grid)} of {(SIZE + 1)**2} source points")
        finally:
            if proc.poll() is None:
                proc.terminate()


def build():
    grid, e0, n0 = extract()
    fx = (EAST - EXTENT - e0) / STEP
    fy = (NORTH - EXTENT - n0) / STEP
    assert 0 <= fx < 1 and 0 <= fy < 1
    heights = []
    for z in range(SIZE):
        y = SIZE - 1 - z  # North is negative game Z.
        for x in range(SIZE):
            south = grid[x, y] * (1 - fx) + grid[x + 1, y] * fx
            north = grid[x, y + 1] * (1 - fx) + grid[x + 1, y + 1] * fx
            heights.append(round(10 * (south * (1 - fy) + north * fy)))
    assert len(heights) == SIZE ** 2
    assert 480 <= heights[len(heights) // 2] <= 540
    Path("data/heights.json").write_text(json.dumps(heights, separators=(",", ":")), encoding="ascii")
    print(f"{SIZE} x {SIZE} at {STEP} m, {min(heights)/10} to {max(heights)/10} m LAS-2000.5")


if __name__ == "__main__":
    build()
