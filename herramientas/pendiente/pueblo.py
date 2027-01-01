"""El pueblito de periódico. pueblo.py <toma> [escala] [muestras] [salida]
tomas: caida (desde arriba, de noche, una sola luz) · fachada (el negocio, de frente) · amanece (todo prendido, al final)"""
import math
import os
import random
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(AQUI, '..', '3d'))
sys.path.insert(0, AQUI)
import bpy
import numpy as np
from mathutils import Matrix, Vector

import base
from papel import BLANCO, GALLETA, HOJAS, campo, imagen, lineal, malla, mascara, papel, planeta, ruido1, MASC
from PIL import Image

TOMA = sys.argv[1]  # «noche» y «dia» corren la lista de tomas que se pida en el cuarto argumento
base.ESCALA = float(sys.argv[2]) if len(sys.argv) > 2 else 0.3
MU = int(sys.argv[3]) if len(sys.argv) > 3 else 16
SALE = sys.argv[4] if len(sys.argv) > 4 else 'pueblo-' + TOMA
H = lambda n: os.path.join(HOJAS, f'hoja-{n}.png')
LUZ = TOMA in ('amanece', 'dia')
S = base.Set('pueblo', 1170, 2532, MU, fondo=(0.62, 0.05, 0.03) if not LUZ else (0.10, 0.22, 0.62), luz_fondo=0.36 if not LUZ else 0.55, look='AgX - Medium High Contrast')
r = np.random.default_rng(21)
col = S.s.collection
hojas = ['i1', 'i2', 'i3', 'i4', 'c1', 'c2', 'p2', 'p4']
k = [0]


def plano(o, ex, ey, w, h, mat, n=5, onda=0.03, nombre='p'):
    """Un cartón de w por h: `o` es su esquina de arriba a la izquierda, `ex` y `ey` hacia dónde crece."""
    k[0] += 1
    u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n))
    ex, ey = np.array(ex, float), np.array(ey, float)
    nor = np.cross(ey, ex)
    b = np.minimum.reduce([u, 1 - u, v, 1 - v]) * 2
    P = np.array(o, float)[None, None] + (u * w)[..., None] * ex + (v * h)[..., None] * ey + (onda * campo(n, n, r, 1, 2) * b)[..., None] * nor
    return malla(f'{nombre}{k[0]}', P, mat, col)


TAB = {}


def carton(hoja, tono, sem):
    """Las paredes: pedazos distintos de la misma hoja, sin repetir material de más."""
    q = (hoja, round(tono, 1), sem % 6)
    if q not in TAB:
        x0, y0 = (sem * 37 % 50) / 100, (sem * 53 % 52) / 100 + 0.1
        TAB[q] = papel('carton%d' % len(TAB), H(hoja), (x0, y0, x0 + 0.42, y0 + 0.36), pasa=0, tono=tono, gasta=0.35, arruga=0.45, detras=0)
    return TAB[q]


amb = lineal(255, 196, 110)
foco_on = S.brilla('ventana-on', amb, 5.2)
foco_casi = S.brilla('ventana-casi', lineal(255, 150, 70), 1.1)
negro = S.mat('ventana-off', (0.030, 0.022, 0.022), rug=0.3)
marco = S.mat('marco', lineal(238, 230, 212), rug=0.8)
tinta = S.mat('tinta', (0.02, 0.018, 0.018), rug=0.7)


