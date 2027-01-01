"""El mismo señor en tres estilos, en su mostrador: 1 doblado, 2 hecho bolas, 3 silueta. npc.py <escala> <muestras> <salida>"""
import math
import os
import random
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), '..', '3d'))
sys.path.insert(0, AQUI)
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFilter

import base
from papel import BLANCO, GALLETA, HOJAS, MASC, campo, imagen, lineal, malla, mascara, papel

H = lambda n: os.path.join(HOJAS, f'hoja-{n}.png')
AZUL = lineal(28, 104, 255)


class Gente:
    """Muñequitos de periódico: cuerpo doblado, brazos de rollito, y de cabeza lo que pida el estilo."""

    def __init__(self, S, sem=3):
        self.S, self.r, self.k = S, np.random.default_rng(sem), 0
        self.mats = {}
        self.negro = S.mat('npc-negro', (0.014, 0.012, 0.012), rug=0.35)
        self.chin = S.mat('npc-chinche', (0.006, 0.006, 0.008), rug=0.08, Coat_Weight=1.0, Coat_Roughness=0.03)
        self.metal = S.mat('npc-alambre', (0.05, 0.05, 0.055), metal=0.7, rug=0.3)

    def pap(self, hoja, caja, **o):
        q = (hoja, caja, tuple(sorted(o.items())))
        if q not in self.mats:
            self.mats[q] = papel(f'npc{len(self.mats)}', H(hoja), caja, pasa=o.pop('pasa', 0.05), gasta=0.35, arruga=o.pop('arruga', 0.5), detras=0, **o)
        return self.mats[q]

    def tubo(self, pts, radio, mat, lados=14, punta=1.0):
        """Un rollito de periódico por esos puntos, redondeando el codo."""
        p = [Vector(v) for v in pts]
        C = []
        for i in range(len(p) - 1):  # curva suave que pasa por todos
            a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
            for t in np.linspace(0, 1, 12, endpoint=i == len(p) - 2):
                C.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        n = len(C)
        P = np.zeros((n, lados + 1, 3))
        arr = Vector((0.2, 1, 0.1)).normalized()
        for i, c in enumerate(C):
            d = (C[min(n - 1, i + 1)] - C[max(0, i - 1)]).normalized()
            e1 = d.cross(arr).normalized()
            e2 = d.cross(e1)
            rr = radio * (1 + (punta - 1) * i / (n - 1)) * (1 + 0.05 * math.sin(i * 1.9) + self.r.uniform(-0.03, 0.03))
            for j in range(lados + 1):
                a = 2 * math.pi * j / lados
                P[i, j] = c + e1 * math.cos(a) * rr + e2 * math.sin(a) * rr
        self.k += 1
        return malla(f'tubo{self.k}', P, mat, self.S.s.collection), C[-1]

    def bola(self, pos, radio, mat, arruga=1.0, n=90, giro=0.0, alto=1.06):
        """Una bola de periódico: caras planas y filos, como cuando de veras la haces bola."""
        r = self.r
        N = r.normal(0, 1, (int(30 + 46 * arruga), 3))
        N /= np.linalg.norm(N, axis=1, keepdims=True)
        h = r.uniform(1 - 0.24 * arruga, 1.0, len(N))
        u, v = np.meshgrid(np.linspace(0, 2 * np.pi, n * 2 + 1), np.linspace(0.02, np.pi - 0.02, n))
        D = np.dstack([np.sin(v) * np.sin(u), -np.sin(v) * np.cos(u), np.cos(v)])
        q = np.einsum('ijk,lk->ijl', D, N)
        R = np.where(q > 0.05, h[None, None] / np.maximum(q, 0.05), 9).min(2)
        R = np.minimum(R, 1.06)
        # las arrugas chiquitas: filos que se cruzan
        M = r.normal(0, 1, (26, 3)) * 2.2
        R -= 0.045 * arruga * (1 - np.abs(np.sin(np.einsum('ijk,lk->ijl', D, M) * 2.1 + r.uniform(0, 6, 26))).min(2)) ** 7
        R[:, -1] = R[:, 0]
        g = math.radians(giro)
        D = D * np.array([1, 1, alto])
        P = D * R[..., None] * radio
        P = np.dstack([P[..., 0] * math.cos(g) + P[..., 2] * math.sin(g), P[..., 1], -P[..., 0] * math.sin(g) + P[..., 2] * math.cos(g)]) + np.array(pos)
        self.k += 1
        o = malla(f'bola{self.k}', P, mat, self.S.s.collection)
        if arruga > 0.5:
            o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
        self.R_ = lambda ax, az: float(np.interp(0, [0, 1], [1, 1]))  # noqa
        return o, (R, radio, alto)

    def torso(self, x, y, z, alto, abajo, arriba, mat, gira=0, lados=8, panza=0.0):
        """El cuerpo: un cono de papel con sus dobleces."""
        n = 26
        t = np.linspace(0, 1, n)[:, None]
        a = np.linspace(0, 2 * np.pi, 73)[None]
        fac = math.cos(math.pi / lados) / np.cos((a % (2 * math.pi / lados)) - math.pi / lados)
        perfil = (abajo + (arriba - abajo) * t ** 0.9 + panza * np.sin(t * math.pi)) * np.where(t > 0.90, np.sqrt(np.clip(1 - ((t - 0.90) / 0.115) ** 2, 0.02, 1)), 1)
        rr = perfil * (fac * 0.72 + 0.28)
        X, Y = np.cos(a) * rr * 1.16, np.sin(a) * rr * 0.84
        P = np.dstack([x + X, y + Y, (z + alto * (t + 0.0)) * np.ones_like(a)])
        P += 0.02 * campo(n, 73, self.r, 3, 3)[..., None]
        P[:, -1] = P[:, 0]
        self.k += 1
        return malla(f'torso{self.k}', P[::-1], mat, self.S.s.collection)

    def hoja(self, puntos, nombre, mat, grueso=0.03, pos=(0, 0, 0), giro=(0, 0, 0), curva=0.0):
        """Un recorte plano (puntos en x, z) con grosor."""
        self.k += 1
        me = bpy.data.meshes.new(nombre + str(self.k))
        import bmesh
        bm = bmesh.new()
        vs = [bm.verts.new((px, 0, pz)) for px, pz in puntos]
        bm.faces.new(vs)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        xs, zs = [p[0] for p in puntos], [p[1] for p in puntos]
        uv = me.uv_layers.new()
        for l in me.loops:
            v = me.vertices[l.vertex_index].co
            uv.data[l.index].uv = ((v.x - min(xs)) / (max(xs) - min(xs)), (v.z - min(zs)) / (max(zs) - min(zs)))
        me.materials.append(mat)
        o = bpy.data.objects.new(nombre + str(self.k), me)
        self.S.s.collection.objects.link(o)
        m = o.modifiers.new('g', 'SOLIDIFY')
        m.thickness, m.offset = grueso, 0
        o.location, o.rotation_euler = pos, [math.radians(v) for v in giro]
        return o

    def mano(self, c, mat, k=1.0):
        o = self.S.caja('mano', (0.44 * k, 0.24 * k, 0.50 * k), tuple(c), mat, radio=0.115 * k, pasos=5, giro=(self.r.uniform(-12, 12), self.r.uniform(-14, 14), 0))
        self.S.caja('pulgar', (0.15 * k, 0.17 * k, 0.30 * k), (c[0] - 0.24 * k, c[1] - 0.03, c[2] + 0.02), mat, radio=0.07 * k, pasos=4, giro=(0, -24, 0))
        return o

    def bigote(self, x, y, z, k=1.0, g=0):
        """Dos tiritas negras con flecos."""
        for s in (-1, 1):
            p = [(0, 0.13), (s * 0.34, 0.10), (s * 0.58, -0.03)]
            n = 9
            fl = []
            for i in range(n):
                t = i / (n - 1)
                a, b = s * (0.58 * (1 - t) + 0.02), -0.03 - 0.17 * math.sin(math.pi * min(1, (1 - t) * 1.15 + 0.10)) ** 0.7
                fl += [(a, b + (0.055 if i % 2 else -0.03))]
            pts = [(a * k, b * k) for a, b in p + fl]
            if s < 0:
                pts = pts[::-1]
            self.hoja(pts, 'big', self.negro, 0.05, (x, y, z), (16, g, -s * 13))

    def lentes(self, x, y, z, k=1.0, g=0):
        for s in (-1, 1):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.27 * k, minor_radius=0.032 * k, location=(x + s * 0.33 * k, y, z + s * 0.33 * k * math.sin(math.radians(-g))), rotation=(math.radians(90 - 24), math.radians(g), 0), major_segments=40, minor_segments=8)
            bpy.context.object.data.materials.append(self.metal)
        self.S.cilindro('puente', 0.03 * k, 0.16 * k, (x - 0.08 * k, y, z), self.metal, bisel=0.005, giro=(0, 90 + g, 0), pasos=10)

    def lapiz(self, pos, giro, k=1.0):
        S = self.S
        g = [math.radians(v) for v in giro]
        o = bpy.data.objects.new('lapiz', None)
        S.s.collection.objects.link(o)
        ps = [S.cilindro('lap', 0.065 * k, 1.25 * k, (0, 0, 0), S.mat('lap-rojo', lineal(206, 36, 26), rug=0.35), bisel=0.01, pasos=6),
              S.torno('lap-p', [(0.065 * k, 1.25 * k), (0.02 * k, 1.44 * k), (0.0001, 1.45 * k)], S.mat('lap-mad', lineal(232, 196, 142), rug=0.7), pasos=12),
              S.torno('lap-g', [(0.022 * k, 1.425 * k), (0.0001, 1.50 * k)], self.negro, pasos=10), S.cilindro('lap-goma', 0.068 * k, 0.16 * k, (0, 0, -0.14 * k), S.mat('goma', lineal(226, 150, 140), rug=0.7), bisel=0.02, pasos=16)]
        for p in ps:
            p.parent = o
        o.location, o.rotation_euler = pos, g


