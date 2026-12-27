"""Cilvēki ainām: Microsoft Rocketbox (MIT) modelis -> src/kino/people/<vārds>.bin

  python3 -m venv v && v/bin/pip install bpy numpy pillow --extra-index-url https://download.blender.org/pypi/
  git clone https://github.com/microsoft/Microsoft-Rocketbox
  v/bin/python tools/kino/cilveki.py <Rocketbox mape> [vārds ...]

File: u32 length of the JSON, the JSON, one deflated block of numbers, the pictures (webp).
All bones stand unturned at rest, so the turn of a bone is its turn in the room. src/kino/person.js reads it.
"""
import glob, io, json, os, struct, sys, zlib
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'kino', 'people')
FINGERS = [('Thumb', 0), ('Index', 1), ('Middle', 2), ('Ring', 3), ('Pinky', 4)]
# ours, theirs, our parent
BONES = [('Hips', 'Pelvis', None), ('Spine', 'Spine', 'Hips'), ('Spine1', 'Spine1', 'Spine'), ('Spine2', 'Spine2', 'Spine1'),
         ('Neck', 'Neck', 'Spine2'), ('Head', 'Head', 'Neck'), ('LeftEye', 'LEye', 'Head'), ('RightEye', 'REye', 'Head')]
for S, s in (('Left', 'L'), ('Right', 'R')):
    BONES += [(S + 'Shoulder', s + ' Clavicle', 'Spine2'), (S + 'Arm', s + ' UpperArm', S + 'Shoulder'), (S + 'ForeArm', s + ' Forearm', S + 'Arm'), (S + 'Hand', s + ' Hand', S + 'ForeArm')]
    for f, n in FINGERS:
        for k in (1, 2, 3):
            BONES.append((f'{S}Hand{f}{k}', f'{s} Finger{n}' + ('' if k == 1 else str(k - 1)), f'{S}Hand{f}{k-1}' if k > 1 else S + 'Hand'))
    BONES += [(S + 'UpLeg', s + ' Thigh', 'Hips'), (S + 'Leg', s + ' Calf', S + 'UpLeg'), (S + 'Foot', s + ' Foot', S + 'Leg'), (S + 'ToeBase', s + ' Toe0', S + 'Foot')]
INDEX = {b[0]: i for i, b in enumerate(BONES)}
THEIRS = {'Bip01 ' + b[1]: i for i, b in enumerate(BONES)}

LR = lambda n, a, b: {f'AK_{a:02d}_{n}Left': 1, f'AK_{b:02d}_{n}Right': 1}
# The names are those of face() in src/film/actors.js, then some that only the new scenes use.
MORPHS = {
    'jaw': {'AK_25_JawOpen': 1}, 'closed': {'AK_27_MouthClose': 1}, 'round': {'AA_VI_14_U': .75, 'AK_38_MouthPucker': .35}, 'wide': {'AA_VI_12_I': .7, 'AK_46_MouthStretchLeft': .25, 'AK_47_MouthStretchRight': .25},
    'bite': {'AA_VI_02_FF': 1}, 'tongue': {'AA_VI_03_TH': .6}, 'smileLeft': {'AK_44_MouthSmileLeft': 1}, 'smileRight': {'AK_45_MouthSmileRight': 1}, 'press': LR('MouthPress', 36, 37),
    'sneer': {**LR('NoseSneer', 50, 51), 'AK_48_MouthUpperUpLeft': .35, 'AK_49_MouthUpperUpRight': .35}, 'browDownLeft': {'AK_01_BrowDownLeft': 1}, 'browDownRight': {'AK_02_BrowDownRight': 1},
    'browUpLeft': {'AK_04_BrowOuterUpLeft': 1}, 'browUpRight': {'AK_05_BrowOuterUpRight': 1}, 'browInner': {'AK_03_BrowInnerUp': 1}, 'squint': {**LR('EyeSquint', 19, 20), 'AK_07_CheekSquintLeft': .5, 'AK_08_CheekSquintRight': .5},
    'blinkLeft': {'AK_09_EyeBlinkLeft': 1}, 'blinkRight': {'AK_10_EyeBlinkRight': 1}, 'wideEyes': LR('EyeWide', 21, 22), 'frown': LR('MouthFrown', 30, 31), 'chin': {'AK_42_MouthShrugLower': 1},
    'lidDown': LR('EyeLookDown', 11, 12), 'lidUp': LR('EyeLookUp', 17, 18), 'cheeks': {'AK_06_CheekPuff': 1}}
