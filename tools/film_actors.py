#!/usr/bin/env python3
"""Builds the film actors: src/film/actors/gatis.bin and tomass.bin.

  python3 tools/film_actors.py <sources> [gatis|tomass]        needs numpy, Pillow and npm ci

<sources> holds these unpacked CC0 archives (see src/film/actors/LICENSE.txt), each in its own folder:
  mpfb         https://extensions.blender.org/add-ons/mpfb/  (only its CC0 data/: base mesh, targets, rig, weights)
  sys          https://files2.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
  suits01      https://files2.makehumancommunity.org/asset_packs/suits01/suits01_cc0.zip
  faceunits01  https://files2.makehumancommunity.org/functional/faceunits01.zip
Faces are shaped by hand with sliders below; no photograph is read here.
The clothes hang by film_cloth.py. That is slow (a minute and a half a man), so the fallen cloth is kept in .work/drebes until its rules change.
"""
import gzip, hashlib, inspect, io, json, struct, subprocess, sys, zlib
from pathlib import Path
import numpy as np
import film_cloth as fc
from PIL import Image, ImageDraw, ImageFilter

SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.')
OUT = Path(__file__).resolve().parent.parent / 'src/film/actors'
DATA = SRC / 'mpfb/data'
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t

# --- sources ------------------------------------------------------------------
def obj(path, group=None):
    """Vertices, uvs, and faces as lists of (vertex, uv)."""
    v, vt, faces, g = [], [], [], None
    for line in open(path, encoding='utf8', errors='replace'):
        t = line.split()
        if not t: continue
        if t[0] == 'v': v.append([float(x) for x in t[1:4]])
        elif t[0] == 'vt': vt.append([float(x) for x in t[1:3]])
        elif t[0] == 'g': g = t[1] if len(t) > 1 else None
        elif t[0] == 'f' and (group is None or g == group):
            faces.append([tuple(int(a) - 1 if a else 0 for a in c.split('/')[:2]) for c in t[1:]])
    return np.array(v), np.array(vt), faces

BASE, BASE_UV, BODY = obj(DATA / '3dobjs/base.obj', 'body')
GROUPS = json.load(open(DATA / 'mesh_metadata/basemesh_vertex_groups.json'))
RIG = json.load(open(DATA / 'rigs/standard/rig.mixamo.json'))['bones']
cube = lambda name: slice(GROUPS[name][0][0], GROUPS[name][0][1] + 1)

def target(path):
    d = np.zeros_like(BASE)
    with (gzip.open(path, 'rt') if str(path).endswith('.gz') else open(path)) as f:
        for line in f:
            t = line.split()
            if len(t) == 4 and t[0][0] != '#': d[int(t[0])] = [float(x) for x in t[1:]]
    return d
def slider(name):
    hits = [p for p in (DATA / 'targets').rglob(name + '.target.gz')]
    if not hits: raise SystemExit('no target ' + name)
    return target(hits[0])
unit_target = lambda name: target(SRC / f'faceunits01/targets/faceunits/{name}.target')

def macro(muscle, weight, height, ideal, sex='male', old=0.):
    """The MakeHuman body sliders, 0..1 each; `old` leads from young to old."""
    if old: return (1 - old) * macro(muscle, weight, height, ideal, sex) + old * aged(muscle, weight, height, ideal, sex, 'old')
    return aged(muscle, weight, height, ideal, sex, 'young')