# ── el señor ──
def senor(G, x, y, z, estilo, ya=False):
    S, r = G.S, G.r
    piel = G.pap('c1', (0.02, 0.10, 0.60, 0.40), tono=1.10, clara=0.72)
    camisa = G.pap('c2' if not ya else 'i4', (0.0, 0.1, 0.5, 0.42), tono=0.80 if not ya else 1.0, **({} if not ya else {'color': lineal(244, 178, 58)}))
    mandil = G.pap('i3', (0.1, 0.2, 0.52, 0.66), tono=1.12, **({} if not ya else {'color': AZUL}))
    if estilo == 3:
        return silueta(G, x, y, z)
    G.torso(x, y, z, 2.7, 1.02, 0.70, camisa, panza=0.10)
    # el mandil, una hoja que le da la vuelta por enfrente
    n, m = 24, 26
    t, a = np.linspace(0, 1, n)[:, None], np.linspace(-1, 1, m)[None]
    anch = (0.66 + 0.52 * t)
    an = a * anch * 1.15
    rr = 0.80 + 0.30 * t
    P = np.dstack([x + np.sin(an) * rr * 1.18, y - np.cos(an) * rr * 0.90 - 0.06, (z + 2.05 - 2.05 * t) * np.ones_like(a)])
    malla(f'mandil{x}', P, mandil, S.s.collection)
    for s in (-1, 1):
        G.tubo([(x + s * 0.50, y - 0.72, z + 2.0), (x + s * 0.44, y - 0.62, z + 2.45), (x + s * 0.24, y - 0.30, z + 2.72)], 0.05, G.negro, 8)
    bo = G.hoja([(-0.40, 0.3), (0.40, 0.3), (0.43, -0.3), (-0.43, -0.3)], 'bolsa', G.pap('i2', (0.3, 0.5, 0.5, 0.6), tono=1.16, **({} if not ya else {'color': lineal(70, 140, 255)})), 0.04, (x, y - 1.06, z + 0.98), (-4, 0, 0))
    G.hoja([(-0.05, 0.26), (0.05, 0.26), (0.05, -0.2), (-0.05, -0.2)], 'pluma', S.mat('plumaazul', AZUL, rug=0.3), 0.07, (x - 0.16, y - 1.04, z + 1.34), (0, 8, 0))
    hc = (x + 0.02, y - 0.08, z + 3.52)
    if estilo == 1:
        # doblado: la cabeza es un prisma redondito, liso
        G.torso(hc[0], hc[1], z + 2.78, 1.66, 0.60, 0.62, piel, lados=10, panza=0.10)
        fy, rc = hc[1] - 0.66, 0.66
        G.hoja([(-0.66, -0.08), (-0.58, 0.34), (-0.2, 0.52), (0.3, 0.50), (0.60, 0.30), (0.66, -0.08), (0.40, 0.16), (-0.34, 0.18)], 'pelo', G.negro, 0.05, (hc[0], fy + 0.02, z + 4.08), (-16, 0, 0))
    else:
        o, (R, rad, al) = G.bola(hc, 0.90, G.pap('c2', (0.0, 0.08, 1.0, 0.46), tono=1.12, arruga=0.25, clara=0.42), 1.0 if not ya else 0.16, giro=6 if not ya else -4)
        fy = hc[1] - 0.90
    ez = hc[2] + 0.08
    for s in (-1, 1):  # los ojos: dos chinches
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.135, location=(hc[0] + s * 0.29, fy - 0.01, ez), segments=24, ring_count=12, scale=(1, 0.6, 1.1))
        bpy.context.object.data.materials.append(G.chin)
        a = -s * 20 if not ya else -s * 9
        G.hoja([(-0.19, 0.035), (0.19, 0.05), (0.17, -0.045), (-0.18, -0.04)], 'ceja', G.negro, 0.05, (hc[0] + s * 0.30, fy - 0.02, ez + (0.27 if not ya else 0.34)), (0, -a, 0))
    G.bigote(hc[0], fy - 0.02, ez - (0.30 if not ya else 0.25), 0.82, 4 if not ya else 0)
    if ya:  # la sonrisa, abajito del bigote
        t = np.linspace(-1, 1, 11)
        G.hoja([(0.21 * v, -0.15 * (1 - v * v)) for v in t] + [(0.17 * v, -0.045 * (1 - v * v)) for v in t[::-1]], 'sonrisa', G.negro, 0.05, (hc[0], fy + 0.01, ez - 0.46))
    G.lentes(hc[0] + 0.02, fy + 0.10, hc[2] + 0.72, 0.92, 5)
    G.lapiz((hc[0] + 0.66, hc[1] - 0.30, hc[2] + 0.16), (18, 62, 14), 0.92)
    # los brazos: uno en la cabeza, otro en el mostrador
    if not ya:
        _, p = G.tubo([(x + 0.72, y - 0.02, z + 2.30), (x + 1.62, y - 0.34, z + 2.02), (x + 1.66, y - 0.52, z + 3.08), (x + 1.00, y - 0.66, z + 3.92)], 0.235, camisa, punta=0.82)
        G.mano((p.x - 0.14, p.y - 0.04, p.z + 0.16), piel, 0.98)
    else:
        _, p = G.tubo([(x + 0.72, y - 0.02, z + 2.30), (x + 1.55, y - 0.30, z + 2.02), (x + 2.05, y - 0.52, z + 2.75), (x + 2.02, y - 0.62, z + 3.45)], 0.235, camisa, punta=0.82)
        G.mano((p.x, p.y - 0.02, p.z + 0.26), piel, 1.0)
    _, p = G.tubo([(x - 0.72, y - 0.02, z + 2.30), (x - 1.42, y - 0.42, z + 1.50), (x - 1.00, y - 1.42, z + 1.02)], 0.235, camisa, punta=0.82)
    G.mano((p.x + 0.16, p.y - 0.16, p.z - 0.04), piel, 0.98)


