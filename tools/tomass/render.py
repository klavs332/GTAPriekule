"""Blender -b Tomass.blend --python-exit-code 1 -P tools/tomass/render.py -- 1 312"""
import json, os, runpy, sys, time
from pathlib import Path
import bpy as b

scene = b.context.scene
scripts = Path(__file__).parent
runpy.run_path(str(scripts/'optix.py'))
profile = os.getenv('PROFILE', scene.get('tomass_profile', 'legacy'))
runpy.run_path(str(scripts/'profiles.py'))['configure'](scene, profile)
if 'SAMPLES' in os.environ:
    scene.cycles.samples = int(os.environ['SAMPLES'])
    scene.cycles.adaptive_min_samples = min(scene.cycles.samples, scene.cycles.adaptive_min_samples)
out = Path(os.environ.get('TOMASS_DIR', '.work/t1')).resolve()
out /= os.getenv('TAKE', 'Film' if profile == 'legacy' else profile)
out.mkdir(exist_ok=True, parents=True)
args = sys.argv[sys.argv.index('--')+1:]
if args[0] == 'frames':
    frames = list(map(int, args[1:]))
else:
    first, last = map(int, args)
    frames = range(first, last+1)
if not frames or min(frames) < scene.frame_start or max(frames) > scene.frame_end:
    raise ValueError('Specify a valid frame range or frames followed by frame numbers')

# At a cut the neighbouring samples belong to unrelated cameras. Even a very
# short exposure would blend tens of metres of travel into a close-up.
cuts = {m.frame for m in scene.timeline_markers}
blur = scene.render.use_motion_blur
# A partial PNG must never be treated as a finished frame on resume.
for f in frames:
    path = out / f'{f:04d}.png'
    if path.exists():
        continue
    start = time.perf_counter()
    scene.frame_set(f)
    scene.render.use_motion_blur = blur and f not in cuts and f+1 not in cuts
    # Reserve the high sample budget for the two face close-ups, across entire cuts.
    active = profile
    if profile in ('film','stunt') and 'SAMPLES' not in os.environ:
        if 44 <= f < 67 or 266 <= f:
            active = 'final' if profile == 'film' else 'portrait'
        if active != scene['tomass_profile']:
            runpy.run_path(str(scripts/'profiles.py'))['configure'](scene, active)
    tmp = out / f'.{f:04d}-{os.getpid()}.png'
    scene.render.filepath = str(tmp)
    b.ops.render.render(write_still=True)
    tmp.replace(path)
    stats = dict(frame=f, seconds=round(time.perf_counter()-start, 4), profile=active,
                 width=scene.render.resolution_x, samples=scene.cycles.samples)
    print(stats, flush=True)
    with (out / f'stats{frames[0]}.jsonl').open('a') as file:
        file.write(json.dumps(stats)+'\n')
