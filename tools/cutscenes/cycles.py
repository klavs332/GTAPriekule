"""Blender side of the local pipeline. Inspect or render without saving the source."""
import json
import os
import runpy
import sys
import time
from pathlib import Path
import bpy

scene = bpy.context.scene
scripts = Path(__file__).resolve().parent
action, file = sys.argv[sys.argv.index('--')+1:]
file = Path(file)
fps = scene.render.fps
if fps != 24 or scene.render.fps_base != 1:
    raise ValueError('Projektam jābūt 24 FPS, lai saglabātu animācijas un skaņas sinhronizāciju.')
if scene.camera is None:
    raise ValueError('Ainā nav aktīvas kameras.')
if not scene.render.engine == 'CYCLES':
    raise ValueError('Sagatave paredzēta Cycles ainām.')
if bpy.data.libraries:
    raise ValueError('Pirms renderēšanas izveido lokālu kopiju ar File > Append.')
for image in bpy.data.images:
    if image.source in ('FILE','SEQUENCE','MOVIE','TILED') and image.filepath and not image.packed_file:
        raise ValueError('Iepako ārējo tekstūru ar File > External Data > Pack Resources — '+image.name)
markers = sorted({m.frame for m in scene.timeline_markers})
if action == 'inspect':
    file.write_text(json.dumps(dict(start=scene.frame_start, end=scene.frame_end, fps=fps,
                                    cuts=markers, camera=scene.camera.name), ensure_ascii=False),encoding='utf8')
elif action == 'render':
    plan = json.loads(file.read_text(encoding='utf8'))
    folder = file.parent
    profile = runpy.run_path(str(scripts.parent/'tomass'/'profiles.py'))['configure']
    runpy.run_path(str(scripts.parent/'tomass'/'optix.py'))
    r = scene.render
    # Always render the active camera. The external mix is added once in post.
    r.use_sequencer = False
    r.use_border = False
    r.use_multiview = False
    r.pixel_aspect_x = r.pixel_aspect_y = 1.
    blur = r.use_motion_blur
    cuts = set(plan['cuts'])
    if not scene.frame_start <= plan['start'] <= plan['end'] <= scene.frame_end:
        raise ValueError('Kadru intervāls ir ārpus Blender ainas.')
    for f in plan['frames']:
        if not plan['start'] <= f <= plan['end']:
            raise ValueError(f'Kadrs ārpus montāžas {f}')
        dest = folder/f'{f:06d}.png'
        if dest.exists():
            continue
        close = any(a<=f<=b for a,b in plan['closeups'])
        preset = 'preview' if plan['mode']!='final' else ('portrait' if close else 'stunt')
        scene.frame_set(f)
        profile(scene,preset)
        r.use_motion_blur = blur and f not in cuts and f+1 not in cuts
        tmp = folder/f'.{f}-{os.getpid()}.png'
        r.filepath = str(tmp)
        start = time.monotonic()
        bpy.ops.render.render(write_still=True)
        tmp.replace(dest)
        row = dict(frame=f, camera=scene.camera.name, profile=preset, seconds=round(time.monotonic()-start,3))
        with (folder/'timing.jsonl').open('a', encoding='utf8') as log:
            log.write(json.dumps(row,ensure_ascii=False)+'\n')
        print('KADRS',f,preset,row['seconds'],flush=True)
else:
    raise ValueError(action)
