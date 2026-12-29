"""Bake wind and articulated compression into Tomass' skinned suit.

The seven oscillator channels drive additive cloth modes in garment space.
No callbacks, caches or frame-order dependence in the saved project.
"""
from math import tau

import bmesh
import numpy as np


def _ramp(x, a, b):
    t = np.clip((x-a)/(b-a), 0., 1.)
    return t*t*(3.-2.*t)


def _bell(x, width):
    return np.exp(-(x/width)**2)


def _patterns(mesh):
    # The glTF exporter splits panels on UV seams. Identify the cut pieces
    # before welding them so jacket tails can slide independently of trousers.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    label = bm.verts.layers.float.new('Suit pattern')
    pending = set(bm.verts)
    while pending:
        panel = [pending.pop()]
        for v in panel:
            for e in v.link_edges:
                u = e.other_vert(v)
                if u in pending:
                    panel.append(u)
                    pending.remove(u)
        bottom = min(v.co.z for v in panel)
        if bottom < .12:
            part = 1  # trousers
        elif .72 < bottom < .85:
            part = 2  # coat
        elif bottom < 1.05 and max(abs(v.co.x) for v in panel) > .45:
            part = 3  # sleeve
        else:
            continue
        for v in panel:
            v[label] = part
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.000008)
    for e in bm.edges:
        e.smooth = True
    for face in bm.faces:
        face.smooth = True
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=2, use_grid_fill=True)
    bm.to_mesh(mesh)
    bm.free()
    # Imported split normals are frozen in the pressed, unwrinkled pose.
    if 'custom_normal' in mesh.attributes:
        mesh.attributes.remove(mesh.attributes['custom_normal'])
    mesh.update()
    part = np.empty(len(mesh.vertices), np.float32)
    mesh.attributes['Suit pattern'].data.foreach_get('value', part)
    return np.rint(part)


_LIMBS = ('LeftForeArm', 'RightForeArm', 'LeftLeg', 'RightLeg')


def _motion(scene, rig):
    # The city cut skips hundreds of metres. Differentiate on each side so
    # the edit itself never enters the inertial forcing.
    fps = scene.render.fps/scene.render.fps_base
    pos, basis, joints = [], [], []
    for frame in range(1, 313):
        scene.frame_set(frame)
        world = rig.matrix_world
        bones = rig.pose.bones
        pos.append([tuple(world @ bones[n].head) for n in ('Hips', *_LIMBS)])
        basis.append(np.asarray(world.to_3x3()))
        joints.append([bones[n].vector.angle(bones[n].parent.vector) for n in _LIMBS])
    def derivative(a):
        return np.concatenate([np.gradient(section, axis=0)*fps
                               for section in (a[:154], a[154:])])
    vel = derivative(np.asarray(pos))
    acc = derivative(vel)
    t = np.arange(len(pos))/fps
    # Local air velocity. The cabin shelters the fabric until the push-off.
    wind = np.stack([3.+2.*np.sin(t*4.3), .8*np.sin(t*8.6), 1.8*np.cos(t*2.7)], axis=1)
    air = (wind[:, None, :]-vel) @ np.asarray(basis)
    air *= (.22+.78*_ramp(t*fps, 71., 83.))[:, None, None]
    speed = np.linalg.norm(air, axis=2)
    load = speed**2 / (speed**2+19**2)
    impulse = np.tanh((acc @ np.asarray(basis))/45.)
    # Joint flexion bunches material across the inside of a hinge. Each
    # sleeve/leg receives its own drag, unsteady wake and acceleration.
    phase = np.cumsum((3.45+.053*speed[:, 0])*tau/fps)
    wake = np.sin(phase[:, None]+np.array([.5, 2.7, 1.8, 3.4]))
    bends = _ramp(np.asarray(joints), .17, 2.19)
    force = np.empty((len(pos), 7))
    force[:, :4] = (.84*bends + load[:, 1:]*(.30+.24*wake)
                    - .19*impulse[:, 1:, 2])
    force[:, 4] = (load[:, 0]*(.89+.31*np.sin(phase))-.34*impulse[:, 0, 2])
    force[:, 5] = np.tanh(air[:, 0, 0]/28.)-.35*impulse[:, 0, 0]
    force[:, 6] = load[:, 0]*(.55*np.cos(phase)+.33*np.sin(t*17.3))-.49*impulse[:, 0, 1]
    # Unit-mass damped oscillators, semi-implicit Euler at 8x playback rate.
    omega = tau*np.array([5.4, 5.1, 4.65, 4.1, 2.8, 3.2, 4.1])
    drag = 2*omega*np.array([.42, .41, .40, .37, .31, .37, .30])
    dt = 1./(fps*8)
    x, v = force[0].copy(), np.zeros(7)
    baked = [x.copy()]
    for a, b in zip(force, force[1:]):
        for sub in range(1, 9):
            goal = a+(b-a)*(sub/8)
            v += dt*(omega**2*(goal-x)-drag*v)
            x += dt*v
        baked.append(x.copy())
    return np.clip(baked, -1.35, 1.35)


