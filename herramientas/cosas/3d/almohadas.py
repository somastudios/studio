"""Infla las letras: dos telas cosidas por la orilla y aire adentro. almohadas.py S u e n o  →  tela/S.npz
Con AIRE=6,3,… salen globos colgados de un hilo, cada uno con su aire → tela/globo-S.npz"""
AIRE = None
import math
import os
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
import bpy
import numpy as np
from mathutils import Vector, kdtree
from mathutils.geometry import delaunay_2d_cdt

H = float(os.environ.get("TELA", 0.019))  # de qué tamaño es cada cuadrito de tela
FU = bpy.data.fonts.load(os.path.join(AQUI, 'deco', 'shrikhand.ttf'))
s = bpy.context.scene
s.render.fps = 24


def orillas(ch):
    cu = bpy.data.curves.new(ch, 'FONT')
    cu.body, cu.font, cu.size, cu.resolution_u, cu.fill_mode = ch, FU, 3.4, 24, 'NONE'
    o = bpy.data.objects.new(ch, cu)
    s.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ve = {}
    for e in me.edges:
        a, b = e.vertices
        ve.setdefault(a, []).append(b)
        ve.setdefault(b, []).append(a)
    vis, L = set(), []
    for a in ve:
        if a in vis:
            continue
        p, k = [a], a
        vis.add(a)
        while True:
            n = [x for x in ve[k] if x not in vis]
            if not n:
                break
            k = n[0]
            vis.add(k)
            p.append(k)
        L.append(np.array([me.vertices[i].co[:2] for i in p]))
    bpy.data.objects.remove(o)
    R = []
    for p in L:  # puntos parejos
        q = np.r_[p, p[:1]]
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        n = max(12, int(d[-1] / H))
        t = np.linspace(0, d[-1], n, endpoint=False)
        R.append(np.c_[np.interp(t, d, q[:, 0]), np.interp(t, d, q[:, 1])])
    return R


def dentro(P, L):
    c = np.zeros(len(P), bool)
    for p in L:
        a, b = p, np.roll(p, -1, 0)
        for (x1, y1), (x2, y2) in zip(a, b):
            k = (y1 > P[:, 1]) != (y2 > P[:, 1])
            with np.errstate(divide='ignore', invalid='ignore'):
                c ^= k & (P[:, 0] < (x2 - x1) * (P[:, 1] - y1) / (y2 - y1) + x1)
    return c


AIRE = [float(x) for x in os.environ['AIRE'].split(',')] if 'AIRE' in os.environ else None
for ic, ch in enumerate(sys.argv[1:]):
    t0 = time.time()
    L = orillas(ch)
    B = np.concatenate(L)
    lo, hi = B.min(0), B.max(0)
    gx, gy = np.meshgrid(np.arange(lo[0], hi[0], H), np.arange(lo[1], hi[1], H * 0.866))
    gx[1::2] += H / 2
    P = np.c_[gx.ravel(), gy.ravel()]
    P = P[dentro(P, L)]
    kd = kdtree.KDTree(len(B))
    for i, b in enumerate(B):
        kd.insert((*b, 0), i)
    kd.balance()
    di = np.array([kd.find((*p, 0))[2] for p in P])
    P, di = P[di > H * 0.62], di[di > H * 0.62]
    V = np.r_[B, P]
    E, k = [], 0
    for p in L:
        n = len(p)
        E += [(k + i, k + (i + 1) % n) for i in range(n)]
        k += n
    v2, _, F, *_ = delaunay_2d_cdt([Vector(v) for v in V], E, [], 0, 1e-6)
    v2 = np.array([tuple(v) for v in v2])
    F = np.array([f for f in F if len(f) == 3])
    F = F[dentro(v2[F].mean(1), L)]
    assert len(v2) == len(V), (len(v2), len(V))
    nb, n = len(B), len(V)
    dd = np.r_[np.zeros(nb), di]
    y = 0.10 * np.sqrt(dd)
    atras = np.r_[np.arange(nb), np.arange(n, n + n - nb)]  # la orilla es la misma; lo de adentro, otra tela
    X = np.r_[np.c_[V[:, 0], -y, V[:, 1]], np.c_[P[:, 0], y[nb:], P[:, 1]]]
    a = V[F]
    e1, e2 = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]
    gira = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0] > 0
    F[~gira] = F[~gira][:, ::-1]
    C = np.r_[F, atras[F][:, ::-1]]
    me = bpy.data.meshes.new(ch)
    me.from_pydata(X.tolist(), [], C.tolist())
    o = bpy.data.objects.new(ch, me)
    s.collection.objects.link(o)
    m = o.modifiers.new('tela', 'CLOTH')
    q = m.settings
    q.quality, q.mass, q.air_damping = 6, 0.12, 3
    q.tension_stiffness = q.compression_stiffness = 26
    q.shear_stiffness, q.bending_stiffness = 12, 0.02
    q.tension_damping = q.compression_damping = q.shear_damping = 12
    q.use_pressure, q.uniform_pressure_force = True, 7.5
    q.shrink_min = -0.10  # sobra tela: por eso se arruga
    q.effector_weights.gravity = 0
    if AIRE:  # aluminio: no se estira, se arruga con filo
        q.uniform_pressure_force = AIRE[ic]
        q.tension_stiffness = q.compression_stiffness = 60
        q.bending_stiffness, q.shrink_min, q.mass = 0.06, -0.02 if AIRE[ic] > 3 else -0.05 if ch == "o" else -0.11, 0.10  # al que le falta aire le sobra lámina
        q.effector_weights.gravity = 1.0 if AIRE[ic] > 3 or ch == "o" else 3.0
        g = o.vertex_groups.new(name='hilo')
        k0 = 0
        for p in L:  # cada pedazo cuelga de lo más alto que tiene
            if not dentro(p[:1] + 1e-5, [x for x in L if x is not p])[0]:
                zt, zb = p[:, 1].max(), p[:, 1].min()
                g.add([k0 + int(i) for i in np.where(p[:, 1] > zt - 0.035 * max(0.5, zt - zb))[0]], 1.0, 'ADD')
            k0 += len(p)
        q.vertex_group_mass = 'hilo'
    m.collision_settings.use_collision = False
    N = 60
    m.point_cache.frame_start, m.point_cache.frame_end = 1, N
    s.frame_start, s.frame_end = 1, N
    for f in range(1, N + 1):
        s.frame_set(f)
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    Y = np.zeros(len(ev.vertices) * 3)
    ev.vertices.foreach_get('co', Y)
    Y = Y.reshape(-1, 3)
    np.savez(os.path.join(AQUI, 'tela', ('globo-' if AIRE else '') + {'ñ': 'enie'}.get(ch, ch) + '.npz'), v=Y, c=C, plano=X, orillas=np.array([len(p) for p in L]), ancho=FU and (hi - lo))
    print(ch, len(X), 'puntos', round(time.time() - t0, 1), 's · grueso', round(float(Y[:, 1].max() - Y[:, 1].min()), 2), 'alto', round(float(hi[1] - lo[1]), 2), flush=True)
    bpy.data.objects.remove(o)