def casa(x, y, w, d, h, giro=0, tono=0.9, luces=0.0, cosas=True):
    g = math.radians(giro)
    ex, fx = np.array([math.cos(g), math.sin(g), 0]), np.array([math.sin(g), -math.cos(g), 0])  # a lo ancho y hacia el frente
    c0 = np.array([x, y, 0.0])
    ab = np.array([0, 0, -1.0])
    s = int(r.integers(0, 999))
    hj = hojas[s % len(hojas)]
    esq = lambda a, b, z: c0 + ex * a * w / 2 + fx * b * d / 2 + np.array([0, 0, z])
    plano(esq(-1, 1, h), ex, ab, w, h, carton(hj, tono, s))
    plano(esq(1, 1, h), -fx, ab, d, h, carton(hj, tono * 0.92, s + 2))
    plano(esq(-1, -1, h), fx, ab, d, h, carton(hj, tono * 0.92, s + 4))
    plano(esq(-1, -1, h - 0.45), ex, fx, w, d, carton(hojas[(s + 3) % len(hojas)], tono * 0.86, s + 1))
    # ventanas y puerta
    nx, nz = max(1, int(w / 1.5)), max(1, int((h - 1.6) / 1.75))
    for i in range(nx):
        for j in range(nz):
            on = r.uniform() < luces
            p = esq(-1, 1, 0) + ex * (w * (i + 0.5) / nx) + np.array([0, 0, 2.5 + j * 1.75]) + fx * 0.05
            if p[2] > h - 0.7:
                continue
            S.caja('m', (0.94, 0.05, 1.10), tuple(p), marco, radio=0.01, pasos=1, giro=(0, 0, giro))
            S.caja('v', (0.72, 0.07, 0.88), tuple(p + fx * 0.02), foco_on if on else (foco_casi if LUZ and r.uniform() < 0.3 else negro), radio=0.005, pasos=1, giro=(0, 0, giro))
    p = esq(-1, 1, 0.85) + ex * w * r.uniform(0.25, 0.75) + fx * 0.05
    S.caja('pu', (0.95, 0.06, 1.7), tuple(p), tinta if r.uniform() < 0.6 else marco, radio=0.01, pasos=1, giro=(0, 0, giro))
    if cosas:
        q = r.uniform()
        z = h - 0.45
        if q < 0.62:  # el tinaco
            p = esq(r.uniform(-0.5, 0.5), r.uniform(-0.5, 0.1), 0)
            S.cilindro('tin', 0.55, 1.15, (p[0], p[1], z + 0.35), tinta, bisel=0.12, pasos=28)
            S.caja('base', (1.0, 1.0, 0.35), (p[0], p[1], z + 0.17), marco, radio=0.02, pasos=1)
        if q > 0.35:  # la ropa tendida, que también es periódico
            a, b = esq(-0.8, -0.2, z + 1.25), esq(0.8, -0.2, z + 1.25)
            for t in (a, b):
                S.cilindro('pal', 0.035, 1.3, (t[0], t[1], z), tinta, bisel=0.005, pasos=8)
            for i in range(4):
                t = a + (b - a) * (i + 0.6) / 4.4
                plano(t + np.array([0, 0, -0.03]), ex, ab, 0.5, r.uniform(0.5, 0.85), carton(hojas[i], 1.05, i), 4, 0.08)


def cerro(y, alto, tono, sem, z0=-2, ancho=90):
    """Un cerro rasgado de una hoja: con su orilla blanca."""
    q = np.random.default_rng(sem)
    Wp, Hp = 1800, 620
    x = np.linspace(0, 1, Wp)
    l = Hp * (0.46 - 0.30 * np.sin(x * 3.1 + sem) * np.sin(x * 7 + sem * 2)) + ruido1(Wp, q, 7, 5, 0.6) * 62
    yy = np.mgrid[0:Hp, 0:Wp][0]
    d = yy - l[None]
    pe = np.clip(ruido1(Wp, q, 6, 9, 0.7) * 9 + 13, 3, None)
    f = os.path.join(MASC, f'cerro{sem}.png')
    Image.fromarray((np.dstack([np.clip(d + 0.5, 0, 1), np.clip((d - pe[None]) * 0.5 + 0.5, 0, 1), np.zeros_like(d)]) * 255).astype(np.uint8)).save(f)
    m = papel(f'cerro{sem}', H(hojas[sem % 6]), (0, 0.2, 1, 0.2 + 0.74 * alto / ancho * 3.2), f, pasa=0, tono=tono, gasta=0.3, arruga=0.3, detras=0)
    plano((-ancho / 2, y, z0 + alto), (1, 0, 0), (0, 0, -1), ancho, alto, m, 24, 0.5, 'cerro')


