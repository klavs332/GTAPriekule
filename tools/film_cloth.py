"""Cloth for tools/film_actors.py: finer garments, folds from a small cloth simulation, and what they leave in the pictures.

A garment of the sources is a smooth shell around the body. Here it gets a little more cloth than it needs, hangs from
where it is held, rests on the body and buckles. The folds go into the shape where the outline shows them, and into the
normal map and the colour where it does not. Everything is worked out from fixed numbers: the same input gives the same files.
"""
import numpy as np
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t

def add(n, i, v):
    """Sums the rows of v into n rows, by index."""
    return np.stack([np.bincount(i, v[:, k], n) for k in range(v.shape[1])], 1)

# --- finer meshes -------------------------------------------------------------
class Grid:
    """Faces as flat lists of corners: `p` point, `t` uv, `at` first corner of each face, `n` corners in it."""
    def __init__(self, faces, uv):
        self.n = np.array([len(f) for f in faces]); self.at = np.concatenate([[0], np.cumsum(self.n)[:-1]])
        self.p, self.t = (np.array([c[k] for f in faces for c in f]) for k in (0, 1)); self.uv = uv; self.link()
    def link(self):
        face = np.repeat(np.arange(len(self.n)), self.n); i = np.arange(len(self.p)); self.face = face
        self.next, self.last = np.where(i + 1 < self.at[face] + self.n[face], i + 1, self.at[face]), np.where(i > self.at[face], i - 1, self.at[face] + self.n[face] - 1)
        ends = np.sort(np.stack([self.p, self.p[self.next]], 1), 1); self.edges, self.edge, self.use = np.unique(ends, axis=0, return_inverse=True, return_counts=True); self.edge = self.edge.reshape(-1)
    def finer(self, *values):
        """One step of Catmull and Clark: rounder points, and everything else that lies on them the same way."""
        P, F, E = values[0].shape[0], len(self.n), len(self.edges); a, b = self.edges.T; rim = self.use != 2; out = []
        for v in values:
            mid = add(F, self.face, v[self.p]) / self.n[:, None]; half = (v[a] + v[b]) / 2; sides = add(E, self.edge, mid[self.face])
            e = np.where(rim[:, None], half, (v[a] + v[b] + sides) / 4)
            n = np.bincount(self.p, minlength=P).astype(float); Q = add(P, self.p, mid[self.face]) / np.maximum(n, 1)[:, None]
            m = np.bincount(np.concatenate([a, b]), minlength=P).astype(float); R = (add(P, a, half) + add(P, b, half)) / np.maximum(m, 1)[:, None]
            s = (Q + 2 * R + (n[:, None] - 3) * v) / np.maximum(n, 1)[:, None]
            ra, rb = a[rim], b[rim]; k = np.bincount(np.concatenate([ra, rb]), minlength=P); edge = (add(P, ra, v[rb]) + add(P, rb, v[ra]) + 6 * v) / 8; s = np.where((k == 2)[:, None], edge, np.where((k > 0)[:, None], v, s))
            out.append(np.concatenate([np.where(n[:, None] > 0, s, v), e, mid]))
        T = len(self.uv); ends = np.sort(np.stack([self.t, self.t[self.next]], 1), 1); te, ti = np.unique(ends, axis=0, return_inverse=True); ti = ti.reshape(-1)
        uv = np.concatenate([self.uv, self.uv[te].mean(1), add(F, self.face, self.uv[self.t]) / self.n[:, None]]); C = len(self.p); g = Grid.__new__(Grid)
        g.p = np.stack([self.p, P + self.edge, P + E + self.face, P + self.edge[self.last]], 1).reshape(-1); g.t = np.stack([self.t, T + ti, T + len(te) + self.face, T + ti[self.last]], 1).reshape(-1)
        g.n = np.full(C, 4); g.at = np.arange(C) * 4; g.uv = uv; g.link(); return (g, *out)
    def only(self, keep):
        """The faces for which `keep` holds; points and uvs stay."""
        c = keep[self.face]; g = Grid.__new__(Grid); g.p, g.t, g.n, g.uv = self.p[c], self.t[c], self.n[keep], self.uv; g.at = np.concatenate([[0], np.cumsum(g.n)[:-1]]).astype(int); g.link(); return g
    def triangles(self):
        """Pairs (point, uv) and triangles over them."""
        pairs, i = np.unique(np.stack([self.p, self.t], 1), axis=0, return_inverse=True); i = i.reshape(-1); t = []
        for k in range(1, self.n.max() - 1):
            m = self.n > k + 1; a = self.at[m]; t.append(np.stack([i[a], i[a + k], i[a + k + 1]], 1))
        return pairs[:, 0], self.uv[pairs[:, 1]], np.concatenate(t)
    def islands(self, count):
        """A number for every point: which loose piece of cloth it belongs to."""
        lab = np.arange(count); a, b = self.edges.T
        while True:
            new = lab.copy(); np.minimum.at(new, a, lab[b]); np.minimum.at(new, b, lab[a]); new = new[new]
            if (new == lab).all(): return np.unique(lab, return_inverse=True)[1].reshape(-1)
            lab = new

