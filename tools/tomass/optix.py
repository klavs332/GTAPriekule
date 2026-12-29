"""OptiX selection for this Blender session only. Run after loading the scene."""
import bpy as b
s=b.context.scene
prefs=b.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='OPTIX'
prefs.get_devices()
for gpu in prefs.devices:
    gpu.use=gpu.type=='OPTIX'
    if gpu.use:print('OptiX',gpu.name,flush=True)
assert any(gpu.use for gpu in prefs.devices)
s.cycles.device='GPU'
s.cycles.denoiser='OPENIMAGEDENOISE'
s.cycles.denoising_use_gpu=True
s.cycles.use_denoising=True