"""El satélite para verlo en vivo: el mismo, con pocas caras y la sombra de los rincones ya calculada.

    python ligero.py <salida.bin>

Por vértice, 16 bytes: posición (3 x int16, entre 3 m), material y parte (uint8), normal (3 x int8),
sombra (uint8) y su lugar en la textura (2 x uint16). Primero la pantalla ancha y luego la alta."""
import json
import math
import struct
import sys

import bpy  # noqa: trae a mathutils
import numpy as np
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

pi, sen, cos = math.pi, math.sin, math.cos
PANTALLA, BLANCO, NEGRO, ALUMINIO, PASAMANO, ORO, CELDA, AZUL, KAPTON = range(9)
ESC = 3.0


class Malla:
    def __init__(self):
        self.v, self.f, self.parte = [], [], 0
        self.m = [Matrix.Identity(4)]

    def punto(self, p, n, mat, uv=(0, 0)):
        m = self.m[-1]
        q = m @ Vector(p)
        r = (m.to_3x3() @ Vector(n)).normalized()
        self.v.append((q, r, mat, self.parte, uv))
        return len(self.v) - 1

    def cara(self, ps, mat, uvs=None, n=None):
        a, b, c = (Vector(ps[i]) for i in (0, 1, 2))
        n = n or (b - a).cross(c - a).normalized()
        i = [self.punto(p, n, mat, uvs[k] if uvs else (0, 0)) for k, p in enumerate(ps)]
        self.f += [(i[0], i[k], i[k + 1]) for k in range(1, len(i) - 1)]

    def caja(self, tam, pos, mat, giro=(0, 0, 0), uvk=1.0, mats=None):
        x, y, z = (t / 2 for t in tam)
        R = Matrix.Translation(pos) @ Euler([math.radians(g) for g in giro]).to_matrix().to_4x4()
        self.m.append(self.m[-1] @ R)
        for i, (ps, eje) in enumerate((
            ([(-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z)], (0, 2)), ([(x, y, -z), (-x, y, -z), (-x, y, z), (x, y, z)], (0, 2)),
            ([(x, -y, -z), (x, y, -z), (x, y, z), (x, -y, z)], (1, 2)), ([(-x, y, -z), (-x, -y, -z), (-x, -y, z), (-x, y, z)], (1, 2)),
            ([(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)], (0, 1)), ([(-x, y, -z), (x, y, -z), (x, -y, -z), (-x, -y, -z)], (0, 1)))):
            self.cara(ps, (mats or {}).get(i, mat), [((p[eje[0]] * uvk) % 1 if uvk < 0 else p[eje[0]] * uvk + 0.5, p[eje[1]] * uvk + 0.5) for p in ps])
        self.m.pop()

    def torno(self, perfil, mat, pos=(0, 0, 0), giro=(0, 0, 0), lados=20, mats=None):
        R = Matrix.Translation(pos) @ Euler([math.radians(g) for g in giro]).to_matrix().to_4x4()
        self.m.append(self.m[-1] @ R)
        for k in range(len(perfil) - 1):
            (r0, z0), (r1, z1) = perfil[k], perfil[k + 1]
            l = math.hypot(z1 - z0, r0 - r1) or 1
            nr, nz = (z1 - z0) / l, (r0 - r1) / l
            mt = (mats or {}).get(k, mat)
            ids = []
            for i in range(lados + 1):
                a = 2 * pi * i / lados
                n = (nr * cos(a), nr * sen(a), nz)
                ids.append((self.punto((r0 * cos(a), r0 * sen(a), z0), n, mt), self.punto((r1 * cos(a), r1 * sen(a), z1), n, mt)))
            for i in range(lados):
                (a, b), (c, d) = ids[i], ids[i + 1]
                if r0 > 1e-5:
                    self.f.append((a, c, d))
                if r1 > 1e-5:
                    self.f.append((a, d, b))
        self.m.pop()

    def tubo(self, ps, r, mat, lados=6):
        ps = [Vector(p) for p in ps]
        aros = []
        for i, p in enumerate(ps):
            t = ((ps[min(i + 1, len(ps) - 1)] - p).normalized() + (p - ps[max(i - 1, 0)]).normalized()).normalized()
            u = t.cross(Vector((0.31, 0.9, 0.22))).normalized()
            w = t.cross(u)
            aros.append([self.punto(p + (u * cos(2 * pi * k / lados) + w * sen(2 * pi * k / lados)) * r, u * cos(2 * pi * k / lados) + w * sen(2 * pi * k / lados), mat) for k in range(lados)])
        for a, b in zip(aros, aros[1:]):
            for k in range(lados):
                j = (k + 1) % lados
                self.f += [(a[k], a[j], b[j]), (a[k], b[j], b[k])]

    def marco(self, W, H, b, y0, y1, r):
        """El marco de orillas redondas: canto, bisel y frente, hasta la orilla del vidrio."""
        def anillo(w, h, rr, y, ny, nf, mat, n=5):
            ids = []
            for cx, cz, a0 in ((w / 2 - rr, h / 2 - rr, 0), (-w / 2 + rr, h / 2 - rr, 90), (-w / 2 + rr, -h / 2 + rr, 180), (w / 2 - rr, -h / 2 + rr, 270)):
                for i in range(n + 1):
                    a = math.radians(a0 + 90 * i / n)
                    ids.append(self.punto((cx + rr * cos(a), y, cz + rr * sen(a)), (cos(a) * nf, ny, sen(a) * nf), mat))
            return ids

        def une(a, b):
            n = len(a)
            for i in range(n):
                j = (i + 1) % n
                self.f += [(a[i], b[i], b[j]), (a[i], b[j], a[j])]
        w, h, c = W + 2 * b, H + 2 * b, 0.012
        une(anillo(w, h, r, y1, 0, 1, BLANCO), anillo(w, h, r, y0 + c, 0, 1, BLANCO))
        une(anillo(w, h, r, y0 + c, -0.38, 0.92, BLANCO), anillo(w - 2 * c, h - 2 * c, r - c, y0, -0.92, 0.38, BLANCO))
        une(anillo(w - 2 * c, h - 2 * c, r - c, y0, -1, 0, BLANCO), anillo(W, H, 0.040, y0, -1, 0, BLANCO))
        une(anillo(W, H, 0.040, y0, 0, -1, NEGRO), anillo(W - 0.02, H - 0.02, 0.032, y0 + 0.030, 0, -1, NEGRO))
        # la tapa de atrás
        t = anillo(w, h, r, y1, 1, 0, BLANCO)
        c0 = self.punto((0, y1, 0), (0, 1, 0), BLANCO)
        self.f += [(c0, t[i], t[(i + 1) % len(t)]) for i in range(len(t))]


