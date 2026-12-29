"""Add the synced stereo mix for timeline playback to the finished, editable scene."""
import bpy as b, os
from pathlib import Path
d=Path(os.environ.get('TOMASS_DIR','.work/t1')).resolve()
s=b.context.scene
assert s.frame_end==312 and s.render.fps==24
s.sync_mode='AUDIO_SYNC'
# Keep the raw camera render accessible. Grading and the type animation live in finish.py.
ed=s.sequence_editor_create()
audio=ed.strips.new_sound('Tomasa lēciens',str(d/'Leciens.wav'),1,1)
assert abs(audio.frame_final_duration-312)<=1
s.render.use_sequencer=False
s.frame_set(196)
s.cycles.device='GPU'
s.cycles.use_denoising=True
s.cycles.denoising_use_gpu=True
for screen in b.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.region_3d.view_perspective='CAMERA'
            v.overlay.show_overlays=False
            v.shading.color_type='TEXTURE'
b.ops.file.pack_all()
assert audio.sound.packed_file
b.ops.wm.save_as_mainfile(filepath=str(d/'Tomasa-leciens.blend'))