# ── el negocio ──
def tienda():
    Wt, Ht, Yt = 9.0, 8.4, 0.0
    m = carton('p4', 1.0, 3)
    plano((-Wt / 2, Yt, Ht), (1, 0, 0), (0, 0, -1), (Wt - 6.2) / 2, Ht, m)
    plano((3.1, Yt, Ht), (1, 0, 0), (0, 0, -1), (Wt - 6.2) / 2, Ht, carton('p4', 1.0, 5))
    plano((-3.1, Yt, Ht), (1, 0, 0), (0, 0, -1), 6.2, Ht - 5.0, carton('i3', 1.0, 1))
    for s in (-1, 1):
        plano((s * Wt / 2, Yt if s > 0 else Yt + 7, Ht), (0, 1 if s > 0 else -1, 0), (0, 0, -1), 7, Ht, carton('i1', 0.92, 2))
    plano((-Wt / 2, Yt + 7, Ht - 0.45), (1, 0, 0), (0, -1, 0), Wt, 7, carton('i2', 0.85, 2))
    # adentro, con luz
    S.caja('fondo', (8, 0.1, 6), (0, 5.2, 2.9), S.mat('fondo', lineal(236, 205, 160), rug=0.9))
    S.caja('piso', (8, 5.4, 0.1), (0, 2.6, 0.06), S.mat('piso', lineal(150, 96, 60), rug=0.5))
    for i in range(3):
        S.caja(f're{i}', (5.8, 0.7, 0.1), (0, 4.9, 2.2 + i * 1.15), tinta, radio=0.01, pasos=1)
        for j in range(11):
            S.caja('co', (0.34, 0.4, r.uniform(0.35, 0.8)), (-2.6 + j * 0.52, 4.75, 2.55 + i * 1.15), carton(hojas[j % 6], 1.0, j) if not LUZ else S.mat(f'co{i}{j}', tuple(r.uniform(0.1, 0.9, 3))), radio=0.02, pasos=1)
    S.caja('mostra', (4.6, 1.0, 1.75), (0.35, 2.7, 0.9), carton('i4', 0.9, 2), radio=0.03, pasos=1)
    from npc import Gente, senor
    antes = set(bpy.data.objects)
    senor(Gente(S, 5), 0, 0, 0, 2, LUZ)
    e = bpy.data.objects.new('senor', None)
    col.objects.link(e)
    for o in set(bpy.data.objects) - antes - {e}:
        if o.parent is None:
            o.parent = e
    e.scale, e.location = (0.50,) * 3, (0.35, 3.55, 1.42)
    S.foco('dentro', (0, 1.9, 4.1), 420 if not LUZ else 700, lineal(255, 190, 110) if not LUZ else lineal(225, 236, 255), 0.3)
    # la cortina a medias
    n, hc = 60, 1.15 if not LUZ else 0.4
    z = np.linspace(0, 1, n)[:, None]
    u = np.linspace(-1, 1, 8)[None]
    P = np.dstack([u * 3.05 * np.ones_like(z), (0.14 + 0.075 * np.sin(z * hc * 15)) * np.ones_like(u), (5.0 - z * hc) * np.ones_like(u)])
    malla('cortina', P, papel('cortina', H('c1'), (0.1, 0.1, 0.9, 0.35), pasa=0.12, tono=0.9, gasta=0.3, detras=0, arruga=0.1), col)
    S.caja('tubo', (6.3, 0.16, 0.14), (0, 0.12, 5.0 - hc), tinta, radio=0.04, pasos=2)
    # el rótulo, su toldo y la banqueta
    o = plano((-3.45, -0.14, 7.75), (1, 0, 0), (0, 0, -1), 6.9, 1.56, S.textura(S.mat('rotulo', (1, 1, 1), rug=0.6), os.path.join(HOJAS, 'rotulo.png')), 3, 0.0)
    fr = 15
    for i in range(fr):
        a = -3.5 + 7.0 * i / fr
        plano((a, -0.10, 5.95), (1, 0, 0), (0, -0.80, -0.60), 7.0 / fr, 1.55, S.mat('tira%d' % (i % 2), lineal(214, 34, 26) if i % 2 else lineal(240, 232, 214), rug=0.8) if i < 2 else bpy.data.materials['tira%d' % (i % 2)], 2, 0)
    S.caja('banq', (24, 2.6, 0.32), (0, -1.35, 0.0), carton('i4', 0.8, 0), radio=0.04, pasos=1)
    S.foco('sale', (0, -1.6, 2.2), 260 if not LUZ else 160, lineal(255, 178, 96), 0.5)

tienda()
L = 0.0 if not LUZ else 0.62
# la calle sube hasta el negocio; a los lados, el pueblo
for s in (-1, 1):
    y = -4.5
    for i in range(6):
        w, d, h = r.uniform(4.2, 5.6), r.uniform(4.5, 6), r.uniform(4.2, 9.2) * (0.94 ** i)
        casa(s * (5.2 + w / 2 + r.uniform(0, 0.8)), y - d / 2, d, w, h, giro=-90 * s, tono=r.uniform(0.74, 0.98), luces=L)
        y -= d + r.uniform(0.1, 0.7)
for x, y, w, d, h in ((-8.6, 2.6, 6.6, 6, 7.2), (8.4, 2.6, 6.2, 6, 9.4), (-14.5, 2.2, 5.5, 6, 9.4), (14.4, 2.4, 5.4, 6, 6.6), (-3.6, 10.5, 6, 5, 11.6), (3.4, 11.5, 6.4, 5, 9.8), (-10.6, 11, 6, 5, 12.4), (10.4, 11, 6, 5, 13.2), (17, 11, 6, 5, 10), (-17, 11, 6, 5, 9.6), (-7, 18.5, 7, 5, 14.6), (1, 19, 6, 5, 15.6), (8, 18.5, 7, 5, 14.2), (15, 19, 7, 5, 15.4), (-14.6, 19, 7, 5, 15.8)):
    casa(x, y, w, d, h, giro=r.uniform(-5, 5), tono=r.uniform(0.70, 0.95), luces=L * 0.95)
