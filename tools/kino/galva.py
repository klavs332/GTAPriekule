"""Bake Gatis' scan and two 4096² material maps. See docs/stasts.md.
Usage: python3 tools/kino/galva.py path/to/LeePerrySmith
Requires numpy, scipy, Pillow. Inputs are never overwritten.
"""
import io
import json
from pathlib import Path
import struct
import sys
import zlib

import numpy as np
from PIL import Image
from scipy import ndimage, sparse
from scipy.spatial import cKDTree

PEOPLE = Path(__file__).resolve().parents[2] / "src/kino/people"
SCAN = Path(sys.argv[1])


def smooth(x, a, b):
    k = np.clip((x-a)/(b-a), 0, 1)
    return k*k*(3-2*k)


def source():
    """Unpack the body, animation cage and relative expression poses."""
    data = (PEOPLE / 'gatis.bin').read_bytes()
    end = 4 + struct.unpack('<I', data[:4])[0]
    meta = json.loads(data[4:end])
    raw = io.BytesIO(zlib.decompress(data[end:end+meta['body']], -15))
    images = io.BytesIO(data[end+meta['body']:])
    maps = {tag: images.read(size) for tag, size in meta['images']}

    def read(count, width, dtype='<u2'):
        return np.frombuffer(raw.read(count*width*np.dtype(dtype).itemsize), dtype).reshape(width, count).T

    n, v = meta['points'], meta['vertices']
    p = read(n, 3) / 65535 * meta['span'] + meta['at']
    bones = read(n, 4, 'u1')
    weights = np.zeros((n, len(meta['bones'])))
    np.add.at(weights, (np.arange(n)[:, None], bones), read(n, 4, 'u1') / 255)
    pair = read(v, 1).ravel()
    uv = read(v, 2) / 65535 * meta['uv'][2:] + meta['uv'][:2]
    faces = read(meta['indices'], 1).reshape(-1, 3)
    morphs = np.zeros((n, len(meta['morphs']), 3))
    for j, (_, count, peak) in enumerate(meta['morphs']):
        idx = read(count, 1).ravel()
        morphs[idx, j] = read(count, 3, '<i2') / 32000 * peak
    return meta, maps, p, weights, pair, uv, faces, morphs


def surface(p, faces):
    a, b, c = p[faces].transpose(1, 0, 2)
    cross = np.cross(b-a, c-a)
    normals = np.zeros_like(p)
    for ids in faces.T:
        np.add.at(normals, ids, cross)
    return normals / np.maximum(1e-12, np.linalg.norm(normals, axis=1, keepdims=True))