def dress(scene):
    suit = next(o for o in scene.objects if o.type == 'MESH' and
                o.active_material and o.active_material.name == 'tomass clothes')
    if 'Suit pattern' in suit.data.attributes:
        return
    rig, mesh = suit.parent, suit.data
    original = scene.frame_current
    motion = _motion(scene, rig)
    part = _patterns(mesh)
    p = np.asarray([v.co[:] for v in mesh.vertices])
    n = np.asarray([v.normal[:] for v in mesh.vertices])
    x, y, z = p.T
    side = np.sign(x)
    width = np.abs(x)

    def shape(name, delta, channel=None):
        k = suit.shape_key_add(name=name, from_mix=False)
        co = np.ascontiguousarray(p+delta, dtype=np.float32)
        k.data.foreach_set('co', co.ravel())
        if channel is None:
            k.value = 1.
            return
        k.slider_min, k.slider_max = -1.5, 1.5
        for frame, value in enumerate(motion[:, channel], 1):
            k.value = float(value)
            k.keyframe_insert('value', frame=frame, group='Suit dynamics')

    # Two families of shallow chevrons meet on the bias. Use actual distance
    # down the sleeve so the folds travel with the skin instead of the camera.
    arm = (part == 3)
    leg = (part == 1)
    jacket = (part == 2)
    elbow = np.asarray(rig.data.bones['LeftForeArm'].head_local)
    upper = elbow-np.asarray(rig.data.bones['LeftArm'].head_local)
    lower = np.asarray(rig.data.bones['LeftHand'].head_local)-elbow
    a = np.stack((width, y, z), axis=1)-elbow
    along = a @ (upper/np.linalg.norm(upper))
    below = a @ (lower/np.linalg.norm(lower))
    u = along+(below-along)*_ramp(along+below, -.082, .082)
    sleeve = arm*_ramp(u, -.216, -.124)*_ramp(u, .258, .202)
    elbow_crease = _bell(u-.009, .092)
    groove = 91*u+24*y+1.23*np.sin(32*u-15*y+side)
    sleeve_ribs = np.sin(groove)+.48*np.cos(119*u-37*y+.8*side)
    knee = _bell(z-.489, .132)
    ankle = _bell(z-.144, .078)
    trouser = leg*_ramp(z, .064, .101)*_ramp(z, .94, .764)
    crease = 76*z+23*y+.95*np.sin(26*z+27*width)+side
    pleat = np.sin(crease)+.52*np.cos(103*z-25*y+25*width)
    waist = jacket*_ramp(z, 1.36, 1.165)
    hem = waist*_ramp(z, 1.032, .793)**1.65
    bias = 71*z+27*width+1.35*np.sin(18*z-13*y+side)
    static = (sleeve*(.0020+.0020*elbow_crease)*sleeve_ribs
              +trouser*(.00225+.0021*knee+.0029*ankle)*pleat
              +waist*(.0028*np.sin(bias)+.0018*np.cos(42*x+11*z)))
    shape('Wool • drape', static[:, None]*n)
    for i, limb in enumerate(_LIMBS):
        mask = (side == (1 if i % 2 == 0 else -1))
        if i < 2:
            folds = sleeve*(.0017+.0035*elbow_crease)*np.sin(groove+1.23)
            folds += sleeve*.0041*elbow_crease
        else:
            folds = trouser*(.0022+.0054*knee)*np.cos(crease+.61)
            folds += trouser*.0032*knee
        shape('Flex • '+limb, (mask*folds)[:, None]*n, i)
    # Anchor the lapels and harness. The hem lifts and widens in the slipstream.
    tail = np.column_stack((.031*side*hem, .036*hem*_ramp(y, -.12, .067), .043*hem))
    tail += n*(waist*(.005*np.sin(bias+1.5)+.011*hem))[:, None]
    shape('Coat • lift', tail, 4)
    shape('Coat • yaw', np.column_stack((.034*hem, .009*side*hem, -.022*side*hem)), 5)
    billow = (.006*waist*np.cos(bias-.92)+.014*hem*np.sin(32*x+17*y)
              +.0048*trouser*np.sin(crease-1.6)+.0031*sleeve*np.cos(groove-.81))
    shape('Cloth • wake', n*billow[:, None], 6)
    # Retain the supplied colour and tangent-space textures. More grazing
    # reflection separates overlapping pleats on the dark blue wool.
    shader = suit.active_material.node_tree.nodes.get('Principled BSDF')
    if shader:
        shader.inputs['Roughness'].default_value = .61
        shader.inputs['Sheen Weight'].default_value = .32
    scene.frame_set(original)
    fit_harness(scene, suit)