def aged(muscle, weight, height, ideal, sex, age):
    d = slider(f'caucasian-{sex}-{age}')
    parts = lambda x, lo, mid, hi: [(lo, max(0, 1 - 2 * x)), (mid, 1 - abs(2 * x - 1)), (hi, max(0, 2 * x - 1))]
    for m, a in parts(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'):
        for w, b in parts(weight, 'minweight', 'averageweight', 'maxweight'):
            if a * b < 1e-4: continue
            d += a * b * slider(f'universal-{sex}-{age}-{m}-{w}')
            for name, k in (('minheight', max(0, 1 - 2 * height)), ('maxheight', max(0, 2 * height - 1))):
                if k: d += a * b * k * slider(f'{sex}-{age}-{m}-{w}-{name}')
            if ideal: d += a * b * ideal * slider(f'{sex}-{age}-{m}-{w}-idealproportions')
    return d

def weights():
    w = np.zeros((len(BASE), len(BONES)))
    for name, rows in json.load(open(DATA / 'rigs/standard/weights.mixamo.json'))['weights'].items():
        if name.split(':')[1] in BONES:
            for i, x in rows: w[i, BONES.index(name.split(':')[1])] = x
    # eyes, teeth, tongue and lashes belong to the head
    w[w.sum(1) < 1e-6, BONES.index('Head')] = 1
    return w / w.sum(1, keepdims=True)

FINGERS = [f'{s}Hand{f}{i}' for s in ('Left', 'Right') for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky') for i in (1, 2, 3)]
BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [s + b for s in ('Left', 'Right') for b in
         ('Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase')] + FINGERS

# Bones that nobody poses: actors.js turns them along with their joint, so that cloth and skin do not wring or cave in there.
#   Half: half of the bend.  Root: the bone without its own twist (Hand: only the twist).
HELP = [s + b for s in ('Left', 'Right') for b in ('ArmRoot', 'ArmHalf', 'ForeArmRoot', 'ForeArmHalf', 'HandRoot', 'HandHalf', 'UpLegHalf', 'LegHalf')]
ALL = BONES + HELP
def helped(p, w, heads, frames):
    """Shares the weights of the big joints with the helping bones."""
    w = np.concatenate([w, np.zeros((len(w), len(HELP)))], 1); at = ALL.index
    for s in ('Left', 'Right'):
        for bone, up in (('Arm', 'Shoulder'), ('ForeArm', 'Arm'), ('Hand', 'ForeArm'), ('UpLeg', None), ('Leg', 'UpLeg')):
            i, j = at(s + bone), at(s + up) if up else at('Hips'); m = np.minimum(w[:, i], w[:, j]); w[:, i] -= m; w[:, j] -= m; w[:, at(s + bone + 'Half')] += 2 * m
        along = lambda a, b: np.clip((p - heads[at(a)]) @ frames[at(a)][:, 1] / np.linalg.norm(heads[at(b)] - heads[at(a)]), 0, 1)
        i = at(s + 'Arm'); k = smooth(.05, .95, along(s + 'Arm', s + 'ForeArm')); w[:, at(s + 'ArmRoot')] = w[:, i] * (1 - k); w[:, i] *= k
        i = at(s + 'ForeArm'); k = 2 * along(s + 'ForeArm', s + 'Hand'); a, b = np.clip(1 - k, 0, 1), np.clip(k - 1, 0, 1); w[:, at(s + 'ForeArmRoot')] = w[:, i] * a; w[:, at(s + 'HandRoot')] = w[:, i] * b; w[:, i] *= 1 - a - b
    return w

def skeleton(v):
    """Heads and rest frames. Local +Y runs along the bone, +X is the hinge: turning by +x bends the joint."""
    def end(e):
        if e['strategy'] == 'CUBE': return v[cube(e['cube_name'])].mean(0)
        if e['strategy'] == 'MEAN': return v[e['vertex_indices']].mean(0)
        if e['strategy'] == 'VERTEX': return v[e['vertex_index']]
        raise SystemExit(e['strategy'])
    heads, tails, parents, frames = [], [], [], []
    for b in BONES:
        r = RIG['mixamorig:' + b]
        heads.append(end(r['head'])); tails.append(end(r['tail']))
        parents.append(BONES.index(r['parent'].split(':')[1]) if r['parent'] else -1)
    heads, tails, at = np.array(heads), np.array(tails), BONES.index
    for i, b in enumerate(BONES):
        side = 'Left' if b.startswith('Left') else 'Right'
        y, z = tails[i] - heads[i], np.array([0, 0, 1.])
        if b in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'): y = np.array([0, 1., 0])
        elif b.endswith('ForeArm'): z = np.array([-.35 if side == 'Left' else .35, .75, .6])   # a hinge bends up and in
        elif b.endswith('Arm'): z = np.array([0, .35, 1.])
        elif b.endswith('Leg') and not b.endswith('UpLeg'): z = np.array([0, 0, -1.])
        elif b.endswith('Foot') or b.endswith('ToeBase'): z = np.array([0, 1., 0])
        elif 'Hand' in b:
            across = heads[at(side + 'HandIndex1')] - heads[at(side + 'HandPinky1')]
            along = heads[at(side + 'HandMiddle1')] - heads[at(side + 'Hand')]
            palm = np.cross(across, along) * (1 if side == 'Left' else -1)
            curl = heads[at(side + 'HandMiddle3')] - heads[at(side + 'HandMiddle1')]
            if palm @ curl < 0: palm = -palm                                                     # resting fingers curl to the palm
            z = palm
            if b.endswith('Hand'): y = along
            if 'Thumb' in b: z = unit(palm) - 1.1 * unit(across)
        y = unit(y); x = unit(np.cross(y, z)); z = np.cross(x, y)
        frames.append(np.stack([x, y, z], 1))
    return heads, parents, np.array(frames), tails

def quat(m):
    q = np.array([m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], 1 + np.trace(m)])
    if q[3] < 1e-3:
        w, u = np.linalg.eigh(m + m.T); return np.append(u[:, -1], 0)
    return q / np.linalg.norm(q)

class Fitted:
    """A MakeHuman garment: every vertex hangs on up to three vertices of the body."""
    def __init__(self, folder, mhclo=None):
        folder = SRC / folder
        path = folder / mhclo if mhclo else next(folder.glob('*.mhclo'))
        rows, self.hides, scale, mode = [], set(), {}, None
        for line in open(path, encoding='utf8', errors='replace'):
            t = line.split()
            if not t or t[0][0] == '#': continue
            if t[0] in ('x_scale', 'y_scale', 'z_scale'): scale['xyz'.index(t[0][0])] = (int(t[1]), int(t[2]), float(t[3]))
            elif t[0][:6] == 'shear_': scale['xyz'.index(t[0][6])] = (int(t[1]), int(t[2]), abs(float(t[3]) - float(t[4])))
            elif t[0] == 'obj_file': self.file = folder / ' '.join(t[1:])
            elif t[0] == 'verts': mode = 'v'
            elif t[0] == 'delete_verts': mode = 'd'
            elif mode == 'v' and t[0].lstrip('-').isdigit():
                rows.append([int(t[0])] * 3 + [1, 0, 0, 0, 0, 0] if len(t) == 1 else [int(x) for x in t[:3]] + [float(x) for x in t[3:9]])
            elif mode == 'd' and t[0].isdigit():
                t = ' '.join(t).replace('-', ' - ').split(); i = 0
                while i < len(t):
                    if i + 2 < len(t) and t[i + 1] == '-': self.hides |= set(range(int(t[i]), int(t[i + 2]) + 1)); i += 3
                    else: self.hides.add(int(t[i])); i += 1
        rows = np.array(rows); self.i, self.w, self.o, self.scale = rows[:, :3].astype(int), rows[:, 3:6], rows[:, 6:9], scale
        _, self.uv, self.faces = obj(self.file)
    def at(self, v):
        s = np.array([abs(v[a, k] - v[b, k]) / r for k, (a, b, r) in sorted(self.scale.items())]) if len(self.scale) == 3 else 1
        return (v[self.i] * self.w[..., None]).sum(1) + self.o * s
    def move(self, d): return (d[self.i] * self.w[..., None]).sum(1)
    def weights(self, w):
        x = np.clip((w[self.i] * np.clip(self.w, 0, None)[..., None]).sum(1), 0, None)
        return x / x.sum(1, keepdims=True)

# --- meshes -------------------------------------------------------------------
class Mesh:
    """Points carry position, bones and morphs; vertices are (point, uv) pairs."""
    def __init__(self, name, material):
        self.name, self.material, self.points, self.skin, self.morphs = name, material, None, None, {}
        self.pair, self.uv, self.tris, self.normal, self.color = None, None, None, None, None
    def polygons(self, points, uvs, faces, skin, morphs={}):
        used, ids, pair, uv, tris = {}, {}, [], [], []
        for f in faces:
            c = []
            for p, t in f:
                k = (p, round(float(uvs[t][0]), 5), round(float(uvs[t][1]), 5))
                if k not in ids:
                    ids[k] = len(pair); pair.append(used.setdefault(p, len(used))); uv.append(uvs[t])
                c.append(ids[k])
            for i in range(1, len(c) - 1): tris.append((c[0], c[i], c[i + 1]))
        keep = np.array(list(used))
        self.points, self.skin = points[keep], skin[keep]
        self.morphs = {k: d[keep] for k, d in morphs.items() if np.abs(d[keep]).max() > 1e-5}
        self.pair, self.uv, self.tris, self.source = np.array(pair), np.array(uv), np.array(tris), keep
        return self
    def join(self, o):
        n, p = len(self.pair), len(self.points)
        for k in {*self.morphs, *o.morphs}:
            self.morphs[k] = np.concatenate([self.morphs.get(k, np.zeros((p, 3))), o.morphs.get(k, np.zeros((len(o.points), 3)))])
        self.points = np.concatenate([self.points, o.points]); self.skin = np.concatenate([self.skin, o.skin])
        self.pair = np.concatenate([self.pair, o.pair + p]); self.uv = np.concatenate([self.uv, o.uv])
        self.tris = np.concatenate([self.tris, o.tris + n]); return self

def thin(mesh, triangles):
    """Fewer triangles where the shape does not need them (meshoptimizer from node_modules)."""
    code = """import {MeshoptSimplifier as M} from './node_modules/meshoptimizer/meshopt_simplifier.module.js';let s='';for await(const c of process.stdin)s+=c;const {i,p,u,n}=JSON.parse(s);await M.ready;M.useExperimentalFeatures=true;
    const [r,e]=M.simplifyWithAttributes(new Uint32Array(i),new Float32Array(p),3,new Float32Array(u),2,[.15,.15],null,n,1,[]);console.log(JSON.stringify([...r]));"""
    r = subprocess.run(['node', '--disable-wasm-trap-handler', '--input-type=module', '-e', code], input=json.dumps(dict(i=mesh.tris.reshape(-1).tolist(), p=mesh.points[mesh.pair].reshape(-1).tolist(), u=mesh.uv.reshape(-1).tolist(), n=triangles * 3)),
                       capture_output=True, text=True, check=True, cwd=Path(__file__).resolve().parent.parent)
    mesh.tris = np.array(json.loads(r.stdout)).reshape(-1, 3); keep, mesh.tris = np.unique(mesh.tris, return_inverse=True); mesh.tris = mesh.tris.reshape(-1, 3)
    pts, pair = np.unique(mesh.pair[keep], return_inverse=True); mesh.pair, mesh.uv = pair.reshape(-1), mesh.uv[keep]; mesh.points, mesh.skin = mesh.points[pts], mesh.skin[pts]; mesh.morphs = {k: d[pts] for k, d in mesh.morphs.items()}; return mesh

def point_normals(p, tris):
    n = np.zeros_like(p); f = np.cross(p[tris[:, 1]] - p[tris[:, 0]], p[tris[:, 2]] - p[tris[:, 0]])
    for k in range(3): np.add.at(n, tris[:, k], f)
    return unit(n)

def raster(uv, tris, size, *values):
    """Interpolates per-vertex values over the uv layout. Returns the images and a coverage mask."""
    w, h = size; out = [np.zeros((h, w, v.shape[1]), 'f4') for v in values]; hit = np.zeros((h, w), bool)
    p = np.stack([uv[:, 0] * w, (1 - uv[:, 1]) * h], 1)
    for t in tris:
        a, b, c = p[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - 1).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + 1).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, w), min(y1, h)
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if x1 <= x0 or y1 <= y0 or abs(d) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
        s = ((gx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (gy - a[1])) / d; r = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / d
        e = -.08; m = (s >= e) & (r >= e) & (s + r <= 1 - e)
        for v, o in zip(values, out): o[y0:y1, x0:x1][m] = v[t[0]] + s[m][:, None] * (v[t[1]] - v[t[0]]) + r[m][:, None] * (v[t[2]] - v[t[0]])
        hit[y0:y1, x0:x1] |= m
    return *out, hit

def spread(img, hit, steps=12):
    """Bleeds colour outwards from the islands so mipmaps do not pick up the gaps."""
    img, hit = img.copy(), hit.copy()
    for _ in range(steps):
        n = np.zeros(hit.shape); s = np.zeros(img.shape)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            h = np.roll(hit, (dy, dx), (0, 1)); n += h; s += np.roll(img, (dy, dx), (0, 1)) * h[..., None]
        m = ~hit & (n > 0); img[m] = s[m] / n[m][:, None]; hit |= m
    return img

def blur(a, r):
    pad = int(r * 3) + 1; k = np.exp(-.5 * (np.arange(-pad, pad + 1) / r) ** 2); k /= k.sum()
    for ax in (0, 1):
        b = np.moveaxis(a, ax, -1); s = b.shape; b = np.pad(b, [(0, 0)] * (b.ndim - 1) + [(pad, pad)], 'edge').reshape(-1, s[-1] + 2 * pad)
        n = b.shape[1]; f = np.fft.irfft(np.fft.rfft(b, n + 2 * pad) * np.fft.rfft(k, n + 2 * pad), n + 2 * pad)[:, 2 * pad:2 * pad + s[-1]]
        a = np.moveaxis(f.reshape(s), -1, ax)
    return a
def noise(shape, r, seed):
    n = blur(np.random.default_rng(seed).standard_normal(shape), r); return n / n.std()
def picture(path, size=None, box=None, mode='RGB'):
    im = Image.open(SRC / path).convert(mode)
    if box: im = im.crop(box)
    return np.asarray(im.resize(size, Image.LANCZOS) if size else im).astype(float) / 255
def webp(a, q):
    f = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(f, 'WEBP', quality=q, method=6, alpha_quality=80, exact=True); return f.getvalue()

# --- the file -----------------------------------------------------------------
def pack(path, info, meshes, images):
    """[u32 length of json][json][deflated geometry][webp pictures]. Numbers are split into byte planes, which packs better."""
    blob, head = [], []
    def put(a, kind, delta=False):
        a = np.asarray(a).astype(kind).reshape(len(a), -1)
        for k in range(a.shape[1]):
            c = a[:, k]
            if delta: c = np.diff(c, prepend=c[:1] * 0)
            b = np.frombuffer(c.astype(kind).tobytes(), 'u1').reshape(len(c), -1)
            for j in range(b.shape[1]): blob.append(b[:, j].tobytes())
    for m in meshes:
        lo, hi = m.points.min(0), m.points.max(0); span = float((hi - lo).max())
        order = np.argsort(-m.skin, 1)[:, :4]; w = np.take_along_axis(m.skin, order, 1); w = w / w.sum(1, keepdims=True)
        q = np.floor(w * 255 + .5); q[:, 0] += 255 - q.sum(1)
        ulo, uhi = m.uv.min(0), m.uv.max(0); us = np.maximum(uhi - ulo, 1e-6)
        row = dict(name=m.name, material=m.material, points=len(m.points), vertices=len(m.pair), triangles=len(m.tris), at=lo.round(6).tolist(), span=round(span, 6),
                   uv=[*ulo.round(6).tolist(), *us.round(6).tolist()], normal=m.normal is not None, color=0 if m.color is None else m.color.shape[1], morphs=[], **{k: getattr(m, k) for k in ('soft', 'split') if hasattr(m, k)})
        put((m.points - lo) / span * 65535 + .5, '<u2', True); put(order, 'u1'); put(q, 'u1')
        put(m.pair, '<u2', True); put((m.uv - ulo) / us * 65535 + .5, '<u2', True); put(m.tris.reshape(-1), '<u2', True)
        if m.normal is not None: put(np.round(m.normal * 21) * 6, 'i1')
        if m.color is not None: put(np.clip(m.color, 0, 1) * 255 + .5, 'u1')
        for k, d in m.morphs.items():
            use = np.nonzero(np.abs(d).max(1) > 7e-5)[0]
            if not len(use): continue
            big = max(np.abs(d).max(), 32000 * (6e-5 if m.name == 'hair' else 2e-5))   # finer steps than this nobody sees, and round numbers pack better
            row['morphs'].append([k, len(use), round(float(big), 7)]); put(use, '<u2', True); put(np.round(d[use] / big * 32000), '<i2', True)
        head.append(row)
    c = zlib.compressobj(9, zlib.DEFLATED, -15, 9); body = c.compress(b''.join(blob)) + c.flush()
    info = {**info, 'meshes': head, 'body': len(body), 'images': [[k, len(b)] for k, b in images.items()]}
    text = json.dumps(info, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(struct.pack('<I', len(text)) + text + body + b''.join(images.values()))
    tris = sum(len(m.tris) for m in meshes)
    print(f"{path.name}: {path.stat().st_size / 1024:.0f} kB, geometry {len(body) / 1024:.0f} kB, " + ', '.join(f'{k} {len(b) / 1024:.0f}' for k, b in images.items()) +
          f"; {tris} triangles: " + ', '.join(f'{m.name} {len(m.tris)}' for m in meshes))

# --- the two men --------------------------------------------------------------
# Face sliders are MakeHuman target names; "*-" stands for both sides.
MEN = {
    'gatis': dict(height=1.86, shut=.012, lid=.70, body=(.42, 1., .6, .1), slope=((.07, .62), (1, .98, .90, .78, .62, .40, .2, .1)), more={
        'head-scale-horiz-incr': .32, 'head-square': .15, 'head-round': .3, 'head-fat-incr': .62, 'chin-width-incr': .4, 'chin-bones-incr': .1, 'chin-height-incr': .25,
        'neck-scale-horiz-incr': .7, 'neck-scale-depth-incr': .55, 'neck-double-incr': .3, 'torso-vshape-decr': .6, 'torso-scale-depth-incr': .3, 'stomach-tone-decr': .8, 'stomach-pregnant-incr': .38,
        'measure-waist-circ-incr': .7, 'measure-hips-circ-incr': .25, 'torso-muscle-pectoral-decr': .4, 'torso-muscle-dorsi-decr': .6, '*-upperarm-shoulder-muscle-decr': .9, '*-upperarm-fat-incr': .3, '*-lowerarm-fat-incr': .2, '*-hand-fingers-diameter-decr': .6,
        '*-cheek-volume-incr': .6, '*-cheek-bones-decr': .3, 'forehead-scale-vert-decr': .2, 'forehead-temple-incr': .3,
        'nose-scale-horiz-incr': .1, 'nose-point-width-incr': .35, 'nose-volume-incr': .05, 'nose-width2-incr': .1, 'nose-hump-incr': .1, 'nose-base-up': .15,
        'eyebrows-trans-down': .5, 'eyebrows-trans-forward': .2, '*-eye-height2-decr': .4, '*-eye-eyefold-down': .5, '*-eye-corner2-down': .25,
        'mouth-lowerlip-volume-incr': .35, 'mouth-upperlip-volume-incr': .15, 'mouth-angles-down': .05, '*-ear-wing-decr': .15, '*-ear-shape-round': .7,
        'asym-nose-1-l': .22, 'asym-nose-4-r': .2, 'asym-mouth-1-l': .28, 'asym-brown-1-l': .30, 'asym-eye-2-r': .16, 'asym-eye-7-l': .5, 'asym-jaw-3-r': .10, 'asym-cheek-2-r': .15, 'asym-ear-2-l': .3, 'asym-top-2-l': .08}),
    'tomass': dict(height=1.72, shut=.065, lid=.84, body=(.36, .30, .42, .3), slope=((.07, .62), (1, .98, .92, .80, .64, .40, .2, .1)), more={
        'head-oval': .35, 'head-fat-incr': .1, 'head-round': .1, 'forehead-scale-vert-incr': .05, 'chin-width-decr': .35, 'chin-bones-decr': .2,
        'chin-prominent-incr': .15, 'neck-scale-horiz-decr': .1, '*-cheek-bones-incr': .3, '*-cheek-volume-incr': .25,
        'nose-point-width-incr': .65, 'nose-volume-incr': .3, 'nose-scale-horiz-incr': .1, 'nose-width1-decr': .1, 'nose-scale-vert-incr': .08, 'nose-point-up': .2, 'nose-scale-depth-decr': .15,
        '*-eye-height2-decr': .15, '*-eye-eyefold-down': .2, '*-eye-bag-incr': .15, 'eyebrows-trans-down': .3,
        'mouth-scale-horiz-incr': .3, 'mouth-upperlip-volume-decr': .7, 'mouth-lowerlip-volume-decr': .5, 'mouth-lowerlip-height-decr': .2, 'mouth-trans-up': .1, 'mouth-trans-backward': .3, 'mouth-angles-up': .3,
        '*-ear-wing-incr': .3, '*-ear-scale-decr': .15, '*-ear-shape-round': .6, '*-hand-fingers-diameter-decr': .4, 'measure-shoulder-dist-decr': .5, 'torso-scale-horiz-decr': .2, 'measure-upperarm-circ-decr': .5, 'torso-muscle-dorsi-decr': .5, '*-upperarm-shoulder-muscle-decr': .7,
        'asym-nose-1-r': .18, 'asym-mouth-2-r': .22, 'asym-mouth-1-r': .2, 'asym-brown-1-r': .28, 'asym-eye-2-l': .14, 'asym-eye-6-r': .4, 'asym-jaw-3-l': .09, 'asym-ear-1-r': .3, 'asym-cheek-1-l': .15}),
}
SLOPE = ((.07, .62), (1, .98, .90, .78, .62, .40, .2, .1))
# The others of the story: made up, nobody's likeness. `like` says whose rules of beard and paint they borrow, folk below has the rest.
MEN.update({
    'vija': dict(like='gatis', seed=31, sex='female', old=.34, height=1.68, body=(.40, .56, .45, .35), slope=SLOPE, beard=0, wig='ponytail01', clothes='female_casualsuit01', shoes='shoes05', skin='middleage_caucasian_female/middleage_lightskinned_female_diffuse.png', iris=[.33, .40, .28],
        more={'head-oval': .35, 'head-round': .25, 'head-triangular': -.25, '*-cheek-volume-incr': .1, '*-cheek-bones-incr': .5, 'chin-width-decr': .8, 'chin-bones-decr': .5, 'chin-height-decr': .2, 'chin-jaw-drop-decr': .3, 'forehead-scale-vert-decr': .1,
              'nose-scale-horiz-decr': .15, 'nose-scale-vert-decr': .25, 'nose-scale-depth-decr': .35, 'nose-point-up': .25, 'nose-point-width-incr': .15, 'nose-hump-decr': .2, 'nose-width1-decr': .2,
              '*-eye-scale-incr': .35, '*-eye-height2-incr': .15, '*-eye-corner2-up': .15, 'eyebrows-trans-up': .15, 'eyebrows-trans-backward': .3,
              'mouth-scale-horiz-incr': .15, 'mouth-upperlip-volume-incr': .4, 'mouth-lowerlip-volume-incr': .4, 'mouth-angles-up': .35, 'mouth-cupidsbow-incr': .2,
              'neck-scale-horiz-decr': .8, 'neck-scale-depth-decr': .6, '*-ear-scale-decr': .35, 'measure-shoulder-dist-decr': .5, '*-upperarm-shoulder-muscle-decr': .6, '*-upperarm-fat-decr': .4, '*-lowerarm-fat-decr': .3, 'torso-scale-horiz-decr': .35, 'measure-bust-circ-decr': .25,
              'asym-brown-1-l': .15, 'asym-mouth-1-r': .15, 'asym-nose-1-l': .10, 'asym-eye-2-r': .1}),
    'velta': dict(like='tomass', seed=37, sex='female', old=.80, height=1.64, body=(.36, .55, .4, .25), slope=SLOPE, beard=0, clothes='female_elegantsuit01', suit='toigo_female_suit', skin='old_caucasian_female/old_lightskinned_female_diffuse.png', iris=[.40, .48, .54], glasses=True,
        more={'head-oval': .45, 'head-age-incr': .2, '*-cheek-bones-incr': .5, '*-cheek-volume-incr': .1, 'chin-width-decr': .4, 'chin-bones-decr': .5, 'chin-prominent-incr': .1, 'forehead-scale-vert-decr': .1,
              'nose-scale-horiz-decr': .15, 'nose-scale-vert-incr': .05, 'nose-scale-depth-decr': .25, 'nose-width1-decr': .2, 'nose-point-width-incr': .2,
              '*-eye-scale-incr': .3, '*-eye-eyefold-down': .3, 'eyebrows-trans-backward': .3, 'eyebrows-trans-up': .1,
              'mouth-upperlip-volume-incr': .15, 'mouth-lowerlip-volume-incr': .25, 'mouth-angles-up': .35, 'neck-scale-horiz-decr': .5, 'neck-scale-depth-decr': .35, '*-ear-scale-decr': .1, 'measure-shoulder-dist-decr': .5, '*-upperarm-shoulder-muscle-decr': .6,
              'asym-brown-1-r': .18, 'asym-mouth-1-l': .15, 'asym-nose-1-r': .12}),
    'arvids': dict(like='gatis', seed=41, old=.85, height=1.78, body=(.45, .66, .5, .1), slope=SLOPE, beard=0, stache=True, clothes='male_casualsuit01', skin='old_caucasian_male/old_lightskinned_male_diffuse.png', iris=[.40, .46, .50],
        more={'head-rectangular': .25, 'head-oval': .2, 'nose-scale-horiz-incr': .3, 'nose-hump-incr': .35, 'nose-point-width-incr': .5, 'nose-volume-incr': .25, '*-ear-scale-incr': .4, '*-ear-lobe-incr': .4, 'chin-height-incr': .1, 'eyebrows-trans-down': .1, 'stomach-pregnant-incr': .25,
              '*-eye-bag-incr': .4, '*-eye-corner2-down': .3, '*-cheek-volume-decr': .2, 'mouth-angles-up': .3, 'asym-brown-1-r': .25, 'asym-nose-1-r': .2, 'asym-mouth-1-l': .15}),
    'eduards': dict(like='tomass', seed=43, old=.45, height=1.80, body=(.48, .86, .5, .2), slope=SLOPE, beard=0, clothes='male_casualsuit05', skin='middleage_caucasian_male/middleage_lightskinned_male_diffuse.png', iris=[.34, .24, .14],
        more={'head-square': .3, 'head-round': .35, 'head-fat-incr': .55, 'chin-width-incr': .45, 'neck-scale-horiz-incr': .5, 'neck-scale-depth-incr': .4, 'neck-double-incr': .3, 'nose-scale-horiz-incr': .35, 'nose-width1-incr': .3, 'nose-point-width-incr': .6, 'nose-volume-incr': .4, '*-cheek-volume-incr': .4, 'mouth-lowerlip-volume-incr': .35, 'mouth-upperlip-volume-incr': .2,
              '*-eye-bag-incr': .4, 'eyebrows-trans-down': .2, 'stomach-pregnant-incr': .3, 'mouth-angles-up': .15, 'asym-nose-1-l': .2, 'asym-brown-1-l': .2, 'asym-mouth-1-r': .2}),
    'eriks': dict(like='gatis', seed=47, height=1.84, body=(.55, .5, .55, .5), slope=SLOPE, beard=0, clothes='male_casualsuit02', shoes='shoes05', skin='young_caucasian_male/young_lightskinned_male_diffuse.png', iris=[.34, .44, .54],
        more={'head-oval': .4, 'head-round': .3, 'chin-bones-incr': .1, 'chin-cleft-incr': .3, 'nose-point-up': .35, 'nose-point-width-incr': .4, 'nose-scale-vert-decr': .15, 'nose-scale-depth-decr': .2, 'mouth-scale-horiz-incr': .45, 'mouth-angles-up': .85, 'mouth-lowerlip-volume-incr': .25, '*-ear-wing-incr': .45, '*-ear-shape-round': .5, 'forehead-scale-vert-incr': .1,
              '*-cheek-volume-incr': .3, '*-eye-scale-incr': .15, 'eyebrows-trans-up': .1, 'asym-nose-1-r': .15, 'asym-mouth-1-l': .25, 'asym-brown-1-r': .2}),
    'klavs': dict(like='tomass', seed=53, old=.05, height=1.83, body=(.66, .44, .55, .6), slope=SLOPE, beard=0, clothes='male_casualsuit06', shoes='shoes05', skin='young_caucasian_male2/young_lightskinned_male_diffuse2.png', iris=[.27, .20, .13],
        more={'head-diamond': .3, 'head-square': .2, '*-cheek-bones-incr': .5, 'chin-width-incr': .1, 'chin-bones-incr': .3, 'chin-prominent-incr': .25, 'nose-scale-vert-incr': .1, 'nose-hump-incr': .2, 'nose-point-width-incr': .3, 'eyebrows-trans-down': .35, 'eyebrows-trans-forward': .2, '*-eye-height2-decr': .1, 'mouth-lowerlip-volume-incr': .35, 'mouth-upperlip-volume-incr': .1, 'mouth-scale-horiz-incr': .15, 'mouth-angles-up': .4,
              'asym-nose-1-l': .15, 'asym-brown-1-l': .25, 'asym-mouth-1-r': .2, 'asym-jaw-3-l': .1}),
})
NEUTRAL = lambda: BASE + macro(.5, .5, .5, 0)
def shape(man):
    v = BASE + macro(*man['body'], man.get('sex', 'male'), man.get('old', 0.))
    for name, k in man['more'].items():
        for n in ([name.replace('*', 'l'), name.replace('*', 'r')] if name[0] == '*' else [name]): v = v + k * slider(n)
    return v

def both(**units): return {u + side: a for u, a in units.items() for side in ('Left', 'Right')}
FACE = {  # shape in the file: {ARKit unit: amount}. face() in actors.js mixes them: a smile is smileLeft with smileRight, one brow is browLeft or browRight
    'jaw': {'jawOpen': .68}, 'seal': {'mouthClose': .68},
    'closed': {**both(mouthPress=.55), 'mouthRollLower': .35, 'mouthRollUpper': .3},
    'round': {'mouthPucker': .75, 'mouthFunnel': .55},
    'wide': both(mouthStretch=.4, mouthDimple=.4, mouthLowerDown=.3, mouthUpperUp=.4),
    'bite': {'mouthRollLower': .8, **both(mouthUpperUp=.4), 'mouthShrugLower': .7},
    'tongue': {'jawOpen': .12, **both(mouthLowerDown=.25, mouthUpperUp=.22)},
    'smileLeft': {'mouthSmileLeft': .92, 'mouthDimpleLeft': .15, 'cheekSquintLeft': .5, 'eyeSquintLeft': .16, 'mouthUpperUpLeft': .12},
    'smileRight': {'mouthSmileRight': .92, 'mouthDimpleRight': .15, 'cheekSquintRight': .5, 'eyeSquintRight': .16, 'mouthUpperUpRight': .12},
    'press': {**both(mouthPress=1.2, mouthFrown=.55), 'mouthRollLower': .55, 'mouthRollUpper': .45, 'mouthShrugLower': .3},
    'sneer': {'noseSneerLeft': 1.6, 'noseSneerRight': 1.25, 'mouthUpperUpLeft': .85, 'mouthUpperUpRight': .45, **both(cheekSquint=.45)},
    'frown': {**both(mouthFrown=1.35, mouthLowerDown=.10), 'mouthShrugLower': .4},
    'browDown': both(browDown=.95),
    'browLeft': {'browOuterUpLeft': 1.35, 'browInnerUp:Left': 1.05}, 'browRight': {'browOuterUpRight': 1.35, 'browInnerUp:Right': 1.05},
    'browInner': {'browInnerUp': 1.75, **both(browOuterUp=-.5, browDown=.22, eyeSquint=.12)},
    'squint': both(eyeSquint=1.05, cheekSquint=.75), 'cheek': both(cheekSquint=1.25, eyeSquint=.35),
    'blink': both(eyeBlink=1), 'eyeWide': both(eyeWide=1.35),
    'puff': {'cheekPuff': 1.1, **both(mouthPress=.35)}, 'lipIn': {'mouthRollLower': 1.15, 'mouthRollUpper': 1.1, **both(mouthPress=.3)},
    'chin': {'mouthShrugLower': 1.25, 'mouthShrugUpper': .7, **both(mouthFrown=.55)},
    'lidUp': both(eyeLookUp=1.5), 'lidDown': both(eyeLookDown=1),
}
def shapes_of(k):
    """Every shape as a shift of the base mesh. ':Left' takes that half of a unit which has no sides of its own."""
    side, seen = smooth(-.12, .12, BASE[:, 0])[:, None], {}
    def one(u):
        name, _, half = u.partition(':'); d = seen.setdefault(name, None)
        if d is None: d = seen[name] = unit_target(name)
        return d * (side if half == 'Left' else 1 - side if half else 1)
    return {n: sum(one(u) * a for u, a in f.items()) * k for n, f in FACE.items()}

def ease(x, xs, ys): return np.interp(x, xs, ys)

# The skin atlas: (box in the 2048 px MakeHuman skin, box in the new picture, quarter turn). The face lies on its side in the source.
ATLAS = 1024
HEAD_X, HEAD_XT = [0, 400, 1000, 1400], [0, 178, 846, 1024]
HEAD_Y, HEAD_YT = [0, 300, 748], [0, 125, 640]
CHARTS = [((735, 1635, 1575, 2035), (0, 648, 630, 948)), ((0, 215, 345, 535), (640, 648, 824, 836)), ((1200, 215, 1550, 535), (834, 648, 1020, 836)),
          ((1540, 1755, 1905, 2025), (640, 850, 820, 984)), ((10, 735, 325, 940), (834, 850, 1000, 958)), ((345, 0, 1200, 430), (0, 954, 630, 1022))]
def chart_of(x, y, head):
    if head and x > 1300 and 355 < y < 1765: return 0
    return next((i + 1 for i, (a, b) in enumerate(CHARTS) if a[0] <= x <= a[2] and a[1] <= y <= a[3]), -1)
def place(x, y, chart):
    """A pixel of the old skin in the new picture."""
    if chart == 0: return np.interp(1760 - y, HEAD_X, HEAD_XT), np.interp(x - 1300, HEAD_Y, HEAD_YT)
    a, b = CHARTS[chart - 1]; return b[0] + (x - a[0]) / (a[2] - a[0]) * (b[2] - b[0]), b[1] + (y - a[1]) / (a[3] - a[1]) * (b[3] - b[1])
def skin_picture(path):
    src = np.asarray(Image.open(SRC / path).convert('RGB')).astype(float) / 255
    yy, xx = np.mgrid[0:ATLAS, 0:ATLAS] + .5; old = np.zeros((ATLAS, ATLAS, 2)) + (300, 300)
    m = yy < 640; old[m] = np.stack([1300 + ease(yy[m], HEAD_YT, HEAD_Y), 1760 - ease(xx[m], HEAD_XT, HEAD_X)], 1)
    for a, b in CHARTS:
        m = (xx >= b[0] - 4) & (xx < b[2] + 4) & (yy >= b[1] - 2) & (yy < b[3] + 4)
        old[m] = np.stack([a[0] + (xx[m] - b[0]) / (b[2] - b[0]) * (a[2] - a[0]), a[1] + (yy[m] - b[1]) / (b[3] - b[1]) * (a[3] - a[1])], 1)
    x, y = np.clip(old[..., 0] - .5, 0, 2046), np.clip(old[..., 1] - .5, 0, 2046); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]
    return mix(mix(src[j, i], src[j, i + 1], fx), mix(src[j + 1, i], src[j + 1, i + 1], fx), fy)

# --- where hair grows, in the neutral head (decimetres: eyes at y 8.2, mouth 7.51, chin 7.1, ears z .36-.62) ---
def band(y, lo, hi, soft): return smooth(lo - soft, lo + soft, y) * (1 - smooth(hi - soft, hi + soft, y))
def scalp_mask(p, soft=.03, drop=0., line=0.):
    x, y, z = np.abs(p[..., 0]), p[..., 1] + drop, p[..., 2]
    front = ease(y + line * smooth(8.45, 8.7, y), [8.02, 8.15, 8.32, 8.44, 8.54, 8.64, 8.74, 8.83, 8.92, 9.0, 9.1], [.73, .75, .755, .79, .93, 1.05, 1.10, 1.16, 1.28, 1.44, 2.2])
    m = 1 - smooth(front - soft, front + soft, z)
    low = ease(z, [-.6, .1, .33, .42, .62, .66], [7.62, 7.68, 7.9, 8.28, 8.32, 8.05])
    return m * smooth(low - soft, low + soft, y)
def beard_mask(p, who):
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    if who == 'gatis':
        top = ease(z, [.5, .72, .85, 1.0, 1.15, 1.3, 1.42], [8.12, 8.06, 7.82, 7.60, 7.5, 7.46, 7.42])
        jaw = (1 - smooth(top - .17, top + .06, y)) * smooth(.62, .7, z)
        low = ease(z, [.6, .9, 1.2, 1.5], [7.3, 7.08, 7.0, 6.95]); jaw = jaw * smooth(low - .06, low + .04, y)
        lip = np.exp(-((x / .345) ** 4 + ((y - 7.5) / .115) ** 4)); jaw = jaw * (1 - np.clip(lip * 2.2, 0, 1))        # the mouth and below it
        soul = np.exp(-(x / .06) ** 2) * band(y, 7.26, 7.4, .02) * (z > 1.3)
        arc = 7.70 - .55 * np.clip(x - .1, 0, 1) ** 1.4
        stache = band(y, 7.60 - .5 * np.clip(x - .18, 0, 1), arc, .024) * (1 - smooth(.31, .39, x)) * (z > 1.2) * (.6 + .4 * smooth(0, .05, x))
        side = band(x, .27, .42, .03) * band(y, 7.25, 7.62, .04) * (z > 1.1)
        return np.clip(np.maximum.reduce([jaw, soul, stache, side * .75]), 0, 1)
    arc = 7.71 - .5 * np.clip(x - .1, 0, 1) ** 1.4
    stache = band(y, 7.59 - .35 * np.clip(x - .18, 0, 1), arc - .025, .022) * (1 - smooth(.26, .34, x)) * (z > 1.2) * (.3 + .7 * smooth(.01, .07, x))
    chin = (1 - smooth(.2, .28, x)) * band(y, 6.98, 7.33 - .1 * smooth(.08, .2, x), .035) * smooth(1.1, 1.25, z)
    soul = np.exp(-(x / .05) ** 2) * band(y, 7.27, 7.4, .02) * (z > 1.3)
    side = band(x, .27, .33, .02) * band(y, 7.22, 7.5, .05) * (z > 1.1)
    return np.clip(np.maximum.reduce([stache * .85, chin, soul * .8]), 0, 1)
def brow_mask(p, who):
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    if who == 'gatis': c, h = ease(x, [.08, .2, .35, .48, .6], [8.325, 8.355, 8.39, 8.39, 8.33]), ease(x, [.09, .14, .3, .48, .62], [.024, .038, .038, .028, .013])
    else: c, h = ease(x, [.08, .2, .35, .48, .6], [8.37, 8.395, 8.42, 8.41, 8.36]), ease(x, [.09, .14, .3, .48, .58], [.016, .030, .030, .021, .011])
    return np.exp(-np.abs((y - c) / h) ** 3) * band(x, .085, .575, .03) * (z > .9)

BOOT_UV = (.70, .60)   # a plain patch of leather in the shoe picture
MEN['domis'] = dict(like='gatis', seed=59, old=.16, height=1.84, body=(.54, .50, .55, .55), slope=SLOPE, beard=1, clothes='male_casualsuit02', shoes='shoes05', skin='young_caucasian_male/young_lightskinned_male_diffuse.png', iris=[.30, .33, .30],
    more={'head-oval': .45, 'head-rectangular': .2, 'head-scale-horiz-decr': .1, '*-cheek-bones-incr': .55, '*-cheek-volume-decr': .15, 'chin-bones-incr': .15, 'chin-width-decr': .1, 'chin-height-incr': .1, 'forehead-scale-vert-incr': .1,
          'nose-scale-vert-incr': .15, 'nose-scale-depth-incr': .1, 'nose-hump-incr': .15, 'nose-point-width-incr': .1, 'nose-width1-decr': .1, 'eyebrows-trans-down': .25, 'eyebrows-trans-forward': .1, '*-eye-height2-decr': .1, 'mouth-lowerlip-volume-incr': .15, 'mouth-angles-up': .2,
          'neck-scale-horiz-incr': .1, 'asym-nose-1-r': .12, 'asym-brown-1-l': .2, 'asym-mouth-1-l': .15})
HAIR = {'gatis': dict(top=(.44, .365, .285), side=(.38, .30, .23), beard=(.48, .345, .235), stache=(.53, .38, .25), brow=(.33, .262, .205)),
        'tomass': dict(top=(.47, .39, .30), side=(.39, .315, .235), beard=(.47, .375, .275), stache=(.53, .425, .315), brow=(.37, .295, .225))}

tones = lambda r, g, b: {n: tuple(k * c for c in (r, g, b)) for n, k in dict(top=1, side=.88, beard=.9, stache=1, brow=.75).items()}
HAIR.update(vija=tones(.33, .195, .125), velta=tones(.70, .69, .665), arvids={**tones(.66, .645, .62), 'side': (.74, .715, .68), 'brow': (.46, .44, .415)}, eduards=tones(.20, .15, .115), eriks={**tones(.79, .66, .485), 'side': (.80, .67, .49), 'brow': (.50, .39, .25), 'beard': (.60, .47, .32)}, klavs=tones(.125, .097, .08))

HAIR['domis'] = {**tones(.205, .150, .112), 'beard': (.185, .125, .088), 'stache': (.195, .130, .090)}
def strand_atlas(lashes='eyelashes01'):
    """512 x 512 of hair clumps drawn root (bottom) to tip (top): eight broad ones above, beard, wisps and brow hair below; lashes on the right half."""
    S = 4; rng = np.random.default_rng(5); a = Image.new('LA', (512 * S, 512 * S), (128, 0)); 
    def cell(cx, cy, n, spreadx, thick, curl, short, taper, foot=0.):
        x0, y0, w, h = cx * 64 * S, cy * 256 * S, 64 * S, 256 * S; ims = Image.new('LA', (w, h), (128, 0))
        for k in range(n):
            layer = Image.new('L', (w, h), 0); d = ImageDraw.Draw(layer)
            root = w / 2 + rng.normal(0, spreadx) * w; tip = w / 2 + (root - w / 2) * taper + rng.normal(0, .06) * w
            L = h * (1 - short * rng.random()) * .985; ph, fr, am = rng.random() * 6.28, rng.uniform(1.2, 2.6), curl * w * rng.uniform(.4, 1)
            t = np.linspace(0, 1, 40); X = root + (tip - root) * t ** 1.3 + am * t * np.sin(ph + fr * 6.28 * t); rise = h * foot * rng.random(); Y = h - 1 - rise - t * (L - rise)
            W = thick * S * rng.uniform(.7, 1.2) * np.clip((1 - t) * 2.2, .12, 1)
            for i in range(39): d.line([(X[i], Y[i]), (X[i + 1], Y[i + 1])], fill=255, width=max(1, int(round(W[i]))))
            v = int(rng.uniform(125, 255)); ims = Image.composite(Image.merge('LA', (Image.new('L', (w, h), v), Image.new('L', (w, h), 255))), ims, layer)
        a.paste(ims, (x0, y0))
    for i in range(8): cell(i, 0, 40 if i < 5 else 17, .2, 1.25, .03, .35, 1.15 if i < 5 else .7)
    for i in range(4): cell(i, 1, 17, .2, 1.15, .13, .5, 1.25, .45)
    for i in (4, 5): cell(i, 1, 5, .15, 1.3, .1, .4, .9)
    for i in (6, 7): cell(i, 1, 9, .22, 1.35, .04, .5, .6, .3)
    A = np.asarray(a.resize((512, 512), Image.LANCZOS)).astype(float) / 255; hit = A[..., 1] > .02
    L = spread(np.where(hit[..., None], A[..., :1], 0), hit, 24); L[~hit & (L[..., 0] == 0)] = .6
    lash = picture(f'sys/eyelashes/{lashes}/{lashes}.png', (512, 512), mode='RGBA')
    return np.concatenate([np.concatenate([L] * 3 + [A[..., 1:]], 2), np.concatenate([np.full((512, 512, 3), .35), np.clip(lash[..., 3:], 0, 1)], 2)], 1)

class Cards:
    """Ribbons of hair. Each knows its root on the skin, so it follows the face."""
    def __init__(self, maps): self.m, self.rows = maps, []
    def grow(self, roots, direction, length, width, cells, color, lift, full=1., soft=False, segments=2, gravity=0., hug=None, twist=.5, seed=1, dark=.8, bend=0., cap=.05):
        rng = np.random.default_rng(seed); M = self.m; r, c = roots; n = len(r)
        p, nrm = M['P'][r, c], M['N'][r, c]; pts = [p - nrm * .0006]; d = unit(direction); L = np.broadcast_to(length, n)[:, None] / segments; turn = np.broadcast_to(bend, (n, 3))
        for k in range(segments):
            t = k / segments; s = unit(d + nrm * (np.broadcast_to(lift, n)[:, None] * (1 - t)) + np.array([0, -gravity, 0]) * (t + .3) + turn * t); q = pts[-1] + s * L
            if hug is not None:
                near = M['near'](q); gap = ((q - M['P'][near]) * M['N'][near]).sum(1); need = np.broadcast_to(hug, n) * min(1, (k + 1) / segments * 1.8); fix = np.clip(need - gap, 0, .012) - np.clip(gap - np.broadcast_to(cap, n), 0, .05); q = q + M['N'][near] * fix[:, None]
            pts.append(q)
        pts = np.stack(pts, 1); along = unit(np.gradient(pts, axis=1)); side = unit(np.cross(along, nrm[:, None])); ang = rng.normal(0, twist, n)[:, None, None]
        side = side * np.cos(ang) + np.cross(along, side) * np.sin(ang); w = np.broadcast_to(width, n)[:, None, None] * np.linspace(1, .8, segments + 1)[None, :, None] / 2
        cell = rng.choice(cells, n); u0 = (cell % 8) / 16; v0 = np.where(cell < 8, .5, 0); flip = rng.random(n) < .5
        shade = rng.uniform(.96, 1.13, (n, 1)); col = np.broadcast_to(color, (n, 3)) * shade * (1 + rng.normal(0, .014, (n, 3)))
        self.rows.append(dict(pts=pts, side=side * w, nrm=nrm, u0=u0, v0=v0, flip=flip, col=col, r=r, c=c, dark=dark, full=np.broadcast_to(full, n), soft=np.where(np.broadcast_to(full, n) < .8, 2, np.broadcast_to(soft, n))))
    def mesh(self):
        P, N, U, C, T, S, K, F, base = [], [], [], [], [], [], {}, [], 0
        for q in self.rows:
            n, k = q['pts'].shape[:2]; a, b = q['pts'] - q['side'], q['pts'] + q['side']; p = np.stack([a, b], 2).reshape(-1, 3); P.append(p)
            t = np.linspace(0, 1, k); out = unit(q['nrm'][:, None, None] + np.stack([-q['side'], q['side']], 2) / np.linalg.norm(q['side'], axis=-1)[:, :, None, None] * .45); N.append(out.reshape(-1, 3))
            l = np.where(q['flip'], q['u0'] + 1 / 16 - .001, q['u0'] + .001); h = np.where(q['flip'], q['u0'] + .001, q['u0'] + 1 / 16 - .001)
            u = np.stack([np.repeat(l[:, None], k, 1), np.repeat(h[:, None], k, 1)], 2); v = np.repeat((q['v0'][:, None] + .003 + t * .494)[..., None], 2, 2); U.append(np.stack([u, v], -1).reshape(-1, 2))
            ink = (q['col'][:, None, None] * (q['dark'] + (1 - q['dark']) * np.clip(t * 1.6, 0, 1))[None, :, None, None]).repeat(2, 2)
            full = q['full'][:, None]; ends = np.clip(full + (1 - full) * full * 1.2 * t[None], 0, 1); C.append(np.concatenate([ink, ends[..., None, None].repeat(2, 2)], -1).reshape(-1, 4)); F.append(np.repeat(q['soft'], 2 * (k - 1)))
            i = np.arange(n)[:, None, None] * 2 * k + np.arange(k - 1)[None, :, None] * 2 + base; T.append(np.concatenate([i + [0, 1, 2], i + [1, 3, 2]], 2).reshape(-1, 3)); base += len(p)
            S.append(np.repeat(self.m['W'][q['r'], q['c']] if q['r'] is not None else q['skin'], 2 * k, 0))
            for name, d in self.m['D'].items(): K.setdefault(name, []).append(np.repeat(d[q['r'], q['c']], 2 * k, 0) if q['r'] is not None else np.zeros((n * 2 * k, 3)))
        m = Mesh('hair', 'hair'); m.points = np.concatenate(P); m.normal = np.concatenate(N); m.uv = np.concatenate(U); m.color = np.concatenate(C); m.tris = np.concatenate(T)
        F = np.concatenate(F); m.tris = m.tris[np.argsort(F, kind='stable')]; m.soft = [int((F < 1).sum()), int((F < 2).sum())]   # solid, both, only blended: short and thin hair has no solid part
        s = np.concatenate(S); m.skin = s / s.sum(1, keepdims=True); m.pair = np.arange(len(m.points)); m.morphs = {k: np.concatenate(d) for k, d in K.items()}; return m

def bare(name, material, pts, tris, bone, uv=None):
    """A rigid part on one bone, flat pieces listed as triangles."""
    m = Mesh(name, material); m.points, m.tris = np.array(pts, float), np.array(tris); m.pair = np.arange(len(m.points)); m.uv = np.zeros((len(m.points), 2)) + .5 if uv is None else uv
    m.skin = np.zeros((len(m.points), len(BONES))); m.skin[:, BONES.index(bone)] = 1; return m

def loft(rings, closed=True, caps=False):
    """Skins a list of equal rings of points."""
    k = len(rings[0]); p = np.concatenate(rings); t = []
    for a in range(len(rings) - (0 if caps == 'loop' else 1)):
        b = (a + 1) % len(rings)
        for i in range(k if closed else k - 1): j = (i + 1) % k; t += [(a * k + i, a * k + j, b * k + i), (a * k + j, b * k + j, b * k + i)]
    if caps is True:
        for a, s in ((0, -1), (len(rings) - 1, 1)):
            for i in range(1, k - 1): t.append((a * k, a * k + i, a * k + i + 1)[::-s])
    return p, t

def glasses(eyes, v, fine=1.):
    """Black frames: a heavy brow line, thinner below. Local axes: x across, y up, z ahead of the eyes."""
    mid = eyes.mean(0); half = abs(eyes[0][0] - eyes[1][0]) / 2; pts, tris, lens, lt = [], [], [], []
    def add(p, t, P, T): T += [tuple(np.array(x) + sum(len(q) for q in P)) for x in t]; P.append(p)
    a = np.linspace(0, 2 * np.pi, 44, endpoint=False); W, H = .0250, .0146
    ca, sa = np.cos(a), np.sin(a); X = np.sign(ca) * np.abs(ca) ** .5 * W * (1 - .07 * (sa < 0) * np.abs(sa)); Y = np.sign(sa) * np.abs(sa) ** .5 * H
    top = np.clip(sa, 0, 1); grow = np.stack([ca * mix(.0018, .0030, top), sa * mix(.0014, .0036, top)], 1) * fine; z0 = .0285
    face = lambda x, y, z: np.stack([x, y + .0005, z0 + z - 3.2 * x ** 2 + y * .13], 1)
    for s in (-1, 1):
        cx = s * (half + .002)
        o, i = np.stack([X + cx + grow[:, 0], Y + grow[:, 1]], 1), np.stack([X + cx, Y], 1)
        ring = [face(i[:, 0], i[:, 1], .0016), face(mix(i, o, .25)[:, 0], mix(i, o, .25)[:, 1], .0022), face(mix(i, o, .75)[:, 0], mix(i, o, .75)[:, 1], .0022), face(o[:, 0], o[:, 1], .0014), face(o[:, 0], o[:, 1], -.0016), face(i[:, 0], i[:, 1], -.0016)]
        add(*loft(ring, caps='loop'), pts, tris)
        c = face(np.append(i[:, 0], cx), np.append(i[:, 1], 0), .0004); lens_t = [(44, k, (k + 1) % 44) for k in range(44)]; add(c, lens_t, lens, lt)
        # the arm: hinge, straight back over the ear, then down behind it
        hx, side = cx + s * (W + .002), v[np.abs(v[:, 1] - mid[1]) < .012]; ear = np.abs(side[(side[:, 2] < mid[2] - .035) & (side[:, 2] > mid[2] - .06), 0]).max() + .012
        path = np.array([[hx, .0095, z0 - 3.2 * hx ** 2], [hx + s * .0035, .0105, z0 - .012], [s * mix(abs(hx), ear, .45), .0115, -.02], [s * (ear - .012), .012, -.062], [s * (ear - .012), .003, -.082], [s * (ear - .013), -.016, -.094]])
        rings = [q + np.array([[0, .0028 * f, 0], [s * .0012, .0028 * f, 0], [s * .0012, -.0028 * f, 0], [0, -.0028 * f, 0]]) for q, f in zip(path, (1, 1, .9, .75, .7, .6))]
        add(*loft(rings, caps=True), pts, tris)
    bx = np.linspace(-(half - W + .003), half - W + .003, 7); by = .0068 + .003 * (1 - (bx / bx[-1]) ** 2)
    add(*loft([face(bx, by + dy, dz) for dy, dz in ((.002, .002), (.002, -.0016), (-.0018, -.0016), (-.0018, .002))], closed=False, caps='loop'), pts, tris)
    f = bare('glasses', 'frame', np.concatenate(pts) + mid, tris, 'Head'); g = bare('lens', 'lens', np.concatenate(lens) + mid, lt, 'Head'); return f, g

def ring(heads, tails, v, w):
    """A heavy signet ring on the right ring finger."""
    b = BONES.index('RightHandRing1'); a, c = heads[b], tails[b]; y = unit(c - a); at = mix(a, c, .52)
    m = v[w[:, b] > .5]; rel = m - at; near = np.abs(rel @ y) < .005; flat = rel[near] - (rel[near] @ y)[:, None] * y; at = at + flat.mean(0); flat = flat - flat.mean(0); R = np.linalg.norm(flat, axis=1).mean() * 1.05
    mid = BONES.index('RightHandMiddle1'); hand = BONES.index('RightHand'); across = unit(heads[mid] - heads[BONES.index('RightHandPinky1')]); back = unit(np.cross(y, across)); curl = heads[BONES.index('RightHandRing3')] - heads[b]
    if back @ (curl - (curl @ y) * y) > 0: back = -back
    x = unit(np.cross(back, y)); rings = []
    for t in np.linspace(0, 2 * np.pi, 28, endpoint=False):
        n = np.cos(t) * back + np.sin(t) * x; k = max(0, np.cos(t)) ** 3; h, d = mix(.0026, .0066, k), mix(.0021, .0040, k); f = .0045 * max(0, np.cos(t)) ** 8
        rings.append([at + n * (R + e * d) + y * o * h + back * (f * .15 if e else 0) for e, o in ((0, -1), (.7, -1), (1, -.72), (1, .72), (.7, 1), (0, 1))])
    return bare('ring', 'gold', *loft([np.array(r) for r in rings], caps='loop'), 'RightHandRing1')

def jaws(old, moves, lips, rng):
    """Two rows of teeth on their arches, in gums, instead of the pegs of the model. `old`: that model fitted to the head, `lips`: where the lips meet."""
    size = np.ptp(old[:, 0]) / .0617; front, cx = old[:, 2].max(), old[:, 0].mean(); low = np.abs(moves['jaw']).max(1) > .001; P, U, C, T, D, count = [], [], [], [], [], 0
    fit = {n: np.linalg.lstsq(np.c_[old[low], np.ones(low.sum())], m[low], rcond=None)[0] for n, m in moves.items()}
    for lower in (0, 1):
        up = -1 if lower else 1; a, b = ((.0272, .042), (.0302, .046))[1 - lower]; zf = front - .0006 - .0026 * lower; edge = lips[1] - (.0012 if lower else .0022)
        wide = ([5.4, 6.0, 6.9, 7.1, 7.2, 10.8, 10.2], [8.6, 6.8, 7.8, 7.0, 6.8, 10.0, 9.4])[1 - lower]; tall = ([8.6, 8.9, 9.9, 8.4, 7.8, 7.0, 6.6], [10.2, 8.9, 10.0, 8.4, 7.8, 7.2, 6.8])[1 - lower]
        th = np.linspace(0, np.pi / 2, 400); run = np.r_[0, np.cumsum(np.hypot(np.diff(np.sin(th) * a), np.diff(np.cos(th) * b)))]
        def arch(l):     # a place on the arch, its tangent and the way out
            g = np.sign(l); t = np.interp(np.abs(l), run, th); p = np.stack([g * np.sin(t) * a, 0 * t, np.cos(t) * b - b], -1); d = unit(np.stack([np.cos(t) * a, 0 * t, -g * np.sin(t) * b], -1)); return p, d, np.stack([-d[..., 2], 0 * t, d[..., 0]], -1)
        def put(p, uv, col, tris):
            nonlocal count
            p = np.asarray(p) * size + [cx, edge, zf]; P.append(p); U.append(uv); D.append(np.full(len(p), lower)); shade = mix(.34, 1., smooth(-.036 * size, -.002 * size, p[:, 2] - front))
            C.append(np.asarray(col) * shade[:, None] ** [1, 1.3, 1.6]); T.append(np.array(tris) + count); count += len(p)
        ring = np.linspace(0, 2 * np.pi, 8, endpoint=False); spots = []
        for g in (-1, 1):
            at = 0
            for k in range(7):
                w, h = wide[k] / 1000, tall[k] / 1000; l = g * (at + w / 2); at += w; p, d, out = arch(np.array(l)); spots.append((l, w)); flat = k > 2
                turn, off = rng.normal(0, .045), rng.normal(0, .00018); d, out = d * np.cos(turn) + out * np.sin(turn), out * np.cos(turn) - d * np.sin(turn); pts, uv, col = [], [], []
                for m, (e, wk, tk) in enumerate(((-.10, .76, 1), (.34, .95, 1.04), (.72, 1., .74), (.93, .95 if k != 2 else .74, .42), (1., .84 if k != 2 else .42, .2))):
                    thick = (.0040 if flat else .0031) * (1 if not flat else mix(1, 2.2, (tk < .9)) if tk > .3 else 1.4) * (tk if not flat else 1); c, z = np.cos(ring), np.sin(ring)
                    x = np.sign(c) * np.abs(c) ** .62 * w * .492 * wk; y = np.sign(z) * np.abs(z) ** .75 * thick * .5; corner = (np.abs(c) ** 3) * (.0005 if k < 2 else .0) * (e > .9)
                    lean = (-.0014 * (1 - e) if not flat else 0) - (.0008 * e * e)                                                  # the neck stands a little back, the face is bowed
                    pts.append(p + np.outer(x, d) + np.outer(y + lean - thick * (.38 if flat else .5), out) + np.outer(up * (h * (1 - e) + corner + off), [0, 1, 0])); uv.append(np.stack([.03 + .25 * (.5 + .4 * c), np.full(8, max(.01, e * .98))], 1))
                    col.append(np.outer((1 - .42 * np.abs(c) ** 5) * (1 if m else .8), [1, .97, .93]) * (.92 if k > 3 else 1))
                pts = np.concatenate(pts); pts = np.r_[pts, [pts[-8:].mean(0)]]; q = [t for m in range(4) for i in range(8) for t in ((m * 8 + i, m * 8 + (i + 1) % 8, m * 8 + 8 + i), (m * 8 + (i + 1) % 8, m * 8 + 8 + (i + 1) % 8, m * 8 + 8 + i))] + [(32 + i, 32 + (i + 1) % 8, 40) for i in range(8)]
                put(pts, np.r_[np.concatenate(uv), [[.15, .99]]], np.r_[np.concatenate(col), [[.9, .88, .85]]], [t if up < 0 else t[::-1] for t in q])
        # gums: a scalloped edge over the necks, points between the teeth
        end = max(l + w / 2 for l, w in spots); L = np.unique(np.concatenate([[l - w / 2, l - w * .25, l + w * .25] for l, w in spots] + [[end]])); near = np.array([min(abs(x - l) / w * 2 for l, w in spots) for x in L]); h = np.interp(np.abs(L), np.cumsum(wide) / 1000 - np.array(wide) / 2000, np.array(tall) / 1000)
        p, d, out = arch(L); point = np.clip(near, 0, 1) ** 2; prof = [(.98 - .30 * point, -.0009 + .0004 * point), (1.06 - .2 * point, .0009), (1.4 + 0 * point, -.0002 if lower else .0013), ((1.7 if lower else 2.3) + 0 * point, -.0040 if lower else -.0003)] + [(.95 - .2 * point, -.0062), (1.4 + 0 * point, -.0090), (1.9 + 0 * point, -.0150)]; n = len(L)
        rows = [p + (out * (o if np.ndim(o) else np.full(n, o))[:, None]) + np.outer(up * h * f, [0, 1, 0]) for f, o in prof]
        if not lower: rows.append(np.stack([rows[-1][:, 0] * .05, np.full(n, .019), rows[-1][:, 2] * .8 - .006], 1))
        pts = np.concatenate(rows); q = []
        for a_, b_ in ((0, 1), (1, 2), (2, 3), (4, 0), (5, 4), (6, 5)) + (() if lower else ((7, 6),)): q += [t for i in range(n - 1) for t in ((a_ * n + i, a_ * n + i + 1, b_ * n + i), (a_ * n + i + 1, b_ * n + i + 1, b_ * n + i))]
        col = np.concatenate([np.full((n, 3), c) * [1, .95, .95] for c in (.95, 1., .85, .5, .6, .5, .4, .3)[:len(rows)]]); put(pts, np.stack([.40 + .06 * np.sin(pts[:, 0] * 260), .5 + pts[:, 1] * 14 + pts[:, 2] * 3], 1), col, [t if up > 0 else t[::-1] for t in q])
    m = Mesh('mouth', 'mouth'); m.points, m.uv, m.color, m.tris = np.concatenate(P), np.concatenate(U), np.concatenate(C), np.concatenate(T); m.pair = np.arange(len(m.points)); low = np.concatenate(D)[:, None]
    m.skin = np.zeros((len(m.points), len(BONES))); m.skin[:, BONES.index('Head')] = 1; m.morphs = {n: (np.c_[m.points, np.ones(len(m.points))] @ f) * low for n, f in fit.items()}; return m

def refine(faces, uv, chosen, rows):
    """One step of Catmull-Clark where `chosen` says so. The neighbours take the new corners along, so nothing gapes. `rows`: arrays by point, all smoothed alike."""
    n = len(rows[0]); edges, around, at_edge = {}, {}, {}
    for i, f in enumerate(faces):
        for j in range(4): edges.setdefault(tuple(sorted((f[j][0], f[j - 1][0]))), []).append(i); around.setdefault(f[j][0], []).append(i)
    inside = {i for i, c in enumerate(chosen) if c}; new = []                                      # each new point: [(old point, share)]
    centre = {i: (new.append([(p, .25) for p, _ in faces[i]]), n + len(new) - 1)[1] for i in inside}
    for e, own_ in edges.items():
        if not inside & set(own_): continue
        smooth_edge = len(own_) == 2 and inside >= set(own_)
        new.append([(p, .25) for p in e] + [(p, .0625) for i in own_ for p, _ in faces[i]] if smooth_edge else [(p, .5) for p in e]); at_edge[e] = n + len(new) - 1
    of = {}
    for e in edges:
        for p in e: of.setdefault(p, []).append(e)
    moved = {}
    for p in {p for i in inside for p, _ in faces[i]}:
        if not inside >= set(around[p]) or any(len(edges[e]) != 2 for e in of[p]): continue
        k = len(of[p]); mix_ = [(p, (k - 3) / k)] + [(q, 1 / k / k) for e in of[p] for q in e] + [(q, .25 / k / len(around[p])) for i in around[p] for q, _ in faces[i]]; moved[p] = mix_
    def apply(a):
        out = np.concatenate([a, np.zeros((len(new), *a.shape[1:]), a.dtype)])
        for i, m in enumerate(new): out[n + i] = sum(a[p] * w for p, w in m)
        for p, m in moved.items(): out[p] = sum(a[q] * w for q, w in m)
        return out
    uv = [tuple(x) for x in uv]; out = []; add = lambda x: (uv.append(tuple(x)), len(uv) - 1)[1]
    for i, f in enumerate(faces):
        U = [np.array(uv[t]) for _, t in f]; mids = [at_edge.get(tuple(sorted((f[j][0], f[(j + 1) % 4][0])))) for j in range(4)]
        if i in inside:
            c = (centre[i], add(sum(U) / 4)); m = [(mids[j], add((U[j] + U[(j + 1) % 4]) / 2)) for j in range(4)]
            for j in range(4): out.append([f[j], m[j], c, m[j - 1]])
        elif any(x is not None for x in mids):
            ring = [q for j in range(4) for q in ([f[j]] + ([(mids[j], add((U[j] + U[(j + 1) % 4]) / 2))] if mids[j] is not None else []))]; first = next(j for j, q in enumerate(ring) if q[0] >= n); out.append(ring[first:] + ring[:first])
        else: out.append(f)
    return out, np.array(uv), [apply(a) for a in rows]

def eyelids(v, morphs, centres, radii):
    """Keeps every lid shape off the eyeball, and lets a blink close. What several shapes do together is put right on the graphics card (actors.js)."""
    for c, r in zip(centres, radii):
        near = np.nonzero((np.linalg.norm(v - c, axis=1) < r * 1.32) & (v[:, 2] > c[2] + r * .1))[0]; near = near[(near < 13380) | (near >= len(BASE))]
        def push(p):
            d = p - c; l = np.linalg.norm(d, axis=1, keepdims=True); return c + d / l * np.maximum(l, r * 1.035)
        rest = push(v[near]); 
        for m in morphs.values(): m[near] += v[near] - rest
        v[near] = rest
        for m in morphs.values():
            if np.abs(m[near]).max() > 1e-5: m[near] = push(v[near] + m[near]) - v[near]

def hang(p, w, heads, frames, parents, turn, profile, up=False):
    """Lowers the arms, trims whatever stands outside the wanted outline and carries the difference back to the rest pose."""
    out = {}; w = helped(p, w, heads, frames)
    for s, g in (('Left', 1), ('Right', -1)):
        G, O = {}, {}
        for i, b in enumerate(BONES):
            q = parents[i]; A = G[q] if q >= 0 else np.eye(3); o = O[q] + G[q] @ (heads[i] - heads[q]) if q >= 0 else heads[i]
            a = {s + 'Shoulder': turn[0], s + 'Arm': turn[1]}.get(b, 0) * -g; c, d = np.cos(a), np.sin(a); f = frames[i]
            G[i] = A @ f @ np.array([[c, -d, 0], [d, c, 0], [0, 0, 1]]) @ f.T; O[i] = o
        for i, b in enumerate(HELP, len(BONES)):
            j = BONES.index(b[:-4]); O[i], G[i] = O[j], G[j]
            if b == s + 'ArmHalf': a = turn[1] * -g / 2; c, d = np.cos(a), np.sin(a); f = frames[j]; G[i] = G[parents[j]] @ f @ np.array([[c, -d, 0], [d, c, 0], [0, 0, 1]]) @ f.T
        at = [heads[i] if i < len(BONES) else heads[BONES.index(b[:-4])] for i, b in enumerate(ALL)]
        B = sum(w[:, i, None, None] * G[i] for i in range(len(ALL))); q = sum(w[:, i, None] * ((p - at[i]) @ G[i].T + O[i]) for i in range(len(ALL)))
        J = O[BONES.index(s + 'Arm')]; lat, h = (q[:, 0] - J[0]) * g, q[:, 1] - J[1]; own = w[:, [i for i, b in enumerate(ALL) if b in (s + 'Arm', s + 'ArmRoot', s + 'ArmHalf', s + 'Shoulder', 'Spine2', 'Spine1', 'Neck')]].sum(1) > .5
        side = own & (lat > 0) & (np.abs(q[:, 2] - J[2]) < .16); H = np.arange(-.20, .121, .01); edge = np.array([lat[side & (np.abs(h - y) < .014)].max(initial=.002) for y in H]); edge = np.convolve(np.pad(edge, 1, 'edge'), [.25, .5, .25], 'valid')
        R = np.interp(-.17, H, edge); want = R * np.interp(H, [-.17, -.10, -.05, -.01, .02, .05, .08, .12], profile); k = np.minimum(1, want / np.maximum(edge, .002)); k = np.convolve(np.pad(k, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')
        f = np.where(own, np.interp(h, H, k), 1); reach = smooth(0, .02, lat); d = np.zeros_like(q); d[:, 0] = -g * lat * (1 - f) * reach * (h > -.2)
        if up:   # the other way round: arms out to the side, the dent on top of the shoulder is filled
            d = np.zeros_like(q); H = np.arange(-.12, .181, .01); front = np.abs(q[:, 2] - J[2]) < .09; edge = np.array([h[own & front & (np.abs(lat - x) < .012)].max(initial=-.05) for x in H]); edge = np.convolve(np.pad(edge, 1, 'edge'), [.25, .5, .25], 'valid')
            i, j = 3, len(H) - 3; want = np.interp(H, [H[i], H[j]], [edge[i], edge[j]]); gain = np.clip(want - edge, 0, .035) * ((H >= H[i]) & (H <= H[j])); gain = np.convolve(np.pad(gain, 3, 'edge'), np.array([1, 2, 3, 4, 3, 2, 1]) / 16, 'valid'); d[:, 1] = np.where(own, np.interp(lat, H, gain, 0, 0) * smooth(-.03, .04, h), 0)
        out[('raise' if up else 'hang') + s] = np.linalg.solve(B, d[..., None])[..., 0]
    return out

def boots(m, v, w, heads):
    """Work boots: a wider welt and toe on the shoes, and a leather shaft up the shin."""
    for s in ('Left', 'Right'):
        foot, leg, toe = (BONES.index(s + b) for b in ('Foot', 'Leg', 'ToeBase')); c = heads[foot]; mine = np.sign(m.points[:, 0]) == np.sign(c[0]); q = m.points[mine]
        mid = np.array([q[:, 0].mean(), 0, q[:, 2].mean()]); low = 1 - smooth(.022, .032, q[:, 1]); front = smooth(c[2] + .06, c[2] + .13, q[:, 2]); q = q + (q - mid) * [.05, 0, .015] + unit((q - mid) * [1, 0, 1]) * (.0035 * low)[:, None]; q[:, 1] += .007 * front * (1 - low); m.points[mine] = q
        rings, skins = [], []; near = v[:13380][(w[:13380, foot] + w[:13380, leg]) > .5]; a = np.linspace(0, 2 * np.pi, 16, endpoint=False)
        for h in (-.035, -.005, .03, .07, .11, .125, .125):
            y = c[1] + h; b = near[np.argsort(np.abs(near[:, 1] - max(y, c[1] + .02)))[:22]]; lo, hi = b.min(0), b.max(0); mc, r = (lo + hi) / 2, (hi - lo) / 2 + (.004 if len(rings) < 6 else .001); r = np.minimum(r, [.06, 1, .075])
            r[[0, 2]] += .002 * (len(rings) in (4, 5)); rings.append(np.stack([mc[0] + np.cos(a) * r[0], 0 * a + y, mc[2] + np.sin(a) * r[2]], 1)); k = smooth(-.02, .05, h); one = np.zeros((16, len(BONES))); one[:, foot], one[:, leg] = 1 - k, k; skins.append(one)
        p, t = loft(rings); t = np.array(t); n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); o = p[t].mean(1) - p.mean(0)
        if (n * o).sum() < 0: t = t[:, ::-1]
        uv = np.stack([np.tile(np.abs(np.linspace(-1, 1, 16)), len(rings)) * .02 + BOOT_UV[0], np.repeat(np.linspace(0, .06, len(rings)), 16) + BOOT_UV[1]], 1)
        x = Mesh('x', 'leather'); x.points, x.skin, x.pair, x.uv, x.tris = p, np.concatenate(skins), np.arange(len(p)), uv, t; m.join(x)

def navy(path, tint, gain, box=None): return np.clip(picture(path, (1024, 1024)) ** 1.0 * gain * np.array(tint), 0, 1)

# --- the six others: what is theirs alone ---------------------------------------
# skin: the tone of the cheek. line: hair starts this much lower, temple: and this much higher at the temples. fade: how far the sides are shaved. brow: its way, half its height, its weight.
# lips: colour, weight. rest: folds of the resting face (forehead, between the brows, eyes, chin, corners of the mouth, beside the nose). soft: how smooth the skin is.
FOLK = {
    'vija': dict(skin=(.905, .745, .655), line=.16, temple=0., fade=0., marks=16, soft=.75, lips=((.72, .40, .37), .85), lash='eyelashes02', rest=(.06, .04, .14, .05, .04, .13),
                 brow=([.09, .2, .32, .44, .57], [8.372, 8.398, 8.425, 8.432, 8.392], [.013, .018, .0165, .012, .005], .75)),
    'velta': dict(skin=(.880, .735, .660), line=.22, temple=0., fade=0., marks=26, soft=.55, lips=((.70, .42, .40), .75), lash='eyelashes03', frame='#4a1f1c', rest=(.34, .16, .46, .22, .22, .34),
                  brow=([.09, .2, .32, .44, .57], [8.365, 8.388, 8.412, 8.415, 8.375], [.011, .016, .015, .011, .005], .6)),
    'arvids': dict(skin=(.860, .700, .618), line=.02, temple=.14, fade=0., marks=44, soft=0., lips=((.70, .47, .43), .6), rest=(.50, .20, .60, .30, .28, .46), stubble=.10,
                   brow=([.08, .2, .35, .48, .6], [8.33, 8.36, 8.395, 8.39, 8.33], [.022, .034, .034, .027, .013], 1.)),
    'eduards': dict(skin=(.835, .665, .570), line=.05, temple=.10, fade=.25, marks=30, soft=0., lips=((.70, .45, .41), .7), rest=(.32, .28, .34, .18, .16, .34), stubble=.62,
                    brow=([.08, .2, .35, .48, .6], [8.35, 8.375, 8.405, 8.40, 8.345], [.020, .034, .034, .026, .012], 1.)),
    'eriks': dict(skin=(.900, .728, .632), line=.17, temple=.03, fade=.45, marks=70, soft=.3, lips=((.76, .46, .42), .7), rest=(.10, .06, .22, .06, .04, .16), stubble=.12,
                  brow=([.08, .2, .35, .48, .6], [8.365, 8.39, 8.42, 8.415, 8.365], [.014, .026, .027, .020, .010], .8)),
    'klavs': dict(skin=(.810, .650, .552), line=.12, temple=.02, fade=1., marks=18, soft=.2, lips=((.70, .44, .40), .7), rest=(.12, .16, .18, .08, .06, .16), stubble=1.,
                  brow=([.08, .2, .35, .48, .6], [8.34, 8.37, 8.412, 8.412, 8.35], [.018, .031, .031, .022, .010], 1.)),
}

def noise3(P, cell, seed):
    """Smooth noise in space: it does not smear where the picture is stretched, and has no seams."""
    t = np.random.default_rng(seed).standard_normal((32, 32, 32)); q = P / cell; i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): out = out + t[(i[..., 0] + a) % 32, (i[..., 1] + b) % 32, (i[..., 2] + c) % 32] * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return out * 1.8

def distance(P, where, cloud, step=3):
    """How far each place of the skin is from a cloud of points, in metres, worked out on a coarser net."""
    q = P[::step, ::step]; m = where[::step, ::step]; d = np.full(m.shape, .2); pts = q[m]
    d[m] = np.concatenate([np.sqrt(((c[:, None] - cloud[None]) ** 2).sum(-1).min(1)) for c in np.array_split(pts, max(1, len(pts) // 1500))]); h, w = where.shape
    return np.asarray(Image.fromarray(d.astype('f4')).resize((w, h), Image.BICUBIC))

def own_line(p, F, soft):
    """Where hair grows, like scalp_mask, with the hairline of this head."""
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; y = y + F['line'] * smooth(8.45, 8.7, y) - F['temple'] * np.exp(-((x - .50) / .20) ** 2) * smooth(8.5, 8.7, y)
    q = np.stack([p[..., 0], y, z], -1); m = scalp_mask(q, soft, 0., 0.); return m

FOLK['domis'] = dict(skin=(.865, .700, .605), line=.10, temple=.03, fade=.55, marks=24, soft=.1, lips=((.71, .44, .40), .7), rest=(.14, .14, .22, .10, .06, .20),
                     brow=([.08, .2, .35, .48, .6], [8.33, 8.36, 8.402, 8.40, 8.345], [.020, .033, .032, .023, .010], 1.))
def own_hair(who, man, v, eyes, NP, P, wild, tidy, headm, noises):
    F = FOLK[who]; x, h, heavy = F['brow'][0], F['brow'][2], F['brow'][3]; ax, y, z = np.abs(tidy[..., 0]), tidy[..., 1], tidy[..., 2]
    brow = np.exp(-np.abs((y - ease(ax, x, F['brow'][1])) / ease(ax, x, h)) ** 3) * band(ax, x[0], x[-1], .03) * (z > .9) * headm * heavy; wig = None
    n1, n3, n12 = [np.where(headm, n, noise3(P, c, 70 + i)) for i, (n, c) in enumerate(zip(noises, (.0018, .005, .021)))]
    if man.get('wig'):   # under a whole head of hair the skin takes its colour, a little past its edge
        f = Fitted('sys/hair/' + man['wig']); p = own_wig(who, f.at(v), eyes); a = picture(next((SRC / 'sys/hair' / man['wig']).glob('*_diffuse.png')).relative_to(SRC), (512, 512), mode='RGBA')[..., 3]
        c = np.array([(p[[i for i, _ in q]].mean(0), *f.uv[[t for _, t in q]].mean(0)) for q in f.faces], dtype=object); mid = np.stack(c[:, 0]); u, w = c[:, 1].astype(float), c[:, 2].astype(float)
        seen = a[np.clip(((1 - w % 1) * 512).astype(int), 0, 511), np.clip((u % 1 * 512).astype(int), 0, 511)] > .5; seen &= mid[:, 1] > v[cube('joint-neck')].mean(0)[1] + .03
        wig = blur(distance(P, headm, mid[seen]), 11) + noises[1] * .0008; scalp = (1 - smooth(.009, .017, wig)) * headm
    else: scalp = own_line(wild, F, .075) * headm
    return scalp, brow, wig, (n1, n3, n12)

def own_shoes(man, wear, cloth, heads):
    """Socks stay inside the trousers, a lady's shoe is cut low and has none."""
    q, f, uv = cloth[1], wear[1].faces, wear[1].uv; hem = cloth[0][:, 1].min()
    if 'suit' in man:
        at = lambda c: np.mean([uv[t] for _, t in c], 0); d = lambda t: np.hypot((t[0] - .60) / .19, (t[1] - .37) / .115)   # the mouth of the shoe in its picture, wider than it was
        wear[1].faces = [c for c in f if not (at(c)[0] > .82 and at(c)[1] > .72) and d(at(c)) > 1]; return
    for s in ('Left', 'Right'):
        a, b = heads[BONES.index(s + 'Foot')], heads[BONES.index(s + 'Leg')]; mine = np.sign(q[:, 0]) == np.sign(a[0]); t = np.clip((q[:, 1] - a[1]) / (b[1] - a[1]), 0, 1)[:, None]; axis = a + (b - a) * t; q[:] = np.where(mine[:, None], q - (q - axis) * [1, 0, 1] * (.32 * smooth(hem - .012, hem + .008, q[:, 1]))[:, None], q)
    wear[1].faces = [c for c in f if min(q[i, 1] for i, _ in c) < hem + .03]

SHORT = ('female_casualsuit01', 'male_casualsuit06')   # bare arms
def own_sleeve(man, q, heads, frames):
    """A short sleeve goes with its arm; only the cloth in the armpit is shared with the chest."""
    if man['clothes'] not in SHORT: return 1.
    far = np.max([(q - heads[BONES.index(s + 'Arm')]) @ frames[BONES.index(s + 'Arm')][:, 1] for s in ('Left', 'Right')], 0); return (1 - .9 * smooth(.02, .08, far))[:, None]
def cloud_of(q, faces):
    a = np.array([[c[0][0], c[1][0], c[2][0], c[-1][0]] for c in faces]); return np.concatenate([q, q[a].mean(1), (q[a[:, 0]] + q[a[:, 1]]) / 2, (q[a[:, 1]] + q[a[:, 2]]) / 2])
def closest(p, q):
    d, at = [], []
    for c in np.array_split(p, 120): r = ((c[:, None] - q[None]) ** 2).sum(-1); at.append(r.argmin(1)); d.append(np.sqrt(r.min(1)))
    return np.concatenate(d), np.concatenate(at)
def own_tuck(man, v, W, q, faces, hem, heads, frames, links, many):
    """Skin under cloth steps back a little, so that it does not come through at a neckline or a sleeve. Returns what nobody can see."""
    if man['clothes'] == 'female_casualsuit01':   # the shirt falls from the bust instead of clinging below it
        y0, y1 = heads[BONES.index('Spine1')][1], heads[BONES.index('Spine2')][1]; k = (band(q[:, 1], y0 - .06, y1 + .05, .03) * (np.abs(q[:, 0]) < .19) * (q[:, 2] > heads[BONES.index('Spine2')][2] - .02) * .5)[:, None]
        for _ in range(10): m = np.zeros_like(q); np.add.at(m, links[:, 0], q[links[:, 1]]); q[:] = mix(q, m / many + [0, 0, .0012], k)
    if man['clothes'] in SHORT:
        for s in ('Left', 'Right'):   # wider sleeves, slimmer arms
            i = BONES.index(s + 'Arm'); f, y = heads[i], frames[i][:, 1]; near = np.sign(f[0])
            for p, k, w in ((q, .07 if man.get('sex') else .06, None), (v[:13380], -.16 if man.get('sex') else -.05, W[:13380, i] + .5 * W[:13380, BONES.index(s + 'ForeArm')])):
                d = p - f; t = d @ y; r = d - t[:, None] * y; on = (p[:, 0] * near > 0) & (np.linalg.norm(r, axis=1) < .12) & (t > 0) & (t < (.3 if w is None else .6)); p += r * (k * smooth(.03, .10, t) * on * (1 if w is None else np.clip(w, 0, 1)))[:, None]
    p = v[:13380]; d0, at = closest(p, cloud_of(q, faces)); d1, _ = closest(p, hem); quads = np.array([[i for i, _ in f] for f in BODY if len(f) == 4]); tris = np.concatenate([quads[:, :3], quads[:, [0, 2, 3]]])
    inside = smooth(.002, .012, d1 - d0) * (1 - smooth(.016, .035, d0)) * (W[:13380, BONES.index('Head')] < .3); v[:13380] -= point_normals(p, tris) * (.006 * inside)[:, None]
    arm = W[:13380, [BONES.index(s + b) for s in ('Left', 'Right') for b in ('Arm', 'ForeArm')]].sum(1) > .55
    return set(np.nonzero(arm)[0]) if man['clothes'] in SHORT else set(), set(np.nonzero((d1 > .032) & (inside > .9) & (W[:13380, [BONES.index(s + 'Arm') for s in ('Left', 'Right')]].sum(1) > .4))[0]) if man['clothes'] in SHORT else set()
def own_drop(man, drop, v, q, heads, frames):
    """What the arms do to the cloth they do to the skin beneath it. A short sleeve keeps its round end."""
    d, at = closest(v[:13380], q); k = (1 - smooth(.012, .040, d))[:, None]
    if man['clothes'] in SHORT:
        for m, p in zip(drop, (v, q)):
            far = np.max([(p - heads[BONES.index(s + 'Arm')]) @ frames[BONES.index(s + 'Arm')][:, 1] for s in ('Left', 'Right')], 0)
            for n in m: m[n] = m[n] * (1 - .72 * smooth(.04, .12, far))[:, None]
    for n in drop[0]: drop[0][n][:13380] = mix(drop[0][n][:13380], drop[1][n][at], k)
def own_edges(who, faces, uv, q, w, moves, heads):
    """Finer cloth around the neck and the shoulders, and hems that run in a curve."""
    names = list(moves); rows = [q, w, *moves.values()]; n = heads[BONES.index('Neck')]
    if all(len(f) == 4 for f in faces):
        mid = np.array([q[[p for p, _ in f]].mean(0) for f in faces]); near = np.min([np.linalg.norm(mid - n, axis=1) - .14] + [np.linalg.norm(mid - heads[BONES.index(s + 'Arm')], axis=1) - (.15 if MEN[who]['clothes'] in SHORT else .11) for s in ('Left', 'Right')], 0)
        faces, uv, rows = refine(faces, uv, near < 0, rows)
    e = np.sort(np.array([(f[i][0], f[i - 1][0]) for f in faces for i in range(len(f))]), 1); one, k = np.unique(e, axis=0, return_counts=True); one = one[k == 1]; one = np.concatenate([one, one[:, ::-1]]); many = np.bincount(one[:, 0], minlength=len(rows[0])); on = many == 2
    for _ in range(4):
        for j, a in enumerate(rows): m = np.zeros_like(a); np.add.at(m, one[:, 0], a[one[:, 1]]); a = a.copy(); a[on] = .5 * a[on] + .25 * m[on]; rows[j] = a
    if MEN[who]['clothes'] in SHORT + ('male_casualsuit02',):   # the neckline lies on the neck, not in it
        d = (rows[0] - n) * [1, 0, 1]; r = np.linalg.norm(d, axis=1); rows[0] = rows[0] + d / np.maximum(r, .01)[:, None] * (.0045 * on * (r < .11) * (rows[0][:, 1] > n[1] - .10))[:, None]
    if who == 'domis': uv, faces, rows = own_collar(uv, faces, rows, np.nonzero(on & (np.linalg.norm((rows[0] - n) * [1, 0, 1], axis=1) < .16) & (rows[0][:, 1] > n[1] - .17))[0], n)
    return rows[0], uv, faces, rows[1], dict(zip(names, rows[2:]))
def own_collar(uv, faces, rows, rim, n):
    """A collar that stands up from the neckline and folds back inside."""
    q = rows[0]; mid = q[rim].mean(0); rim = rim[np.argsort(np.arctan2(q[rim, 0] - mid[0], q[rim, 2] - mid[2]))]; k, base = len(rim), len(q); d = unit((q[rim] - mid) * [1, 0, 1]); ys = q[rim]; ys = [ys := (ys * 2 + np.roll(ys, 1, 0) + np.roll(ys, -1, 0)) / 4 for _ in range(6)][-1]; front = smooth(.2, .9, d[:, 2]); top = q[rim, 1].max()
    def level(up):   # in front it closes: higher, and back towards the neck
        k_ = min(1, up / .026); e = mix(q[rim], ys, k_); rise = (top - e[:, 1]) * .88 * k_; return np.stack([e[:, 0] * (1 - .8 * rise), e[:, 1] + up + rise, e[:, 2] - rise * .42], 1)
    rings = [level(.012) + d * .002, level(.026) + d * .0005, level(.038) - d * (.002 + .002 * front)[:, None], level(.040) - d * (.005 + .002 * front)[:, None], level(.026) - d * .007]
    rows = [np.concatenate([a, *([np.concatenate(rings)] if j == 0 else [a[rim]] * len(rings))]) for j, a in enumerate(rows)]
    at = len(uv); t = np.linspace(0, 1, k + 1); uv = np.concatenate([uv, np.stack([np.tile(.16 + .07 * t, 6), np.repeat(.80 + .004 * np.arange(6), k + 1)], 1)]); ids = lambda r, i: rim[i % k] if r == 0 else base + (r - 1) * k + i % k
    faces = list(faces) + [[(ids(r, i), at + r * (k + 1) + i), (ids(r, i + 1), at + r * (k + 1) + i + 1), (ids(r + 1, i + 1), at + (r + 1) * (k + 1) + i + 1), (ids(r + 1, i), at + (r + 1) * (k + 1) + i)] for r in range(5) for i in range(k)]; return uv, faces, rows

def own_blouse(man, wear, cloth, heads):
    """Of a blouse under a jacket only what the neckline shows; the rest would come through."""
    q, uv, n = cloth[0], wear[0].uv, heads[BONES.index('Neck')]; pale = picture('suits01/clothes/' + man['suit'] + '/MHSuitsFem-diff.png', (512, 512)).mean(-1)
    def seen(c):
        t, p = uv[[t for _, t in c]].mean(0), q[[i for i, _ in c]].mean(0); blouse = t[0] > .6 and t[1] > .69 and pale[int((1 - t[1]) * 511), int(t[0] * 511)] > .5; return not blouse or p[1] > n[1] - .055 or abs(p[0]) < .078 and p[2] > n[2] and p[1] > n[1] - .325
    wear[0].faces = [c for c in wear[0].faces if seen(c)]
def own_wig(who, p, eyes):
    """The fringe of the old lady is swept off her eyes."""
    if who != 'velta': return p
    p = p.copy(); mid = eyes.mean(0); x, front = p[:, 0] - mid[0], smooth(mid[2] - .035, mid[2] - .005, p[:, 2]); lim = mid[1] + .040 + .010 * smooth(-.05, .03, x); low = np.clip(lim - p[:, 1], 0, None); p[:, 1] += low * .86 * front; p[:, 2] -= low * .10 * front; return p

def over_wig(cards, who, wig, f, a, tone, W, top):
    """Fine strands along the combed picture of a whole head of hair, or it looks like a cap."""
    rng = np.random.default_rng(71); T = [[q[0], q[i], q[i + 1]] for q in f.faces for i in range(1, len(q) - 1)]; I = np.array([[i for i, _ in t] for t in T]); J = np.array([[j for _, j in t] for t in T])
    p, uv = wig[I], f.uv[J]; e1, e2 = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]; d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; n = np.cross(e1, e2); area = np.linalg.norm(n, axis=1) / 2; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
    mid = p.mean(1); c = uv.mean(1); px, py = np.clip((c[:, 0] % 1 * 512).astype(int), 0, 511), np.clip(((1 - c[:, 1] % 1) * 512).astype(int), 0, 511)
    gy, gx = np.gradient(blur(tone * a, 1)); inside = blur((a > .5) * 1., 3) > .97; xx, yy, xy = (blur(q * inside, 9)[py, px] for q in (gx * gx, gy * gy, gx * gy)); turn = .5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2; du, dv_ = np.cos(turn), -np.sin(turn)
    Pu, Pv = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / (det + 1e-12)[:, None], (e2 * d1[:, :1] - e1 * d2[:, :1]) / (det + 1e-12)[:, None]; flow = unit(Pu * du[:, None] + Pv * dv_[:, None]); seen = a[np.clip(((1 - c[:, 1] % 1) * 512).astype(int), 0, 511), np.clip((c[:, 0] % 1 * 512).astype(int), 0, 511)] > .5
    heart = mid[mid[:, 1] > np.percentile(mid[:, 1], 40)].mean(0); n = unit(n); out = mid - heart; n *= np.sign((n * out).sum(1) + 1e-9)[:, None]
    flow *= np.sign((flow * np.array([0, -.35, -1.])).sum(1) + 1e-9)[:, None]
    far = np.linalg.norm(out, axis=1); way = out / far[:, None]; top_ = np.array([far[(way @ w) > .985].max() for w in way]); good = seen & (far > top_ - .012) & (area > 1e-9)   # the outer layer
    mid, n, flow, area, tri, corner = mid[good], n[good], flow[good], area[good], p[good], I[good]; print('wig', who, len(T), int(good.sum()))
    def strands(count, length, width, cells, color, hug, seed, soft):
        rr = np.random.default_rng(seed); k = rr.choice(len(mid), count, p=area / area.sum()); b = rr.dirichlet([1, 1, 1], count); q = (tri[k] * b[..., None]).sum(1); L = length * rr.uniform(.6, 1.2, count); pts = [q + n[k] * hug * .2]; at = k; d = flow[k]
        stay = np.ones(count, bool)
        for step in range(2):
            q = q + unit(d + rr.normal(0, .09, (count, 3))) * L[:, None] / 2; at = np.concatenate([np.argmin(((z_[:, None] - mid[None]) ** 2).sum(-1), 1) for z_ in np.array_split(q, 8)]); stay &= np.linalg.norm(q - mid[at], axis=1) < np.sqrt(area[at]) * 1.1 + .002; q = q - n[at] * ((q - mid[at]) * n[at]).sum(1)[:, None]; pts.append(q + n[at] * hug * rr.uniform(.4, 1.3, count)[:, None]); d = unit(d + flow[at] * np.sign((d * flow[at]).sum(1))[:, None])
        pts = np.stack(pts, 1); along = unit(np.gradient(pts, axis=1)); side = unit(np.cross(along, n[k][:, None])); ang = rr.normal(0, .35, count)[:, None, None]; side = side * np.cos(ang) + np.cross(along, side) * np.sin(ang); cell = rr.choice(cells, count)
        row = dict(pts=pts, side=side * width * np.array([1, 1, .7])[None, :, None] / 2, nrm=n[k], u0=(cell % 8) / 16, v0=np.where(cell < 8, .5, 0), flip=rr.random(count) < .5, col=np.array(color) * rr.uniform(.84, 1.2, (count, 1)) * (1 + rr.normal(0, .012, (count, 3))), skin=W[corner[k][:, 0]], full=np.ones(count), soft=np.full(count, soft))
        cards.rows.append({**{a_: b_[stay] for a_, b_ in row.items()}, 'r': None, 'c': None, 'dark': .9})   # none beyond the edge, over an ear
    strands(900, .040, .0075, [5, 6, 7, 8, 9, 10], top, .0016, 72, 1); strands(380, .050, .0045, [11, 12, 13], np.array(top) * 1.12, .0032, 73, 2)

def near_lids(v, W):
    f = Fitted('sys/eyelashes/eyelashes01'); p = f.at(v); mid = v[cube('joint-l-eye')].mean(0)[1]; up = np.unique([i for q in f.faces if p[[i for i, _ in q], 1].mean() > mid for i, _ in q]); p = p[up]; face = v[np.abs(v - v[cube('joint-l-eye')].mean(0) * [0, 1, 1]).max(1) < .06]
    return p[np.linalg.norm(p[:, None] - face[None], axis=-1).min(1) < .0022]

def made_up(F, paint, lips, inner, P, NP, headm, lids, n3, n1):
    """Lips of their own colour, and for a woman the dark line of the lashes."""
    colour, k = F['lips']; ax, y, z = np.abs(NP[..., 0]), NP[..., 1], NP[..., 2]
    paint = mix(paint, np.array(colour) * (1 + (n3 * .035 + n1 * .03)[..., None]), (lips * k)[..., None]); paint = mix(paint, np.array(colour) * [.55, .42, .42], (inner * .8)[..., None])
    if lids is not None:
        eye = headm & (z > .8) & (ax < .62) & (np.abs(y - 8.2) < .18); d = distance(P, eye, lids, 1); line = np.exp(-(d / .0013) ** 2) * eye; paint = mix(paint, np.array([.16, .11, .09]), (line * .8)[..., None])
        lid = np.exp(-((ax - .33) / .19) ** 4 - ((y - 8.285) / .06) ** 2) * (z > .9); paint *= 1 + lid[..., None] * np.array([.08, .11, .13])
    return paint

def own_locks(who, F, put, scalp, beard, beardflow, H, NP, wig):
    """Hair and moustache, a cut for each head."""
    x, y, z = NP[..., 0], NP[..., 1], NP[..., 2]; ytop = smooth(8.70, 8.96, y); top = np.array(H['top']); ribbon, thin_, wisp = [0, 1, 2, 3, 4], [5, 6, 7], [8, 9, 10, 11, 12, 13]
    crown = lambda q: smooth(8.85, 9.2, q[:, 1]) * (1 - .6 * smooth(.35, .6, np.abs(q[:, 0]))); fore = lambda q: smooth(.9, 1.4, q[:, 2]); rise = lambda q: smooth(8.70, 9.05, q[:, 1])[:, None]
    side = lambda q, back: np.stack([q[:, 0] * 0, q[:, 0] * 0 - 1, q[:, 0] * 0 - back], 1)
    def way(over, back=.35): return lambda q: side(q, back) * (1 - rise(q)) + np.stack([k + 0 * q[:, 0] for k in over(q)], 1) * rise(q)
    if wig is not None:   # soft hair along the edge, combed the way of the rest
        edge = np.exp(-((wig - .0125) / .0035) ** 2) * (z > .1) * ((who == 'vija') | (z < .75)) * (y > 7.9) * (1 - smooth(.66, .70, np.abs(x)) * smooth(8.5, 8.4, y))
        comb = lambda q: np.stack([-q[:, 0] * .35, .55 - .5 * smooth(8.6, 9.0, q[:, 1]) + .0 * q[:, 1], -1. + 0 * q[:, 1]], 1) if who == 'vija' else np.stack([q[:, 0] * .8, -.4 + 0 * q[:, 1], -.8 + 0 * q[:, 1]], 1)
        put(edge, 620, 11, comb, .015, .0034, wisp, top * .95, .12, .10, soft=True, hug=.0025, cap=.007, segments=2); put(edge, 200, 12, comb, .022, .0026, [12, 13], top * 1.1, .18, .14, soft=True, hug=.004, cap=.010, segments=2)
        return
    if who == 'velta':      # short and full, parted at one side, over the tops of the ears
        w = way(lambda q: (-.95 + 0 * q[:, 0], -.10 * fore(q), -.45 + 1.05 * fore(q)), .60); low = smooth(7.95, 8.25, y); d = np.array(H['top'])
        put(scalp * ytop, 430, 1, w, lambda q: .034 + .010 * crown(q), .016, ribbon, d * .84, .12, .08, hug=.004, cap=.009, segments=2)
        put(scalp * ytop, 800, 2, w, lambda q: .052 + .012 * crown(q), .0095, ribbon + thin_, d, lambda q: .16 + .14 * crown(q), .08, hug=lambda q: .007 + .007 * crown(q), cap=lambda q: .012 + .007 * crown(q), segments=3, gravity=.42)
        put(scalp * (1 - ytop * .5) * low, 1250, 4, w, lambda q: .040 + .016 * smooth(8.2, 8.8, q[:, 1]), .0105, thin_ + ribbon[2:], d * 1.04, .14, .09, hug=.007, cap=.013, segments=2, gravity=.30)
        put(scalp * smooth(.6, 1.1, z), 320, 3, w, .024, .0055, wisp, d * 1.06, .10, .12, soft=True, hug=.0015, cap=.006, segments=1); put(scalp * (1 - ytop) * smooth(8.3, 7.9, y), 420, 5, w, .016, .0055, wisp, d, .10, .12, soft=True, hug=.0015, segments=1)
    elif who == 'arvids':     # combed back from a high forehead, full at the sides
        w = way(lambda q: (.35 + 0 * q[:, 0], .25 * fore(q), -1.), .75)
        put(scalp * ytop, 420, 1, w, lambda q: .020 + .012 * crown(q), .015, ribbon, top * .86, .12, .10, hug=.002, cap=.005, segments=2)
        put(scalp * ytop, 640, 2, w, lambda q: .024 + .018 * crown(q), .0088, thin_ + ribbon[:2], top, lambda q: .10 + .20 * crown(q), .10, hug=lambda q: .003 + .004 * crown(q), cap=lambda q: .005 + .006 * crown(q), segments=2, gravity=.12)
        put(scalp * (1 - ytop * .8), 1500, 4, w, lambda q: .011 + .006 * smooth(8.2, 8.8, q[:, 1]), .0075, thin_ + wisp, top * 1.24, .12, .10, soft=True, hug=.0015, segments=1)
    elif who == 'eduards':  # short and plain, thinner at the temples, grey above the ears
        w = way(lambda q: (.8 + 0 * q[:, 0], .3 * fore(q), .55 - .2 * fore(q)), .30)
        put(scalp ** 2 * ytop, 1450, 2, w, lambda q: .012 + .010 * crown(q), .0066, thin_ + ribbon[:2], top, lambda q: .18 + .25 * crown(q), .16, hug=lambda q: .0015 + .003 * crown(q), cap=lambda q: .004 + .005 * crown(q), segments=2, gravity=.12)
        put(scalp * (1 - ytop * .8) * smooth(8.0, 8.4, y), 1600, 4, w, lambda q: .006 + .005 * smooth(8.4, 8.85, q[:, 1]), .0066, wisp, top * 1.1, .12, .16, soft=True, hug=.001, segments=1)
        put(scalp * (1 - ytop) * smooth(8.0, 8.3, y) * smooth(.95, .5, z), 450, 5, w, .0070, .0050, wisp, (.44, .42, .40), .14, .16, soft=True, hug=.0015, segments=1)
        put(scalp * ytop * smooth(.75, 1.15, z), 420, 13, w, .011, .0048, wisp, top * 1.08, .10, .16, soft=True, hug=.001, segments=1)   # a soft hairline
    elif who == 'eriks':    # a mop with a fringe pushed up and aside
        w = way(lambda q: (.9 + 0 * q[:, 0], .75 * fore(q), .75 - .45 * fore(q)), .20)
        put(scalp * ytop, 430, 1, w, lambda q: .020 + .012 * crown(q), .015, ribbon, top * .78, .25, .22, hug=.003, cap=.007, segments=2)
        put(scalp * ytop, 960, 2, w, lambda q: .025 + .024 * crown(q), .0076, thin_ + ribbon[:2], top, lambda q: .20 + .26 * crown(q) + .14 * fore(q), .15, hug=lambda q: .004 + .010 * crown(q), cap=lambda q: .008 + .017 * crown(q), segments=3, gravity=.25)
        put(scalp * smooth(8.9, 9.15, y), 150, 3, w, .034, .0056, thin_ + [12, 13], top * 1.15, .36, .18, soft=True, hug=.010, cap=.024, segments=3, gravity=.3)
        put(scalp * (1 - ytop * .8) * smooth(8.0, 8.4, y), 1350, 4, w, lambda q: .007 + .009 * smooth(8.3, 8.85, q[:, 1]), .0072, wisp, top * .92, .14, .16, soft=True, hug=.001, segments=1)
        put(scalp * ytop * smooth(.75, 1.15, z), 420, 13, w, .011, .0048, wisp, top * 1.08, .10, .16, soft=True, hug=.001, segments=1)   # a soft hairline
    elif who == 'domis':    # short sides, the top combed up and a little aside
        w = way(lambda q: (.55 + 0 * q[:, 0], .30 * fore(q), -.75), .40)
        put(scalp * ytop, 430, 1, w, lambda q: .018 + .008 * crown(q), .014, ribbon, top * .85, .16, .08, hug=.002, cap=.005, segments=2)
        put(scalp * ytop, 1000, 2, w, lambda q: .022 + .016 * crown(q), .0078, thin_ + ribbon[:2], top, lambda q: .14 + .22 * crown(q) + .16 * fore(q), .10, hug=lambda q: .003 + .005 * crown(q), cap=lambda q: .006 + .008 * crown(q), segments=3, gravity=.14)
        put(scalp * (1 - ytop * .8) * smooth(8.0, 8.5, y), 1500, 4, w, lambda q: .006 + .007 * smooth(8.4, 8.85, q[:, 1]), .0056, wisp, top * 1.05, .1, .12, soft=True, hug=.001, segments=1)
        put(scalp * ytop * smooth(.75, 1.15, z), 420, 3, w, .012, .0048, wisp, top * 1.1, .10, .16, soft=True, hug=.001, segments=1)   # a soft hairline
    else:                   # klavs: long on top and swept back, shaved sides
        w = way(lambda q: (.28 + 0 * q[:, 0], .45 * fore(q), -1.), .45)
        put(scalp * ytop, 430, 1, w, lambda q: .022 + .012 * crown(q), .015, ribbon, top * .85, .20, .07, hug=.002, cap=.006, segments=2)
        put(scalp * ytop, 720, 2, w, lambda q: .031 + .026 * crown(q), .0092, thin_ + ribbon[:2], top, lambda q: .18 + .30 * crown(q) + .55 * fore(q), .07, hug=lambda q: .004 + .007 * crown(q), cap=lambda q: .007 + .013 * crown(q), segments=3, gravity=.10)
        put(scalp * smooth(8.95, 9.2, y), 150, 3, w, .046, .0065, thin_ + [12], top * 1.3, .35, .12, soft=True, hug=.010, cap=.019, segments=3, gravity=.15)
        put(scalp * (1 - ytop * .8) * smooth(8.2, 8.7, y), 1100, 4, w, lambda q: .005 + .007 * smooth(8.4, 8.85, q[:, 1]), .0064, wisp, top * 1.05, .1, .1, soft=True, hug=.001, segments=1)
        put(scalp * ytop * smooth(.75, 1.15, z), 420, 13, w, .011, .0048, wisp, top * 1.08, .10, .16, soft=True, hug=.001, segments=1)   # a soft hairline
    if who == 'domis':      # a short full beard, thicker around the mouth
        full = np.array(H['beard']); goatee = beard * smooth(.55, .30, np.abs(x)) * (z > 1.0)
        put(beard, 2300, 5, beardflow, .0062, .0050, wisp, full, .32, .28, soft=True, twist=.7, segments=1); put(goatee, 900, 6, beardflow, .0082, .0050, wisp, full * .95, .36, .26, soft=True, twist=.6, segments=1)
    if who == 'arvids':
        lip = beard * (y > 7.5) * (np.abs(x) < .46); put(lip, 700, 7, beardflow, .0105, .0062, wisp, np.array(H['stache']) * [1., .95, .88], .26, .16, soft=True, gravity=.22, twist=.5, segments=1); put(lip, 300, 6, beardflow, .0115, .0080, ribbon, np.array(H['stache']) * [.88, .83, .76], .20, .14, gravity=.22, segments=2)

def build(who):
    man = MEN[who]; like = man.get('like', who); extra = like != who; rng = np.random.default_rng(man.get('seed', 11 if who == 'gatis' else 23)); hairy = man.get('beard', 1.)
    neutral, v = NEUTRAL(), shape(man); body = v[:13380]; k = man['height'] / (body[:, 1].max() - body[:, 1].min()); v = v * k
    W = weights(); morphs = shapes_of(k); morphs['blink'] *= man.get('lid', .78)
    # the tongue rises behind the teeth for l, n, t, d
    t = slice(13380, 13606); tz = v[t][:, 2]; up = smooth(tz.min() + .25 * np.ptp(tz), tz.max(), tz)[:, None]; morphs['tongue'][t] += up * np.array([0, .0125, .003]); v[t] -= np.array([0, .003, 0]) + up * np.array([0, .002, 0]); morphs['jaw'][t] -= np.array([0, .007, .002]) + up * np.array([0, .010, .002])
    v[:13380] += man.get('shut', .04) * morphs['seal'][:13380]
    eyes = np.array([v[cube('joint-l-eye')].mean(0), v[cube('joint-r-eye')].mean(0)])
    radii = [np.median(np.linalg.norm(v[cube(g)] - c, axis=1)) for g, c in zip(('helper-l-eye', 'helper-r-eye'), eyes)]

    wear = [Fitted(('suits01/clothes/' + man['suit']) if 'suit' in man else 'sys/clothes/' + man['clothes']), Fitted('sys/clothes/' + man.get('shoes', 'shoes01'))] if extra else [Fitted('sys/clothes/male_worksuit01'), Fitted('sys/clothes/shoes01')] if who == 'gatis' else [Fitted('suits01/clothes/toigo_suit_with_jacket_and_bowtie'), Fitted('sys/clothes/shoes01')]
    gone = set().union(*(w.hides for w in wear)); feet = W[:, [BONES.index(s + b) for s in ('Left', 'Right') for b in ('Foot', 'ToeBase', 'Leg', 'UpLeg')]].sum(1)
    if who == 'tomass':   # only the head, neck and hands show
        arm = W[:, [BONES.index(s + b) for s in ('Left', 'Right') for b in ('Arm', 'Shoulder')]].sum(1); gone |= set(np.nonzero(arm > .02)[0])
    if extra:   # the chest shows in an open collar, the shins under a skirt
        n = v[cube('joint-neck')].mean(0); gone -= set(np.nonzero((v[:13380, 1] > n[1] - .11) & (np.abs(v[:13380, 0]) < .085) & (v[:13380, 2] > n[2] - .02))[0])
        if man['clothes'] == 'female_elegantsuit01': gone -= set(np.nonzero(v[:13380, 1] < v[cube('joint-l-knee')].mean(0)[1] + .02)[0]); feet = W[:, [BONES.index(s + b) for s in ('Left', 'Right') for b in ('Foot', 'ToeBase')]].sum(1) * 0
    cloth = [w.at(v) for w in wear]; ground = cloth[1][:, 1].min(); lift = np.array([0, -ground, 0]); centre = np.array([0, 0, -v[cube('joint-pelvis')].mean(0)[2]]); shift = lift + centre
    v = v + shift; eyes = eyes + shift; cloth = [w.at(v) for w in wear]
    if who == 'gatis':   # the shirt sits closer around the neck
        q = cloth[0]; axis = v[cube('joint-neck')].mean(0); r = np.linalg.norm((q - axis)[:, [0, 2]], axis=1); high = smooth(axis[1] - .09, axis[1] - .02, q[:, 1]); pull = .15 * high * (1 - smooth(.10, .2, r)); q -= (q - axis) * [1, 0, 1] * pull[:, None]; q[:, 1] += pull * r * .6
    heads, parents, frames, tails = skeleton(v)
    if extra and 'suit' in man: own_blouse(man, wear, cloth, heads)
    if like == 'tomass' and 'suit' not in man:  # a slim cut: narrower sleeves and waist
        q, w = cloth[0], wear[0].weights(W)
        for s in ('Left', 'Right'):
            for b, f in (('Arm', .86), ('ForeArm', .84)):
                i = BONES.index(s + b); y = frames[i][:, 1]; d = q - heads[i]; t = np.clip(d @ y, 0, None)[:, None] * y; q = q - (d - t) * ((1 - f) * w[:, i] * smooth(.02, .12, d @ y))[:, None]
        body = 1 - w[:, [i for i, b in enumerate(BONES) if 'Arm' in b or 'Hand' in b]].sum(1); c = heads[BONES.index('Spine')]; cut = (.07 * np.exp(-((q[:, 1] - c[1] - .08) / .13) ** 2) + .10 * np.exp(-((q[:, 1] - c[1] + .22) / .12) ** 2)) * body
        q = q - (q - c) * [1, 0, 1] * cut[:, None]; cloth[0] = q

    # Hanging arms: the turned deltoid would stand out like padding. A shape per side, faded in by the arm (actors.js), brings it back to a slope.
    def calm(p, w):      # the arm does not pull at the collar: layers near the neck all move alike
        for s in ('Left', 'Right'):
            i, j = BONES.index(s + 'Arm'), BONES.index(s + 'Shoulder'); keep = smooth(-.075, .005, np.abs(p[:, 0]) - abs(heads[i][0])); w[:, j] += w[:, i] * (1 - keep); w[:, i] *= keep
            keep = smooth(.05, .10, np.abs(p[:, 0])); w[:, BONES.index('Spine2')] += w[:, j] * (1 - keep); w[:, j] *= keep
        return w
    W = calm(v, W); drape = [w.weights(W) for w in wear]; links = np.array([(f[i][0], f[i - 1][0]) for f in wear[0].faces for i in range(len(f))]); links = np.concatenate([links, links[:, ::-1]]); many = np.maximum(np.bincount(links[:, 0], minlength=len(cloth[0])), 1)[:, None]
    by = np.minimum(*[np.linalg.norm(cloth[0] - heads[BONES.index(s + 'Arm')], axis=1) for s in ('Left', 'Right')]); soft = ((1 - smooth(.10, .22, by)) * smooth(.09, .13, np.abs(cloth[0][:, 0])))[:, None]
    if extra: soft = soft * own_sleeve(man, cloth[0], heads, frames)
    for _ in range(14):                                                                                                       # cloth folds wider than skin at the armpit
        m = np.zeros_like(drape[0]); np.add.at(m, links[:, 0], drape[0][links[:, 1]]); drape[0] = mix(drape[0], m / many, .6 * soft)
    drape[0] = calm(cloth[0], drape[0])
    if who == 'gatis' or extra:   # no skin where the shirt lies over it, but for a margin at the hems
        one, times = np.unique(np.sort(links, 1), axis=0, return_counts=True); hem = cloth[0][np.unique(one[times == 2])]; dist = lambda p, q: np.concatenate([np.linalg.norm(c[:, None] - q[None], axis=-1).min(1) for c in np.array_split(p, 60)])
        gone |= set(np.nonzero((dist(v[:13380], cloth[0]) < .03) & (dist(v[:13380], hem) > .028) & (W[:13380, BONES.index('Head')] < .05) & ~((v[:13380, 1] > v[cube('joint-neck')].mean(0)[1] - .11) & (np.abs(v[:13380, 0]) < .085) & (v[:13380, 2] > v[cube('joint-neck')].mean(0)[2] - .02) & extra) &
                               np.all([(v[:13380] - heads[BONES.index(q + 'Arm')]) @ frames[BONES.index(q + 'Arm')][:, 1] < (.3 if extra else .08) for q in ('Left', 'Right')], 0))[0])
    if man['clothes'] in ('male_casualsuit01', 'male_casualsuit04') if extra else False:   # bare arms are thinner inside the short sleeve, or they come through it
        d0 = dist(v[:13380], cloth[0])
        for q in ('Left', 'Right'):
            i = BONES.index(q + 'Arm'); y = frames[i][:, 1]; d = v[:13380] - heads[i]; far = d @ y; r = d - far[:, None] * y; gone -= set(np.nonzero((W[:13380, i] + W[:13380, BONES.index(q + 'ForeArm')] > .6) & (far > .05))[0]); v[:13380] -= r * (.30 * W[:13380, i] * (1 - smooth(.012, .040, d0)) * smooth(-.02, .05, far))[:, None]
    slope = lambda p, w: {**hang(p, w, heads, frames, parents, *man['slope']), **hang(p, w, heads, frames, parents, (-.1, -.77), man['slope'][1], True)}
    if extra:
        show, hide = own_tuck(man, v, W, cloth[0], wear[0].faces, hem, heads, frames, links, many); gone = gone - show | hide
        drop = [slope(v, W), slope(cloth[0], drape[0])]; own_drop(man, drop, v, cloth[0], heads, frames); morphs.update(drop[0]); garment_pictures = own_clothes(who)
    else:
        suit, garment_pictures = dress(who, wear[0], cloth[0], drape[0], v, heads, frames, cloth[1], wear[1].faces, W[:13380, BONES.index('Head')] > .5)
        suit.morphs = slope(suit.points, suit.skin); morphs.update(slope(v, W))
    SHAPES = [*FACE, 'hangLeft', 'hangRight', 'raiseLeft', 'raiseRight']

    # --- skin mesh
    old = np.stack([BASE_UV[:, 0] * 2048, (1 - BASE_UV[:, 1]) * 2048], 1); uv, faces, lost, legs = [], [], 0, []
    for f in BODY:
        if any(p in gone for p, _ in f) or max(feet[p] for p, _ in f) >= .3: continue
        if 'suit' in man and max(v[p, 1] for p, _ in f) < v[cube('joint-l-knee')].mean(0)[1] + .03:
            if max(W[p, [BONES.index('LeftToeBase'), BONES.index('RightToeBase')]]   .sum() for p, _ in f) < .5 and np.mean([v[p, 1] for p, _ in f]) > .036: legs.append(f)   # toes are in the shoes
            continue
        c = chart_of(*old[[t for _, t in f]].mean(0), abs(v[[p for p, _ in f], 0].mean()) < .25)
        if c < 0: lost += 1; legs.append(f); continue
        faces.append([(p, len(uv) + i) for i, (p, _) in enumerate(f)]); uv += [(q[0] / ATLAS, 1 - q[1] / ATLAS) for q in (place(*old[t], c) for _, t in f)]
    # A finer net around the eyes, the nose and the mouth. Every array by point grows with it.
    mid = np.array([neutral[[p for p, _ in f]].mean(0) for f in faces]); ax = np.abs(mid[:, 0])
    chosen = (mid[:, 2] > .8) & (((ax - .30) / .225) ** 2 + ((mid[:, 1] - 8.2) / .115) ** 2 < 1) | (mid[:, 2] > 1.05) & ((ax / .34) ** 2 + ((mid[:, 1] - 7.5) / .115) ** 2 < 1)
    chosen |= (ax > .74) & (mid[:, 1] > 7.7) & (mid[:, 1] < 8.4) & (mid[:, 2] > .2) & (mid[:, 2] < .75)
    # A smile goes out and back more than up, and pushes the whole cheek ahead of it instead of tearing one dent beside the mouth.
    link = np.array([(f[i][0], f[i - 1][0]) for f in faces for i in range(4)]); link = np.concatenate([link, link[:, ::-1]]); many = np.maximum(np.bincount(link[:, 0], minlength=len(v)), 1)[:, None]
    lips_ = np.exp(-((np.abs(neutral[:, 0]) / .34) ** 4 + ((neutral[:, 1] - 7.5) / .10) ** 4)); free = ((1 - lips_) * smooth(.75, 1.0, neutral[:, 2]) * band(neutral[:, 1], 7.1, 8.0, .08))[:, None]
    for n in ('smileLeft', 'smileRight', 'wide', 'sneer', 'frown'):
        d = morphs[n]
        if n[:5] == 'smile': d[:, 1] *= mix(1, .84, smooth(8.0, 7.7, neutral[:, 1]))
        for _ in range(10): m = np.zeros_like(d); np.add.at(m, link[:, 0], d[link[:, 1]]); d = mix(d, m / many, .7 * free)
        morphs[n] = d
    bow = (np.exp(-(neutral[:, 0] / .16) ** 4) * band(neutral[:, 1], 7.28, 7.50, .02) * smooth(1.40, 1.48, neutral[:, 2]))[:, None]      # the lower lip hangs in a bow, not in a point
    for n in ('jaw', 'round'):
        d = morphs[n]
        for _ in range(12): m = np.zeros_like(d); np.add.at(m, link[:, 0], d[link[:, 1]]); d = mix(d, m / many, .6 * bow)
        morphs[n] = d
    names = list(morphs); faces, uv, (v, neutral, W, *grown) = refine(faces, uv, chosen, [v, neutral, W, *morphs.values()]); morphs = dict(zip(names, grown)); eyelids(v, morphs, eyes, radii)
    if lost: print(who, 'faces outside the atlas:', lost)
    skin = Mesh('skin', 'skin').polygons(v, uv, faces, W, morphs); normals = point_normals(skin.points, skin.tris if False else skin.pair[skin.tris])

    # --- maps over the atlas
    pick = skin.source[skin.pair]; vals = [skin.points[skin.pair], normals[skin.pair], neutral[pick], W[pick], np.concatenate([m[pick] for m in morphs.values()], 1)]
    *maps, hit = raster(skin.uv, skin.tris, (ATLAS, ATLAS), *vals); P, N, NP, WM, DM = maps; N = unit(N)
    headm = np.zeros((ATLAS, ATLAS), bool); headm[:640] = hit[:640]
    D = {n: DM[..., i * 3:i * 3 + 3] for i, n in enumerate(morphs)}
    area = np.zeros((ATLAS, ATLAS)); du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0); area = np.linalg.norm(np.cross(du, dv), axis=-1); good = headm & (area < 4e-6); area = area * good
    flat = np.nonzero(good.reshape(-1))[0]; some = flat[rng.permutation(len(flat))[:5000]]; near_p = P.reshape(-1, 3)[some]
    def near(q):
        out = np.concatenate([np.argmin(((c[:, None] - near_p[None]) ** 2).sum(-1), 1) for c in np.array_split(q, max(1, len(q) // 1500))]); i = some[out]; return i // ATLAS, i % ATLAS
    M = dict(P=P, N=N, W=WM, D=D, near=near)
    n1, n3, n12 = noise((ATLAS, ATLAS), 1., 1), noise((ATLAS, ATLAS), 3, 2), noise((ATLAS, ATLAS), 14, 3)
    ragged = NP + np.stack([n3, n3 * .6 + n1 * .5, n1], -1) * .010; wild = NP + np.stack([n3 * 0, n12 * .018 + n3 * .016, n12 * .03 + n3 * .024 + n1 * .012], -1); tidy = NP + np.stack([n3, n3 * .5, 0 * n1], -1) * .004
    LINE = .14 if like == 'gatis' else .03; scalp, beard, brow = scalp_mask(wild, .075, 0., LINE) * headm, beard_mask(ragged, like) * headm * hairy, brow_mask(tidy, 'tomass' if man.get('sex') == 'female' else like) * headm
    if man.get('stache'): beard = beard + beard_mask(ragged, 'tomass') * headm * band(NP[..., 1], 7.52, 7.8, .02)
    if extra: F = FOLK[who]; scalp, brow, wig, (n1, n3, n12) = own_hair(who, man, v, eyes, NP, P, wild, tidy, headm, (n1, n3, n12)); H = HAIR[who]
    x, y, z = NP[..., 0], NP[..., 1], NP[..., 2]; ax = np.abs(x); ear = smooth(.70, .76, ax) * band(y, 7.78, 8.34, .03) * band(z, .3, .72, .05); scalp *= 1 - ear; beard *= 1 - ear
    def roots(mask, count, seed, box=None):
        w = (mask * area * (box if box is not None else 1)).reshape(-1); i = np.random.default_rng(seed).choice(w.size, count, p=w / w.sum()); return i // ATLAS, i % ATLAS
    def flow(d, r, c):       # a direction laid onto the skin
        n = N[r, c]; return unit(d - (d * n).sum(1)[:, None] * n)

    # --- hair directions
    def comb(q):
        s, yy, zz = q[:, 0], q[:, 1], q[:, 2]; top = smooth(8.75, 9.1, yy); down = np.stack([s * 0, s * 0 - 1, -.35 + 0 * s], 1)
        if like == 'gatis': over = np.stack([1 + 0 * s, .3 * smooth(.8, 1.4, zz), .45 - .35 * smooth(.8, 1.35, zz)], 1)             # across to his left with a lift in front, rough
        else: over = np.stack([1 + 0 * s, .35 * smooth(.9, 1.4, zz), .15 - .75 * smooth(.2, 1.3, zz)], 1)          # from the parting on his right, over and back
        return down * (1 - top[:, None]) + over * top[:, None]
    def beardflow(q):
        s, yy, zz = q[:, 0], q[:, 1], q[:, 2]; lip = band(yy, 7.55, 7.78, .02) * (np.abs(s) < .42) * (zz > 1.15); g = np.sign(s)
        d = np.stack([g * .12 + s * .15, -1 + 0 * s, .28 + 0 * s], 1); st = np.stack([g * (.55 + np.abs(s) * 1.6), -.85 + 0 * s, .15 + 0 * s], 1); return d * (1 - lip[:, None]) + st * lip[:, None]
    def browflow(q):
        s = np.abs(q[:, 0]); return np.stack([np.sign(q[:, 0]) * (.8 + s), mix(.55, -.35, smooth(.1, .45, s)), 0 * s], 1)

    # --- paint the skin
    base = skin_picture('sys/skins/' + man.get('skin', 'young_caucasian_male2/young_lightskinned_male_diffuse2.png')); face_tone = np.array([.80, .635, .53]) if not extra else np.median(base[300:420, 380:640].reshape(-1, 3), 0)
    # The source is a painting: its strokes are taken down, and skin gets the spots of blood and pigment it has, at every size
    calm = blur(base, 8); base = np.where(headm[..., None], calm + (base - calm) * .5, base); spots = lambda k: noise((ATLAS, ATLAS), k, 70 + k)
    blood = (.45 * spots(16) + .35 * spots(6) + .30 * spots(2)) * headm; pigment = (.5 * spots(11) + .35 * spots(4) + .25 * spots(1)) * headm
    base = base * (1 - np.clip(blood, -1.5, 2)[..., None] * np.array([.004, .034, .030]) - np.clip(pigment, -1.5, 2)[..., None] * np.array([.014, .020, .030]))
    bald = np.maximum(scalp_mask(NP, .12, -.12, LINE), smooth(8.62, 8.9, y)) * headm; bald = np.clip(blur(bald, 5) * 1.3, 0, 1)[..., None] * (1 - ear[..., None]); fine = base - blur(base, 7)
    if extra: base = np.where((~headm)[..., None], mix(blur(base, 9), base, .25), base); base = mix(base.mean(-1, keepdims=True) / face_tone.mean() * face_tone, base, .55 if who == 'arvids' else .8); base = np.clip(base * np.array(F['skin']) / face_tone, 0, 1); face_tone = np.array(F['skin'])
    base = mix(base, face_tone + fine * .5, bald)
    tone = np.array([1.04, 1.09, 1.16]) if like == 'gatis' else np.array([1.05, 1.08, 1.14]); tone = tone if not extra else np.ones(3); paint = np.clip(base * tone, 0, 1)
    paint = mix(paint, paint.mean(-1, keepdims=True) * np.array([1.03, .995, .975]), .1 if extra else .20)
    blob = lambda cx, cy, rx, ry, front=1.: np.exp(-((ax - cx) / rx) ** 2 - ((y - cy) / ry) ** 2) * (z > front)
    # the painted nose and ears are far too red: their colour goes most of the way to that of the cheeks, the shading stays
    ruddy = np.clip(blob(0, 7.86, .24, .22, 1.2) + .9 * ear, 0, 1)[..., None] * .7; low = blur(paint, 5); cheek = np.median(paint[headm & (np.abs(y - 8.0) < .25) & (z > .6)], 0); want = cheek * (low.mean(-1, keepdims=True) / cheek.mean())
    paint = paint * mix(1., np.clip(want / np.maximum(low, .05), .7, 1.4), ruddy)
    red = .55 * blob(.42, 7.86, .2, .17) + .75 * blob(0, 7.84, .13, .12, 1.4) + .5 * ear + .28 * blob(.31, 8.12, .22, .06) + .2 * blob(0, 8.45, .3, .15) + .25 * blob(.0, 7.2, .2, .14)
    red *= .20 if like == 'tomass' else .28; red = red * headm + .22 * (~headm) * np.clip(1 + n12 * .5, 0, 2)
    paint *= 1 - red[..., None] * np.array([.02, .15, .15]); paint *= 1 + (n12 * .012 + n3 * .010 + n1 * .014)[..., None] * np.array([1, 1.3, 1.3])
    under = blob(.32, 8.03, .15, .045); paint *= 1 - under[..., None] * np.array([.08, .11, .07])                                  # tired eyes
    lips = np.exp(-((ax / .25) ** 6 + ((y - 7.505) / ((.098 if like == 'gatis' else .085) * np.clip(1 - (ax / .27) ** 2, .15, 1))) ** 4)) * (z > 1.1); lip_tone = np.array([.74, .49, .46]) if like == 'gatis' else np.array([.72, .48, .45])
    paint = mix(paint, lip_tone * (1 + (n3 * .03 + n1 * .03)[..., None]), lips[..., None] * .72); inner = np.exp(-((ax / .2) ** 8 + ((y - 7.512) / .022) ** 4)) * (z > 1.1); paint = mix(paint, np.array([.42, .20, .19]), inner[..., None] * .85)
    for _ in range(F['marks'] if extra else 26 if like == 'gatis' else 34):                                                                             # freckles and small marks
        r, c = roots(headm * (z > .6) * (y < 8.8) * (y > 7.1), 1, int(rng.integers(1e9))); yy, xx = np.mgrid[0:ATLAS, 0:ATLAS]; d = np.exp(-((yy - r) ** 2 + (xx - c) ** 2) / rng.uniform(.8, 2.6) ** 2)[..., None]; paint *= 1 - d * np.array([.16, .27, .3]) * rng.uniform(.4, 1)
    if extra: paint = made_up(F, paint, lips, inner, P, NP, headm, near_lids(v, W) if man.get('sex') == 'female' else None, n3, n1)
    S = 3; ink = Image.new('RGBA', (ATLAS * S, 640 * S), (0, 0, 0, 0)); pen = ImageDraw.Draw(ink, 'RGBA'); H = HAIR[who]
    def stubble(mask, count, length, color, seed, wayf, alpha, width=1):
        if mask.sum() < 1: return
        r, c = roots(mask, count, seed); d = flow(wayf(NP[r, c]) + np.random.default_rng(seed).normal(0, .25, (count, 3)), r, c) * (length * np.random.default_rng(seed + 1).uniform(.5, 1.2, count))[:, None]
        a, b = du[r, c], dv[r, c]; aa, bb, ab, ad, bd = (a * a).sum(1), (b * b).sum(1), (a * b).sum(1), (a * d).sum(1), (b * d).sum(1); q = np.maximum(aa * bb - ab * ab, 1e-18); U, V = (ad * bb - bd * ab) / q, (bd * aa - ad * ab) / q
        rr = np.random.default_rng(seed + 2)
        for i in range(count):
            if abs(U[i]) + abs(V[i]) > 40: continue
            j = rr.uniform(.7, 1.25); X, Y = (c[i] + rr.random()) * S, (r[i] + rr.random()) * S
            pen.line([(X, Y), (X + U[i] * S, Y + V[i] * S)], fill=(*[int(min(255, max(0, h * j * 255))) for h in color], int(alpha * rr.uniform(.6, 1))), width=width)
    sides = scalp * (1 - smooth(8.85, 9.15, y)); fade = smooth(7.85, 8.8, y) * .85 + .10
    if extra: fade = mix(1., fade, F['fade'])
    under_hair = scalp * mix(fade, 1, smooth(8.7, 9.0, y)); wash = np.clip(blur(under_hair, 7), 0, 1) ** 1.25
    paint = mix(paint, np.array(H['side']) * mix(.62, .5, smooth(8.5, 8.9, y))[..., None] * (1 + .1 * n3[..., None]), wash[..., None] * mix(.58, .78, smooth(8.5, 8.9, y))[..., None]); 
    paint = mix(paint, np.array(H['beard']) * .62 * (1 + .1 * n3[..., None]), (blur(beard, 1.3) * (.6 if like == 'gatis' else .5))[..., None]); paint = mix(paint, np.array(H['brow']) * .8, (blur(brow, 1.6) * (.5 if like == 'gatis' else .5))[..., None])
    if who == 'arvids': paint = mix(paint, np.array([.55, .53, .50]) * (1 + .1 * n3[..., None]), (wash * .8)[..., None])
    stubble(under_hair, 26000, .0042, np.array(H['side']) * .62, 101, comb, 165); stubble(beard, 9000 if like == 'gatis' else 3500, .004, np.array(H['beard']) * .8, 102, beardflow, 150); stubble(brow, 1100, .006, H['brow'], 103, browflow, 190)
    if extra and F.get('stubble'): shade_ = beard_mask(ragged + [0, .03, 0], 'gatis') * headm * (1 - ear); k_ = F['stubble']; paint = mix(paint, np.array(H['beard']) * .8, (blur(shade_, 2.5) * .34 * k_)[..., None]); stubble(shade_, int(16000 * k_), .0016, np.array(H['beard']) * .7, 104, beardflow, 150)
    if like == 'tomass' and not extra: stubble(beard_mask(ragged, 'gatis') * headm * (1 - ear), 5200, .0009, (.42, .33, .27), 104, beardflow, 80)
    hand = ~headm; paint = np.where(hand[..., None], paint * np.array([.99, .965, .95]), paint)
    if who == 'gatis': paint = np.where(hand[..., None], paint * (1 - np.clip(n12 * .5 + n3 * .35 - .25, 0, 1)[..., None] * np.array([.07, .08, .085])), paint)   # oil in the creases
    paint[850:984, 640:820] *= np.array([.34, .22, .22])                                                                       # inside of the mouth
    plain = paint.copy(); top = np.asarray(ink.resize((ATLAS, 640), Image.LANCZOS)).astype(float) / 255; al = top[..., 3:]; paint[:640] = mix(paint[:640], np.where(al > .01, top[..., :3], 0), al)
    # the neck goes on from the colour of the head
    two = {}
    for i, q in enumerate(skin.pair): two.setdefault(q, []).append(i)
    px = lambda i: (int(np.clip((1 - skin.uv[i, 1]) * ATLAS, 0, ATLAS - 1)), int(np.clip(skin.uv[i, 0] * ATLAS, 0, ATLAS - 1))); near2 = blur(paint * hit[..., None], 4) / np.maximum(blur(hit.astype(float), 4), .05)[..., None]
    seam = [(px(min(q, key=lambda i: px(i)[0])), px(max(q, key=lambda i: px(i)[0]))) for q in two.values() if len(q) > 1]; seam = [(a, b) for a, b in seam if a[0] < 640 < b[0] and b[1] < 630]
    pa = np.array([P[b] for a, b in seam]); ga = np.clip([near2[a] / near2[b] for a, b in seam], .75, 1.3)
    rr, cc = np.nonzero(hit & ~headm); rr, cc = rr[(P[rr, cc, 1] > pa[:, 1].min() - .10) & (np.abs(P[rr, cc, 0]) < .25)], cc[(P[rr, cc, 1] > pa[:, 1].min() - .10) & (np.abs(P[rr, cc, 0]) < .25)]
    for lot in np.array_split(np.arange(len(rr)), max(1, len(rr) // 4000)):
        d = np.linalg.norm(P[rr[lot], cc[lot]][:, None] - pa[None], axis=-1); w = np.exp(-(d / .012) ** 2) + 1e-9 / (d ** 2 + 1e-5); g = (w[..., None] * ga[None]).sum(1) / w.sum(1, keepdims=True); paint[rr[lot], cc[lot]] *= 1 + (g - 1) * (1 - .5 * smooth(.01, .10, d.min(1)))[:, None]
    # In the picture the neck is squeezed into a strip some fifty dots high, and every dot would become a streak. Even it out sideways and give it spots worked out in space.
    strip = np.zeros(hit.shape, bool); strip[rr, cc] = True; strip[:int(ATLAS * .90)] = False
    def along(a, r=6): k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); return sum(q * np.roll(a, i - 3 * r, 1) for i, q in enumerate(k / k.sum()))
    even = along(paint * strip[..., None]) / np.maximum(along(strip * 1.), .05)[..., None]; spots = noise3(P, .0045, 81) * .012 + noise3(P, .014, 82) * .016; paint = np.where(strip[..., None], even * (1 + spots[..., None] * np.array([.7, 1.2, 1.3])), paint)
    # The picture of the skin is finer than the maps beneath it: hair roots and pores are drawn at its own size.
    big = lambda a, k=1.5: np.stack([np.asarray(Image.fromarray(a[..., i].astype('f4')).resize((int(a.shape[1] * k), int(a.shape[0] * k)), Image.BICUBIC)) for i in range(a.shape[-1])], -1)
    pink = spread(paint, hit); pink[:640] = spread(plain, hit)[:640]; skin_pic = big(pink); top = np.asarray(ink.resize((ATLAS * 3 // 2, 960), Image.LANCZOS)).astype(float) / 255; al = top[..., 3:]; skin_pic[:960] = mix(skin_pic[:960], np.where(al > .01, top[..., :3], 0), al)
    f1, f2 = noise(skin_pic.shape[:2], .8, 61)[..., None], noise(skin_pic.shape[:2], 2.2, 62)[..., None]; skin_pic *= 1 + (f1 * .012 + f2 * .012) * np.array([1, 1.5, 1.6]) * (1 - big(strip[..., None] * 1.))
    # height (red) and roughness (green)
    pores = np.clip(-noise((ATLAS, ATLAS), .7, 7) - .6, 0, 2); wr = np.zeros((ATLAS, ATLAS))
    for yy0, amp in ((8.60, 1.), (8.70, .9), (8.81, .7)): wr += amp * np.exp(-((y - yy0 - .025 * np.cos(ax * 6) + n12 * .008) / .011) ** 2) * (1 - smooth(.3, .52, ax)) * (z > 1)
    for ang in (-.5, -.12, .25): wr += .8 * np.exp(-((y - 8.17 - (ax - .47) * ang) / .008) ** 2) * band(ax, .49, .62, .02) * (z > .8)
    if extra: pores = pores * headm * (1 - .6 * F['soft'])
    fine_h = -.17 * pores - .24 * blur(wr, .7) + .03 * n3 + .05 * n1; fine_h += -.35 * lips * np.clip(np.sin(ax * 260 + n3 * 1.2), 0, 1) * .5; fine_h[~headm] = (.13 * n3 + .1 * n1)[~headm]; fine_h[strip] = spots[strip] * 4; bumps = np.clip(.62 + .3 * fine_h, 0, 1)
    oily = .5 * blob(0, 7.95, .13, .35, 1.3) + .4 * blob(.15, 8.65, .4, .16) + .3 * blob(.42, 7.95, .15, .1); rough = .53 - .19 * oily - .12 * lips + .05 * n3 * .5 + .22 * np.maximum(scalp * .7, beard * .6) + .06 * hand
    # Folds of a moving face, .5 is flat: red forehead and chin, green between the brows and below the mouth, blue around the eyes and beside the nose
    folds = creases(ax, x, y, z, n3, n12, who)[:640]
    detail = np.stack([bumps, np.clip(rough, .2, .95), ear * .9 * headm], -1)

    hand_pictures = hands(who, skin, paint, rough, heads, tails, frames) if not extra or man.get('hands') else {}

    # --- hair ribbons
    cards = Cards(M); g = like == 'gatis'; ytop = smooth(8.72, 8.98, y)
    def put(mask, n, seed, way, length, width, cells, color, lift, jitter=.22, soft=False, **kw):
        r, c = roots(mask, n, seed); rr = np.random.default_rng(seed + 9); d = flow(way(NP[r, c]) + rr.normal(0, jitter, (n, 3)), r, c); q = NP[r, c]
        val = lambda f: f(q) if callable(f) else f
        full = np.clip(mask[r, c] / max(.05, np.percentile(mask[mask > .02], 80)), 0, 1); part = np.random.default_rng(seed + 5).random(n) < .3
        cards.grow((r, c), d, val(length) * rr.uniform(.75, 1.15, n) * mix(.5, 1, full), width, cells, color, val(lift), full=np.clip(full * 1.25, .12, 1), soft=2 if soft else part.astype(int), seed=seed, **{a: val(b) for a, b in kw.items()})
    crown = lambda q: smooth(8.85, 9.2, q[:, 1]) * (1 - .6 * smooth(.35, .6, np.abs(q[:, 0])))
    inner = scalp * scalp_mask(ragged + [0, 0, .07], .06, 0., LINE)
    if extra: own_locks(who, F, put, scalp, beard, beardflow, H, NP, wig)
    elif g:
        put(inner * ytop, 560, 1, comb, lambda q: .011 + .010 * crown(q), .012, [0, 1, 2, 3, 4], np.array(H['top']) * .85, .25, .22, hug=.002, cap=.005, segments=2)
        put(scalp * ytop, 1060, 2, comb, lambda q: .013 + .027 * crown(q), .0074, [0, 1, 2, 5, 6, 7], H['top'], lambda q: .2 + .42 * crown(q) + .2 * smooth(1.0, 1.4, q[:, 2]), .17, hug=lambda q: .002 + .008 * crown(q), cap=lambda q: .004 + .013 * crown(q), segments=2, gravity=.12)
        put(scalp * smooth(8.95, 9.2, y), 170, 3, comb, .032, .006, [5, 6, 7, 12, 13], np.array(H['top']) * 1.15, .55, .2, soft=True, hug=.009, cap=.017, segments=2, gravity=.2)
        put(scalp * (1 - ytop * .8) * smooth(8.1, 8.6, y), 1450, 4, comb, lambda q: .0045 + .0065 * smooth(8.4, 8.85, q[:, 1]), .0058, [8, 9, 10, 11, 12, 13], H['side'], .14, .2, soft=True, hug=.001, segments=1)
        if hairy > .5: put(beard, 2700, 5, beardflow, lambda q: .0042 + .0055 * smooth(.95, 1.4, q[:, 2]) * (1 - smooth(7.25, 7.5, q[:, 1])), .0052, [8, 9, 10, 11], H['beard'], lambda q: .36 + .15 * smooth(1.0, 1.4, q[:, 2]), .3, soft=True, twist=.7, segments=1)
        if hairy > .5: put(beard * (y < 7.4), 350, 6, beardflow, .009, .0036, [12, 13], np.array(H['beard']) * 1.2, .5, .4, soft=True, twist=1.2, segments=1)
        if hairy > .5 or man.get('stache'): put(beard * (y > 7.52) * (z > 1.15) * (ax < .42), 560, 7, beardflow, .0068, .0044, [8, 9, 10, 11, 12], H['stache'], .24, .2, soft=True, gravity=.15, twist=.5, segments=1)
    else:
        put(inner * ytop, 750, 1, comb, lambda q: .014 + .016 * crown(q), .013, [0, 1, 2, 3, 4], np.array(H['top']) * .85, .2, .08, hug=.002, cap=.005, segments=2)
        put(scalp * ytop, 1050, 2, comb, lambda q: .015 + .030 * crown(q), .0115, [0, 1, 2, 3, 4, 5], H['top'], lambda q: .10 + .22 * crown(q) + .2 * smooth(1.0, 1.4, q[:, 2]), .07, hug=lambda q: .002 + .005 * crown(q), cap=lambda q: .004 + .007 * crown(q), segments=3, gravity=.12)
        put(scalp * smooth(8.95, 9.2, y), 170, 3, comb, .040, .006, [5, 6, 7, 12], np.array(H['top']) * 1.12, .25, .1, soft=True, hug=.006, cap=.010, segments=3, gravity=.15)
        put(scalp * (1 - ytop * .8) * smooth(8.0, 8.5, y), 1600, 4, comb, lambda q: .0055 + .008 * smooth(8.3, 8.85, q[:, 1]), .0060, [8, 9, 10, 11, 12, 13], H['side'], .1, .1, soft=True, hug=.001, segments=1)
        if hairy > .5: put(beard * (y < 7.45), 520, 5, beardflow, .0058, .0042, [8, 9, 10, 11, 12], H['beard'], .36, .3, soft=True, twist=.7, segments=1)
        if hairy > .5: put(beard * (y > 7.52) * (ax < .36), 330, 7, beardflow, .0050, .0036, [9, 10, 11, 12, 13], H['stache'], .24, .2, soft=True, twist=.5, segments=1)
    woman = man.get('sex') == 'female'
    put(brow, 200 if woman else 420 if extra else 560 if g else 330, 8, browflow, .0042 if woman else .0058 if g else .0055, .0032, [14, 15], np.array(H['brow']) * 1.25, .06, .07, soft=True, segments=1, twist=.35)
    if who == 'gatis':   # sparse hair on the forearms, more on the outside, lying towards the little finger
        for i, s in enumerate(('Left', 'Right')):
            fore = frames[BONES.index(s + 'ForeArm')]; t = (P - heads[BONES.index(s + 'ForeArm')]) @ fore[:, 1]; step = np.maximum(np.linalg.norm(du, axis=-1), np.linalg.norm(dv, axis=-1)); arm = hit & ~headm & (WM[..., BONES.index(s + 'ForeArm')] > .6); w = arm * np.linalg.norm(np.cross(du, dv), axis=-1) * (step < 2 * np.median(step[arm])) * smooth(.02, .09, t) * (1 - smooth(.20, .25, t)) * smooth(-.7, .5, -N @ fore[:, 2]); w = w.reshape(-1); rr = np.random.default_rng(60 + i)
            q = rr.choice(w.size, 110, p=w / w.sum()); r, c = q // ATLAS, q % ATLAS; cards.grow((r, c), flow(np.array([0, -.55, 0]) + fore[:, 1] * .8 + rr.normal(0, .22, (110, 3)), r, c), rr.uniform(.008, .014, 110), .0068, [6, 7, 12, 13], np.array(H['beard']) * 1.3, .32, full=.4, soft=2, segments=1, seed=62 + i, twist=.9)
    if man.get('wig'):
        f = Fitted('sys/hair/' + man['wig']); q = picture(next((SRC / 'sys/hair' / man['wig']).glob('*_diffuse.png')).relative_to(SRC), (512, 512), mode='RGBA'); over_wig(cards, who, own_wig(who, f.at(v), eyes), f, q[..., 3], q[..., :3].mean(-1), f.weights(W), np.array(H['top']) * 1.3)
    hair = cards.mesh(); lash = Fitted('sys/eyelashes/eyelashes01')
    up = [f for f in lash.faces if lash.at(v)[[p for p, _ in f], 1].mean() > eyes[0][1]]; lm = Mesh('lash', 'hair').polygons(lash.at(v), np.stack([lash.uv[:, 0] * .5 + .5, lash.uv[:, 1]], 1), up, lash.weights(W), {n: lash.move(m) for n, m in morphs.items()})
    ln, lc = unit(lm.points[lm.pair] - eyes[(lm.points[lm.pair][:, 0] < 0).astype(int)]), np.broadcast_to(np.array([.20, .15, .12, 1]), (len(lm.pair), 4))
    lp = lm.pair; lm.points, lm.skin, lm.morphs, lm.pair = lm.points[lp], lm.skin[lp], {n: d[lp] for n, d in lm.morphs.items()}, np.arange(len(lp))
    lm.normal, lm.color, lm.material = ln, lc, 'lash'

    # --- mouth, clothes, small things
    teeth = Fitted('sys/teeth/teeth_base'); tongue = Fitted('sys/tongue/tongue01'); mouth = jaws(teeth.at(v), {n: teeth.move(m) for n, m in morphs.items() if n in ('jaw', 'seal', 'tongue', 'bite')}, v[np.argmin(np.linalg.norm(neutral - [0, 7.512, 1.571], axis=1))], rng)
    back = mouth.color; mouth.join(Mesh('t', 't').polygons(tongue.at(v), tongue.uv * [.5, 1] + [.5, 0], tongue.faces, tongue.weights(W), {n: tongue.move(m) for n, m in morphs.items() if n in mouth.morphs}))
    q = mouth.points[mouth.pair][len(back):]; mouth.color = np.concatenate([back, (np.array([[1., .93, .93]]) * mix(.10, .8, smooth(mix(q[:, 2].min(), q[:, 2].max(), .35), q[:, 2].max(), q[:, 2]))[:, None])])
    if extra: own_shoes(man, wear, cloth, heads)
    shoes = Mesh('shoes', 'leather').polygons(cloth[1], wear[1].uv, wear[1].faces, drape[1]); thin(shoes, 1700 if like == 'gatis' else 1500)
    if who == 'gatis': boots(shoes, v, W, heads)
    if extra: suit = Mesh('clothes', 'cloth').polygons(*own_edges(who, wear[0].faces, wear[0].uv, cloth[0], drape[0], drop[1], heads))
    meshes = [skin, hair, lm, mouth, suit, shoes]
    if not g and not extra: meshes += [*glasses(eyes, skin.points), ring(heads, tails, v, W)]
    if extra and len(meshes[4].tris) > 7900: thin(meshes[4], 7900 if 'suit' not in man else 8600)
    if man.get('glasses'): meshes += [*glasses(eyes, skin.points, .62)]
    if man['clothes' if extra else 'height'] == 'female_elegantsuit01': meshes.append(Mesh('tights', 'leather').polygons(v, np.full((len(BASE_UV), 2), (.92, .87)), legs, W))
    if man.get('wig'):   # a whole head of hair from the CC0 assets, on the head alone but for its long ends
        f = Fitted('sys/hair/' + man['wig']); ww = f.weights(W); wig = Mesh('wig', 'wig').polygons(own_wig(who, f.at(v), eyes), f.uv, f.faces, ww); meshes.append(wig)

    tip = np.linspace(1, 0, 512)[:, None, None]; nv, nu = noise((512, 256), 2, 51)[..., None], blur(noise((512, 256), 1.2, 52), 1.5)[..., None]   # enamel: warm at the neck, clear at the edge
    enamel = mix(np.array([.80, .72, .61]), np.array([.88, .87, .84]), smooth(0, .45, tip)); enamel = mix(enamel, np.array([.84, .82, .78]), smooth(.82, 1., tip) * .7) * (1 + .02 * nu + .012 * nv)
    enamel[:, 160:] = (np.array([.74, .41, .39]) * (1 + .07 * nu + .05 * nv))[:, 160:]
    mouth_pic = np.concatenate([enamel, picture('sys/tongue/tongue01/tongue01_diffuse.png', (256, 512)) * [.9, .85, .85]], 1); pictures = {**garment_pictures, **hand_pictures}
    images = {'skin': webp(skin_pic, 80), 'detail': webp(spread(detail, hit), 80), 'folds': webp(folds, 82), 'hair': webp(strand_atlas(), 80), 'mouth': webp(mouth_pic, 75), **pictures}
    small = lambda a, n: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).resize((n, n), Image.LANCZOS)).astype(float) / 255
    if extra:
        images = {'skin': webp(skin_pic, 76), 'detail': webp(small(spread(detail, hit), 512), 74), 'folds': webp(folds[::2, ::2], 78), 'hair': webp(strand_atlas(F.get('lash', 'eyelashes01')), 58), 'mouth': webp(mouth_pic[::2, ::2], 66), **pictures}
        if man.get('wig'):
            q = picture(next((SRC / 'sys/hair' / man['wig']).glob('*_diffuse.png')).relative_to(SRC), (512, 512), mode='RGBA'); q[..., :3] = np.clip(q[..., :3].mean(-1, keepdims=True) / max(.05, q[..., :3][q[..., 3] > .5].mean()) * np.array(H['top']), 0, 1); images['wig'] = webp(q, 72)
    local = [heads[i] - heads[p] if p >= 0 else heads[i] for i, p in enumerate(parents)]
    rest = [(frames[p].T if p >= 0 else np.eye(3)) @ frames[i] for i, p in enumerate(parents)]; at = [frames[p].T @ d if p >= 0 else d for d, p in zip(local, parents)]
    info = dict(name=who, height=man['height'], morphs=SHAPES, bones=[[b, p, *a.round(5).tolist(), *quat(q).round(6).tolist()] for b, p, a, q in [*zip(BONES, parents, at, rest), *((b, *[q[BONES.index(b[:-4])] for q in (parents, at, rest)]) for b in HELP)]],
                eyes=[[*(frames[BONES.index('Head')].T @ (e - heads[BONES.index('Head')])).round(5).tolist(), round(float(r), 5)] for e, r in zip(eyes, radii)], iris=man.get('iris', [.36, .42, .47] if g else [.33, .38, .39]))
    if extra: info['look'] = dict(rest=F['rest'], soft=F['soft'], **({'frame': F['frame']} if 'frame' in F else {}))
    if len(sys.argv) > 3: Image.fromarray((np.clip(paint, 0, 1) * 255).astype('u1')).save(Path(sys.argv[3]) / f'skin_{who}.png')
    for m in meshes: m.skin = helped(m.points, m.skin, heads, frames)
    pack(OUT / f'{who}.bin', info, meshes, images)

def creases(ax, x, y, z, n3, n12, who):
    """Grooves with a soft roll on both sides, drawn in the neutral head, broken up a little and mixed with the lines of the old man's skin."""
    out = np.zeros((*ax.shape, 3)); wob = n12 * .008 + noise(ax.shape, 7, 43) * .0018
    def line(ch, pts, width, depth, front=1., both=True, fade=.22, roll=0.):   # roll: the skin on the right hand of the way swells over the groove, the other side runs out softly
        pts = np.array(pts, float); q = np.array([np.interp(np.linspace(0, len(pts) - 1, 24), np.arange(len(pts)), pts[:, i]) for i in (0, 1)]).T; q = np.stack([blur(np.pad(q[:, i], 8, 'reflect', reflect_type='odd')[None], 2.)[0, 8:-8] for i in (0, 1)], 1)
        X = ax if both else x; box = (X > q[:, 0].min() - .12) & (X < q[:, 0].max() + .12) & (y > q[:, 1].min() - .12) & (y < q[:, 1].max() + .12) & (z > front); px, py = (X + wob)[box], (y + wob)[box]; best = np.full(px.shape, 9.); at = np.zeros(px.shape); hand = np.zeros(px.shape)
        for i in range(23):
            a, d = q[i], q[i + 1] - q[i]; t = np.clip(((px - a[0]) * d[0] + (py - a[1]) * d[1]) / max(d @ d, 1e-9), 0, 1); e = np.hypot(px - a[0] - t * d[0], py - a[1] - t * d[1]); m = e < best; best[m] = e[m]; at[m] = (i + t[m]) / 23; hand[m] = np.sign(d[1] * (px - a[0]) - d[0] * (py - a[1]))[m]
        k = smooth(0, fade, at) * smooth(0, fade, 1 - at); w = width * (.6 + .4 * k); over = hand > 0
        plain = -np.exp(-(best / w) ** 2) + .42 * np.exp(-((best - 2.1 * w) / (1.5 * w)) ** 2); lap = np.where(over, -np.exp(-(best / w) ** 2) + .75 * np.exp(-((best - 3.2 * w) / (2.4 * w)) ** 2), -np.exp(-best / (2.6 * w))); out[..., ch][box] += depth * k * mix(plain, lap, roll)
    dice = np.random.default_rng(5 if who == 'gatis' else 8)
    for yy, d, r in ((8.525, .26, .40), (8.605, .46, .50), (8.70, .54, .48), (8.795, .38, .40)):                                    # forehead: each brow lifts its own bow, no two alike
        for g in (-1, 1):
            q = [(g * x_, yy + h + dice.normal(0, .007)) for x_, h in ((-.05 + dice.normal(0, .04), -.006), (.10, 0), (.24, .012), (r - .08, .010), (r + .03 + dice.normal(0, .04), -.012))]; line(0, q, .015, d * dice.uniform(.65, 1.1), 1., False, .3)
        if dice.random() < .7: c0 = dice.uniform(-.3, .3); line(0, [(c0 - .13, yy + .042), (c0, yy + .048), (c0 + .12, yy + .040)], .010, .22, 1., False, .4)
    line(0, [(-.2, 7.30), (0, 7.325), (.2, 7.30)], .018, .55, 1.1, False)                                                        # above the chin
    dimples = np.clip(noise(ax.shape, 4, 41), -1.6, 1.2) * np.exp(-(ax / .17) ** 4 - ((y - 7.17) / .11) ** 4) * (z > 1.1); out[..., 0] += dimples * .3
    line(1, [(.055, 8.28), (.060, 8.35), (.072, 8.42), (.078, 8.49)], .020, .62, 1., True, .4); line(1, [(.125, 8.33), (.122, 8.40), (.14, 8.46)], .016, .28, 1., True, .4)   # between the brows
    line(1, [(-.09, 8.235), (0, 8.225), (.09, 8.235)], .012, .7, 1.2, False); line(1, [(.06, 8.16), (.10, 8.12), (.155, 8.10)], .009, .45, 1.2); line(1, [(.05, 8.10), (.10, 8.065), (.15, 8.05)], .009, .35, 1.2)
    line(1, [(.33, 7.475), (.362, 7.40), (.375, 7.30), (.36, 7.22)], .018, .55, 1., True, .35, .7)                                                   # below the corners of the mouth
    for a, b, d in (((.525, 8.225), (.66, 8.315), .34), ((.54, 8.195), (.70, 8.235), .50), ((.535, 8.165), (.70, 8.145), .52), ((.52, 8.135), (.665, 8.065), .42), ((.49, 8.105), (.60, 8.01), .3)):
        line(2, [a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .006), b], .0085, d, .7, True, .35)
    line(2, [(.15, 8.10), (.22, 8.055), (.32, 8.04), (.43, 8.065), (.50, 8.10)], .012, .55); line(2, [(.16, 8.06), (.24, 8.005), (.35, 7.99), (.46, 8.02)], .012, .35)
    line(2, [(.175, 7.93), (.225, 7.87), (.295, 7.77), (.355, 7.64), (.385, 7.54), (.385, 7.45)], .017, .8, 1., True, .4, 1.)            # beside the nose, down past the mouth
    line(2, [(.47, 7.72), (.50, 7.62), (.50, 7.50), (.46, 7.40)], .026, .22, .9)
    old = skin_picture('sys/skins/old_caucasian_male/old_lightskinned_male_diffuse.png').mean(-1); old = np.clip((old - blur(old, 9)) * 7, -.6, .5)
    where = np.stack([band(y, 8.45, 8.9, .05) * (ax < .55), band(y, 8.26, 8.5, .04) * smooth(.24, .14, ax) * .6, band(y, 7.9, 8.36, .04) * smooth(.40, .50, ax) * (ax < .85) + band(y, 7.95, 8.09, .02) * (ax < .5) * .6], -1) * (z > .6)[..., None]
    return np.clip(.5 + .5 * out + .5 * old[..., None] * where * [.5, .5, .45], 0, 1)

# --- hands -------------------------------------------------------------------
HANDS = 1024
def hands(who, m, paint, rough0, heads, tails, frames):
    """Gives the hands a picture of their own, one for both: nails, creases, tendons and what the work left on them."""
    x, y = m.uv[:, 0] * ATLAS, (1 - m.uv[:, 1]) * ATLAS; a, b = CHARTS[0]; fingers = m.skin[:, [i for i, n in enumerate(BONES) if 'Hand' in n]].sum(1)[m.pair]; mine = (x > b[0]) & (x < b[2]) & (y > b[1] - 1) & (y < b[3]) & (fingers > .1); on = mine[m.tris].all(1); m.tris = np.concatenate([m.tris[~on], m.tris[on]]); m.split = int((~on).sum())
    sx, sy = a[0] + (x - b[0]) / (b[2] - b[0]) * (a[2] - a[0]), a[1] + (y - b[1]) / (b[3] - b[1]) * (a[3] - a[1]); left = m.points[m.pair][:, 0] > 0; from_ = m.uv.copy(); used = np.zeros(len(m.uv), bool); used[m.tris[m.split:]] = True
    m.uv = m.uv.copy(); m.uv[used] = np.stack([(np.where(left, sx, 2303 - sx) - 1160) / 411, 1 - (sy - 1630) / 411], 1)[used]; t = m.tris[m.split:]; t = t[left[t].all(1)]; S = (HANDS, HANDS)
    n = point_normals(m.points, m.pair[m.tris]); gu, gv = fc.slopes(m.points[m.pair], m.uv, t); names = [i for i, k in enumerate(BONES) if k.startswith('LeftHand')]; P, N, F, W, GU, GV, hit = fc.fill(m.uv[t], t, HANDS, m.points[m.pair[t]], n[m.pair[t]], from_[t], m.skin[m.pair[t]][..., names], np.repeat(gu[:, None], 3, 1), np.repeat(gv[:, None], 3, 1)); N = unit(N)
    X, Y = np.clip(F[..., 0] * ATLAS - .5, 0, ATLAS - 2), np.clip((1 - F[..., 1]) * ATLAS - .5, 0, ATLAS - 2); i, j = X.astype(int), Y.astype(int); fx, fy = (X - i)[..., None], (Y - j)[..., None]; pick = lambda q: mix(mix(q[j, i], q[j, i + 1], fx), mix(q[j + 1, i], q[j + 1, i + 1], fx), fy)
    skin = pick(paint)
    # the wrist: the two charts of the old picture differ a little in colour
    two = {}; [two.setdefault(k, []).append(i) for i, k in enumerate(m.pair)]; spot = lambda i: paint[int(np.clip((1 - from_[i, 1]) * ATLAS, 3, ATLAS - 4)) - 3:, int(np.clip(from_[i, 0] * ATLAS, 3, ATLAS - 4)) - 3:][:7, :7].reshape(-1, 3).mean(0); step = np.array([(spot(a), spot(b)) for q in two.values() for a in q for b in q if used[a] and not used[b]]); step = step[:, 1].mean(0) / step[:, 0].mean(0)
    at = lambda b: BONES.index('Left' + b); H = heads[at('Hand')]; palm = frames[at('Hand')][:, 2]; back = smooth(-.1, .55, -N @ palm); n1, n3, n12 = noise(S, 1., 71), noise(S, 3.5, 72), noise(S, 16, 73); n40 = noise(S, 40, 74)
    along = unit(heads[at('HandMiddle1')] - H); long = np.linalg.norm(heads[at('HandMiddle1')] - H); across = heads[at('HandPinky1')] - heads[at('HandIndex1')]; across = across - (across @ along) * along; wide = np.linalg.norm(across); across /= wide
    u, l = ((P - heads[at('HandIndex1')]) @ across) / wide, ((P - H) @ along) / long; skin = skin * step ** smooth(.75, -.05, l)[..., None]; calm = blur(spread(skin, hit, 40), 14); skin = skin + (calm[hit].mean(0) - calm) * (.6 * smooth(-.05, .5, l))[..., None]; body = W[..., [k for k, i in enumerate(names) if BONES[i] == 'LeftHand']].sum(-1); h = np.zeros(S); red = np.zeros(S); crease = np.zeros(S); shine = np.zeros(S); line = lambda d, w: np.exp(-(d / w) ** 2)
    nail, rim = np.zeros(S), np.zeros(S); keep = np.array([1.12, .80, .68]); g = who == 'gatis'
    for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
        ids = [at(f'Hand{f}{k}') for k in (1, 2, 3)]; own = W[..., [names.index(i) for i in ids]].sum(-1); mask = smooth(.35, .65, own); size = 1.25 if f == 'Thumb' else .82 if f == 'Pinky' else 1.
        for k, i in enumerate(ids):
            fold = frames[i][:, 2]; t = (P - heads[i]) @ frames[i][:, 1]; side = (P - heads[i]) @ frames[i][:, 0]; top = smooth(.05, .6, -N @ fold); low = smooth(.05, .6, N @ fold); bow = 22 * side ** 2; near = smooth(.018, .012, np.linalg.norm(P - heads[i], axis=-1))
            if k:                                                                                      # wrinkles over the knuckle, a fold on the inside
                for o, amp in (((-.0052, .5), (-.0026, .85), (0, 1.), (.0025, .8), (.0050, .45)) if k == 1 else ((-.0022, .7), (0, .9), (.0021, .6))): crease += amp * .75 * line(t - o * size + (bow if o > 0 else -bow) * .6 + n3 * .00035 + n12 * .0003, .00055) * top * near * mask * (1 - smooth(.004, .0095, np.abs(side)))
                red += .5 * line(t, .008) * top * near * mask
            else: red += .55 * np.exp(-(((P - heads[i]) ** 2).sum(-1)) / .013 ** 2) * back
            for o, amp in ((-.0012, .8), (.0014, .7)) if k == 1 else ((0, 1.),): crease += amp * line(t - o - (.004 if k == 0 else 0) + n3 * .0003, .00055) * low * near * (mask if k else 1)
        i = ids[2]; L = np.linalg.norm(tails[i] - heads[i]); y_, x_, z_ = frames[i][:, 1], frames[i][:, 0], frames[i][:, 2]; Q = P - heads[i]; t = Q @ y_; tip = (W[..., names.index(i)] > .55) & hit; end = np.percentile(t[tip], 99.7); side = Q @ x_; top = -N @ z_; far = tip & (top > .3) & (t > end * .35)
        mid = side[far].mean(); half = np.percentile(np.abs(side[far] - mid), 97) * .86; start = end * (.50 if f != 'Thumb' else .44); stop = end * .985; c, r = (start + stop) / 2, (stop - start) / 2; e = (np.abs((side - mid) / half) ** 2.6 + np.abs((t - c) / r) ** 3.4) ** (1 / 2.6); plate = smooth(1.04, .96, e) * smooth(.0, .25, top) * tip
        nail = np.maximum(nail, plate); rim = np.maximum(rim, line(e - 1.05, .055) * tip * smooth(.1, .4, top) * smooth(stop + .002, stop - .002, t)); moon = smooth(.0, -.0011, np.hypot((side - mid) * .8, t - start + .0005) - .0036 * size) * plate; free = smooth(stop - .0016, stop - .0008, t + 40 * (side - mid) ** 2 * 0) * plate
        skin = mix(skin, np.array([.86, .62, .54]) * (1 + .03 * n3[..., None]), plate[..., None] * .85); skin = mix(skin, np.array([.92, .76, .68]), moon[..., None] * .5); skin = mix(skin, np.array([.88, .82, .72]) if not g else np.array([.62, .55, .46]), free[..., None] * .75)
        h += plate * (.00022 - .00012 * ((side - mid) / half) ** 2) + plate * .000012 * np.sin(side / .00055 + n3); shine += plate
        if f != 'Thumb':                                                                               # the tendon to the knuckle, on the back of the hand
            a_, b_ = mix(H, heads[ids[0]], .25), heads[ids[0]]; d = unit(b_ - a_); s = np.clip((P - a_) @ d / np.linalg.norm(b_ - a_), 0, 1); off = np.linalg.norm((P - a_) - ((P - a_) @ d)[..., None] * d - ((P - a_) @ palm)[..., None] * palm * .9, axis=-1); h += .00055 * line(off, .0021) * smooth(0, .45, s) * (1 - smooth(.92, 1.0, s)) * back * smooth(.4, .8, body)
    # veins on the back, the big lines of the palm
    warp = u + .10 * n40 + .03 * n12; vein = sum(line(warp - (c + b * (l - .5) + .10 * np.sin(l * 5 + c * 9)), .026) for c, b in ((.12, .25), (.52, -.35), (.86, .2))) * back * smooth(.05, .25, l) * (1 - smooth(.7, .92, l)) * smooth(.4, .8, body); h += .00038 * vein; skin *= 1 - vein[..., None] * np.array([.10, .035, .02])
    inside = smooth(.1, .6, N @ palm) * smooth(.3, .7, body); w_ = n12 * .010
    palm_lines = line(l - (.60 + .16 * u - .55 * np.clip(u, 0, 1) ** 2) + w_, .011) * smooth(-.35, -.1, u) * (1 - smooth(.75, 1.0, u)) + line(l - (.90 - .42 * np.clip(u - .15, 0, 2) + .25 * np.clip(u - .3, 0, 1) ** 2) + w_, .011) * smooth(.05, .3, u) + line(np.hypot((u + .28) * .95, (l - .30)) - .43 + w_, .012) * (u > -.3) * smooth(.0, .15, l) + .45 * line(np.abs(l - .02) - .02 + w_, .012)
    crease += palm_lines * inside * .7; red += .35 * inside + .30 * smooth(.02, .0, np.abs(l - 1.0)) * 0
    crease = np.clip(crease, 0, 1.2); h -= .00030 * crease; h += (.000016 * n1 + .00004 * n3) * (1 - shine); h -= .00016 * rim
    skin = skin * (1 - np.clip(red, 0, 1)[..., None] * np.array([.02, .10, .10])); skin = skin * (1 - (np.clip(crease, 0, 1) * (1 - shine))[..., None] * np.array([.10, .17, .18])) * (1 - .45 * rim[..., None] * np.array([.6, 1, 1])); skin *= (1 + (.016 * n1 + .022 * n3 + .02 * n12) * (1 - shine))[..., None]
    if g:   # a mechanic: black oil stays in the folds and round the nails, and wears off the rest
        dirt = np.clip(crease, 0, 1) * np.clip(.30 + .25 * n12, .05, .6) + rim * .5 + np.clip(n3 * .30 + n12 * .38 - .42, 0, .55) * smooth(.2, 1.1, l) * .75; skin = mix(skin, np.array([.13, .10, .085]), (np.clip(dirt, 0, 1) * .72)[..., None])
    sx_, sy_ = fc.bake(N, N, GU, GV, h); r = pick(rough0[..., None])[..., 0]; r = mix(r, .30 if not g else .42, np.clip(shine, 0, 1)) + .05 * crease; nm = np.stack([sx_ * .5 + .5, sy_ * .5 + .5, np.clip(r, .1, .95)], -1); skin, nm = spread(skin, hit, 10), spread(nm, hit, 10)
    if len(sys.argv) > 3: Image.fromarray((np.clip(skin, 0, 1) * 255).astype('u1')).save(Path(sys.argv[3]) / f'hand_{who}.png'); Image.fromarray((np.clip(nm, 0, 1) * 255).astype('u1')).save(Path(sys.argv[3]) / f'handn_{who}.png')
    return {'hand': webp(skin, 82), 'handn': webp(nm, 80)}

# --- clothes -----------------------------------------------------------------
CLOTH = 1536
def thread(at, along, limbs, field):
    """How much longer a thread is than the way it covers. `field(at)`: extra along the limb and around it, by place."""
    ax = np.zeros_like(at) + [0, 1., 0]
    for o, y, r in limbs: m = (np.abs(at[:, 0]) > r) & (np.sign(at[:, 0]) == np.sign(o[0])); ax[m] = y
    a, b = field(at); c = ((along * ax).sum(1)) ** 2; return 1 + a * c + b * (1 - c)

def dress(who, wear, p, w, body, heads, frames, shoes, shoe_faces, skin_head):
    """The garment as a mesh with folds and hems, and its pictures."""
    at = BONES.index; tomass = who == 'tomass'; g = fc.Grid(wear.faces, wear.uv); lab = g.islands(len(p)); big = np.bincount(lab)[lab].astype(float); bump = np.zeros_like(p); knobs = list(buttons(g, p, w, lab, big)) if tomass else []
    whole = body[:13380]; skin = whole + skin_head[:, None] * [0, 0, 50.]; bt = np.array([[f[0][0], f[i][0], f[i + 1][0]] for f in BODY for i in range(1, len(f) - 1)]); bn = fc.normals(whole, bt)
    st = np.array([[f[0][0], f[i][0], f[i + 1][0]] for f in shoe_faces for i in range(1, len(f) - 1)]); solid, solid_n = np.concatenate([skin, shoes]), np.concatenate([bn, fc.normals(shoes, st)])
    arms = [(heads[at(s + 'Arm')], frames[at(s + 'Arm')][:, 1], abs(heads[at(s + 'Arm')][0]) + .02) for s in ('Left', 'Right')]; elbow, knee, hip = heads[at('LeftForeArm')], heads[at('LeftLeg')][1], heads[at('LeftUpLeg')][1]
    if not tomass:   # the collar lies on the neck, not in it
        i, _ = fc.nearest(p, skin); d = ((p - skin[i]) * bn[i]).sum(1); own = (p[:, 1] > arms[0][0][1] - .04) & (np.abs(p[:, 0]) < .16) & (big > 1000) & (big < 1200); p = p + bn[i] * (np.clip(.007 - d, 0, .03) * own)[:, None]
    def finer(steps):
        """Every piece on its own: (which, how often)."""
        nonlocal g, p, w, big, bump; parts = []
        for want, times in steps:
            h, *x = g.only(want[g.p[g.at]]), p, w, big[:, None], bump
            for _ in range(times): h, *x = h.finer(*x)
            parts.append((h, x))
        g, sets = parts[0]
        for h, x in parts[1:]: g = fc.join(g, len(sets[0]), h, len(x[0])); sets = [np.concatenate(q) for q in zip(sets, x)]
        p, w, big, bump = sets
        used, g.p = np.unique(g.p, return_inverse=True); g.p = g.p.reshape(-1); p, w, big, bump = p[used], np.clip(w[used], 0, None), np.round(big[used, 0]), bump[used]; w = w / w.sum(1, keepdims=True); g.link()
    def fall(more, bend, steps, keep, seed):
        """One round of the simulation, with the rules for every part of the garment."""
        n0 = len(p); uv = np.zeros((n0, 2)); uv[g.p] = g.uv[g.t]; px, py = uv[:, 0], 1 - uv[:, 1]; pid, _, tri = g.triangles(); tri = pid[tri]; n = fc.normals(p, tri); rim = np.zeros(n0, bool); rim[g.edges[g.use == 1]] = True
        i, _ = fc.nearest(p, solid); wall, face = solid[i], solid_n[i]; d0 = ((p - wall) * face).sum(1); low, high = np.where(d0 > .004, np.maximum(.0025, d0 * (.82 if tomass else .5)), d0), d0 + .03; low[i >= len(skin)] = np.maximum(low[i >= len(skin)], .007); high = np.maximum(high, low + .01); hold = np.full(n0, keep)
        inner = (big > 700) & (big < 3000) if tomass else (px > .3) & (px < .7) & (py < .36) & (big < 1.5e3) & (big > 100); outer = big > 3000 if tomass else ~inner & (big > 100)
        # Two layers: the upper one presses on the lower one and cannot sink into it.
        a, b = np.nonzero(inner)[0], np.nonzero(outer)[0]; j, _ = fc.nearest(p[a], p[b]); d = p[b][j] - p[a]; up = (d * n[a]).sum(1); side = np.linalg.norm(d - up[:, None] * n[a], axis=1); under = (1 - smooth(.008, .030, side)) * (up > -.004)
        high[a] = d0[a] + mix(.025, -.0015, under); hold[a] = np.maximum(hold[a], .4 * smooth(.5, 1, under)); j, d = fc.nearest(p[b], p[a]); low[b] = np.where(d < .03, d0[b] - .0005, low[b])
        near = lambda who, to, close, away, most: np.maximum(hold[who], most * (1 - smooth(close, away, fc.nearest(p[who], p[to])[1])))
        if tomass:
            lapel = outer & (py < .15); hold[big < 1000] = 1; t = a[big[a] < 1000]; hold[t] = 1 - .9 * under[big[a] < 1000]; high[t] -= .003 * under[big[a] < 1000]; hold[outer] = near(outer, lapel, .01, .05, .5); hold[big > 700] = near(big > 700, rim & (big > 700), 0, .035, .03) * np.where(p[big > 700, 1] < .2, .5, 1); hold[outer] = np.maximum(hold[outer], .003)
            def field(q):
                y, x = q[:, 1], np.abs(q[:, 0]); sleeve = x > arms[0][2]; k = np.clip(np.linalg.norm(q - elbow * np.stack([np.sign(q[:, 0]), y * 0 + 1, y * 0 + 1], 1), axis=1) / .13, 0, 1); leg = y < hip - .12
                a = np.where(sleeve, .030 + .06 * (1 - k), np.where(leg, .012 + .04 * (1 - smooth(.10, .30, y)) + .03 * np.exp(-((y - knee) / .09) ** 2), .014)); a = a * smooth(.05, .12, np.linalg.norm(np.stack([x, y, q[:, 2]], 1) - arms[0][0] + [0, .11, 0], axis=1)); return more * a, more * np.where(sleeve, .02, .008)
        else:
            strap = outer & ((px > .4) & (px < .55) & (py > .46) & (py < .84) | (px < .28) & (py < .2)); hold[big < 100] = 1; hold[outer] = near(outer, strap, .004, .03, .6); hold[strap] = 1; hold[big > 100] = near(big > 100, rim & (big > 100), 0, .03, .02); low[inner] = np.maximum(low[inner], np.minimum(.006, d0[inner]))
            hold[inner] = near(inner, inner & rim & (np.abs(p[:, 0]) < .13) & (p[:, 1] > arms[0][0][1] - .05), .015, .05, .5)
            def field(q):
                y, x = q[:, 1], np.abs(q[:, 0]); sleeve = x > arms[0][2]; leg = y < hip; a = np.where(sleeve, .08, np.where(leg, .022 + .055 * (1 - smooth(.10, .34, y)) + .04 * np.exp(-((y - knee) / .10) ** 2) + .03 * smooth(hip - .16, hip, y), .06)); return more * a, more * np.where(sleeve, .05, np.where(leg, .02, .025))
        return fc.drape(g, p, lambda m, d: 1 + (thread(m, d, arms, field) - 1) * smooth(.02, .10, fc.nearest(m, p[rim])[1]), hold, wall, face, low, high, bend, steps, seed=seed)
    # The fall takes most of the time of the build, and changes only with the body, the cloth or the rules: kept in .work.
    work = Path(__file__).resolve().parent.parent / '.work/drebes'; key = hashlib.sha256(repr([a.astype('f4').tobytes() for a in (p, w, wear.uv, np.round(skin[~skin_head], 5), shoes, heads[:22], frames[:22])]).encode() + inspect.getsource(dress).encode() + inspect.getsource(fc).encode()).hexdigest()[:16]; store = work / f'{who}-{key}.npz'
    if store.exists():
        k = np.load(store); p, q, w, big, bump = (k[a] for a in ('p', 'q', 'w', 'big', 'bump')); g = fc.Grid.__new__(fc.Grid); g.p, g.t, g.n, g.at, g.uv = (k['g_' + a] for a in ('p', 't', 'n', 'at', 'uv')); g.link()
    else:
        finer([(big > 3000, 0), ((big > 1000) & (big < 3000), 1), (big < 1000, 0)] if tomass else [(big > 0, 1)]); smoothest = p
        p = fall(1., .8, 420, .0015, 1)
        if tomass:   # both legs share one picture
            t = (big > 1000) & (big < 3000); a, b = np.nonzero(t & (smoothest[:, 0] < 0))[0], np.nonzero(t & (smoothest[:, 0] >= 0))[0]; j, _ = fc.nearest(smoothest[a] * [-1, 1, 1], smoothest[b]); p = p.copy(); p[a] = p[b][j] * [-1, 1, 1]
        bump = p - smoothest
        finer([(big > 700, 1), (big < 700, 0)] if tomass else [(big > 0, 1)])
        q = fall(.18, .5, 120, .01, 2); bump = bump + q - p
    work.mkdir(parents=True, exist_ok=True); [old.unlink() for old in work.glob(who + '-*.npz')]; np.savez(store, q=q, p=p, w=w, big=big, bump=bump, **{'g_' + k: getattr(g, k) for k in ('p', 't', 'n', 'at', 'uv')})
    uv = np.zeros((len(p), 2)); uv[g.p] = g.uv[g.t]; px, py = uv[:, 0], 1 - uv[:, 1]; pid, _, tri = g.triangles(); tri = pid[tri]
    # what other cloth always covers can go
    if tomass: lost = (big > 1000) & (big < 3000) & (p[:, 1] > p[big > 3000, 1].min() + .17) | (big == 289)
    else:
        lost = np.zeros(len(p), bool); a, b = np.nonzero((px > .3) & (px < .7) & (py < .36) & (big > 100))[0], np.nonzero(((px < .3) | (px > .7) | (py > .36)) & (big > 100))[0]; n = fc.normals(q, tri); j, _ = fc.nearest(q[a], q[b]); d = q[b][j] - q[a]; up = (d * n[a]).sum(1)
        out = (np.linalg.norm(d - up[:, None] * n[a], axis=1) > .012) | (up < -.004); lost[a] = fc.nearest(q[a], q[a][out])[1] > .035
    # hems, then as few triangles as the outline allows
    n = fc.normals(q, tri); thick = np.full(len(p), .0032 if tomass else .003); deep = np.full(len(p), .008)
    if tomass: thick[(big < 700) | (big > 3000)] = 0
    else: strap = (px > .4) & (px < .55) & (py > .46) & (py < .84) | (px < .28) & (py < .2); thick[strap] = .0035; deep[strap] = .008; thick[big < 100] = 0
    thick[(n * bn[fc.nearest(q, skin)[0]]).sum(1) < .2] = 0      # turned in already
    full, qh, wh, flag = fc.hems(g, q, n, thick, deep, [w, lost[:, None] * 2.]); flag[len(p):] += 1; pid, puv, t = full.triangles(); t = t[~(flag[pid[t]][..., 0] > 1.5).all(1)]; used, t = np.unique(t, return_inverse=True); pid, puv, t = pid[used], puv[used], t.reshape(-1, 3); m = Mesh('clothes', 'cloth'); keep, pid = np.unique(pid, return_inverse=True)
    m.points, m.skin, m.morphs, m.pair, m.uv, m.tris = qh[keep], wh[keep], {'inner': flag[keep]}, pid.reshape(-1), puv, t; thin(m, 11500 if tomass else 11200); inner_side = np.isin(np.round(m.morphs.pop('inner')[:, 0]), (1, 3))
    # what the pictures need to know, texel by texel
    fp, fuv, ft = g.triangles(); area = np.zeros(len(p)); f = np.linalg.norm(np.cross(q[tri[:, 1]] - q[tri[:, 0]], q[tri[:, 2]] - q[tri[:, 0]]), axis=1) / 6
    for k in range(3): area += np.bincount(tri[:, k], f, len(p))
    sa = np.zeros(len(whole)); f = np.linalg.norm(np.cross(whole[bt[:, 1]] - whole[bt[:, 0]], whole[bt[:, 2]] - whole[bt[:, 0]]), axis=1) / 6
    for k in range(3): sa += np.bincount(bt[:, k], f, len(whole))
    dark = fc.closed(q, n, np.concatenate([area, sa]), np.concatenate([q, whole]), np.concatenate([n, bn]), take=20000); dark = fc.relax(g, dark[:, None], 3, .6)[:, 0]; bump = (bump * n).sum(1)[:, None]; fold = (bump - fc.relax(g, bump, 60, .7))[:, 0]; fine = (bump - fc.relax(g, bump, 6, .7))[:, 0]
    one = (lambda c, z: ~(((z > 1000) & (z < 3000) | (z == 625)) & (c < 0)) if tomass else c == c)   # of two legs in one picture, his left
    ft = ft[one(q[fp[ft], 0].mean(1), big[fp[ft[:, 0]]])]; P, N, X, hit = fc.fill(fuv, ft, CLOTH, q[fp], n[fp], np.stack([dark, fold, fine, big], 1)[fp]); c = m.points[m.pair[m.tris]].mean(1); show = ~inner_side[m.pair[m.tris]].any(1) & one(c[:, 0], big[fc.nearest(c, q)[0]]); t = m.tris[show]; gu, gv = fc.slopes(m.points[m.pair], m.uv, t)
    Nb, GU, GV, hit2 = fc.fill(m.uv[t], t, CLOTH, point_normals(m.points, m.pair[m.tris])[m.pair[t]], np.repeat(gu[:, None], 3, 1), np.repeat(gv[:, None], 3, 1))
    edge = g.edge; two = {}; c = np.arange(len(g.p)); order = np.argsort(edge, kind='stable'); e = edge[order]; pairs = np.nonzero(e[1:] == e[:-1])[0]; c1, c2 = order[pairs], order[pairs + 1]; differs = np.abs(g.uv[g.t[c1]] - g.uv[g.t[g.next[c2]]]).max(1) > 1e-4; cut = np.concatenate([c1[differs], c2[differs]]); free = np.nonzero(g.use[edge] == 1)[0]
    wide_P = spread(P, hit, 4); run = fc.lengths(np.stack([g.t, g.t[g.next]], 1)[np.concatenate([free, cut])], len(g.uv), np.linalg.norm(q[g.p] - q[g.p[g.next]], axis=1)[np.concatenate([free, cut])])
    line = lambda c, s: fc.distance(g.uv, np.stack([g.t[c], g.t[g.next[c]]], 1), CLOTH, wide_P, s)
    M = dict(P=P, N=unit(N), dark=X[..., 0], fold=X[..., 1], fine=X[..., 2], big=X[..., 3], hem=line(free, run[:len(free)]), seam=line(cut, run[len(free):]), heads=heads, frames=frames, knee=knee, hip=hip, elbow=elbow)
    out, h, rough, sx, sy = (suit_picture if tomass else overalls_picture)(M); x, y = fc.bake(Nb, M['N'], GU, GV, h)
    x, y = (np.where(hit2, k, 0) for k in (x, y)); x, y = x + sx, y + sy; l = np.maximum(1, np.hypot(x, y) / .95); x, y = x / l, y / l; nm = spread(np.stack([x * .5 + .5, y * .5 + .5, rough], -1), hit | (x != 0), 8); out = spread(out, hit | (x != 0), 8)
    if len(sys.argv) > 3: [Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).save(Path(sys.argv[3]) / f'{k}_{who}.png') for k, a in dict(cloth=out, clothn=nm, dark=X[..., 0], fold=.5 + X[..., 1] * 50, height=.5 + h * 200).items()]
    if tomass:
        [m.join(x) for x in cuffs(q, w, np.unique(g.edges[g.use == 1]), heads, frames)]; [m.join(x) for x in knobs]
    else:
        f = np.unique(g.edges[g.use == 1]); f = f[(px[f] > .4) & (px[f] < .56) & (py[f] < .36) & (q[f, 1] > arms[0][0][1] + .04)]; m.join(neckband(q, n, w, f, np.nonzero((px > .3) & (px < .7) & (py < .36) & (big > 100))[0], heads[at('Neck')], BAND))
    shoe = shoe_picture(tomass)
    return m, {'cloth': webp(out, 80), 'clothn': webp(nm, 82), 'leather': webp(shoe, 78)}

def buttons(g, p, w, lab, big):
    """Round buttons with a rim, in place of the hundreds of triangles of the source."""
    for l in np.unique(lab[big == 289]):
        own = lab[g.p] == l; q = p[np.unique(g.p[own])]; c = q.mean(0); u = g.uv[np.unique(g.t[own])]; uc, ur = (u.min(0) + u.max(0)) / 2, np.ptp(u, 0) / 2; _, _, e = np.linalg.svd(q - c); n = e[2] * np.sign(e[2][2]); a = unit(np.cross([0, 1., 0], n)); b = np.cross(n, a); r = np.abs((q - c) @ a).max(); K = 14; t = np.linspace(0, 2 * np.pi, K, endpoint=False)
        rings = [c + r * f * (np.cos(t)[:, None] * a + np.sin(t)[:, None] * b) + n * h * r for f, h in ((.9, -.3), (1, .05), (.95, .25), (.78, .28), (.66, .12), (.02, .12))]; k, tr = loft(rings); tr = np.array(tr)
        if np.cross(k[tr[-1, 1]] - k[tr[-1, 0]], k[tr[-1, 2]] - k[tr[-1, 0]]) @ n < 0: tr = tr[:, ::-1]
        x = Mesh('button', 'cloth'); x.points, x.tris, x.pair = k, tr, np.arange(len(k)); x.skin = np.repeat(w[lab == l].mean(0)[None], len(k), 0); x.uv = np.concatenate([uc + ur * f * np.stack([np.cos(t), np.sin(t)], 1) for f in (.95, .95, .9, .78, .66, .02)]); yield x

def neckband(q, n, w, rim, tee, c, uv):
    """The ribbed collar of the shirt, a band of its own around the neck; `uv`: its strip in the picture, one half of the way round."""
    r = q[rim]; i = tee[fc.nearest(q[tee], r)[1] < .05]; s = fc.nearest(q[i], r)[1]; a = np.arctan2(q[i][:, 0] - c[0], q[i][:, 2] - c[2]); K = 56; t = np.linspace(-np.pi, np.pi, K, endpoint=False); turn = lambda x: np.angle(np.exp(1j * (t[:, None] - x[None])))
    def at(d): k = np.exp(-(turn(a) / .16) ** 2 - ((s - d) / .0045) ** 2) + 1e-12; k /= k.sum(1, keepdims=True); return k @ q[i], unit(k @ n[i]), k @ w[i]
    A = [at(d) for d in (.0005, .009, .019)]; out = [(0, -.003), (0, .0022), (1, .0034), (2, .0030), (2, -.001)]; p, tr = loft([A[k][0] + A[k][1] * h - (unit(A[1][0] - A[0][0]) * .0015 if k == 0 else 0) for k, h in out]); tr = np.array(tr); m = Mesh('collar', 'cloth')
    if (np.cross(p[tr[:, 1]] - p[tr[:, 0]], p[tr[:, 2]] - p[tr[:, 0]])[2 * K:4 * K] * A[1][1].repeat(2, 0)).sum() < 0: tr = tr[:, ::-1]
    m.points, m.tris, m.pair, m.skin = p, tr, np.arange(len(p)), np.concatenate([A[k][2] for k, _ in out]); x0, y0, x1, y1 = uv; m.uv = np.stack([np.tile(mix(x0, x1, np.abs(t) / np.pi), 5), np.repeat(1 - mix(y0, y1, np.array([.02, .10, .5, .9, .98])), K)], 1); return m

def cuffs(q, w, rim, heads, frames):
    """A finger's width of white shirt below each sleeve."""
    for s in ('Left', 'Right'):
        i, h = BONES.index(s + 'ForeArm'), heads[BONES.index(s + 'Hand')]; F = frames[i]; near = rim[np.linalg.norm(q[rim] - h, axis=1) < .09]; c = q[near].mean(0); d = (q[near] - c) @ F; a, r = np.arctan2(d[:, 2], d[:, 0]), np.hypot(d[:, 0], d[:, 2]); K = 30; t = np.linspace(0, 2 * np.pi, K, endpoint=False)
        k = np.exp(-((np.angle(np.exp(1j * (t[:, None] - a[None]))) / .35) ** 2)); R = (k * r).sum(1) / k.sum(1); slant = (k * d[:, 1]).sum(1) / k.sum(1); ring = lambda f, y: c + (np.stack([np.cos(t) * R * f, slant + y, np.sin(t) * R * f], 1)) @ F.T
        p, tr = loft([ring(*x) for x in ((.82, -.007), (.87, -.003), (.90, .010), (.885, .0135), (.85, .0135), (.80, -.01))]); x = Mesh('cuff', 'cloth'); tr = np.array(tr); n = np.cross(p[tr[:30, 1]] - p[tr[:30, 0]], p[tr[:30, 2]] - p[tr[:30, 0]])
        if (n * (p[tr[:30, 0]] - c)).sum() < 0: tr = tr[:, ::-1]
        x.points, x.tris, x.pair = p, tr, np.arange(len(p)); mean = w[near].mean(0); x.skin = np.repeat(mean[None], len(p), 0); x.uv = np.stack([np.tile(.80 + .14 * np.abs(np.linspace(-1, 1, K)), 6), np.repeat(1 - np.array([.030, .036, .042, .044, .044, .036]), K)], 1); yield x

BAND = (.72, .03, .97, .06)
def stitches(d, at, where, pitch=.0042, wide=.0008):
    """A row of stitches `at` metres from the edge: relief and thread colour. `where`: a length running along the edge."""
    row = np.exp(-((d - at) / wide) ** 2); dash = smooth(-.2, .3, np.sin(where / pitch * 2 * np.pi)); return row * dash, row

def overalls_picture(M):
    S = (CLOTH, CLOTH); k = CLOTH / 1024; f = 'sys/clothes/male_worksuit01/male_worksuit01_'; c = picture(f + 'diffuse.png', S); ao = picture(f + 'ao.png', S); lum = c.mean(-1, keepdims=True); yy, xx = np.mgrid[0:CLOTH, 0:CLOTH] / CLOTH
    P, N, dark, fold, fine = (M[a] for a in ('P', 'N', 'dark', 'fold', 'fine')); (dh, ph, along), (ds, ps, run) = M['hem'], M['seam']; n2, n6, n30, n50 = (noise(S, r * k, s) for r, s in ((1.2, 31), (6, 32), (30, 33), (50, 35)))
    tee = (xx > .315) & (xx < .69) & (yy > .045) & (yy < .34); buckle = (xx < .165 + .12) & (yy < .19) & (yy > .01); denim = ~tee & ~buckle; h = np.zeros(S)
    # denim
    wear = np.clip((lum - blur(lum, 9 * k)) * 3.2, -.25, .35); blue = np.array([.190, .232, .305]) * (lum / .6) ** .7 * (1 + wear * 1.6); ridge = np.clip(fold / .004, -1, 1); crest = np.clip(fine / .0012, -1, 1)
    knee = np.exp(-((P[..., 1] - M['knee']) / .11) ** 2) * smooth(-.2, .6, N[..., 2]); blue *= (1 + .07 * ridge + .07 * crest + .22 * knee)[..., None]
    grime = np.clip(n30 * .45 + n6 * .3 - .15 + knee * .35, 0, 1)[..., None]; blue = mix(blue, np.array([.115, .105, .095]), grime * .55); drops = np.clip(noise(S, 4 * k, 34) - 2.05, 0, .6)[..., None] * 1.6; blue = mix(blue, np.array([.05, .045, .04]), drops)
    dust = np.clip(n6 * .3 + n50 * .4 - .35 + .3 * (1 - smooth(.03, .22, P[..., 1])), 0, .6)[..., None]; blue = mix(blue, np.array([.42, .39, .34]), dust * .45)
    s1, r1 = stitches(dh, .0065, along); s2, r2 = stitches(dh, .0125, along); hemline = P[..., 1] < .2; band_ = (xx > .4) & (xx < .55) & (yy > .46) & (yy < .84); s1, r1, s2, r2 = (np.where(band_, q, r) for q, r in zip((*stitches(dh, .0045, along), 0, 0), (s1, r1, s2, r2))); s3, r3 = stitches(dh, .024, along); f1, g1 = stitches(ds, .0035, run); f2, g2 = stitches(ds, .0095, run)
    thread_ = np.clip(np.where(hemline, s3, s1 + s2) + f1 + f2, 0, 1); row = np.clip(np.where(hemline, r3, r1 + r2) + g1 + g2, 0, 1); lip = np.where(hemline, 1 - smooth(.024, .027, dh), 1 - smooth(.0135, .0155, dh)) + (1 - smooth(.0105, .0125, ds)) * (ps[..., 1] < 9)
    blue *= (1 - .22 * row * (1 - thread_) + .10 * np.exp(-(dh / .002) ** 2))[..., None]; blue = mix(blue, np.array([.52, .41, .27]), thread_[..., None] * .6); hd = .0007 * lip - .0004 * row + .0005 * thread_ - .0009 * np.exp(-(ds / .0009) ** 2)
    # the black shirt, washed many times
    grey = np.array([.280, .275, .276]) * (1 + .05 * n2 + .06 * n30 + .08 * ridge + .08 * crest)[..., None]; grey = mix(grey, np.array([.39, .365, .33]), (np.clip(n6 * .22 + n30 * .3 - .33, 0, .5) * smooth(-.3, .5, N[..., 2]))[..., None] * .55); grey = mix(grey, np.array([.06, .055, .05]), np.clip(noise(S, 7 * k, 37) - 1.9, 0, .5)[..., None] * 1.2)
    A = M['heads'][BONES.index('LeftArm')]; Y = M['frames'][BONES.index('LeftArm')][:, 1]; Q = P * np.stack([np.sign(P[..., 0]), np.ones(S), np.ones(S)], -1); reach = (Q - A) @ Y; collar = (np.abs(ph[..., 0]) < .14) & (dh < .1) & (np.abs(P[..., 0]) < .2) & (ph[..., 1] > A[1] - .12)
    c0 = M['heads'][BONES.index('Neck')]; turn = np.arctan2(P[..., 0] - c0[0], P[..., 2] - c0[2]); rib = np.sin(turn * 150); in_rib = 1 - smooth(.019, .0205, dh); a1, b1 = stitches(dh, .0235, along); a2, b2 = 0, 0; s1, r1 = stitches(dh, .019, along); s2, r2 = stitches(dh, .0235, along)
    arm = np.exp(-((reach + .012) / .0012) ** 2); arm_lip = smooth(-.0125, -.0115, reach) * (1 - smooth(-.004, -.002, reach)); a3, b3 = stitches(np.abs(reach + .005), 0, P[..., 2] + P[..., 0] * .7)
    ht = np.where(collar, in_rib * (.0011 + .00035 * rib) - .0003 * (b1 + b2) + .0003 * (a1 + a2), .0006 * (1 - smooth(.024, .0255, dh)) - .0003 * (r1 + r2) + .0003 * (s1 + s2)) + .0005 * arm_lip - .0009 * arm - .0003 * b3 + .0003 * a3
    grey *= np.where(collar, 1 - in_rib * (.10 - .10 * rib) - .3 * np.exp(-((dh - .0205) / .0012) ** 2) + .15 * np.exp(-(dh / .002) ** 2), 1 + .22 * np.exp(-(dh / .002) ** 2) - .12 * (r1 + r2) + .25 * (s1 + s2))[..., None] * (1 - .4 * arm + .12 * arm_lip)[..., None]
    # steel buckles in worn straps
    metal = buckle & (c.max(-1) < .25) | (xx > .195) & (xx < .24) & (yy > .795) & (yy < .86); steel = np.array([.70, .69, .66]) * (.75 + .25 * np.clip(lum / .06, .2, 1.4)) * (1 - .25 * np.clip(n6, 0, 1))[..., None]; button = (xx > .405) & (xx < .545) & (yy > .82) & (yy < .97); brass = np.array([.66, .54, .36]) * (.55 + .45 * np.clip(lum / max(lum[button].mean(), .01), 0, 1.6))
    out = np.where(tee[..., None], grey, blue); out = np.where(metal[..., None], steel, out); out = np.where(button[..., None], np.clip(brass, .1, .9), out); light = 1 - .55 * smooth(.04, .60, dark); out *= (light * (.55 + .45 * ao[..., 0]))[..., None]
    rough = np.where(tee, .93, .88 - .30 * grime[..., 0] - .25 * drops[..., 0]); rough = np.where(metal | button, .22, rough); h = np.where(tee, ht, np.where(buckle, 0, hd))
    nm = picture(f + 'normal.png', S) * 2 - 1; soft = np.where(tee | (dh < .004), 0, 1.) * .9 * (nm[..., 2] > .2); sx, sy = nm[..., 0] * soft, nm[..., 1] * soft
    x0, y0, x1, y1 = BAND; u, v = (xx - x0) / (x1 - x0), (yy - y0) / (y1 - y0); strip = (u > -.05) & (u < 1.05) & (v > -.1) & (v < 1.1); wale = np.sin(u * 2 * np.pi * 58); edge = smooth(.0, .14, v) * smooth(1, .86, v); sx, sy = np.where(strip, .42 * np.cos(u * 2 * np.pi * 58) * edge + .001, sx), np.where(strip, .5 * (1 - smooth(.0, .16, v)) - .5 * smooth(.86, 1, v), sy)
    out = np.where(strip[..., None], np.array([.248, .243, .244]) * (1 + .16 * wale * edge + .05 * n2)[..., None], out); return out, h, np.where(strip, .93, rough), sx, sy

def suit_picture(M):
    S = (CLOTH, CLOTH); k = CLOTH / 1024; f = 'suits01/clothes/toigo_suit_with_jacket_and_bowtie/SuitBowtie-'; c = picture(f + 'diff2.png', S, mode='RGBA'); a, c = c[..., 3:], c[..., :3]; lum = c.mean(-1, keepdims=True); yy, xx = np.mgrid[0:CLOTH, 0:CLOTH] / CLOTH
    P, N, dark, fold, fine, big = (M[q] for q in ('P', 'N', 'dark', 'fold', 'fine', 'big')); (dh, ph, along), (ds, ps, run) = M['hem'], M['seam']; n2, n6, n30 = (noise(S, r * k, s) for r, s in ((1.2, 31), (6, 32), (30, 33))); x, y, z = P[..., 0], P[..., 1], P[..., 2]
    jacket = big > 3000; trousers = (big > 1000) & (big < 3000); shirt = (big > 700) & (big < 1000); tie = (xx > .8) & (yy > .22) & (yy < .45); lapel = jacket & (yy < .15); ridge, crest = np.clip(fold / .004, -1, 1), np.clip(fine / .0010, -1, 1); h = np.zeros(S)
    navy = np.array([.114, .134, .196]) * (np.clip(lum / .24, .5, 1.5) ** .5 * (1 + .03 * n30[..., None])) * (1 + .10 * ridge + .10 * crest)[..., None]
    seam = np.exp(-(ds / .0011) ** 2); pucker = np.sin(run / .009 * 2 * np.pi + n6) * (1 - smooth(.001, .010, ds)); rim_ = np.exp(-(dh / .0018) ** 2); pick, row = stitches(dh, .0055, along, .0075, .0007); welt = 1 - smooth(.0050, .0062, dh)
    navy *= (1 - .55 * seam + .30 * rim_ * jacket - .16 * row * jacket)[..., None]; h += (-.0010 * seam + .00012 * pucker + .0003 * welt * jacket - .0003 * row * jacket) * (jacket | trousers)
    # pockets: flaps on the hips, a slim welt on the left breast
    front = jacket & ~lapel & (N[..., 2] > .25) & (z > 0); H = M['hip']
    def flap(cx, cy, wide, high, tilt, thick):
        nonlocal h, navy
        u, v = (np.abs(x) if cx > 0 else x) - abs(cx), y - cy; v = v - u * tilt; box = lambda g: smooth(-g, 0, wide / 2 - np.abs(u)) * smooth(-g, 0, high / 2 - np.abs(v)) * front; into = np.minimum(wide / 2 - np.abs(u), high / 2 - np.abs(v)); inside = box(.0008); h = h + thick * inside - .0003 * inside * np.exp(-((into - .005) / .0007) ** 2)
        below = np.exp(-np.clip(-v - high / 2, 0, None) / .0045) * (v < -high / 2) * (np.abs(u) < wide / 2 + .001) * front; top = np.exp(-((v - high / 2) / .0011) ** 2) * (np.abs(u) < wide / 2 + .003) * front; sides = np.exp(-((np.abs(u) - wide / 2) / .0013) ** 2) * (np.abs(v) < high / 2) * front
        navy = navy * (1 + .10 * inside + .35 * np.exp(-(into / .0014) ** 2) * inside - .60 * below - .65 * top - .4 * sides)[..., None]
    flap(.118, H + .055, .135, .050, -.10, .0016); breast = M['heads'][BONES.index('LeftArm')][1] - .115; left = x > 0; keep = front; front = front & left; flap(.098, breast, .085, .021, .16, .0011); front = keep
    # the crease of the trousers
    leg = np.interp(y, [heads_y for heads_y in (M['heads'][BONES.index('LeftFoot')][1], M['knee'], M['hip'])], [abs(M['heads'][BONES.index('Left' + b)][0]) for b in ('Foot', 'Leg', 'UpLeg')]); crease = np.abs(np.abs(x) - leg) ; press = trousers * smooth(.1, .5, np.abs(N[..., 2])) * (1 - smooth(M['hip'] - .1, M['hip'] - .02, y)); h += .0022 * np.exp(-crease / .006) * press; navy *= (1 + .16 * np.exp(-(crease / .002) ** 2) * press)[..., None]
    out = np.where((jacket | trousers)[..., None], navy, c); white = .84 + (c - .75) * .16 + np.array([-.012, 0, .02]); s1, r1 = stitches(dh, .005, along); out = np.where(shirt[..., None], white * (1 - .10 * r1)[..., None], out); h += shirt * (.0004 * (1 - smooth(.0045, .0055, dh)))
    silk = mix(np.array([.37, .40, .50]), np.array([.57, .60, .68]), np.clip(lum * 1.7 - .35, 0, 1)); mid = np.array([x[tie].mean(), y[tie].mean(), 0]); wing = tie & (yy > .30); r = np.hypot(np.abs(x), y - mid[1]); ang = np.arctan2(y - mid[1], np.abs(x)); pleat = np.cos(ang * 15) * (1 - smooth(.012, .040, r)) * wing; h += .0011 * pleat; out = np.where(tie[..., None] & (a > .3), silk * (1 + .16 * pleat)[..., None], out)
    button = (big < 400) & ~tie; plastic = button & (yy > .55) & (yy < .66); out = np.where(plastic[..., None], np.array([.07, .075, .09]) * np.clip(lum / max(lum[plastic].mean(), .01), .5, 1.6), out)
    # buttons on the cuffs
    light = 1 - np.where(shirt, .36, .62) * smooth(.04, .60, dark); out = out * light[..., None]; rough = np.where(shirt, .78, np.where(tie, .46, np.where(button, .42, .80 - .06 * np.clip(crest, 0, 1))))
    b = picture(f + 'bump.png', S).mean(-1); n = height_normal(b, 1.6 * k) * 2 - 1; soft = np.where(tie, .3, np.where(button, 1., np.where(shirt, .6, 0))); return out, h, rough, n[..., 0] * soft, n[..., 1] * soft

def height_normal(h, strength):
    gy, gx = np.gradient(h); n = unit(np.stack([-gx * strength, gy * strength, np.ones_like(h)], -1)); return n * .5 + .5

PATCH = {   # where the shirt lies in the picture of each set of clothes
    'female_casualsuit01': lambda x, y: (y < .43) | (x > .725) & (y > .55), 'male_casualsuit06': lambda x, y: (y < .425) | (x > .8),
    'male_casualsuit02': lambda x, y: (y < .405) | (x > .78) | (x > .745) & (y > .62), 'male_casualsuit05': lambda x, y: (y < .56) | (x > .59)}
def creased(shape, seed, wide=46, tall=11, turn=.5):
    """The height of cloth that hangs: long soft folds that lean one way here and the other way there."""
    h, w = shape; yy, xx = np.mgrid[0:h, 0:w].astype(float); out = np.zeros(shape); rng = np.random.default_rng(seed)
    for k, a in enumerate((turn, -turn, 0.)):
        small = rng.standard_normal((h // tall + 3, w // wide + 3)); u = xx * np.cos(a) + yy * np.sin(a) + 9 * noise(shape, 40, seed + 3 + k); v = -xx * np.sin(a) + yy * np.cos(a) + 9 * noise(shape, 40, seed + 9 + k)
        u, v = u / wide % (small.shape[1] - 1), v / tall % (small.shape[0] - 1); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
        n = mix(mix(small[j, i], small[j, i + 1], f), mix(small[j + 1, i], small[j + 1, i + 1], f), g); out += np.clip(noise(shape, 55, seed + 20 + k), 0, 1.5) * (1 - np.abs(n)).clip(-1, 1)
    return blur(out, 1.6)
def tilted(nm, h, k):
    """Adds the slopes of a height to a normal picture."""
    gy, gx = np.gradient(h); n = nm * 2 - 1; n = np.stack([n[..., 0] - gx * k, n[..., 1] + gy * k, n[..., 2]], -1); return unit(n) * .5 + .5
def denim(c, tint, worn=1.):
    """Jeans of another dye: the light places of the old ones stay the worn ones."""
    l = c.mean(-1, keepdims=True); l = np.median(l) + (l - np.median(l)) * worn; return np.array(tint) * (l / .42) ** 1.15
def own_clothes(who):
    man = MEN[who]; S = (1024, 1024); yy, xx = np.mgrid[0:1024, 0:1024] / 1024; n2, n30 = noise(S, 1.2, 34)[..., None], noise(S, 30, 33)[..., None]; rough = np.full(S, .86)
    shoe = picture(f"sys/clothes/{man.get('shoes', 'shoes01')}/{man.get('shoes', 'shoes01')}_diffuse.png", (512, 512)); l = shoe.mean(-1, keepdims=True); sy, sx = np.mgrid[0:512, 0:512] / 512
    if 'suit' in man:       # wool with a white blouse
        f = f"suits01/clothes/{man['suit']}/MHSuitsFem-"; c = picture(f + 'diff.png', S, mode='RGBA'); c, al = c[..., :3], c[..., 3:]; l0 = c.mean(-1, keepdims=True); wool = (np.ptp(c, axis=-1, keepdims=True) < .05) & (l0 < .5) & (xx < .69)[..., None]
        heather = np.array([.335, .255, .300]) * (1 + .07 * noise(S, .55, 35)[..., None] + .02 * n30) * (1 + .5 * (blur(l0, .8) - blur(l0, 6)) / .2); c = np.where(wool | (l0 < .06) & (xx < .69)[..., None], heather, c); c = np.where((xx > .6)[..., None] & (yy < .31)[..., None] & ~wool & (l0 > .06), np.array([.80, .775, .72]) * (1 + .015 * n2), c)
        nm = height_normal(blur(picture(f + 'bump.png', S).mean(-1), .8), .5); h = creased(S, 3, 110, 34) * (xx < .69); nm = tilted(nm, h, .5); rough = np.where((xx > .7) & (yy > .55) & (yy < .9), .4, .9)
    else:
        f = f"sys/clothes/{man['clothes']}/{man['clothes']}_"; c = picture(f + 'diffuse.png', S); ao = picture(f + 'ao.png', S); nm = picture(f + 'normal.png', S); nm[..., :2] = .5 + (nm[..., :2] - .5) * 1.5
        shirt = PATCH.get(man['clothes'], lambda x, y: x < 0)(xx, yy)
        jeans = {'vija': ((.135, .165, .235), .7), 'klavs': ((.095, .098, .108), .6), 'domis': ((.108, .132, .205), .22), 'eriks': ((.235, .300, .385), .8), 'eduards': ((.330, .290, .240), .35)}.get(who); base = c
        if jeans: c = denim(c, *jeans)
        if who in ('vija', 'eriks', 'klavs', 'domis'):
            tint = {'vija': (.150, .300, .215), 'eriks': (.330, .115, .100), 'klavs': (.072, .076, .086), 'domis': (.040, .041, .046)}[who]
            c = np.where(shirt[..., None], np.array(tint) * (1 + .05 * n2 + .03 * n30), c)
            h = creased(S, 5 + len(who), 60, 14) * shirt; nm = tilted(nm, h, {'vija': 3., 'eriks': 2.4, 'klavs': 1.6, 'domis': 2.2}[who])
            if who == 'domis':   # fine rib knit, a zip from the collar to the hem
                rib = np.sin(xx * 1024 * 1.6) * shirt; nm = tilted(nm, rib, .10); c = c * (1 + .12 * rib)[..., None]; rough = np.where(shirt, .93, .8)
                f_ = Fitted('sys/clothes/' + man['clothes']); m_ = Mesh('z', 'z').polygons(f_.at(BASE), f_.uv, f_.faces, np.zeros((len(f_.at(BASE)), 1))); pos, on = raster(m_.uv, m_.tris, S, m_.points[m_.pair]); near = np.abs(pos[..., 0]) + (~on | ~shirt | (pos[..., 2] < 0)) * 9
                tape, teeth_ = near < .060, near < .020; bump = -.9 * np.exp(-((near - .15) / .02) ** 2) - .7 * (near < .060) + 1.1 * teeth_ * (np.sin(pos[..., 1] * 150) > -.2); nm = tilted(nm, blur(bump * 1., .5), 1.1)
                c = np.where(tape[..., None], .020, c); c = np.where((teeth_ & (np.sin(pos[..., 1] * 150) > -.2))[..., None], np.array([.17, .17, .18]), c); c = c * (1 - .35 * np.exp(-((near - .15) / .025) ** 2))[..., None]; rough = np.where(teeth_, .40, rough)
            if who == 'eriks': knit = np.sin(xx * 1024 * 2.2) * np.cos(yy * 1024 * 1.1) * shirt; nm = tilted(nm, knit, .12); c = c * (1 + .10 * (knit * shirt)[..., None]); rough = np.where(shirt, .95, rough)
        if who == 'eduards':
            stripe = shirt & (blur((base[..., 0] > base[..., 1] * 1.4).astype(float), 7) > .10); jacket = shirt & ~stripe; line = blur(base[..., :1] - base[..., 1:2], .7)
            coat = np.array([.345, .275, .205]) * (base.mean(-1, keepdims=True) / .28) ** 1.1 * (1 + .05 * n2 + .05 * n30); c = np.where(jacket[..., None], coat, c)
            c = np.where(stripe[..., None], np.array([.60, .66, .73]) * (1 - .9 * np.clip(line, 0, .25)) * (1 + .02 * n2), c)
        c = c * (.42 + .58 * ao)
    if man.get('shoes') == 'shoes05':   # plain canvas trainers: no marks of a maker
        sole = (sy < .27) & (sx > .25); up = blur(l, 9); fine = l - blur(l, 3); tint = {'vija': (.52, .50, .47), 'eriks': (.50, .47, .42), 'klavs': (.10, .10, .11), 'domis': (.050, .050, .055)}[who]
        shoe = np.where(sole[..., None], .60 if who == 'domis' else .12, np.array(tint) * (.85 + .3 * np.clip(up, 0, .6)) + fine * .6)
    elif 'suit' in man: shoe = np.array([.115, .085, .095]) * (l / .38) ** 1.1; shoe[:, int(.8 * 512):] = np.where(sy[:, int(.8 * 512):, None] < .28, np.array([.30, .215, .175]), shoe[:, int(.8 * 512):])   # a corner for the tights
    else: shoe = np.array({'arvids': (.21, .125, .080), 'eduards': (.13, .095, .072)}.get(who, (.13, .11, .10))) * (l / .36) ** 1.1; shoe = np.where(((sx > .82) & (sy < .28))[..., None], np.array([.10, .10, .11]) * (l / .6), shoe)
    if len(sys.argv) > 3: Image.fromarray((np.clip(np.concatenate([c, nm], 1), 0, 1) * 255).astype('u1')).save(Path(sys.argv[3]) / f'cloth_{who}.png'); Image.fromarray((np.clip(shoe, 0, 1) * 255).astype('u1')).save(Path(sys.argv[3]) / f'shoe_{who}.png')
    return {'cloth': webp(np.clip(c, 0, 1), 76), 'clothn': webp(np.stack([nm[..., 0], nm[..., 1], rough], -1), 74), 'leather': webp(np.clip(shoe, 0, 1)[::2, ::2], 70)}

def shoe_picture(fine):
    """The leather of the source, in his colour: seams, laces and creases stay as they are."""
    S = (768, 768); shoe = picture('sys/clothes/shoes01/shoes01_diffuse.png', S); l = shoe.mean(-1, keepdims=True); sock = shoe[..., 2:] > shoe[..., :1] * .95; yy, xx = np.mgrid[0:768, 0:768] / 768
    l = l * (1 + .9 * (l - blur(l, 5)) / np.maximum(l, .08)); mean = blur(l, 60); l = np.clip(l * (.38 / np.maximum(mean, .1)) ** .5, .03, 1); sole = (yy < .32) | (shoe[..., 0] - shoe[..., 2] < .24) & (l[..., 0] > .3)
    if fine: out = np.array([.180, .058, .050]) * (l / .38) ** 1.25; out = np.where(sole[..., None], np.array([.11, .055, .045]) * (l / .38), out); return np.where(sock, .5 * np.array([.10, .12, .2]) * (l / .5), out)
    g = noise(S, 14, 36)[..., None]; out = np.array([.205, .152, .110]) * (l / .38) ** 1.3; out = np.where(sole[..., None], np.array([.15, .13, .11]) * (l / .38), out); out = mix(out, np.array([.33, .29, .24]), np.clip(g * .22 + (yy > .3)[..., None] * .06, 0, .4)); return np.where(sock, .12 * (l / .4), out)

if __name__ == '__main__':
    for who in ([sys.argv[2]] if len(sys.argv) > 2 and sys.argv[2] in MEN else MEN): build(who)