def scan():
    """Register Infinite (Lee Perry-Smith, CC BY 3.0) at the eyes and chin.
    Return dense oriented surface samples, including the sides of the skull.
    """
    data = (SCAN / 'LeePerrySmith.glb').read_bytes()
    size = struct.unpack_from('<I', data, 12)[0]
    gltf = json.loads(data[20:20+size])

    def array(i, dtype, width):
        view = gltf['bufferViews'][i]
        return np.frombuffer(data, dtype, offset=28+size+view.get('byteOffset', 0),
                             count=view['byteLength']//np.dtype(dtype).itemsize).reshape(-1, width)

    tri = array(0, '<u2', 3)
    vertices = array(1, '<f4', 3)
    x, y, z = vertices.astype(float).T
    # Undo the small yaw and tilt of the source sitting. Dimensions in metres.
    x = x+.046*z+.014*y
    z = z-.046*x
    p = np.column_stack((x*.053, 1.7623+(y-1.645+.014*x)*.0558, .116+(z-1.90)*.056))
    p, unique = np.unique(p.round(6), axis=0, return_inverse=True)
    faces = unique.ravel()[tri]
    normals = surface(p, faces)
    use = faces[(p[faces, 1].max(1)>1.62)]
    samples, directions = [], []
    for i in range(5):
        for j in range(5-i):
            w = np.array([i, j, 4-i-j])/4
            samples.append(w @ p[use])
            directions.append(w @ normals[use])
    return np.vstack(samples), np.vstack(directions)


def subdivide(p, weights, pair, uv, faces, poses):
    """Split in UV space but share points in 3D. Transport all 24 poses
    through the same map, including the separate inner lip and eyelid loops.
    """
    edges = np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    uv_edges, index = np.unique(np.sort(edges, axis=1), axis=0, return_inverse=True)
    a, b, c = faces.T
    ab, bc, ca = (index.ravel()+len(pair)).reshape(3, -1)
    refined = np.array([[a, ab, ca], [ab, b, bc], [bc, c, ca], [ab, bc, ca]]).transpose(0, 2, 1).reshape(-1, 3)
    weld, linked = np.unique(np.sort(pair[uv_edges], axis=1), axis=0, return_inverse=True)
    normals = surface(p, pair[faces])
    i, j = weld.T
    d = p[j]-p[i]
    na, nb = normals[i], normals[j]
    tangent = (na*np.sum(na*d, axis=1)[:, None]-nb*np.sum(nb*d, axis=1)[:, None])*.125
    tangent *= smooth((na*nb).sum(1), .2, .8)[:, None]
    mid = (p[i]+p[j])*.5+tangent
    return (np.vstack([p, mid]), np.vstack([weights, weights[weld].mean(1)]),
            np.r_[pair, len(p)+linked.ravel()], np.vstack([uv, uv[uv_edges].mean(1)]),
            refined, np.concatenate([poses, poses[weld].mean(1)]))


def wrap(p, weights, pair, uv, faces):
    """Reconstruct the scanned surface on an animatable mesh. Use regularized
    point-to-plane fitting to avoid tangential drift across the folds of the nose.
    Keep the contact loops, inner mouth, eyeballs and neckline watertight.
    """
    samples, normals = scan()
    tree = cKDTree(samples)
    idx = np.unique(faces)
    unique, first = np.unique(pair[idx], return_index=True)
    s, t = uv[idx[first]].T
    ids = unique[(t>.415) & (weights[unique, 5]>.82)]
    source = p[ids].copy()
    x, y, z = source.T
    a = abs(x)
    eyes = smooth(np.hypot((a-.035)/.022, (y-1.762)/.011), .96, 1.9)
    lips = smooth(np.hypot(a/.034, (y-1.689)/.013), .88, 1.72)
    nose = smooth(np.hypot(a/.018, (y-1.714)/.006), .78, 1.6)
    mask = eyes*lips*nose*smooth(z, .021, .075)*smooth(y, 1.633, 1.663)*(1-smooth(y, 1.817, 1.859))
    # Avoid mixing the ears with the skull in the closest-point query.
    mask *= 1-smooth(a, .066, .081)
    # Fit the vault and occiput too, tapering above the ears and at the nape.
    vault = np.maximum(smooth(y, 1.777, 1.82), (1-smooth(z, -.052, -.012))*smooth(y, 1.664, 1.735))
    mask = np.maximum(mask, vault)
    conn = pair[faces]
    row, col = conn.ravel(), np.roll(conn, 1, axis=1).ravel()
    links = sparse.csr_matrix((np.ones(len(row)), (row, col)), shape=(len(p), len(p)))
    links = links[ids][:, ids]
    links = sparse.diags(1/np.maximum(1, links.sum(1).A1)) @ links
    delta = np.zeros_like(source)
    for _ in range(6):
        now = source+delta
        dist, k = tree.query(now, k=24)
        w = 1/(dist**2+.000002)
        w /= w.sum(1, keepdims=True)
        n = normals[k]
        error = ((samples[k]-now[:, None, :])*n).sum(2)
        move = np.sum((w*error)[..., None]*n, axis=1)
        delta += .56*move*mask[:, None]
        delta = .53*delta+.47*(links @ delta)
        delta *= (.70+.30*mask[:, None])
    # Sculpt a wider angle of the jaw and a slight asymmetry for Gatis.
    jaw = np.exp(-((y-1.675)/.026)**2-((a-.051)/.022)**2)
    delta[:, 0] += .0036*jaw*np.sign(x)+.0011*np.exp(-((y-1.723)/.016)**2-(a/.014)**2)
    delta[:, 2] += .0024*np.exp(-((y-1.65)/.018)**2-(a/.029)**2)
    # Smooth the fitted displacement in *physical* space, not in rows of
    # triangles. The nose has ~10 times the sampling density of the forehead.
    # This regularizes the junction of the closed scan and mobile eyelids.
    pitch = .0025
    xyz = (source-source.min(0))/pitch+4
    shape = np.ceil(xyz.max(0)+5).astype(int)
    cell = tuple(np.rint(xyz).astype(int).T)

    def field(values):
        grid = np.zeros(shape)
        np.add.at(grid, cell, values)
        return ndimage.map_coordinates(ndimage.gaussian_filter(grid, 3.2), xyz.T, order=3)

    mass = field(np.ones(len(ids)))
    offset = np.stack([field(channel)/mass for channel in delta.T], axis=1)
    # Anchor only the contact strip. The surrounding skin is free to move.
    lid = smooth(np.hypot((a-.035)/.022, (y-1.762)/.009), .85, 2.25)
    rim = smooth(np.hypot(a/.03, (y-1.689)/.011), .87, 2.36)
    offset *= (lid*rim*smooth(y,1.63,1.65))[:, None]
    offset[:, 2] += .0021*np.exp(-((y-1.74)/.018)**2-((a-.045)/.022)**2)
    # Preserve the shape of the skull without stretching the fine eyelid mesh.
    p[ids] = source+offset
    relax = np.maximum(smooth(y,1.793,1.835), smooth(z,.080,.016))
    relax = np.maximum(relax, .68*lid*rim)
    relax *= smooth(y,1.636,1.664)*(1-smooth(a,.074,.086))
    for _ in range(6):
        normal = surface(p, conn)[ids]
        change = (links @ p[ids])-p[ids]
        distance = np.clip((change*normal).sum(1), -.0006, .0006)
        p[ids] += (.52*relax*distance)[:, None]*normal
    print('Scan fit, mm:', np.percentile(np.linalg.norm(p[ids]-source, axis=1)*1000, [50, 90, 99, 100]))


def retopology(p, pair, faces):
    """Replace stretched diagonals by shorter ones on the scan, without
    crossing a UV island or reversing a fold. The animation points don't move.
    """
    q = p[pair]
    edges = np.vstack([np.roll(faces, i, 1) for i in range(3)])
    ids = np.arange(len(edges)) % len(faces)
    key = np.sort(edges[:, :2], axis=1)
    order = np.lexsort(key.T)
    match = np.where(np.all(key[order[1:]] == key[order[:-1]], axis=1))[0]
    left, right = order[match], order[match+1]
    a, b, c = edges[left].T
    d = edges[right, 2]
    diag = lambda i, j: np.linalg.norm(q[i]-q[j], axis=1)
    gain = diag(a, b) - diag(c, d)
    old = np.cross(q[b]-q[a], q[c]-q[a])
    fold = np.cross(q[a]-q[b], q[d]-q[b])
    dot = lambda u, v: np.sum(u*v, axis=1)
    valid = (gain>.00025) & (dot(old, fold)>.94*np.sqrt(dot(old, old)*dot(fold, fold)))
    new1 = np.cross(q[d]-q[c], q[b]-q[c])
    new2 = np.cross(q[c]-q[d], q[a]-q[d])
    valid &= (dot(old,new1)>.25*dot(old,old)) & (dot(old,new2)>.25*dot(old,old))
    touched = np.zeros(len(faces), dtype=bool)
    for k in np.flatnonzero(valid)[np.argsort(-gain[valid])]:
        l, r = ids[left[k]], ids[right[k]]
        if touched[l] or touched[r]:
            continue
        faces[l], faces[r] = [c[k],d[k],b[k]], [d[k],c[k],a[k]]
        touched[l] = touched[r] = True
    print('Retriangulated', touched.sum(), 'faces')


def material(maps):
    """Bake the scan's surface relief into the rig's UV layout. Green is up,
    blue stores gloss. Use the original islands for hair, eyes, ears and teeth.
    The scanner's albedo is 1K, its displacement is native 4K.
    """
    size = 4096
    image = lambda tag: np.asarray(Image.open(io.BytesIO(maps[tag])).resize((size, size), Image.Resampling.LANCZOS))
    colour, normal = image('head').copy(), image('headn').copy()
    albedo = np.asarray(Image.open(SCAN / 'Map-COL.jpg'), 'f')
    gloss = np.asarray(Image.open(SCAN / 'Map-SPEC.jpg').convert('L'), 'f')
    height = np.asarray(Image.open(SCAN / 'Infinite-Level_02_Disp_NoSmoothUV-4096.jpg'), 'f')
    if height.shape != (size, size):
        raise ValueError('Expected native 4096 displacement')
    noise = np.random.default_rng(42)
    # Landmarks in the two atlases, along the bridge, eyes, philtrum and jaw.
    u = np.arange(1024, 3072, dtype='f')/size-.5
    x = abs(u)[None, :]
    scan_x = .5+np.sign(u)*np.interp(abs(u), [0, .03, .065, .10, .145, .19, .25],
                                      [0, .033, .068, .106, .153, .209, .27])
    for start in range(512, 2304, 128):
        region = np.s_[start:start+128, 1024:3072]
        y = np.arange(start, start+128, dtype='f')[:, None]/size
        mid = np.interp(y, [.12,.20,.246,.278,.303,.346,.357,.384,.404,.421,.465,.52,.57],
                        [.08,.17,.253,.292,.333,.386,.407,.447,.466,.493,.553,.634,.705])
        scan_y = mid-.056*smooth(x,.07,.2)*smooth(y,.31,.50)
        coords = np.array(np.broadcast_arrays(scan_y, scan_x), 'f')

        def sample(channel):
            return ndimage.map_coordinates(channel, coords*len(channel), order=1, mode='nearest')

        pigment = np.stack([sample(c) for c in albedo.transpose(2, 0, 1)], axis=2)
        relief = sample(height)
        pores = relief-ndimage.gaussian_filter(relief, 3.2)
        micro = noise.standard_normal(relief.shape, dtype=np.float32)
        micro = ndimage.gaussian_filter(micro, .74)
        relief = pores*.78+(relief-ndimage.gaussian_filter(relief, 11))*.52+micro*3.2
        dy, dx = np.gradient(relief)
        scan_norm = np.stack([128-3.1*dx, 128+3.1*dy, 37+.49*sample(gloss)], axis=2)
        base = colour[region].astype('f')
        # Preserve the open lids, brow roots and lip contact line of the speaking rig.
        eye = smooth(np.hypot((x-.066)/.042, (y-.281)/.022), 1.14, 1.92)
        brow = smooth(np.hypot((x-.068)/.055, (y-.246)/.012), .96, 1.62)
        mouth = smooth(np.hypot(x/.077, (y-.4)/.023), .95, 1.53)
        cheeks = 1-smooth(x,.16,.218)
        skin = smooth(y,.168,.229)*(1-smooth(y,.47,.54))*cheeks*eye*brow*mouth
        # The beard thins upwards into the skin. Soften the square sideburns.
        density = smooth(y,.421-.115*smooth(x,.065,.185),.48-.122*smooth(x,.065,.185))
        beard = (1-smooth(base[...,0],75,173))*smooth(y,.302,.35)
        skin *= 1-.97*beard*(.35+.65*density)
        skin *= smooth(base[...,0],70,144)+.32*(1-smooth(base[...,0],70,144))
        pigment *= np.array([.994,.936,.908], 'f')
        pigment += (pores*.56+micro*3.8)[..., None]
        # Keep small-scale detail when albedo is compressed, including at the temples.
        pigment += (base-ndimage.gaussian_filter(base,(1.8,1.8,0)))*.42
        blend = (.67*skin)[..., None]
        colour[region] = np.clip(base*(1-blend)+pigment*blend, 0, 255)
        normal[region] = np.clip(normal[region]*(1-blend)+scan_norm*blend, 0, 255)
    for tag, pixels, quality in [('head', colour, 91), ('headn', normal, 92)]:
        out = io.BytesIO()
        Image.fromarray(pixels).save(out, 'WEBP', quality=quality, method=5)
        maps[tag] = out.getvalue()
        print(tag, pixels.shape, len(maps[tag]))


def pack(meta, maps, p, weights, pair, uv, faces, poses):
    """Same columnar format as cilveki.py. The regular actor stays available
    without loading these textures on small devices.
    """
    if max(len(pair), len(p)) > 65535:
        raise ValueError('16 bit index overflow')
    blob = io.BytesIO()

    def put(data, kind='<u2'):
        blob.write(data.astype(kind).T.tobytes())

    lo, span = p.min(0), float(np.ptp(p, axis=0).max())
    put(np.rint((p-lo)/span*65535))
    order = np.argsort(-weights, axis=1)[:, :4]
    w = np.take_along_axis(weights, order, axis=1)
    w = np.rint(w/w.sum(1, keepdims=True)*255)
    w[:, 0] += 255-w.sum(1)
    put(order, 'u1')
    put(w, 'u1')
    put(pair)
    put(np.rint((uv-meta['uv'][:2])/meta['uv'][2:]*65535))
    put(faces.ravel())
    for i, record in enumerate(meta['morphs']):
        d = poses[:, i]
        ids = np.flatnonzero(abs(d).max(1) > .000015)
        record[1] = len(ids)
        put(ids)
        put(np.rint(d[ids]/record[2]*32000), '<i2')
    compressor = zlib.compressobj(9, zlib.DEFLATED, -15)
    payload = compressor.compress(blob.getvalue())+compressor.flush()
    meta.update(points=len(p), vertices=len(pair), indices=faces.size, at=lo.tolist(), span=span,
                body=len(payload), images=[[tag, len(v)] for tag, v in maps.items()],
                scan='Infinite by Lee Perry-Smith, triplegangers.com, CC BY 3.0, adapted for Priekule')
    head = json.dumps(meta, separators=(',', ':')).encode()
    path = PEOPLE / 'gatis4.bin'
    path.write_bytes(struct.pack('<I', len(head))+head+payload+b''.join(maps.values()))
    print(path, len(pair), 'vertices,', meta['rows'][1][2]//3, 'head triangles,', path.stat().st_size, 'bytes')


def build():
    meta, maps, p, weights, pair, uv, faces, poses = source()
    cut = meta['rows'][1][1]//3
    body, head = faces[:cut], faces[cut:]
    for _ in range(2):
        p, weights, pair, uv, head, poses = subdivide(p, weights, pair, uv, head, poses)
    wrap(p, weights, pair, uv, head)
    retopology(p, pair, head)
    meta['rows'][1][2] = head.size
    material(maps)
    pack(meta, maps, p, weights, pair, uv, np.vstack([body, head]), poses)


if __name__ == '__main__':
    build()