def satelite(alta):
    W, H = (0.76, 1.32) if alta else (1.60, 1.00)
    b = 0.055
    M = Malla()
    M.marco(W, H, b, -0.045, 0.065, 0.085)
    x, z = W / 2 - 0.004, H / 2 - 0.004
    M.cara([(-x, -0.018, -z), (x, -0.018, -z), (x, -0.018, z), (-x, -0.018, z)], PANTALLA, [(0, 1), (1, 1), (1, 0), (0, 0)])
    for sx in (-1, 1):
        q, l = sx * (W / 2 + b + 0.045), H * 0.42
        M.tubo([(sx * (W / 2 + b - 0.01), 0.01, l / 2), (q, 0, l / 2 - 0.004), (q, 0, -l / 2 + 0.004), (sx * (W / 2 + b - 0.01), 0.01, -l / 2)], 0.0145, PASAMANO)
    cw, ch, cd = (0.52, 0.86, 0.42) if alta else (0.92, 0.66, 0.46)
    M.caja((cw, cd, ch), (0, 0.065 + cd / 2, 0), ORO, uvk=1.3)
    for sx in (-0.28, 0.28):
        M.caja((0.035, cd + 0.014, ch + 0.014), (sx * cw, 0.065 + cd / 2, 0), BLANCO)
    yb = 0.065 + cd
    M.torno([(0.215, 0), (0.215, 0.072), (0.198, 0.084), (0.178, 0.084), (0.150, 0.070), (0.150, 0.008), (0.03, 0.045), (0, 0.045)], ALUMINIO, (0, yb, 0), (-90, 0, 0), 28, {2: AZUL, 4: NEGRO, 5: NEGRO, 6: NEGRO})
    for sx in (-1, 1):
        for sz in (-1, 1):
            M.torno([(0.018, 0), (0.016, 0.028), (0.042, 0.098), (0.012, 0.030)], ALUMINIO, (sx * cw * 0.40, yb - 0.01, sz * ch * 0.39), (-90, 0, 0), 10, {2: NEGRO})
    for i in range(5):
        M.caja((cw * 0.62, 0.012, 0.075), (0, 0.12 + i * (cd - 0.10) / 5, ch / 2 + 0.036), BLANCO, (28, 0, 0))
    zt = H / 2 + b
    M.tubo([(W * 0.33, 0.16, zt - 0.03), (W * 0.33 + 0.01, 0.165, zt + 0.08), (W * 0.33 + 0.02, 0.155, zt + 0.16)], 0.012, ALUMINIO, 5)
    plato = [(0.175 * k / 5, 0.055 * (k / 5) ** 2) for k in range(6)]
    M.torno(plato + [(0.178, 0.058)] + [(r, z + 0.006) for r, z in reversed(plato)], BLANCO, (W * 0.33 + 0.03, 0.15, zt + 0.18), (52, 18, 0), 22)
    R = Euler((math.radians(52), math.radians(18), 0)).to_matrix()
    p = Vector((W * 0.33 + 0.03, 0.15, zt + 0.18))
    M.tubo([p, p + R @ Vector((0, 0, 0.145))], 0.006, ALUMINIO, 4)
    for q, l, inc in ((-W * 0.36, 0.44, -9), (-W * 0.30, 0.30, 7)):
        M.tubo([(q, 0.12, zt - 0.03), (q + l * sen(math.radians(inc)), 0.12 - l * 0.07, zt - 0.03 + l)], 0.0062, ALUMINIO, 4)
    M.torno([(0, 0), (0.013, 0.002), (0.011, 0.008), (0, 0.010)], AZUL, (0, -0.045, -H / 2 - b * 0.5), (90, 0, 0), 8)
    # las alas giran sobre su bisagra: van en su propia parte y con el origen en la bisagra
    bis = []
    for k, sx in enumerate((-1, 1)):
        M.parte = 0
        largo = (W / 2 + b + 0.12) - cw / 2
        x0 = sx * (cw / 2 + 0.01)
        M.tubo([(x0, 0.24, 0), (x0 + sx * largo, 0.26, 0)], 0.017, ALUMINIO, 5)
        M.parte = 1 + k
        bis.append((x0 + sx * largo, 0.26))
        pw, ph = 0.60, 0.96
        for z in (-1, 1):
            M.tubo([(0, 0, 0), (sx * 0.075, 0, z * ph * 0.36)], 0.011, ALUMINIO, 4)
        M.caja((pw, 0.024, ph), (sx * (0.075 + pw / 2), 0, 0), ALUMINIO, uvk=1.0, mats={0: CELDA, 1: KAPTON})
    return M, bis


