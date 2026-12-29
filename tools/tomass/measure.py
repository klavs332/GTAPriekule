"""Compare registered frames in two render folders. Use FFmpeg SSIM before grading."""
import os, re, statistics, subprocess, sys
from pathlib import Path
import json

root = Path(os.environ.get('TOMASS_DIR', '.work/t3'))
ffmpeg = os.environ.get('FFMPEG', 'ffmpeg')

def elapsed(take):
    records = sorted((root / take).glob('stats*.jsonl'))
    if not records:
        records = [root / 'stats.jsonl']
    times = {}
    for path in records:
        for line in path.read_text().splitlines():
            entry = json.loads(line)
            if entry.get('label', take) == take:
                times[entry['frame']] = entry['seconds']
    return times

def compare(a, b, width):
    graph = (f'[0:v]scale={width}:-2:flags=lanczos,format=yuv444p[a];'
             f'[1:v]scale={width}:-2:flags=lanczos,format=yuv444p[b];[a][b]ssim')
    cmd = [ffmpeg,'-nostats','-hide_banner','-i',str(a),'-i',str(b),
           '-filter_complex',graph,'-f','null','-']
    text = subprocess.run(cmd, check=True, capture_output=True, encoding='utf8', errors='replace').stderr
    return float(re.search(r'All:([0-9.]+)',text)[1])

if __name__ == '__main__':
    first, second, width, *numbers = sys.argv[1:]
    frames = list(map(int, numbers))
    if not frames:
        frames = sorted(int(p.stem) for p in (root / first).glob('*.png') if p.stem.isdigit())
    if not frames:
        raise ValueError('No frames selected')
    timings = [elapsed(take) for take in [first, second]]
    scores = []
    for frame in frames:
        score = compare(*(root/take/f'{frame:04d}.png' for take in [first, second]), int(width))
        scores.append(score)
        print(f'{frame:04d} {score:.5f}',flush=True)
    print(f'SSIM mean {statistics.mean(scores):.5f} min {min(scores):.5f} frame {frames[scores.index(min(scores))]}')
    if all(set(frames) <= t.keys() for t in timings):
        for take,t in zip([first,second],timings):
            sample = [t[f] for f in frames]
            print(f'{take}: {len(sample)} frames, {sum(sample):.3f}s total, {statistics.mean(sample):.3f}s mean, {statistics.median(sample):.3f}s median')
