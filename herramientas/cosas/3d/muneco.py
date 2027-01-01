"""El señor con cuerpo de títere: se le pide una pose y se acomoda.

Medidas: 1 son 10 cm. `cab` es (ladea, asiente, voltea) en grados; positivo es a la derecha, hacia abajo y a la derecha.
"""
import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector

from papel import HOJAS, lineal, malla

# las cuatro tintas, y el papel donde se imprimen. El azul no está: ese es de Soma
TINTAS = dict(PAPEL=(244, 231, 203), DURAZNO=(238, 178, 132), MOSTAZA=(232, 166, 54), BERM=(214, 54, 30), VINO=(112, 28, 42), BOTELLA=(34, 104, 88), SALVIA=(140, 172, 142), CIRUELA=(44, 17, 42), ROSA=(240, 142, 122))
CUELLO, CARA = Vector((0, 0, 2.72)), Vector((0.02, -0.98, 3.60))
LENTES, SOMBRERO = Vector((0.04, -0.88, 4.24)), Vector((0.02, -0.02, 4.00))
REPOSO = dict(x=0.7, y=1.15, z=-0.55, bob=0.0, lean=0.0, sq=1.0, cab=(0, 0, 0), cdz=0.0, nivel=0, ojos=(0, 0), abre=1.0, cejas=(4, 0.06), bigote=0.0, boca='sonrisa',
              lentes='frente', sombrero=None, sgiro=(0, 0, 0), manos=((-1.02, -1.32, 0.95), (1.02, -1.32, 0.95)), gestos=('puno', 'puno'), mgiro=(0, 0), llaves=None, swing=0.0)