SOME = ['jaw', 'closed', 'wide', 'smileLeft', 'smileRight', 'browUpLeft', 'browUpRight', 'browDownLeft', 'browDownRight', 'blinkLeft', 'blinkRight']

def lum(a): return a[..., :3] @ np.array([.3, .59, .11])
def soft(m, r): return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), 'f') / 255
def ramp(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cloth(a, blue=None, white=None):
    """Recolours blue cloth and white cloth, keeps skin and shoes."""
    a = a.astype('f'); r, g, b = a[..., 0], a[..., 1], a[..., 2]; hi = a.max(-1); lo = a.min(-1); sat = (hi - lo) / (hi + 1)
    out = a.copy()
    if blue is not None:
        m = soft(ramp(b - r, 14, 40), 1)[..., None]; l = (lum(a) / 95)[..., None]; out = out * (1 - m) + np.clip(np.array(blue) * l ** 1.15, 0, 255) * m
    if white is not None:
        m = soft((1 - ramp(sat, .13, .19)) * ramp(hi, 45, 80), 1)[..., None]; l = (lum(a) / 190)[..., None]; out = out * (1 - m) + np.clip(np.array(white) * l ** 1.4, 0, 255) * m
    return np.clip(out, 0, 255)

def noise(n, cells, seed, wide=1):
    """Soft spots 0..1, `cells` of them across."""
    a = np.random.default_rng(seed).random((max(2, cells), max(2, int(cells / wide)))); im = Image.fromarray((a * 255).astype('uint8')).resize((n, n), Image.BICUBIC); return np.asarray(im, 'f') / 255
def worn(a, bumps):
    """Working clothes: pale on the folds, dark between them, oil on the bib, the thighs and the fingers."""
    n = a.shape[0]; x, y = grid(n); raw = a.astype('f'); r, b = raw[..., 0], raw[..., 2]; hi = raw.max(-1); sat = (hi - raw.min(-1)) / (hi + 1)
    skin = soft(ramp(r - b, 24, 50) * ((x < .30) | (x > .70)) * (y > .60), 2); boots = soft(ramp(r - b, 20, 45) * ((y > .69) & (np.abs(x - .5) > .17)) * (1 - ((x < .22) | (x > .78))), 2); fabric = np.clip(1 - skin - boots, 0, 1)
    out = cloth(a, (57, 76, 104), (86, 81, 74))
    nx, ny = (bumps[..., 0].astype('f') / 127.5 - 1), (bumps[..., 1].astype('f') / 127.5 - 1)
    wave = np.fft.rfft2(np.gradient(nx, axis=1) - np.gradient(ny, axis=0)); q2 = np.fft.fftfreq(n)[:, None] ** 2 + np.fft.rfftfreq(n)[None] ** 2
    fold = lambda s: np.fft.irfft2(wave * np.exp(-2 * (np.pi * s) ** 2 * q2), (n, n)).astype('f') * s * 1.6
    ridge = np.clip(fold(n / 300) * 1.3 + fold(n / 1000) * .8, -1, 1); ridge = ridge * (1 - .72 * soft((1 - ramp(sat, .16, .3)) * (hi > 45), 3));  # a shirt is no silk
    cloud = .55 * noise(n, 9, 1) + .3 * noise(n, 40, 2) + .15 * noise(n, 220, 3)
    shade = (1 + .55 * ridge) * (.80 + .42 * cloud); grey = lum(out)[..., None]; pale = np.clip(ridge * 1.4, 0, 1)[..., None] * .35
    c = (out * (1 - pale) + (grey * .75 + 26) * pale) * shade[..., None]
    # oil: where he leans over engines and wipes his hands
    spots = np.exp(-((x - .49) / .12) ** 2 - ((y - .72) / .07) ** 2) + sum(np.exp(-((x - q) / .10) ** 2 - ((y - .13) / .09) ** 2) for q in (.14, .86)) + .6 * np.exp(-((x - .5) / .10) ** 2 - ((y - .33) / .08) ** 2)
    smear = .34 * noise(n, 22, 5, 2.6) + .33 * noise(n, 90, 6, 1.8) + .33 * noise(n, 300, 8, 1.4); drops = ramp(noise(n, 70, 7), .84, .90) * .8
    oil = np.clip(ramp(smear * (.35 + .75 * np.clip(spots, 0, 1)), .44, .72) * .85 + drops * np.clip(spots * 1.4, .06, 1), 0, .86) * fabric
    c = c * (1 - oil[..., None]) + np.array([20, 18, 16]) * oil[..., None]
    dust = (ramp(noise(n, 14, 9), .5, .85) * .22 * fabric)[..., None]; c = c * (1 - dust) + np.array([112, 102, 86]) * dust * (.5 + .5 * shade[..., None])
    out = raw * boots[..., None] * np.array([.42, .36, .32]) * (.8 + .4 * cloud[..., None]) + c * (1 - boots[..., None])
    # the grease in the hands is never quite washed off
    dirt = np.clip(ramp(.3 * noise(n, 40, 11) + .3 * noise(n, 130, 12) + .4 * noise(n, 420, 13), .30, .75) * (.10 + .26 * ramp(y, .74, .92)) + .42 * ramp(-ridge, .12, .7) * ramp(y, .72, .86), 0, .6)[..., None]
    hand = raw * np.array([.93, .90, .88]) * (1 - dirt) + np.array([44, 42, 40]) * dirt; out = out * (1 - skin[..., None]) + hand * skin[..., None]
    out[(hi < 6)] = raw[(hi < 6)]; return np.clip(out, 0, 255), oil
def grid(n): y, x = np.mgrid[0:n, 0:n] / n; return x, y
def gatis_head(pic):
    face = pic('Professions/Police_Male_06', 'head_color').astype('f'); hairy = pic('Professions/Delivery_Male_01', 'head_color').astype('f'); own = pic('Professions/Construction_Male_04', 'head_color').astype('f')
    n = face.shape[0]; x, y = grid(n)
    # The neck of the overalls reaches lower than that of the hooded man.
    low = soft(ramp(y, .53, .60) * (x > 0) * 1., n / 90) * ((y < .86) & ((y < .59) | (x > .36)))
    tone = np.array([np.median(face[int(n * .47):int(n * .5), int(n * .4):int(n * .6), k]) / np.median(own[int(n * .52):int(n * .55), int(n * .4):int(n * .6), k]) for k in range(3)])
    base = face * (1 - low[..., None]) + np.clip(own * tone, 0, 255) * low[..., None]
    # The beard of the woodman, brown and a little shorter.
    dark = 1 - ramp(lum(hairy), 62, 112)
    oval = ramp(1 - np.hypot((x - .5) / .245, (y - .385) / .20), 0, .16); mouth = 1 - ramp(1 - np.hypot((x - .5) / .062, (y - .407) / .021), 0, .5)
    cheek = 1 - ramp(np.maximum(.352 + .16 * np.abs(x - .5) - y, 0) * (np.abs(x - .5) < .17), .0, .03)
    edge = ramp(np.abs(x - .5), .12, .19); where = oval * ramp(y, .30 - .05 * edge, .345 + .01 * edge) * mouth * cheek * (1 - .25 * edge * (1 - ramp(y, .33, .37)))
    m = soft(np.clip(dark * 1.25, 0, 1), n / 700) * where
    brown = np.clip((hairy * .75 + lum(hairy)[..., None] * .5) * 1.25 * np.array([1.12, .94, .78]) + np.array([12, 8, 5]), 0, 255)
    base = base * (1 - m[..., None] * .96) + brown * m[..., None] * .96
    red = np.exp(-(((np.abs(x - .5) - .085) / .05) ** 2 + ((y - .345) / .035) ** 2)) + .8 * np.exp(-(((x - .5) / .03) ** 2 + ((y - .345) / .025) ** 2))
    red *= (1 - m); base *= 1 - red[..., None] * np.array([-.02, .11, .10])
    return np.clip(base, 0, 255)
def tomass_head(pic): return pic('Adults/Male_Adult_11', 'head_color').astype('f')
def navy(a):
    m = 1 - ramp(lum(a.astype('f')), 60, 90); return a * (1 - m[..., None]) + np.clip(a * np.array([.85, 1.05, 1.7]) + np.array([2, 5, 14]), 0, 255) * m[..., None]

def gatis_bumps(pic):
    """The relief of the beard from one man, of the rest from the other: a cap leaves its edge on the forehead."""
    a, b = pic('Professions/Police_Male_06', 'head_normal').astype('f'), pic('Professions/Delivery_Male_01', 'head_normal').astype('f'); n = a.shape[0]; b = b if b.shape == a.shape else np.asarray(Image.fromarray(b.astype('uint8')).resize((n, n)), 'f'); x, y = grid(n)
    m = soft(ramp(1 - np.hypot((x - .5) / .245, (y - .385) / .20), 0, .2) * ramp(y, .33, .37), n / 200)[..., None]; return a * (1 - m) + b * m
PEOPLE = {
    'gatis': dict(src='Professions/Construction_Male_04', drop=('helmet', 'tools'), head=gatis_head, bumps=gatis_bumps, normal='Professions/Police_Male_06', worn=1, belly=.085, girth=1.10, tall=1.045, size=2048),
    'tomass': dict(src='Professions/Business_Male_03', drop=('opacity',), head=tomass_head, normal='Adults/Male_Adult_11', body=navy, tall=1.0, size=1024),
    'janis': dict(src='Adults/Male_Adult_05', size=512, few=1), 'ivars': dict(src='Adults/Male_Adult_14', size=512, few=1), 'martins': dict(src='Adults/Male_Adult_16', size=512, few=1),
    'karlis': dict(src='Adults/Male_Adult_08', size=512, few=1), 'liga': dict(src='Adults/Female_Adult_01', size=512, few=1), 'anna': dict(src='Adults/Female_Adult_08', size=512, few=1), 'ilze': dict(src='Adults/Female_Adult_17', size=512, few=1)}

def build(root, name, o):
    import bpy
    folder = lambda n: f'{root}/Assets/Avatars/{n}'
    pic = lambda n, part: np.asarray(Image.open(glob.glob(f'{folder(n)}/Textures/*{part}.tga')[0]).convert('RGB'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=glob.glob(folder(o['src']) + '/Export/*facial.fbx')[0])
    arm = next(x for x in bpy.data.objects if x.type == 'ARMATURE'); ob = next(x for x in bpy.data.objects if x.type == 'MESH'); me = ob.data
    up = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], 'f')  # their z is our y, they look along -y and we along +z
    M = np.array(ob.matrix_world); A = arm.matrix_world; n = len(me.vertices); tall = o.get('tall', 1)
    def coords(k):
        a = np.empty(n * 3, 'f'); k.data.foreach_get('co', a); return (a.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]) @ up.T
    keys = me.shape_keys.key_blocks; P = coords(keys['Basis'])
    joint = {b[0]: up @ np.array(A @ arm.data.bones['Bip01 ' + b[1]].head_local) for b in BONES}
    # weights: the bones of the face belong to the head, the morphs move it
    groups = [THEIRS.get(g.name) for g in ob.vertex_groups]; W = np.zeros((n, len(BONES)), 'f')
    for v in me.vertices:
        for g in v.groups:
            i = groups[g.group]
            if i is None:
                b = arm.data.bones.get(ob.vertex_groups[g.group].name)
                while b and THEIRS.get(b.name) is None: b = b.parent
                i = THEIRS[b.name] if b else 0
            W[v.index, i] += g.weight
    torso = sum(W[:, INDEX[k]] for k in ('Hips', 'Spine', 'Spine1', 'Spine2')); arms = sum(W[:, INDEX[s + k]] for s in ('Left', 'Right') for k in ('Arm', 'ForeArm'))
    legs = W[:, INDEX['LeftUpLeg']] + W[:, INDEX['RightUpLeg']]
    if o.get('belly'):  # a heavy man: the belly forward, the sides and the arms thicker
        y = P[:, 1]; mid = joint['Spine1'][2]; X = P[:, 0].copy(); Z = P[:, 2] - mid; r = np.hypot(X, Z) + 1e-6; front = np.clip(Z / r, 0, 1)
        h = np.exp(-((y - 1.09) / .17) ** 2) * torso; P[:, 0] += X / r * h * o['belly'] * (.30 + .1 * front); P[:, 2] += h * o['belly'] * (front ** 1.1) - h * .012 * (Z < 0)
        k = (o['girth'] - 1) * torso * ramp(y, .8, 1.1) * (1 - ramp(y, 1.42, 1.5)); P[:, 0] += X * k * .75; P[:, 2] += Z * k
        for s in ('Left', 'Right'):
            for a, b in ((s + 'Arm', s + 'ForeArm'), (s + 'ForeArm', s + 'Hand'), (s + 'UpLeg', s + 'Leg')):
                w = W[:, INDEX[a]]; d = joint[b] - joint[a]; L = np.linalg.norm(d); d /= L; q = P - joint[a]; t = q @ d
                end = 1 - ramp(t, L * .55, L * .98) if 'Fore' in a else 1; P += (q - np.outer(t, d)) * (w * end * ((o['girth'] - 1) * (1.3 if 'Leg' not in a else .55)))[:, None]
    P = P * tall
    mats = [m.name.lower() for m in me.materials]; keep = [i for i, m in enumerate(mats) if not any(d in m for d in o.get('drop', ()))]
    me.calc_loop_triangles(); T = len(me.loop_triangles); tl = np.empty(T * 3, 'i'); me.loop_triangles.foreach_get('loops', tl); tv = np.empty(T * 3, 'i'); me.loop_triangles.foreach_get('vertices', tv); tm = np.empty(T, 'i'); me.loop_triangles.foreach_get('material_index', tm)
    uv = np.empty(len(me.loops) * 2, 'f'); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    rows, pair, st, tris, seen = [], [], [], [], {}
    for i in keep:
        part = 'head' if 'head' in mats[i] else 'opacity' if 'opacity' in mats[i] else 'body'; start = len(tris)
        for t in np.nonzero(tm == i)[0]:
            for c in range(3):
                l, v = tl[t * 3 + c], tv[t * 3 + c]; key = (v, round(uv[l, 0] * 4096), round(uv[l, 1] * 4096))
                if key not in seen: seen[key] = len(pair); pair.append(v); st.append(uv[l])
                tris.append(seen[key])
        rows.append([part, start, len(tris) - start])
    used = np.unique(pair); index = np.full(n, -1); index[used] = np.arange(len(used)); P = P[used]; W = W[used]; pair = index[np.array(pair)]; st = np.array(st)
    order = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, order, 1); w4 = np.round(w4 / w4.sum(1, keepdims=True) * 255); w4[:, 0] += 255 - w4.sum(1)
    eye = W[:, INDEX['LeftEye']] + W[:, INDEX['RightEye']] > .5
    base = coords(keys['Basis'])[used]; morphs, blob = [], []
    lo = P.min(0); span = float((P.max(0) - lo).max())
    put = lambda a, kind: blob.append(np.asarray(a).astype(kind).T.tobytes() if np.asarray(a).ndim > 1 else np.asarray(a).astype(kind).tobytes())
    put(np.round((P - lo) / span * 65535), '<u2'); put(order, 'u1'); put(w4, 'u1'); put(pair, '<u2'); ulo = st.min(0); usp = st.max(0) - ulo; put(np.round((st - ulo) / usp * 65535), '<u2'); put(tris, '<u2')
    cache = {}
    for m, mix in MORPHS.items():
        if o.get('few') and m not in SOME: continue
        d = np.zeros_like(base)
        for k, f in mix.items():
            if k not in cache: cache[k] = coords(keys[k])[used] - base
            d += cache[k] * f
        d *= tall; d[eye] = 0; at = np.nonzero(np.abs(d).max(1) > 1.5e-4)[0]
        if not len(at): continue
        big = float(np.abs(d).max()); morphs.append([m, len(at), big]); put(at, '<u2'); put(np.round(d[at] / big * 32000), '<i2')
    size = o['size']; pics = []
    def save(tag, a, s, q):
        f = io.BytesIO(); im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); im = im.resize((s, s), Image.LANCZOS) if im.size[0] != s else im; im.save(f, 'webp', quality=q, method=6); pics.append((tag, f.getvalue()))
    head = o['head'](pic) if 'head' in o else pic(o['src'], 'head_color'); body = pic(o['src'], 'body_color'); body = o['body'](body) if 'body' in o else body; oil = None
    if 'worn' in o: body, oil = worn(body, pic(o['src'], 'body_normal'))
    save('head', head, size, 82); save('body', body, min(size, 2048 if 'worn' in o else 1024) if not o.get('few') else 512, 80)
    if not o.get('few'):  # x and y of the normal, and in blue how much it shines
        for tag, src in (('head', o.get('normal', o['src'])), ('body', o['src'])):
            a = (o['bumps'](pic) if tag == 'head' and 'bumps' in o else pic(src, tag + '_normal')).copy(); s = pic(src, tag + '_specular'); s = np.asarray(Image.fromarray(s).resize(a.shape[1::-1])); a[..., 2] = lum(s.astype('f'))
            if tag == 'body' and oil is not None: a[..., 2] = np.maximum(a[..., 2] * .7, np.asarray(Image.fromarray((oil * 150).astype('uint8')).resize(a.shape[1::-1]), 'f'))
            save(tag + 'n', a, 1024, 82)
    if any(r[0] == 'opacity' for r in rows):
        f = io.BytesIO(); Image.open(glob.glob(folder(o['src']) + '/Textures/*opacity_color.tga')[0]).convert('RGBA').resize((size // 2,) * 2, Image.LANCZOS).save(f, 'webp', quality=80); pics.append(('opacity', f.getvalue()))
    bones = [[b[0], INDEX[b[2]] if b[2] else -1, *[round(float(x), 5) for x in (joint[b[0]] - (joint[b[2]] if b[2] else 0)) * tall]] for b in BONES]
    z = zlib.compressobj(9, zlib.DEFLATED, -15); packed = z.compress(b''.join(blob)) + z.flush()
    info = dict(name=name, height=round(float(P[:, 1].max()), 3), bones=bones, points=len(P), vertices=len(pair), indices=len(tris), at=[float(x) for x in lo], span=span, uv=[*map(float, ulo), *map(float, usp)], rows=rows, morphs=morphs, body=len(packed), images=[[t, len(b)] for t, b in pics])
    j = json.dumps(info, separators=(',', ':')).encode(); os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f: f.write(struct.pack('<I', len(j)) + j + packed + b''.join(b for _, b in pics))
    print('GATAVS', name, len(pair), 'punkti', len(tris) // 3, 'trijst.', len(morphs), 'morfi', f'{(4+len(j)+len(packed)+sum(len(b) for _, b in pics))/1024:.0f} KB', [(t, len(b) // 1024) for t, b in pics], len(packed) // 1024)

if __name__ == '__main__':
    root, *names = sys.argv[1:]
    for n in names or PEOPLE: build(root, n, PEOPLE[n])
