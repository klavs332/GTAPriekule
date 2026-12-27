#!/usr/bin/env python3
"""No īstu cilvēku ierakstiem (CMU Motion Capture Database, brīvi lietojama) uztaisa src/film/moves.js.

  python3 tools/mocap.py <mape ar .bvh>        vajag numpy

Faili: https://github.com/una-dinosauria/cmu-mocap, data/<cilvēks>/<fails>.bvh, vārdi ir GAIT un LIVE.
Gaita ir vidējais solis pa fāzēm (0 kreisā papēža pieskāriens). Viss ir novirzes no vidējās pozas, ko pieliek klāt ainas pašas pozai, tāpēc rokas un kājas paliek tur, kur tās noliek aina.
"""
import sys
from pathlib import Path
import numpy as np

SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'src/film/moves.js'
INCH = 2.54 / 45  # vienība failos -> metri
PHASES, FPS = 32, 20
GAIT = {'heavy': ('17_08', .9, 2.0)}  # fails, soļa īsākais un garākais laiks
LIVE = {'loom': ('22_18', 1.0, 4.45, .9), 'explain': ('18_08', .5, 16.5, .9), 'wait': ('77_02', .3, 7.5, 1.4)}  # fails, no, līdz, vidējās pozas logs

def load(path):
    names, par, off, chans, stack, rows, i = [], [], [], [], [], open(path, errors='replace').read().split('\n'), 0
    while True:
        t = rows[i].split(); i += 1
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): names.append(t[1]); par.append(stack[-1] if stack else -1); stack.append(len(names) - 1)
        elif t[0] == 'End': stack.append(-9)
        elif t[0] == 'OFFSET' and stack[-1] != -9: off.append([float(x) for x in t[1:4]])
        elif t[0] == 'CHANNELS': chans.append(t[2:])
        elif t[0] == '}':
            stack.pop()
            if not stack: break
    while not rows[i].startswith('Frame Time'): i += 1
    dt = float(rows[i].split()[2]); D = np.array([[float(x) for x in l.split()] for l in rows[i + 1:] if l.strip()]); N = len(D)
    R, P, k = np.zeros((N, len(names), 3, 3)), np.zeros((N, len(names), 3)), 0
    def turn(a, deg):
        c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg)); o, z = np.ones_like(c), np.zeros_like(c)
        return np.stack({'X': [o,z,z,z,c,-s,z,s,c], 'Y': [c,z,s,z,o,z,-s,z,c], 'Z': [c,-s,z,s,c,z,z,z,o]}[a], -1).reshape(-1, 3, 3)
    for j, c in enumerate(chans):
        r, p = np.tile(np.eye(3), (N, 1, 1)), np.tile(np.array(off[j]), (N, 1))
        for n in c:
            if n.endswith('position'): p[:, 'XYZ'.index(n[0])] = D[:, k]
            else: r = r @ turn(n[0], D[:, k])
            k += 1
        if par[j] < 0: R[:, j], P[:, j] = r, p
        else: R[:, j] = R[:, par[j]] @ r; P[:, j] = P[:, par[j]] + np.einsum('nij,nj->ni', R[:, par[j]], p)
    at = {n: k for k, n in enumerate(names)}
    P *= INCH
    return (lambda n: R[:, at[n]]), (lambda n: P[:, at[n]]), dt

def soft(x, s):
    if s < .3: return x
    r = int(4 * s) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    return np.apply_along_axis(lambda c: np.convolve(c, k, 'valid'), 0, np.pad(x, [(r, r)] + [(0, 0)] * (x.ndim - 1), 'edge'))
def euler(R):
    """yaw, pitch forwards, roll: the order of turned() in puppet.js."""
    return np.stack([np.unwrap(np.arctan2(R[:, 0, 2], R[:, 2, 2])), np.arcsin(np.clip(-R[:, 1, 2], -1, 1)), np.arctan2(R[:, 1, 0], R[:, 1, 1])], 1)
def spin(yaw):
    c, s = np.cos(yaw), np.sin(yaw); o, z = np.ones_like(c), np.zeros_like(c)
    return np.stack([c, z, -s, z, o, z, s, z, c], -1).reshape(-1, 3, 3)  # the world seen by somebody who looks along yaw