def sombra(M, rayos=64):
    """Qué tanto cielo ve cada vértice, con las alas abiertas en su lugar."""
    bis = M.bis
    ang = math.radians(26)
    pos = []
    for q, n, mt, pa, uv in M.v:
        if pa:
            sx = -1 if pa == 1 else 1
            a = sx * ang
            pos.append(Vector((bis[pa - 1][0] + q.x * cos(a) - q.y * sen(a), bis[pa - 1][1] + q.x * sen(a) + q.y * cos(a), q.z)))
        else:
            pos.append(q)
    arbol = BVHTree.FromPolygons(pos, [f for f in M.f])
    rng = np.random.default_rng(2)
    d = rng.normal(size=(rayos, 3))
    d /= np.linalg.norm(d, axis=1)[:, None]
    sale = []
    for (q, n, mt, pa, uv), p in zip(M.v, pos):
        k = 0
        for r in d:
            v = Vector(r)
            if v.dot(n) < 0:
                v = -v
            w = v.dot(n)
            hit = arbol.ray_cast(p + n * 0.004, v, 0.9)
            k += w * (0 if hit[0] is None else (1 - hit[3] / 0.9))
        sale.append(max(0.0, 1 - 2 * k / rayos))
    return sale


if __name__ == '__main__':
    datos, dice = b'', []
    for alta in (False, True):
        M, bis = satelite(alta)
        M.bis = bis
        ao = sombra(M)
        # vértices iguales, una sola vez
        unicos, idx = {}, []
        for (q, n, mt, pa, (u, v)), a in zip(M.v, ao):
            assert max(abs(c) for c in q) < ESC, q
            k = struct.pack('<3h2B3bB2H', *[round(c / ESC * 32767) for c in q], mt, pa, *[round(c * 127) for c in n], round(a * 255), *[round(min(1, max(0, t)) * 65535) for t in (u, v)])
            idx.append(unicos.setdefault(k, len(unicos)))
        ind = [idx[i] for f in M.f for i in f]
        vb, ib = b''.join(unicos), struct.pack(f'<{len(ind)}H', *ind)
        ib += b'\0' * (-len(ib) % 4)
        dice.append(dict(v=len(datos), nv=len(unicos), i=len(datos) + len(vb), ni=len(ind), bisagras=[[round(c, 4) for c in q] for q in bis], pantalla=[0.76, 1.32] if alta else [1.60, 1.00]))
        datos += vb + ib
        print('alta' if alta else 'ancha', len(unicos), 'vértices', len(ind) // 3, 'caras')
    cab = json.dumps(dict(esc=ESC, mallas=dice), separators=(',', ':')).encode()
    cab += b' ' * (-(len(cab) + 4) % 4)
    open(sys.argv[1], 'wb').write(struct.pack('<I', len(cab)) + cab + datos)
    print(sys.argv[1], (4 + len(cab) + len(datos)) // 1024, 'KB')