def silueta(G, x, y, z):
    """A la Saul Bass: pedazos negros de papel, separados, sin cara."""
    k, W, Hh = 200, 860, 1000
    q = np.random.default_rng(6)
    piezas = {
        'torso': [(300, 470), (560, 455), (640, 1000), (235, 1000)], 'cabeza': [(352, 150), (430, 112), (520, 140), (560, 230), (540, 350), (470, 418), (392, 410), (336, 330), (330, 226)],
        'brazo': [(575, 470), (640, 455), (806, 560), (790, 640), (742, 648), (590, 560)], 'ante': [(742, 560), (806, 545), (770, 330), (640, 205), (575, 232), (584, 282), (690, 372)],
        'otro': [(290, 480), (236, 500), (96, 730), (122, 792), (176, 786), (292, 610)], 'mano2': [(92, 800), (170, 800), (300, 850), (306, 905), (250, 930), (80, 872)]}
    for i, (n, pts) in enumerate(piezas.items()):
        im = Image.new('L', (W, Hh), 0)
        ImageDraw.Draw(im).polygon(pts, fill=255)
        a = np.asarray(im.filter(ImageFilter.GaussianBlur(7)), np.float32) / 255
        cerca = np.asarray(im.filter(ImageFilter.MaxFilter(25)), np.float32) / 255
        ru = np.asarray(Image.fromarray(q.uniform(-1, 1, (120, 104)).astype(np.float32)).resize((W, Hh), Image.BICUBIC)) * 0.24 + np.asarray(Image.fromarray(q.uniform(-1, 1, (34, 30)).astype(np.float32)).resize((W, Hh), Image.BICUBIC)) * 0.20
        R, Gg = np.clip((a + ru * 0.45 - 0.42) * 14, 0, 1) * cerca, np.clip((a + ru * 0.5 - 0.74) * 14, 0, 1) * cerca
        R[:3] = R[-3:] = 0; R[:, :3] = R[:, -3:] = 0
        f = os.path.join(MASC, f'sil-{n}.png')
        Image.fromarray((np.dstack([R, Gg, np.zeros_like(R)]) * 255).astype(np.uint8)).save(f)
        hoja = os.path.join(HOJAS, 'hoja-neg.png')
        m = papel('sil-' + n, hoja, (0.0, 0.1, 0.5, 0.53), f, pasa=0, tono=1.0, gasta=0.9, detras=0, arruga=0.4)
        w, h = W / k, Hh / k
        u, v = np.meshgrid(np.linspace(0, 1, 16), np.linspace(0, 1, 18))
        P = np.dstack([x - w / 2 + u * w, np.full_like(u, y - 0.5 - 0.06 * i) + 0.05 * campo(18, 16, q), z + h - v * h])
        malla('sil-' + n, P, m, G.S.s.collection)