def fit_harness(scene, suit):
    """Press cloth under the front webbing after the armature has bent the torso."""
    import bpy
    rig = suit.parent
    frame = bpy.data.objects.new('Krūtis • siksnu plakne', None)
    scene.collection.objects.link(frame)
    frame.parent, frame.parent_type, frame.parent_bone = rig, 'BONE', 'Spine2'
    frame.location.y = -rig.data.bones['Spine2'].length
    frame.empty_display_size = .02
    frame.hide_set(True)
    g = bpy.data.node_groups.new('Uzvalks • drošības siksnas', 'GeometryNodeTree')
    suit.modifiers.new('Piespiest audumu zem siksnām', 'NODES').node_group = g
    for io in ('INPUT', 'OUTPUT'):
        g.interface.new_socket(name='Geometry', in_out=io, socket_type='NodeSocketGeometry')
    link = g.links.new
    def node(kind):
        return g.nodes.new(kind)
    def feed(pin, value):
        if isinstance(value, (int, float)):
            pin.default_value = value
        else:
            link(value, pin)
    def math(op, a, b=0):
        m = node('ShaderNodeMath')
        m.operation = op
        feed(m.inputs[0], a)
        feed(m.inputs[1], b)
        return m.outputs[0]
    def ramp(x, lo, hi):
        m = node('ShaderNodeMapRange')
        m.interpolation_type = 'SMOOTHSTEP'
        link(x, m.inputs[0])
        m.inputs[1].default_value = lo
        m.inputs[2].default_value = hi
        return m.outputs[0]
    def mul(a,b): return math('MULTIPLY',a,b)
    def sub(a,b): return math('SUBTRACT',a,b)
    ref = node('GeometryNodeObjectInfo')
    ref.transform_space = 'RELATIVE'
    ref.inputs['Object'].default_value = frame
    def rotate(pos, invert):
        n = node('ShaderNodeVectorRotate')
        n.rotation_type = 'EULER_XYZ'
        n.invert = invert
        link(pos, n.inputs['Vector'])
        link(ref.outputs['Rotation'], n.inputs['Rotation'])
        return n.outputs[0]
    local = node('ShaderNodeVectorMath')
    local.operation = 'SUBTRACT'
    link(node('GeometryNodeInputPosition').outputs[0], local.inputs[0])
    link(ref.outputs['Location'], local.inputs[1])
    axes = node('ShaderNodeSeparateXYZ')
    link(rotate(local.outputs[0], True), axes.inputs[0])
    x,y,z = axes.outputs
    width = math('ABSOLUTE', x)
    # Shoulder pads taper towards the free lapel. The rest-pose panel ID
    # excludes sleeves and legs passing in front of the harness.
    # UV seam vertices can have interpolated panel IDs. Include the whole
    # torso between the lapels instead of leaving pinholes at those seams.
    mesh = suit.data
    rest = np.array([v.co[:] for v in mesh.shape_keys.key_blocks[0].data])
    panel = np.empty(len(rest),'f')
    mesh.attributes['Suit pattern'].data.foreach_get('value',panel)
    torso = _ramp(rest[:,2],.91,1.02)*_ramp(abs(rest[:,0]),.24,.185)
    support = np.maximum(torso, _ramp(abs(panel-2),.75,.25))
    mask = mesh.attributes.new('Harness support','FLOAT','POINT')
    mask.data.foreach_set('value',support.astype('f'))
    attr = node('GeometryNodeInputNamedAttribute')
    attr.data_type = 'FLOAT'
    attr.inputs['Name'].default_value = mask.name
    jacket = attr.outputs[0]
    band = ramp(math('ABSOLUTE', sub(width,.126)), .058, .029)
    band = mul(band, mul(ramp(y,-.298,-.254), ramp(y,.203,.157)))
    # Retain depth order across the shirt, lapels and jacket. A hard clamp
    # would flatten all three fabrics into a single, flickering surface.
    def compress(plane):
        q = math('MAXIMUM',sub(z,plane),0.)
        return math('DIVIDE',mul(q,q),math('ADD',q,.010))
    shoulder = mul(band, compress(sub(.166,mul(.12,y))))
    belt = mul(ramp(width,.182,.148),ramp(math('ABSOLUTE',sub(y,-.091)),.103,.039))
    chest = mul(belt,compress(.181))
    shift = mul(jacket,math('MAXIMUM',shoulder,chest))
    vector = node('ShaderNodeCombineXYZ')
    link(mul(-1.,shift), vector.inputs[2])
    set_pos = node('GeometryNodeSetPosition')
    link(node('NodeGroupInput').outputs[0],set_pos.inputs[0])
    link(rotate(vector.outputs[0],False),set_pos.inputs['Offset'])
    link(set_pos.outputs[0],node('NodeGroupOutput').inputs[0])
    by_level = {}
    def place(n,level):
        if by_level.get(n, -1) >= level: return
        by_level[n] = level
        for pin in n.inputs:
            for wire in pin.links: place(wire.from_node,level+1)
    place(next(n for n in g.nodes if n.type=='GROUP_OUTPUT'),0)
    rows = {}
    for n,level in by_level.items():
        n.location = (-215*level,-335*rows.get(level,0))
        rows[level] = rows.get(level,0)+1