NAMES = ['hipsYaw','hipsPitch','hipsRoll','chestYaw','chestPitch','chestRoll','headYaw','headPitch','headRoll','side','up','ahead','leftSide','leftUp','leftAhead','rightSide','rightUp','rightAhead','headSide','headUp','headAhead']
def channels(rot, pos, yaw):
    """All of him, seen from where he looks: turns in radians, the hips and the wrists in metres."""
    S = spin(yaw); t = lambda n: euler(S @ rot(n)); far = lambda a, b: np.einsum('nij,nj->ni', S, pos(a) - pos(b))
    return np.concatenate([t('Hips'), t('Spine1'), t('Head'), pos('Hips'), far('LeftHand', 'Spine1'), far('RightHand', 'Spine1'), pos('Head')], 1)

def gait(file, short, long):
    rot, pos, dt = load(SRC / (file + '.bvh')); H = pos('Hips'); v = np.gradient(soft(H[:, [0, 2]], .17 / dt), dt, axis=0); speed = np.hypot(*v.T)
    d = v / np.maximum(speed, 1e-6)[:, None]; yaw = soft(np.unwrap(np.arctan2(d[:, 0], d[:, 1])), .25 / dt)
    rel = soft(((pos('LeftFoot') - H)[:, [0, 2]] * d).sum(1), .035 / dt)
    beats = [i for i in range(2, len(rel) - 2) if rel[i] > rel[i-1] and rel[i] >= rel[i+1] and speed[i] > .6 and rel[i] > .12]
    C = channels(rot, pos, yaw); road = soft(H, .5 / dt); C[:, 9:12] = np.einsum('nij,nj->ni', spin(yaw), H - road); C[:, 18:] = np.einsum('nij,nj->ni', spin(yaw), pos('Head') - road)
    all_ = []
    for a, b in zip(beats, beats[1:]):
        if not short < (b - a) * dt < long or abs(yaw[b] - yaw[a]) > .35 or speed[a:b].min() < .4 or abs(C[a:b, 0].mean() - 2 * np.pi * round(C[a:b, 0].mean() / 2 / np.pi)) > .4: continue  # also not backwards
        all_.append(np.stack([np.interp(np.linspace(a, b, PHASES, endpoint=False), np.arange(len(C)), C[:, k]) for k in range(C.shape[1])], 1))
    M = np.median(all_, 0); M -= M.mean(0); M = (np.roll(M, 1, 0) + 2 * M + np.roll(M, -1, 0)) / 4
    print(file, len(all_), 'soļi', 'ātrums %.2f' % np.median(speed[speed > .6])); 
    for k, n in enumerate(NAMES): print('   %-10s %6.3f .. %6.3f' % (n, M[:, k].min(), M[:, k].max()))
    return M
def live(file, a, b, slow):
    rot, pos, dt = load(SRC / (file + '.bvh')); H = pos('Hips'); yaw = soft(euler(rot('Hips'))[:, :1], slow / dt)[:, 0]; C = channels(rot, pos, yaw)
    C[:, 9:12] = np.einsum('nij,nj->ni', spin(yaw), H - soft(H, slow / dt)); C[:, 18:] = np.einsum('nij,nj->ni', spin(yaw), pos('Head') - soft(pos('Head'), slow / dt)); C = C - soft(C, slow / dt); C = soft(C, .025 / dt)
    t = np.arange(a, b, 1 / FPS) / dt; M = np.stack([np.interp(t, np.arange(len(C)), C[:, k]) for k in range(C.shape[1])], 1)
    # The end leads into the beginning.
    n = int(.8 * FPS); w = np.linspace(0, 1, n)[:, None]; w = w * w * (3 - 2 * w); M = np.concatenate([M[-n:] * (1 - w) + M[:n] * w, M[n:-n]])
    print(file, '%.1f s' % (len(M) / FPS), ' '.join('%s %.3f' % (n, s) for n, s in zip(NAMES, M.std(0))))
    return M

rows = {**{k: gait(*v) for k, v in GAIT.items()}, **{k: live(*v) for k, v in LIVE.items()}}
def pack(M): return ' ' + repr(','.join(str(int(round(x * 1000))) for x in M.reshape(-1)))
text = f"""// Izveido tools/mocap.py, ar roku nemaina. Īstu cilvēku kustības: The data used in this project was obtained from mocap.cs.cmu.edu.
// The database was created with funding from NSF EIA-0196217.
/** Thousandths of a radian or of a metre, row after row: {', '.join(NAMES)}. */
export const WIDTH={len(NAMES)},PHASES={PHASES},FPS={FPS};
export const gaits={{
{chr(10).join(f'{k}:{pack(rows[k])},' for k in GAIT)}
}};
export const lives={{
{chr(10).join(f'{k}:{pack(rows[k])},' for k in LIVE)}
}};
"""
OUT.write_text(text, encoding='utf8'); print(OUT.name, len(text) // 1024, 'KB')
