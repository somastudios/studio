"""La cobija colgada del mostrador, como en el tianguis: pelo por pelo, con el dibujo del tigre."""
import math
import os

import bpy
import numpy as np

from papel import malla

DECO = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deco')
srgb = lambda c: np.where(c <= 0.04045, c / 12.92, ((np.maximum(c, 0.04045) + 0.055) / 1.055) ** 2.4)


class Cobija:
    def __init__(s, S, ancho, x, borde, z, N=120000, arriba=0.45, semilla=5):
        """`borde`: la y de la orilla del mostrador. `arriba`: cuánto se queda acostado sobre él."""
        s.r = r = np.random.default_rng(semilla)
        s.col = S.s.collection
        L = ancho * 1760 / 2400
        NX, NY = 150, 120
        u, v = np.meshgrid(np.linspace(-1, 1, NX), np.linspace(0, 1, NY))
        a = v * L
        R = 0.10
        q = np.clip((a - arriba) / (R * math.pi / 2), 0, 1) * math.pi / 2
        cae = np.maximum(0, a - arriba - R * math.pi / 2)
        on = 0.5 + 0.5 * np.sin(u * 4.6 + 0.9) + 0.22 * np.sin(u * 11 + 2)
        y = borde + np.maximum(0, arriba - a) - R * np.sin(q) - 0.05 - 0.13 * on * np.clip(cae / (L * 0.6), 0, 1)
        zz = z + 0.05 - R * (1 - np.cos(q)) - cae * 0.992 - 0.03 * np.sin(u * 2.2 + 0.4) * np.clip(cae / L, 0, 1)
        s.P = np.dstack([x + u * ancho / 2 * (1 - 0.012 * np.clip(cae / L, 0, 1)), y, zz])
        gx, gy = np.gradient(s.P, axis=1), np.gradient(s.P, axis=0)
        n = np.cross(gy, gx)
        s.M = n / (np.linalg.norm(n, axis=2)[..., None] + 1e-9)
        if s.M[NY // 2, NX // 2, 1] > 0:
            s.M = -s.M
        s.cae = gy / (np.linalg.norm(gy, axis=2)[..., None] + 1e-9)
        s.im = [bpy.data.images.load(os.path.join(DECO, f'cobija-{k}.png')) for k in (0, 1)]
        W, H = s.im[0].size
        s.hu, s.hv = r.uniform(0.037, 0.963, N), r.uniform(0.05, 0.95, N)
        s.C = []
        for i in s.im:
            p = np.zeros(W * H * 4, np.float32)
            i.pixels.foreach_get(p)
            p = p.reshape(H, W, 4)[::-1, :, :3]
            c = srgb(p[np.clip((s.hv * H).astype(int), 0, H - 1), np.clip((s.hu * W).astype(int), 0, W - 1)])
            g = c @ np.array((0.2126, 0.7152, 0.0722), np.float32)
            c = np.clip(g[:, None] + (c - g[:, None]) * 1.18, 0, 1)
            s.C.append(c * r.normal(1, 0.09, N)[:, None].clip(0.6, 1.4))
        m = S.mat('tejido', (1, 1, 1), rug=0.9)
        s.t = m.node_tree.nodes.new('ShaderNodeTexImage')
        s.t.image = s.im[0]
        m.node_tree.links.new(s.t.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
        s.piso = malla('cobija', s.P, m, s.col)
        w = s.piso.modifiers.new('grueso', 'SOLIDIFY')
        w.thickness, w.offset = 0.04, -1
        s.N, s.LA, s.RU = N, r.uniform(0.55, 1.0, N) * ancho * 0.0075, r.normal(size=(N, 3))
        s.hc = bpy.data.hair_curves.new('pelo')
        s.hc.add_curves([4] * N)
        ra = s.hc.attributes.get('radius') or s.hc.attributes.new('radius', 'FLOAT', 'POINT')
        ra.data.foreach_set('value', np.tile(np.array([1, 0.95, 0.75, 0.25]) * ancho * 0.00115, N).astype(np.float32))
        s.hc.attributes.new('tinte', 'FLOAT_COLOR', 'CURVE')
        mp = bpy.data.materials.new('pelo')
        at = mp.node_tree.nodes.new('ShaderNodeAttribute')
        at.attribute_name = 'tinte'
        b = mp.node_tree.nodes['Principled BSDF']
        mp.node_tree.links.new(at.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = 0.7
        s.hc.materials.append(mp)
        s.pelo = bpy.data.objects.new('pelo', s.hc)
        s.col.objects.link(s.pelo)
        s.pon(0)

    def en(s, Q):
        ny, nx, _ = Q.shape
        x, y = s.hu * (nx - 1), s.hv * (ny - 1)
        i, j = np.clip(x.astype(int), 0, nx - 2), np.clip(y.astype(int), 0, ny - 2)
        a, b = (x - i)[:, None], (y - j)[:, None]
        return (Q[j, i] * (1 - a) + Q[j, i + 1] * a) * (1 - b) + (Q[j + 1, i] * (1 - a) + Q[j + 1, i + 1] * a) * b

    def pon(s, ojo=0, mece=0.0):
        ny = s.P.shape[0]
        P = s.P + np.array((0, 1, 0)) * mece * np.linspace(0, 1, ny)[:, None, None] ** 2
        s.piso.data.vertices.foreach_set('co', P.astype(np.float32).ravel())
        s.piso.data.update()
        s.t.image = s.im[ojo]
        X = np.zeros((s.N, 4, 3))
        X[:, 0] = s.en(P)
        M, D = s.en(s.M), s.en(s.cae)
        for k in range(1, 4):
            d = M * (1 - 0.16 * k) + D * 0.26 * k + s.RU * 0.26
            X[:, k] = X[:, k - 1] + d / np.linalg.norm(d, axis=1)[:, None] * (s.LA / 3)[:, None]
        s.hc.attributes['position'].data.foreach_set('vector', X.astype(np.float32).ravel())
        s.hc.attributes['tinte'].data.foreach_set('color', np.c_[s.C[ojo], np.ones(s.N)].astype(np.float32).ravel())
        s.hc.update_tag()
