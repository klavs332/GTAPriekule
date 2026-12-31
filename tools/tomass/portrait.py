"""Upgrade an independent copy of the packed Tomass edit."""
import os,runpy
from pathlib import Path
import bpy as b

scene=b.context.scene
d=Path(os.environ.get('TOMASS_DIR','.work/t5')).resolve()
d.mkdir(parents=True,exist_ok=True)
target=d/'Tomass-5.blend'
assert target!=Path(b.data.filepath).resolve()
assert scene.get('tomass_optimized') and not scene.get('tomass_portrait')
assert scene.frame_end==312 and scene.sequence_editor.strips[0].sound.packed_file
scene.frame_set(53)
def tool(file,fn):
    return runpy.run_path(str(Path(__file__).with_name(file+'.py')))[fn]
skin=next(o for o in scene.objects['Tomass'].children_recursive if o.active_material and o.active_material.name=='tomass skin')
frame=tool('face','sculpt')(scene,skin)
tool('groom','groom')(scene,skin,frame)
tool('tailor','dress')(scene)
scene['tomass_portrait']=True
scene.frame_set(53)
scene.render.filepath='//Movie/'
b.ops.wm.save_as_mainfile(filepath=str(target),compress=False)