def vacio(nombre, padre=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(nombre, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    if padre:
        o.parent = padre
    return o


class en:
    """Lo que se haga adentro queda colgado de ese vacío. `reposo`: dónde está el vacío, en las medidas del muñeco."""

    def __init__(self, v, reposo=(0, 0, 0)):
        self.v, self.r = v, Vector(reposo)

    def __enter__(self):
        self.antes = set(bpy.data.objects)
        return self

    def __exit__(self, *a):
        self.son = [o for o in bpy.data.objects if o not in self.antes]
        for o in self.son:
            if o.parent is None:
                o.parent = self.v
                o.matrix_parent_inverse = Matrix.Translation(-self.r)


class Brazo:
    """Un rollito de periódico que se dobla en el codo. La malla es una sola y se le mueven los puntos."""
    N, L = 41, 14

    def __init__(self, G, mat, radio=0.235):
        self.ruido = G.r.uniform(-0.03, 0.03, (self.N, self.L + 1)) + 0.05 * np.sin(np.arange(self.N) * 1.9)[:, None]
        self.ruido[:, -1] = self.ruido[:, 0]
        self.radio = radio
        self.o = malla('brazo', np.zeros((self.N, self.L + 1, 3)) + np.arange(self.N)[:, None, None] * 0.01, mat, G.S.s.collection)

    def pon(self, H0, M0, lado, a=1.18, b=1.36):
        S, H = Vector(H0), Vector(M0)
        d = H - S
        L = min(d.length, (a + b) * 0.999)
        u = d.normalized()
        k = (a * a - b * b + L * L) / (2 * L)
        h = math.sqrt(max(a * a - k * k, 0))
        pista = Vector((lado * 1.0, -0.15, -0.75 if H.z > S.z - 0.2 else -0.25))
        n = (pista - pista.dot(u) * u).normalized()
        E = S + u * k + n * h
        p = [S, S.lerp(E, 0.6), E, E.lerp(H, 0.45), H]
        C = []
        for i in range(4):
            q0, q1, q2, q3 = p[max(0, i - 1)], p[i], p[i + 1], p[min(4, i + 2)]
            for t in np.linspace(0, 1, 11 if i == 3 else 10, endpoint=i == 3):
                C.append(0.5 * ((2 * q1) + (q2 - q0) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (3 * q1 - q0 - 3 * q2 + q3) * t ** 3))
        C = np.array([tuple(c) for c in C])
        T = np.gradient(C, axis=0)
        T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
        arr = np.array([0.15, 1.0, 0.1]) / 1.016
        e1 = np.cross(T, arr)
        e1 /= np.linalg.norm(e1, axis=1, keepdims=True) + 1e-9
        e2 = np.cross(T, e1)
        r = self.radio * (1 - 0.18 * np.linspace(0, 1, self.N))[:, None] * (1 + self.ruido)
        w = np.linspace(0, 2 * np.pi, self.L + 1)[None]
        P = C[:, None] + e1[:, None] * (np.cos(w) * r)[..., None] + e2[:, None] * (np.sin(w) * r)[..., None]
        self.o.data.vertices.foreach_set('co', P.reshape(-1).astype(np.float32))
        self.o.data.update()
        return T[-1]


def revol(nombre, perfil, mat, col, pasos=72, ovalo=1.0):
    a = np.linspace(0, 2 * np.pi, pasos + 1)[None]
    p = np.array(perfil, float)
    return malla(nombre, np.dstack([np.cos(a) * p[:, :1] * ovalo, np.sin(a) * p[:, :1], np.repeat(p[:, 1:], pasos + 1, 1)]), mat, col)


class Senor:
    def __init__(self, G):
        S, self.G = G.S, G
        col = S.s.collection
        t_ = {k: lineal(*v) for k, v in TINTAS.items()}
        G.negro = S.mat('ciruela', lineal(40, 15, 38), rug=0.5)
        self.R = vacio('senor')
        self.C = vacio('cabeza', self.R, CUELLO)
        piel = G.pap('c2', (0.0, 0.08, 1.0, 0.46), tono=1.12, arruga=0.25, clara=0.42)
        mano = G.pap('c1', (0.02, 0.10, 0.60, 0.40), tono=1.10, clara=0.72)
        camisa = G.pap('c2', (0.0, 0.1, 0.5, 0.42), tono=1.0, color=t_['MOSTAZA'])
        mandil = G.pap('i3', (0.1, 0.2, 0.52, 0.66), tono=1.0, color=t_['BOTELLA'])
        with en(self.R):
            G.torso(0, 0, 0, 2.7, 1.02, 0.70, camisa, panza=0.10)
            t, a = np.linspace(0, 1, 24)[:, None], np.linspace(-1, 1, 26)[None]
            an, rr = a * (0.66 + 0.52 * t) * 1.15, 0.80 + 0.30 * t
            malla('mandil', np.dstack([np.sin(an) * rr * 1.18, -np.cos(an) * rr * 0.90 - 0.06, (2.05 - 2.05 * t) * np.ones_like(a)]), mandil, col)
            for s in (-1, 1):
                G.tubo([(s * 0.50, -0.72, 2.0), (s * 0.44, -0.62, 2.45), (s * 0.24, -0.30, 2.72)], 0.05, G.negro, 8)
            G.hoja([(-0.40, 0.3), (0.40, 0.3), (0.43, -0.3), (-0.43, -0.3)], 'bolsa', G.pap('i2', (0.3, 0.5, 0.5, 0.6), tono=1.0, color=t_['SALVIA']), 0.04, (0, -1.06, 0.98), (-4, 0, 0))
            for s in (-1, 1):  # el moño
                G.hoja([(0, 0.06), (s * 0.34, 0.20), (s * 0.36, -0.18), (0, -0.06)][::s], 'mono', G.pap('i1', (0.1, 0.1, 0.3, 0.2), tono=1.0, color=t_['BERM']), 0.07, (0, -0.74, 2.60), (-12, 0, 0))
            G.hoja([(-0.08, 0.09), (0.08, 0.09), (0.08, -0.09), (-0.08, -0.09)], 'nudo', G.pap('i1', (0.1, 0.1, 0.3, 0.2), tono=1.0, color=t_['BERM']), 0.10, (0, -0.79, 2.60), (-12, 0, 0))
        fx, fy, ez = CARA
        # cuatro cabezas, de lisa a hecha bolas
        self.cab = []
        for i, ar in enumerate((0.13, 0.45, 0.75, 1.0)):
            with en(self.C, CUELLO) as q:
                G.bola((0.02, -0.08, 3.52), 0.90, piel, ar, giro=(3, -5, 6, -8)[i])
            self.cab.append(q.son[0])
        # los cachetes, dos recortes rosas
        cach = G.pap('c1', (0.3, 0.3, 0.5, 0.45), tono=1.0, color=t_['ROSA'], clara=0.6)
        with en(self.C, CUELLO):
            a = np.linspace(0, 2 * np.pi, 16, endpoint=False)
            for s in (-1, 1):
                G.hoja([(0.17 * math.cos(v), 0.135 * math.sin(v)) for v in a], 'cachete', cach, 0.05, (fx + s * 0.56, fy + 0.17, ez - 0.31), (4, 0, s * 33))
        self.O, self.J = [], []
        for s in (-1, 1):
            p = Vector((fx + s * 0.29, fy - 0.01, ez))
            v = vacio('ojo', self.C, p - CUELLO)
            with en(v, p):
                bpy.ops.mesh.primitive_uv_sphere_add(radius=0.135, location=p, segments=28, ring_count=14, scale=(1, 0.6, 1.1))
                bpy.context.object.data.materials.append(G.chin)
            self.O.append((v, p - CUELLO))
            p = Vector((fx + s * 0.30, fy - 0.03, ez + 0.27))
            v = vacio('ceja', self.C, p - CUELLO)
            with en(v, p):
                G.hoja([(-0.19, 0.035), (0.19, 0.05), (0.17, -0.045), (-0.18, -0.04)], 'ceja', G.negro, 0.05, p, (0, 0, 0))
            self.J.append((v, p - CUELLO))
        p = Vector((fx, fy - 0.02, ez - 0.28))
        self.B = vacio('bigote', self.C, p - CUELLO)
        with en(self.B, p):
            G.bigote(p.x, p.y, p.z, 0.82, 0)
        t = np.linspace(-1, 1, 11)
        with en(self.C, CUELLO) as q:
            G.hoja([(0.21 * v, -0.15 * (1 - v * v)) for v in t] + [(0.17 * v, -0.045 * (1 - v * v)) for v in t[::-1]], 'sonrisa', G.negro, 0.05, (fx, fy + 0.01, ez - 0.46))
            a = np.linspace(0, 2 * np.pi, 18, endpoint=False)
            G.hoja([(0.13 * math.cos(v), 0.16 * math.sin(v)) for v in a], 'o', G.negro, 0.05, (fx, fy + 0.02, ez - 0.52))
        self.boca = {'sonrisa': q.son[0], 'o': q.son[1]}
        self.L = vacio('lentes', self.C, LENTES - CUELLO)
        with en(self.L, LENTES):
            G.lentes(*LENTES, 0.92, 0)
        with en(self.C, CUELLO) as q:
            G.lapiz((0.90, -0.34, 3.50), (18, 62, 14), 0.80)
        self.lapiz = [n for o in q.son for n in [o, *o.children]]
        # el sombrero, de periódico en negativo
        neg = G.pap('neg', (0.0, 0.1, 0.5, 0.5), tono=1.0, arruga=0.3, color=(0.30, 0.075, 0.24))
        self.S = vacio('sombrero', None, SOMBRERO)
        with en(self.S):
            revol('ala', [(0.70, 0.02), (1.24, 0.0), (1.36, 0.06), (1.37, 0.11), (1.24, 0.10), (0.80, 0.13), (0.78, 0.30), (0.74, 0.62), (0.66, 0.80), (0.48, 0.84), (0.25, 0.76), (0.001, 0.72)], neg, col, ovalo=1.04)
            revol('cinta', [(0.815, 0.12), (0.80, 0.31)], S.mat('cinta', t_['BERM'], rug=0.8), col, ovalo=1.04)
        # los brazos y las manos
        self.b = [Brazo(G, camisa), Brazo(G, camisa)]
        self.M = []
        for s in (-1, 1):
            v = vacio('mano')
            with en(v):
                S.caja('palma', (0.44, 0.25, 0.50), (0, 0, 0.16), mano, radio=0.115, pasos=5)
                S.caja('pulgar', (0.15, 0.17, 0.30), (-s * 0.24, -0.03, 0.18), mano, radio=0.07, pasos=4, giro=(0, -s * 24, 0))
            with en(v) as q:
                S.caja('indice', (0.145, 0.16, 0.52), (-s * 0.10, -0.01, 0.60), mano, radio=0.07, pasos=4)
            with en(v) as w:
                for i, (dx, an, l) in enumerate(((-0.17, -11, 0.40), (0.0, 0, 0.46), (0.17, 11, 0.40))):
                    S.caja('dedo', (0.14, 0.16, l), (dx * 1.25, -0.01, 0.50), mano, radio=0.065, pasos=4, giro=(0, an, 0))
            self.M.append((v, q.son, w.son))
        # las llaves
        oro = S.mat('llave', (0.83, 0.56, 0.20), metal=1, rug=0.25)
        self.K = vacio('llaves')
        with en(self.K):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.20, minor_radius=0.03, location=(0, 0, -0.20), rotation=(math.radians(90), 0, 0))
            bpy.context.object.data.materials.append(oro)
            for an in (-16, 13):
                v = vacio('l', None, (0, 0, -0.38))
                with en(v):
                    S.cilindro('ojo-l', 0.155, 0.05, (0, 0.025, -0.10), oro, bisel=0.01, giro=(90, 0, 0), pasos=24)
                    S.caja('palo', (0.07, 0.05, 0.46), (0, 0, -0.44), oro, radio=0.01, pasos=1)
                    S.caja('diente', (0.14, 0.05, 0.07), (0.07, 0, -0.60), oro, radio=0.01, pasos=1)
                    S.caja('diente', (0.11, 0.05, 0.06), (0.06, 0, -0.48), oro, radio=0.01, pasos=1)
                v.rotation_euler = (0, math.radians(an), 0)
        self.todo = None

    def ve(self, si):
        """Si está o no en escena."""
        if self.todo is None:
            hijos = lambda o: [o] + [n for c in o.children for n in hijos(c)]
            self.todo = [n for v in (self.R, self.S, self.K, self.M[0][0], self.M[1][0]) for n in hijos(v)] + [b.o for b in self.b]
        for o in self.todo:
            o.hide_render = not si

    def pon(self, **p):
        p = {**REPOSO, **p}
        self.ve(True)
        g = math.radians
        esc = 1 / math.sqrt(p['sq'])
        self.R.location = (p['x'], p['y'], p['z'] + p['bob'])
        self.R.rotation_euler, self.R.scale = (0, g(p['lean']), 0), (esc, esc, p['sq'])
        la, ni, vo = p['cab']
        self.C.location = CUELLO + Vector((0, 0, p['cdz']))
        self.C.rotation_euler = (g(ni), g(la), g(vo))
        for i, o in enumerate(self.cab):
            o.hide_render = i != p['nivel']
        for (v, c), (w, d), s in zip(self.O, self.J, (-1, 1)):
            v.location = c + Vector((p['ojos'][0] * 0.09, 0, p['ojos'][1] * 0.09))
            ab = p['abre'] if isinstance(p['abre'], (int, float)) else p['abre'][0 if s < 0 else 1]
            v.scale = (1 + 0.15 * (1 - min(1, ab)), 1, max(0.10, ab))
            w.location, w.rotation_euler = d + Vector((0, 0, p['cejas'][1])), (0, g(s * p['cejas'][0]), 0)
        self.B.rotation_euler = (0, g(p['bigote']), 0)
        for n, o in self.boca.items():
            o.hide_render = n != p['boca']
        dl, gl = {'frente': ((0, 0, 0), (0, 0, 0)), 'ojos': ((-0.02, -0.24, -0.62), (24, 0, 0)), 'chuecos': ((0.05, -0.26, -0.80), (30, 21, 0))}[p['lentes']]
        for o in self.lapiz:
            o.hide_render = p['lentes'] != 'frente'
        self.L.location, self.L.rotation_euler = LENTES - CUELLO + Vector(dl), [g(v) for v in gl]
        # dónde quedó el cuerpo, para colgar de ahí brazos, manos y sombrero
        M = Matrix.Translation(self.R.location) @ Matrix.Rotation(g(p['lean']), 4, 'Y') @ Matrix.Diagonal((esc, esc, p['sq'], 1))
        Mc = M @ Matrix.Translation(self.C.location) @ self.C.rotation_euler.to_matrix().to_4x4()
        for i, s in enumerate((-1, 1)):
            q = Vector(p['manos'][i][:3])
            H = q if len(p['manos'][i]) > 3 else M @ q  # con un cuarto valor, son medidas del cuarto y no del cuerpo
            T = self.b[i].pon(M @ Vector((s * 0.72, -0.02, 2.30)), H, s)
            v, ind, abre = self.M[i]
            v.location = H
            inc = math.degrees(math.atan2(T[0], T[2] if abs(T[2]) > 0.05 else 0.05)) if T[2] > 0.15 else s * -28
            v.rotation_euler = (0, g(inc * 0.55 + p['mgiro'][i]), 0)
            for o in ind:
                o.hide_render = p['gestos'][i] != 'dedo'
            for o in abre:
                o.hide_render = p['gestos'][i] != 'abierta'
        K = p['llaves']
        for o in [self.K, *self.K.children_recursive]:
            o.hide_render = K is None
        if K is not None:
            self.K.location = (self.M[K][0].location + Vector((0, -0.16, 0.10))) if isinstance(K, int) else Vector(K)
            self.K.rotation_euler = (0, g(p['swing']), 0)
        so = p['sombrero']
        for o in [self.S, *self.S.children]:
            o.hide_render = so is None
        if so == 'cabeza':
            self.S.matrix_world = Mc @ Matrix.Translation(SOMBRERO - CUELLO) @ Matrix.Rotation(g(p['sgiro'][0] - 7), 4, 'X') @ Matrix.Rotation(g(p['sgiro'][1]), 4, 'Y')
        elif so is not None:
            self.S.matrix_world = Matrix.Translation(so) @ Matrix.Rotation(g(p['sgiro'][0]), 4, 'X') @ Matrix.Rotation(g(p['sgiro'][1]), 4, 'Y')
        self.cabeza = Mc @ (Vector((0.02, -0.08, 3.52)) - CUELLO)
        return self