S.caja('calle', (10.6, 60, 0.1), (0, -32, -0.02), carton('c2', 0.42, 1), radio=0.01, pasos=1)
S.caja('suelo', (160, 160, 0.1), (0, 0, -0.12), carton('c1', 0.5, 2), radio=0.01, pasos=1)
for i in range(7):
    S.caja(f'raya{i}', (0.35, 2.2, 0.03), (0, -8 - i * 5.2, 0.06), marco, radio=0.01, pasos=1)
cerro(30, 17, 0.66, 3)
cerro(38, 23, 0.46, 8)
cerro(47, 29, 0.30, 5)
# postes y cables
mad = S.mat('poste', (0.05, 0.035, 0.03), rug=0.9)
ps = []
for y in (-5.5, -20, -34):
    for s in (-1, 1):
        S.cilindro('po', 0.13, 9.4, (s * 4.75, y, 0), mad, bisel=0.02, pasos=12)
        S.caja('cr', (1.7, 0.12, 0.14), (s * 4.75, y, 8.7), mad, radio=0.02, pasos=1)
        ps.append((s, y))
for s in (-1, 1):
    for a, b in ((-5.5, -20), (-20, -34)):
        for dx in (-0.7, 0.7):
            cu = bpy.data.curves.new('cab', 'CURVE')
            cu.dimensions, cu.bevel_depth = '3D', 0.025
            sp = cu.splines.new('POLY')
            sp.points.add(14)
            for i in range(15):
                t = i / 14
                sp.points[i].co = (s * 4.75 + dx, a + (b - a) * t, 8.8 - 1.3 * 4 * t * (1 - t), 1)
            o = bpy.data.objects.new('cab', cu)
            cu.materials.append(mad)
            col.objects.link(o)

cielo = S.brilla('cielo', lineal(206, 22, 17) if not LUZ else lineal(20, 62, 190), 0.92)
S.caja('cielo', (400, 1, 300), (0, 120, 60), cielo, radio=0.01, pasos=1)
antes_p = set(bpy.data.objects)
planeta(S, 13.5, (4.6, 62, 38.5), 0.42 if not LUZ else 0.75, (0.35, 0.3, 1.1), azul=(4, 36, 205), orilla=(110, 170, 255))
S.luz('luna', (10, 10, 70), (0, -8, 0), 16, 17000 if not LUZ else 15000, lineal(176, 200, 255))
S.luz('roja', (-30, -40, 22), (0, -6, 4), 18, 3600 if not LUZ else 1600, lineal(255, 90, 60) if not LUZ else lineal(255, 205, 150))
LEJOS, FRENTE, CARA = ((0.0, -54, 27), (0.0, 6, 13.2), 46), ((-0.6, -21, 3.1), (0.0, 0, 4.7), 44), ((0.36, -1.3, 3.1), (0.36, 3.51, 3.18), 50)
S.dir = os.environ['SOMA_3D']
S.camara(*LEJOS)
if not LUZ:  # el de la idea: una ventana prendida a estas horas
    from mathutils import Vector
    dg, mejor = bpy.context.evaluated_depsgraph_get(), None
    for o in bpy.data.objects:
        if o.name.split('.')[0] == 'v' and o.location.x < -6:
            x, y = S.px(tuple(o.location))[:2]
            d = math.hypot(x / S.W - 0.25, (y / S.H - 0.475) * 2.16)
            v = o.location - S.cam.location
            ok, _, _, _, toca, _ = S.s.ray_cast(dg, S.cam.location, v.normalized(), distance=v.length + 1)
            if ok and toca.name.split('.')[0] == 'v' and (mejor is None or d < mejor[0]):
                mejor = (d, toca, x / S.W, y / S.H)
    mejor[1].data.materials[0] = foco_on
    print('la ventana de la idea:', round(mejor[2], 3), round(mejor[3], 3), flush=True)
if TOMA in ('noche', 'dia'):
    from camino import corre, entra, sale, suave
    pide = sys.argv[4]
    if pide == 'capa':  # el puro pueblo, sin cielo ni planeta
        for o in [o for o in bpy.data.objects if o.name.startswith('cielo')] + list(set(bpy.data.objects) - antes_p):
            if o.type == 'MESH':
                o.visible_camera = False
        S.s.render.film_transparent = True
        S.s.render.image_settings.color_mode = 'RGBA'
        S.foto('k-capa-' + TOMA)
    else:
        corre(S, {'k-frente': FRENTE, 'k-lejos': LEJOS, 'baja': (LEJOS, FRENTE, 14, suave), 'mete': (FRENTE, CARA, 9, suave), 'saca': (CARA, FRENTE, 7, suave), 'sube': (FRENTE, LEJOS, 12, suave)}, pide)
else:
    S.camara(*{'caida': LEJOS, 'amanece': LEJOS, 'fachada': FRENTE}[TOMA])
    S.foto(SALE)