def join(a, pa, b, pb):
    g = Grid.__new__(Grid); g.p, g.t = np.concatenate([a.p, b.p + pa]), np.concatenate([a.t, b.t + len(a.uv)]); g.n = np.concatenate([a.n, b.n]); g.uv = np.concatenate([a.uv, b.uv]); g.at = np.concatenate([[0], np.cumsum(g.n)[:-1]]); g.link(); return g

def normals(p, tris):
    f = np.cross(p[tris[:, 1]] - p[tris[:, 0]], p[tris[:, 2]] - p[tris[:, 0]]); return unit(sum(add(len(p), tris[:, k], f) for k in range(3)))
def nearest(p, q):
    """Index of the nearest q for every p, and how far it is."""
    p, q = p.astype('f4'), q.astype('f4'); qq = (q * q).sum(1); lot = max(40, int(4e7 / len(q))); i = np.concatenate([(qq - 2 * c @ q.T).argmin(1) for c in np.array_split(p, len(p) // lot + 1)]); return i, np.linalg.norm(p - q[i], axis=1)
def relax(g, v, times, k=.6, soft=None):
    """Smooths values over the mesh; the rims only along themselves."""
    a, b = g.edges.T; rim = g.use != 2; on = np.zeros(len(v), bool); on[g.edges[rim]] = True; ok = rim | ~(on[a] | on[b]); wa, wb = ok | ~on[a], ok | ~on[b]
    n = np.maximum(np.bincount(a[wa], minlength=len(v)) + np.bincount(b[wb], minlength=len(v)), 1)[:, None]; k = k if soft is None else k * soft[:, None]
    for _ in range(times): v = v + k * ((add(len(v), a[wa], v[b[wa]]) + add(len(v), b[wb], v[a[wb]])) / n - v)
    return v

# --- the simulation -----------------------------------------------------------
def straight(g):
    """Triples in a row (a, middle, c) over every ordinary point: the cloth resists being bent there."""
    o = np.argsort(g.p, kind='stable'); p = g.p[o]; first = np.nonzero(np.diff(p, prepend=-1))[0]; n = np.diff(np.append(first, len(p))); i = first[n == 4][:, None] + np.arange(4)
    c = o[i]; a, b = g.p[g.last[c]], g.p[g.next[c]]; total = (a.sum(1) + b.sum(1)) / 2; mid = g.p[c[:, 0]]; out = []
    for s in (a[:, 0], b[:, 0]):
        by = np.where(b == s[:, None], a, 0).sum(1) + np.where(a == s[:, None], b, 0).sum(1); far = total - s - by; ok = ((a == s[:, None]).sum(1) == 1) & ((b == s[:, None]).sum(1) == 1) & (far == far.astype(int)); out.append(np.stack([s, mid, far.astype(int)], 1)[ok])
    # and the free edges along themselves: hems are stiff
    r = g.edges[g.use == 1]; k = np.bincount(r.reshape(-1), minlength=g.p.max() + 1); s = np.zeros(len(k)); np.add.at(s, r[:, 0], r[:, 1]); np.add.at(s, r[:, 1], r[:, 0]); e = r[(k[r[:, 0]] == 2)]; c = (s[e[:, 0]] - e[:, 1]).astype(int); ok = c > e[:, 1]
    return np.concatenate(out), np.stack([c, e[:, 0], e[:, 1]], 1)[ok | (c < e[:, 1])]

def drape(g, p0, more, hold, wall, face, low, high, bend=.25, steps=260, inner=5, pull=1.3, seed=1):
    """Lets the cloth fall. `more(mid, along)`: how much longer each thread is than now; `hold`: 0..1 how hard a point is kept;
    `wall`, `face`: the nearest place of the body and its normal; `low`, `high`: how near and far from it the point may be."""
    n = len(p0); quad = g.n == 4; q = g.p[g.at[quad][:, None] + np.arange(4)]; E = g.edges; D = np.concatenate([q[:, [0, 2]], q[:, [1, 3]]]); B, H = straight(g); soft = len(B); B = np.concatenate([B, H])
    a, b = np.concatenate([E, D, B[:, [0, 2]]]).T; far = lambda i, j: np.linalg.norm(p0[i] - p0[j], axis=1)
    f = lambda i, j: more((p0[i] + p0[j]) / 2, unit(p0[j] - p0[i])); L = np.concatenate([far(*E.T) * f(*E.T), far(*D.T) * f(*D.T), np.where(np.arange(len(B)) < soft, (far(B[:, 0], B[:, 1]) + far(B[:, 1], B[:, 2])) * .995, far(B[:, 0], B[:, 2]))])
    kind = np.repeat([0, 1, 2], [len(E), len(D), len(B)]); push = np.array([1., .35, bend])[kind]; push[len(push) - len(H):] = 1; drag = np.array([1., .35, 0.])[kind]
    count = np.maximum(np.bincount(a, push, n) + np.bincount(b, push, n), 1); p = p0 + .0004 * np.random.default_rng(seed).standard_normal(p0.shape) * (1 - hold)[:, None]; old = p.copy(); ends = np.concatenate([a, b])
    for s in range(steps):
        calm = smooth(.75, 1, s / steps); v = (p - old) * (.94 - .3 * calm); old = p.copy(); p = p + v; p[:, 1] -= 9.8 * .0045 ** 2 * (1 - hold)
        for _ in range(inner):
            d = p[b] - p[a]; l = np.sqrt((d * d).sum(1)); off = (l - L) / np.maximum(l, 1e-6); off *= np.where(off < 0, push, drag) * .5; d *= off[:, None]
            move = np.stack([np.bincount(ends, np.concatenate([d[:, k], -d[:, k]]), n) for k in range(3)], 1) / count[:, None]; p += pull * move
            p += (p0 - p) * hold[:, None]
            h = ((p - wall) * face).sum(1); p += face * (np.clip(h, low, high) - h)[:, None]
    return p

# --- hems and light -----------------------------------------------------------
def hems(g, p, tris_normal, thick, deep, extra):
    """Turns every free edge inwards, so that the cloth has a thickness. `extra`: more arrays by point, copied along."""
    P = len(p); rim = np.nonzero((g.use == 1) & (thick[g.edges[:, 0]] > 0))[0]; c = np.nonzero(np.isin(g.edge, rim))[0]; a, b = g.p[c], g.p[g.next[c]]; ids = np.unique(np.concatenate([a, b])); slot = np.zeros(P, int); slot[ids] = np.arange(len(ids)); R = len(ids)
    into = np.zeros_like(p); w = np.zeros(P)      # the way from the edge into the cloth
    for e, f in ((a, g.p[g.last[c]]), (b, g.p[g.next[g.next[c]]])): d = unit(p[f] - p[e]); into += add(P, e, d)
    n = tris_normal[ids]; t = thick[ids][:, None]; into = into[ids]; into = unit(into - (into * n).sum(1)[:, None] * n); q0 = p[ids]; q1 = q0 - n * t; q2 = q1 + into * deep[ids][:, None]
    ta, tb = g.t[c], g.t[g.next[c]]; tid, inv = np.unique(np.concatenate([ta, tb]), return_inverse=True); inv = inv.reshape(-1); m = len(tid); near = np.zeros((m, 2)); near[inv[:len(c)]] = g.uv[g.t[g.last[c]]]; near[inv[len(c):]] = g.uv[g.t[g.next[g.next[c]]]]
    T = len(g.uv) + m; u0 = g.uv[tid]; u1, u2 = u0 + (near - u0) * .15, u0 + (near - u0) * .6; sa, sb, ia, ib = slot[a], slot[b], inv[:len(c)], inv[len(c):]
    # points and uvs of their own: the edge stays sharp, and the simplifier keeps it where it is
    quads = [np.stack([P + sb, P + sa, P + R + sa, P + R + sb], 1), np.stack([P + R + sb, P + R + sa, P + 2 * R + sa, P + 2 * R + sb], 1)]; uvq = [np.stack([T - m + ib, T - m + ia, T + ia, T + ib], 1), np.stack([T + ib, T + ia, T + m + ia, T + m + ib], 1)]
    h = Grid.__new__(Grid); h.p, h.t = np.concatenate([g.p, *[q.reshape(-1) for q in quads]]), np.concatenate([g.t, *[q.reshape(-1) for q in uvq]]); h.uv = np.concatenate([g.uv, u0 + 2e-5, u1, u2]); h.n = np.concatenate([g.n, np.full(2 * len(c), 4)]); h.at = np.concatenate([[0], np.cumsum(h.n)[:-1]]); h.link()
    return (h, np.concatenate([p, q0, q1, q2]), *[np.concatenate([e, e[ids], e[ids], e[ids]]) for e in extra])

def closed(p, n, area, q, m, take=9000, reach=.12, seed=5):
    """How much of the light is kept away from the points p by the surfaces around them (q with normals m and their areas)."""
    rng = np.random.default_rng(seed); w = area / area.sum(); i = rng.choice(len(q), min(take, len(q)), replace=False, p=w) if len(q) > take else np.arange(len(q)); big = area.sum() / len(i)
    q, m = q[i].astype('f4'), m[i].astype('f4'); out = []; p = p + n * .002
    for c, k in zip(np.array_split(p.astype('f4'), len(p) // 600 + 1), np.array_split(n.astype('f4'), len(p) // 600 + 1)):
        d = q[None] - c[:, None]; r2 = (d * d).sum(-1); r = np.sqrt(r2) + 1e-6; near = np.clip(1 - r / reach, 0, 1); up = np.clip((d * k[:, None]).sum(-1) / r, 0, 1); back = np.abs((d * m[None]).sum(-1)) / r
        out.append((up * back * near * big / (r2 * 3.14 + big)).sum(1))
    return np.clip(np.concatenate(out), 0, 1)

# --- pictures -----------------------------------------------------------------
def fill(uv, tris, size, *values):
    """Like raster() of film_actors.py, for many small triangles: neighbours of one size are done together."""
    out = [np.zeros((size, size, v.shape[-1]), 'f4') for v in values]; hit = np.zeros((size, size), bool); p = np.stack([uv[..., 0] * size, (1 - uv[..., 1]) * size], -1)
    q = p[tris] if uv.ndim == 2 else p; corner = [v[tris] if v.ndim == 2 else v for v in values]; lo, hi = np.floor(q.min(1) - 1).astype(int), np.ceil(q.max(1) + 1).astype(int); wide = (hi - lo).max(1); order = np.argsort(wide, kind='stable')
    det = (q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1]); order = order[np.abs(det[order]) > 1e-7]; at = 0
    while at < len(order):
        w = max(4, int(wide[order[at]] * 1.3) + 1); end = min(at + max(1, 1500000 // w ** 2), at + np.searchsorted(wide[order[at:]], w, 'right')); i = order[at:end]; at = end
        y, x = np.mgrid[0:w, 0:w]; X, Y = lo[i, 0, None, None] + x, lo[i, 1, None, None] + y; a, b, c = (q[i, k][:, :, None, None] for k in range(3)); gx, gy = X + .5, Y + .5; d = det[i][:, None, None]
        s = ((gx - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (gy - a[:, 1])) / d; r = ((b[:, 0] - a[:, 0]) * (gy - a[:, 1]) - (gx - a[:, 0]) * (b[:, 1] - a[:, 1])) / d
        m = (s >= -.06) & (r >= -.06) & (s + r <= 1.06) & (X >= 0) & (Y >= 0) & (X < size) & (Y < size); j, *_ = np.nonzero(m); s, r, X, Y = s[m][:, None], r[m][:, None], X[m], Y[m]; hit[Y, X] = True
        for v, o in zip(corner, out): v = v[i[j]]; o[Y, X] = v[:, 0] * (1 - s - r) + v[:, 1] * s + v[:, 2] * r
    return *out, hit

def slopes(p, uv, tris):
    """For every triangle: how fast u and v grow along the surface, as vectors."""
    a, b, c = (p[tris[:, k]] for k in range(3)); ua, ub, uc = (uv[tris[:, k]] for k in range(3)); e, f = b - a, c - a; n = np.cross(e, f); n2 = np.maximum((n * n).sum(1, keepdims=True), 1e-18); x, y = np.cross(f, n), np.cross(n, e)
    return ((ub - ua)[:, :1] * x + (uc - ua)[:, :1] * y) / n2, ((ub - ua)[:, 1:] * x + (uc - ua)[:, 1:] * y) / n2

def bake(Nb, Nt, gu, gv, height=None):
    """The normal map (x, y as three.js reads them without tangents) that turns the normals Nb into Nt, with a relief `height` in metres on top."""
    size = len(Nb); Nb = unit(Nb); Nt = unit(Nt)
    if height is not None: dy, dx = np.gradient(height); Nt = Nt - (dx * size)[..., None] * gu + (dy * size)[..., None] * gv
    G = np.maximum(np.maximum(np.linalg.norm(gu, axis=-1), np.linalg.norm(gv, axis=-1)), 1e-9)[..., None]; T, B = gu / G, gv / G; t = Nt / np.maximum((Nt * Nb).sum(-1, keepdims=True), .25); t = t - (t * Nb).sum(-1, keepdims=True) * Nb
    tt, bb, tb, tx, bx = ((x * y).sum(-1) for x, y in ((T, T), (B, B), (T, B), (T, t), (B, t))); d = np.maximum(tt * bb - tb * tb, 1e-6); x, y = (tx * bb - bx * tb) / d, (bx * tt - tx * tb) / d
    l = np.sqrt(x * x + y * y + 1); return np.clip(x / l, -.93, .93), np.clip(y / l, -.93, .93)

def lengths(ends, count, long):
    """The way run along a chain of directed edges (pairs of numbers), up to the start of each."""
    after = np.full(count, -1); after[ends[:, 0]] = np.arange(len(ends)); first = np.ones(len(ends), bool); nxt = after[ends[:, 1]]; first[nxt[nxt >= 0]] = False; out = np.full(len(ends), -1.)
    for s in [*np.nonzero(first)[0], *range(len(ends))]:
        way = 0.
        while s >= 0 and out[s] < 0: out[s] = way; way += long[s]; s = nxt[s]
    return np.stack([out, out + long], 1)

def distance(uv, ends, size, P, run, reach=32):
    """How far every texel is, in metres on the surface, from the lines given by pairs of uvs; the place of the nearest point, and how far along the line."""
    a, b = uv[ends[:, 0]], uv[ends[:, 1]]; n = np.maximum(np.ceil(np.abs(b - a).max(1) * size * 1.5).astype(int), 1) + 1; i = np.repeat(np.arange(len(a)), n); k = np.arange(len(i)) - np.repeat(np.concatenate([[0], np.cumsum(n)[:-1]]), n); q = a[i] + (b - a)[i] * (k / np.maximum(n[i] - 1, 1))[:, None]
    x, y = np.clip((q[:, 0] * size).astype(int), 0, size - 1), np.clip(((1 - q[:, 1]) * size).astype(int), 0, size - 1); seed = np.full((size, size), -1); seed[y, x] = y * size + x; way = np.zeros((size, size)); way[y, x] = run[i, 0] + (run[i, 1] - run[i, 0]) * (k / np.maximum(n[i] - 1, 1)); best = np.where(seed >= 0, 0., 1e9); yy, xx = np.mgrid[0:size, 0:size]; jump = reach
    while jump:
        for dy in (-jump, 0, jump):
            for dx in (-jump, 0, jump):
                s = np.roll(seed, (dy, dx), (0, 1)); d = np.where(s >= 0, (s // size - yy) ** 2 + (s % size - xx) ** 2, 1e9); m = d < best; seed[m] = s[m]; best[m] = d[m]
        jump //= 2
    s = np.maximum(seed, 0); at = P[s // size, s % size]; d = np.where(seed >= 0, np.linalg.norm(P - at, axis=-1), 9.); return d, at, way[s // size, s % size]
