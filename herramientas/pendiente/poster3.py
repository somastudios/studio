"""Póster 3, «Pégale»: la piñata de periódico, todavía sin papel de colores, y adentro el planeta."""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(AQUI, '..', '3d'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix, Vector

import base
from papel import HOJAS, campo, hoyo, lineal, malla, mascara, papel, planeta

base.ESCALA = float(sys.argv[1]) if len(sys.argv) > 1 else 0.3
MU = int(sys.argv[2]) if len(sys.argv) > 2 else 20
SALE = sys.argv[3] if len(sys.argv) > 3 else 'poster3'
H = lambda n: os.path.join(HOJAS, f'hoja-{n}.png')
S = base.Set('poster3', 1170, 2532, MU, fondo=(0.01, 0.012, 0.02), luz_fondo=0.25, look='AgX - High Contrast')
S.s.render.film_transparent = True
S.s.render.image_settings.color_mode = 'RGBA'
S.s.cycles.transparent_max_bounces = 24
r = np.random.default_rng(9)
col = S.s.collection
R = 6.0
golpe = Vector((0.30, -1, 0.16)).normalized()
gx, gz = golpe.x * R, golpe.z * R
E = 7.0
RAYOS = [(352, 2.4, 0.10), (38, 1.9, 0.09), (126, 2.9, 0.11), (186, 2.5, 0.10), (236, 2.35, 0.10), (322, 2.0, 0.09)]
f = hoyo('golpe', 2200, 2200, 17, ((gx + E) / (2 * E), (E - gz) / (2 * E)), (1.72 / (2 * E), 1.72 / (2 * E)), 9, 0.30, 0.12, RAYOS)
HM = (f, -E, -E, E, E)
MAS = [mascara(f'p3-{i}', 3.4, 2.6, 40 + i, (1, 0.35, 1, 0.35), orilla=0.07, lado=600) for i in range(8)]


def en_esfera(c, giro, w, h, rad, fi, co, alza):
    """Una hoja de w por h pegada a la bola, con su centro en la dirección `c`. Con giro 0 se lee derecha."""
    c = Vector(c).normalized()
    arriba = Vector((0, 0, 1)) if abs(c.z) < 0.94 else Vector((0, 1, 0))
    der = arriba.cross(c).normalized()
    arr = c.cross(der).normalized()
    a = Matrix.Rotation(giro, 3, c)
    der, arr = a @ der, a @ arr
    u, v = np.meshgrid(np.linspace(-w / 2, w / 2, co), np.linspace(h / 2, -h / 2, fi))
    q = np.array(c)[None, None] * rad + u[..., None] * np.array(der) + v[..., None] * np.array(arr)
    return q / np.linalg.norm(q, axis=2, keepdims=True) * (rad + alza[..., None])


def tira(k, c, giro, w, h, hoja, caja, capa, curl=0.45, fino=(10, 12), tono=1.0):
    fi, co = fino
    v, u = np.linspace(-1, 1, fi)[:, None], np.linspace(-1, 1, co)[None]
    esquina = np.clip(u * r.choice([-1, 1]) + v * r.choice([-1, 1]) - 1.05, 0, None)
    alza = capa + 0.035 * campo(fi, co, r) + esquina ** 1.6 * r.uniform(0, curl)
    m = papel(f't{k}', H(hoja), caja, MAS[k % 8], pasa=0.16, hoyo_mundo=HM, tono=tono, arruga=0.42, gasta=0.3, detras=0.0)
    malla(f't{k}', en_esfera(c, giro, w, h, R, fi, co, alza), m, col)


hojas = ['i1', 'i2', 'i3', 'c1', 'i4', 'c2', 'p2', 'i1', 'p4', 'i3']
n = 230
for i in range(n):  # repartidas parejo, en desorden de giro y de tamaño
    z = 1 - 2 * (i + 0.5) / n
    a = i * 2.399963
    c = (Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z)) + Vector(r.uniform(-0.13, 0.13, 3))).normalized()
    w, h = r.uniform(2.6, 4.3), r.uniform(1.8, 3.4)
    x0, y0, t = r.uniform(0, 0.55), r.uniform(0.12, 0.6), r.uniform(0.34, 0.5)
    tira(i, c, r.uniform(-0.6, 0.6), w, h, hojas[i % len(hojas)], (x0, y0, x0 + t, y0 + t * h / w * 0.74), 0.02 + (i % 23) * 0.006, tono=r.uniform(0.86, 1.05))
