"""Kustības ainām: Microsoft Rocketbox (MIT) ieraksti -> src/kino/clips.bin

  v/bin/python tools/kino/kustibas.py <Rocketbox mape> [cits saraksts: vārds=fails ...]

Every joint is stored as its turn against its parent, with all bones unturned at rest (cilveki.py). Hips: where they are, in metres of a man of plain size.
A walk goes straight on along +z and starts at 0. src/kino/clips.js reads it.
"""
import glob, json, os, struct, sys, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from cilveki import BONES, INDEX
FPS = 20
# name: file, from, to (seconds; None: all of it)
# Name: (file, from which second, to which). Only what a scene uses: every second of a person is about 6 KB.
CLIPS = {
    'walkCool': ('m_walk_cool_01',), 'promise': ('m_gestic_talk_angry_01', 19.0, 24.4),
    'wait': ('m_idle_waiting_01', 2, 16), 'cheer': ('m_cheer_01', 0, 9), 'clap': ('m_claphands_01', 0, 7), 'film': ('m_cell_phone_textmessage', 3, 12),
    'fCheer': ('f_cheer_01', 0, 9), 'fClap': ('f_claphands_01', 0, 7), 'fFilm': ('f_cell_phone_textmessage', 3, 12)}

def quat(R):
    """Turns (n,3,3) as x,y,z,w with w > 0."""
    m = R.transpose(0, 2, 1); q = np.empty((len(m), 4)); t = np.trace(R, axis1=1, axis2=2)
    c = np.stack([R[:, 0, 0], R[:, 1, 1], R[:, 2, 2], t], 1).argmax(1)
    for i in range(3):
        j, k = (i + 1) % 3, (i + 2) % 3; s = c == i
        q[s, i] = 1 - t[s] + 2 * R[s, i, i]; q[s, j] = R[s, j, i] + R[s, i, j]; q[s, k] = R[s, k, i] + R[s, i, k]; q[s, 3] = R[s, k, j] - R[s, j, k]
    s = c == 3; q[s, 0] = R[s, 2, 1] - R[s, 1, 2]; q[s, 1] = R[s, 0, 2] - R[s, 2, 0]; q[s, 2] = R[s, 1, 0] - R[s, 0, 1]; q[s, 3] = 1 + t[s]
    q /= np.linalg.norm(q, axis=1, keepdims=True); return q * np.where(q[:, 3:] < 0, -1, 1)

def main(root, *extra):
    import bpy
    up = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)
    clips = {a.split('=')[0]: (a.split('=')[1],) for a in extra} or CLIPS
    def load(path):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=path)
        return next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    arm = load(f'{root}/Assets/Avatars/Professions/Construction_Male_04/Export/Construction_Male_04_facial.fbx')
    unit = lambda m: (lambda r: r / np.linalg.norm(r, axis=0))(np.array(m)[:3, :3])
    rest = {b[0]: unit(arm.matrix_world @ arm.data.bones['Bip01 ' + b[1]].matrix_local) for b in BONES}
    body = [b for b in BONES if 'Eye' not in b[0]]; rows, blob = [], []
    for name, (file, *cut) in clips.items():
        arm = load(glob.glob(f'{root}/Assets/Animations/*/{file}.max.fbx')[0]); s = bpy.context.scene; fps = s.render.fps / s.render.fps_base
        acts = [a for a in bpy.data.actions]; a0 = min(a.frame_range[0] for a in acts); a1 = max(a.frame_range[1] for a in acts)
        if cut: a0, a1 = a0 + cut[0] * fps, min(a1, a0 + cut[1] * fps)
        n = int(round((a1 - a0) / fps * FPS)) + 1; R = {b[0]: [] for b in body}; hips = []; toes = []
        for i in range(n):
            f = a0 + i * fps / FPS; s.frame_set(int(f), subframe=f - int(f))
            for b in body:
                m = arm.matrix_world @ arm.pose.bones['Bip01 ' + b[1]].matrix; R[b[0]].append(up @ unit(m) @ rest[b[0]].T @ up.T)
                if b[0] == 'Hips': hips.append(up @ np.array(m)[:3, 3])
        R = {k: np.array(v) for k, v in R.items()}; hips = np.array(hips); way = hips[-1] - hips[0]
        if np.hypot(way[0], way[2]) > .5:  # straight on
            c = -np.arctan2(way[0], way[2]); Y = np.array([[np.cos(c), 0, np.sin(c)], [0, 1, 0], [-np.sin(c), 0, np.cos(c)]]); hips = hips @ Y.T; R = {k: Y @ v for k, v in R.items()}
        hips[:, [0, 2]] -= hips[0, [0, 2]]
        q = [quat(R[b[0]] if not b[2] else R[b[2]].transpose(0, 2, 1) @ R[b[0]])[:, :3] for b in body]
        a = np.concatenate([np.round(np.concatenate(q, 1) * 32000), np.round(hips * 8000)], 1).astype('<i4')
        d = np.diff(a, axis=0, prepend=0).astype('<i2').T; b8 = np.frombuffer(d.tobytes(), 'u1').reshape(-1, 2); blob.append(b8[:, 0].tobytes() + b8[:, 1].tobytes())
        rows.append([name, n]); print('GATAVS', name, file, f'{(n-1)/FPS:.2f} s', f'{fps:.0f} fps', 'gurni', hips[-1].round(2), hips[:, 1].mean().round(3))
    z = zlib.compressobj(9, zlib.DEFLATED, -15); packed = z.compress(b''.join(blob)) + z.flush(); j = json.dumps(dict(fps=FPS, bones=[b[0] for b in body], clips=rows), separators=(',', ':')).encode()
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'kino', 'clips.bin')
    with open(out, 'wb') as f: f.write(struct.pack('<I', len(j)) + j + packed)
    print('GATAVS', len(j) + len(packed), 'baiti')
if __name__ == '__main__': main(*sys.argv[1:])