if __name__ == '__main__':
    base.ESCALA = float(sys.argv[1]) if len(sys.argv) > 1 else 0.4
    MU = int(sys.argv[2]) if len(sys.argv) > 2 else 16
    S = base.Set('npc', 2100, 1180, MU, fondo=(0.55, 0.05, 0.035), luz_fondo=0.30, look='AgX - Medium High Contrast')
    im = Image.open(H('i2')).convert('L')
    Image.fromarray(255 - (np.asarray(im) * 0.90).astype(np.uint8)).convert('RGB').save(os.path.join(HOJAS, 'hoja-neg.png'))
    G = Gente(S)
    rojo = S.mat('fondo', lineal(212, 28, 21), rug=0.85, relieve=(1.3, 0.1))
    S.caja('pared', (40, 1, 24), (0, 4.2, 6), rojo, radio=0.01, pasos=1)
    S.caja('barra', (40, 3.2, 2.2), (0, -1.9, -1.1), S.mat('barra', lineal(120, 74, 44), rug=0.45, relieve=(3, 0.12, (0.4, 6, 6))), radio=0.05)
    for i, x in enumerate((-5.4, 0, 5.4)):
        senor(G, x, 0.55, -0.95, i + 1)
    from cosas import utileria
    c = utileria(S, random.Random(4))
    for x in (-7.2, -1.8, 3.5):
        c.pila(x + 0.25, -2.1, 5, 0.62); c.pila(x + 0.95, -2.35, 2, 0.62); c.moneda(x + 1.6, -2.55, 0, 0.60, (0, 0, 30), True, True)
    S.luz('foco', (-5, -9, 12), (0, 0, 2), 2.2, 2900, (1, 0.86, 0.66))
    S.luz('relleno', (9, -14, 4), (0, 0, 2), 9, 620, (1, 0.72, 0.62))
    S.luz('contra', (0, 3.4, 9), (0, 0, 2), 6, 900, (1, 0.45, 0.32))
    S.s.cycles.transparent_max_bounces = 32
    S.camara((0, -25, 3.2), (0.1, 0, 1.95), 60)
    S.dir = os.environ['SOMA_3D']
    S.foto(sys.argv[3] if len(sys.argv) > 3 else 'npc')