# las que se leen van encima
for k, (c, g, w, h, hoja, caja) in enumerate([
    ((-0.17, -1, -0.40), 0.09, 7.0, 2.9, 'p1', (-0.05, 0.085, 1.05, 0.405)),
    ((-0.42, -1, 0.40), -0.12, 4.8, 1.9, 'p3', (0.10, 0.09, 0.90, 0.32)),
    ((0.60, -1, -1.02), -0.10, 5.0, 2.2, 'p4', (0.02, 0.085, 0.98, 0.40)),
]):
    tira(900 + k, c, g, w, h, hoja, caja, 0.19 + 0.02 * k, 0.3, (16, 26), 1.03)

# la cáscara: lo que se rompió se dobla hacia afuera, entre grieta y grieta, en varias capas
gt1 = Vector((0, 0, 1)).cross(golpe).normalized()
gt2 = golpe.cross(gt1).normalized()
corte = sorted(a for a, *_ in RAYOS)
q = 0
for i, a0 in enumerate(corte):
    a1 = corte[(i + 1) % len(corte)] + (360 if i == len(corte) - 1 else 0)
    med, abre = math.radians((a0 + a1) / 2), math.radians(a1 - a0)
    for capa in range(3):
        m_ = med + r.uniform(-0.10, 0.10)
        d = gt1 * math.cos(m_) + gt2 * math.sin(m_)
        rim = (golpe * math.cos(0.30) + d * math.sin(0.30)).normalized()
        nor, tan = rim, (golpe - rim * golpe.dot(rim)).normalized()
        lado = nor.cross(tan).normalized()
        L, A = r.uniform(1.5, 2.3) * (1 - 0.14 * capa), 2 * 1.85 * math.sin(abre / 2) * r.uniform(0.86, 1.05)
        bend = r.uniform(1.25, 1.95) - 0.24 * capa
        fi, co = 22, 16
        t, s = np.linspace(0, 1, fi)[:, None], np.linspace(-0.5, 0.5, co)[None]
        ang = bend * t ** 0.65
        av, su = L * np.cumsum(np.cos(ang), 0) / fi, L * np.cumsum(np.sin(ang), 0) / fi
        su = su + 0.16 * campo(fi, co, r) * t + 0.10 * (s * 2) ** 2 * t
        an = A * (1 - 0.80 * t ** 1.15)
        P = (np.array(rim) * (R + 0.03 * capa))[None, None] + av[..., None] * np.array(tan) + su[..., None] * np.array(nor) + (an * s)[..., None] * np.array(lado)
        m = papel(f'f{q}', H(hojas[q % 10]), (0.1 * q % 0.5, 0.2, 0.1 * q % 0.5 + 0.34, 0.2 + 0.34 * 0.74 * L / A), mascara(f'p3f-{q}', A, L, 700 + q, (1, 1, 0, 1), 1.3, 0.07, 500), pasa=0.24, arruga=0.4, gasta=0.3, detras=0)
        malla(f'f{q}', P[::-1], m, col)
        q += 1

planeta(S, 4.75, (0, 0, 0), 0.85, (0.5, 0.35, 2.5), azul=(3, 30, 205), orilla=(86, 150, 255))

# los pedazos que ya salieron volando
# a mano, para que ninguno se atraviese en lo que se lee: hacia dónde, qué tan lejos, qué tan grande
VAN = [((0.62, -1, 0.62), 9.6, 0.62), ((0.95, -1, 0.50), 8.6, 0.50), ((1.15, -1, 0.05), 9.0, 0.44),
       ((1.25, -1, 0.72), 9.8, 0.34), ((1.00, -1, -0.28), 9.4, 0.40), ((0.46, -1, 0.36), 8.4, 0.24), ((0.86, -1, 0.20), 8.2, 0.26),
       ((0.70, -1, -0.90), 9.4, 0.36), ((0.40, -1, 0.72), 9.9, 0.30), ((0.78, -1, 0.34), 9.0, 0.30)]
for i, (d, lejos, t) in enumerate(VAN):
    d = Vector(d).normalized()
    fi = co = 9
    u, v = np.meshgrid(np.linspace(-1, 1, co), np.linspace(1, -1, fi))
    P = np.dstack([u * t, v * t * 0.8, 0.35 * t * (u * r.uniform(-1, 1) + v * r.uniform(-1, 1)) ** 2 + 0.1 * t * campo(fi, co, r)])
    M = np.array(Matrix.Rotation(r.uniform(0, 6.28), 3, Vector(r.normal(0, 1, 3)).normalized()))
    x0, y0 = r.uniform(0, 0.8), r.uniform(0.1, 0.8)
    m = papel(f'v{i}', H(hojas[i % 10]), (x0, y0, x0 + 0.13 * t, y0 + 0.08 * t), mascara(f'p3v-{i}', 2, 1.6, 800 + i, (1.2, 0.8, 1.2, 0.8), 1.3, 0.12, 300), pasa=0.3, gasta=0.2, detras=0)
    malla(f'v{i}', P @ M.T + np.array(d * lejos), m, col)

# el mecate, de tres hebras, con su nudo
mec = S.mat('mecate', lineal(206, 28, 22), rug=0.85, relieve=(30, 0.5))


def cuerda(nombre, puntos, grueso=0.115, aparte=0.125, vueltas=3.1):
    pts = [Vector(p) for p in puntos]
    for j in range(3):
        cu = bpy.data.curves.new(nombre + str(j), 'CURVE')
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', grueso, 3
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        largo = 0
        for k, p in enumerate(pts):
            d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
            largo += (p - pts[k - 1]).length if k else 0
            e1 = d.cross(Vector((0.3, 1, 0.1))).normalized()
            e2 = d.cross(e1)
            an = largo * vueltas + j * 2.0944
            sp.points[k].co = (*(p + e1 * math.cos(an) * aparte + e2 * math.sin(an) * aparte), 1)
        o = bpy.data.objects.new(nombre + str(j), cu)
        cu.materials.append(mec)
        col.objects.link(o)


cuerda('sube', [(0, 0, R + 0.95 + k * 0.09) for k in range(190)])
cuerda('lazo', [(0.62 * math.sin(k / 60 * 6.2832), 0, R + 0.42 + 0.60 * math.cos(k / 60 * 6.2832)) for k in range(61)], 0.10, 0.11)
cuerda('nudo', [(0.27 * math.cos(k / 8), 0.27 * math.sin(k / 8), R + 1.02 + k * 0.0052) for k in range(130)], 0.085, 0.07, 4)

S.luz('flash', (-7, -24, 9), (0, 0, 0), 3.0, 7600, (1, 0.965, 0.91))
S.luz('contra', (13, 5, 2), (0, 0, 0), 6, 7800, (1, 0.13, 0.08))
S.luz('contra2', (4, 5, -14), (0, 0, -1), 6, 5200, (1, 0.13, 0.08))
S.luz('relleno', (9, -24, -12), (0, 0, 0), 9, 700, (1, 0.9, 0.84))
for k, (x, y, z) in enumerate(((0.3, -5.3, 1.9), (2.9, -4.5, 0.2), (0.6, -5.3, -0.6))):
    S.foco(f'dentro{k}', (x, y, z), 95, lineal(70, 140, 255), 0.25)
S.camara((0.4, -25.5, -5.6), (0, 0, -0.72), 43.5, enfoque=golpe * 6.4, f=3.2)
S.dir = os.environ['SOMA_3D']
S.foto(SALE)
