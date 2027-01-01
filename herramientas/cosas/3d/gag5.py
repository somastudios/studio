"""Historia, parte 1: «Ya te ibas. Pero…». gag.py fotos <escala> <muestras> <salida> f1,f2,…   ·   gag.py corre <escala> <muestras> <desde> <hasta>
Van 240 cuadros a 12 por segundo. Cada uno guarda nada más el pedazo que cambió; lo demás es el fondo de ese momento."""
import json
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

import base
from cosas import utileria
from gente import saca
from PIL import Image

from muneco import TINTAS, Senor, en, revol, vacio
from npc import Gente, H
from objetos import caja_chueca, casita, dona, lamina, patas, plato
from tela3d import Cobija
from gato3d import Gato
from gato_forma import BRAZO
from papel import HOJAS, campo, lineal, malla, papel

MODO = sys.argv[1]
base.ESCALA = float(sys.argv[2])
MU = int(sys.argv[3])
CERCA = MODO == 'gato'  # de cerquita, en la repisa
S = base.Set('gag', *((1080, 1350) if CERCA else (1170, 2532)), MU, fondo=(0.30, 0.10, 0.22), luz_fondo=0.34, look='AgX - Medium High Contrast')
S.s.cycles.transparent_max_bounces = 24
S.s.cycles.seed = 7
S.dir = os.environ['SOMA_3D']
G = Gente(S, 5)
r = np.random.default_rng(8)
c = utileria(S, random.Random(4))
col = S.s.collection
P = saca(S, G, r)
rad = math.radians

# ── el cuarto: papel tapiz de tiras, cada vez más rojo ──
DECO = os.path.join(AQUI, 'deco')
T_ = {k: lineal(*q) for k, q in TINTAS.items()}
MUROS = []
for i, (q1, q2) in enumerate((((244, 204, 158), (236, 184, 134)), ((242, 168, 108), (232, 146, 86)), ((232, 110, 62), (216, 90, 48)), ((212, 56, 32), (188, 38, 28)))):
    with en(vacio(f'muro{i}')) as q:
        for k, x in enumerate(np.arange(-7.2, 7.4, 1.16)):
            u, v = np.meshgrid(np.linspace(0, 1, 5), np.linspace(0, 1, 26))
            pm = np.dstack([x + u * 1.22 + 0.02 * np.sin(v * 9 + k), np.full_like(u, 4.2 - 0.05 * (k % 2)) + 0.045 * campo(26, 5, r), 17 - v * 21])
            x0 = (k * 0.137) % 0.8
            malla('tira', pm, papel(f'muro{i}-{k}', H(('i2', 'c1', 'i4')[k % 3]), (x0, 0.05, x0 + 0.16, 1.0), pasa=0, tono=1.0, gasta=0.4, detras=0, arruga=0.5, clara=0.45, color=lineal(*(q1 if k % 2 else q2))), col)
    MUROS.append(q.son)
mad = S.mat('mad', lineal(122, 48, 46), rug=0.5, relieve=(3, 0.16, (0.4, 6, 6)))
canto = S.mat('canto', T_['MOSTAZA'], rug=0.7, relieve=(6, 0.1))
S.caja('barra', (20, 3.0, 0.45), (0, -1.7, -0.22), mad, radio=0.08)
S.caja('barra-c', (20, 0.06, 0.12), (0, -3.22, -0.20), canto, radio=0.02, pasos=2)
# los mosaicos y los tablones del frente
for k in range(26):
    for j in range(2):
        S.caja('mos', (0.50, 0.10, 0.34), (-6.3 + k * 0.52, -2.92, -0.68 - j * 0.36), S.mat('mos%d' % ((k + j) % 2), T_['PAPEL'] if (k + j) % 2 else T_['BOTELLA'], rug=0.55, relieve=(5, 0.08)) if k * 2 + j < 3 else bpy.data.materials['mos%d' % ((k + j) % 2)], radio=0.03, pasos=2)
S.caja('moldura', (20, 0.16, 0.14), (0, -2.96, -1.32), canto, radio=0.04, pasos=2)
for k in range(13):
    S.caja('tabla', (1.02, 0.14, 9), (-6.3 + k * 1.05, -2.90, -5.9), G.pap(('p1', 'i3', 'c2')[k % 3], (0.05 + (k * 0.17) % 0.7, 0.05, 0.25 + (k * 0.17) % 0.7, 0.95), tono=1.0, color=lineal(*((92, 26, 46) if k % 2 else (78, 20, 44))), clara=0.25), radio=0.03, pasos=2)


def calco(n, w, pos, giro=(0, 0, 0)):
    """Un recorte del decorado, parado donde se diga (abajo al centro)."""
    im = Image.open(os.path.join(DECO, n + '.png'))
    h = w * im.height / im.width
    m = bpy.data.materials.get('deco-' + n)
    if not m:
        m = bpy.data.materials.new('deco-' + n)
        nt = m.node_tree
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.join(DECO, n + '.png'))
        b = nt.nodes['Principled BSDF']
        nt.links.new(t.outputs[0], b.inputs['Base Color'])
        nt.links.new(t.outputs[1], b.inputs['Alpha'])
        b.inputs['Roughness'].default_value = 0.85
    u, v = np.meshgrid(np.linspace(-w / 2, w / 2, 9), np.linspace(h, 0, 6))
    R = np.array(Matrix.Rotation(rad(giro[2]), 3, 'Z') @ Matrix.Rotation(rad(giro[1]), 3, 'Y'))
    return malla(n, np.dstack([u, 0.05 * np.sin(u * 2.2), v]) @ R.T + np.array(pos), m, col)


def etiqueta(i):
    m = bpy.data.materials.get(f'eti{i}')
    return m or S.textura(S.mat(f'eti{i}', (1, 1, 1), rug=0.7), os.path.join(DECO, f'eti-{i}.png'))


def lata(x, z, ra, h, i, y=3.35):
    o = revol('lata', [(ra, 0.06), (ra, h - 0.06)], etiqueta(i), col)
    o.location, o.rotation_euler = (x, y, z), (0, 0, rad(30 + r.uniform(-14, 14)))
    S.cilindro('tapa', ra * 1.03, 0.07, (x, y, z), canto, bisel=0.02, pasos=36)
    S.cilindro('tapa', ra * 1.03, 0.07, (x, y, z + h - 0.07), canto, bisel=0.02, pasos=36)


def cajita(x, z, w, h, tinta, i=None, giro=0, y=3.35):
    S.caja('caja', (w, 0.9, h), (x, y, z + h / 2), G.pap(('i1', 'i3', 'c1', 'i4')[int(x * 7) % 4], (0.1, 0.2, 0.3, 0.34), tono=1.0, color=T_[tinta], clara=0.3), radio=0.04, pasos=2, giro=(0, giro, 0))
    if i is not None:
        o = malla('et', np.dstack([*np.meshgrid(np.linspace(-w * 0.42, w * 0.42, 2), [0]), [[0, 0]]])[[0, 0]] * 0 + np.array([[[x - w * 0.42, y - 0.47, z + h * 0.84], [x + w * 0.42, y - 0.47, z + h * 0.84]], [[x - w * 0.42, y - 0.47, z + h * 0.16], [x + w * 0.42, y - 0.47, z + h * 0.16]]]), etiqueta(i), col)
        for l in o.data.loops:
            a = o.data.uv_layers[0].data[l.index].uv
            a.x = a.x / 3


def botella(x, z, k, tinta, y=3.35):
    o = revol('botella', [(0.30, 0), (0.32, 0.06), (0.32, 0.85), (0.24, 1.08), (0.11, 1.22), (0.10, 1.55), (0.13, 1.57), (0.13, 1.66), (0.001, 1.67)], G.pap('i2', (0.2, 0.2, 0.5, 0.5), tono=1.0, color=T_[tinta], clara=0.3), col)
    o.location, o.scale = (x, y, z), (k, k, k)


for i, (z, x0, x1) in enumerate(((4.3, -8, 8), (6.75, 0.30, 8))):
    S.caja(f'rep{i}', (x1 - x0, 1.1, 0.18), ((x0 + x1) / 2, 3.55, z), mad, radio=0.03)
    S.caja(f'rep-c{i}', (x1 - x0, 0.05, 0.08), ((x0 + x1) / 2, 2.98, z), canto, radio=0.015, pasos=2)
    for x in ((-2.6, 2.55) if i == 0 else (1.24, 3.3)):
        S.caja('mens', (0.14, 0.9, 0.42), (x, 3.62, z - 0.28), mad, radio=0.05)
Z1, Z2 = 4.39, 6.84


def caja_de(n, x, z, w, tinta, y=3.35):
    """Una lata cuadrada con su palabra al frente."""
    h = w * 0.875
    S.caja('lata', (w, 0.9, h), (x, y, z + h / 2), G.pap('i1', (0.1, 0.2, 0.3, 0.34), tono=1.0, color=T_[tinta], clara=0.3), radio=0.05, pasos=2)
    S.caja('tapita', (w * 1.03, 0.95, 0.10), (x, y, z + h), canto, radio=0.03, pasos=2)
    lamina(S, n, w * 0.94, (x, y - 0.47, z + h * 0.02), h=h * 0.93, alfa=False, onda=0)


GATO = Gato(S, G, (-3.08, 2.93, Z1), 0.246)  # dormido sobre los 300 que le faltan a la caja
S.luz('gato-c', (-0.9, 3.5, 6.3), (-2.0, 3.0, 4.9), 0.7, 46, lineal(255, 214, 150), abre=130)  # le dibuja el lomo
GATO2 = lamina(S, 'despierto', 2.05, (-1.62, 3.05, Z1 - 0.10))
import manana3d
CUADRO_, CUAD_T, TAR_, _ = manana3d.enmarca(S, 0.20, 3.42, Z1, 1.50, recarga=5)  # mañana
lamina(S, 'familia', 1.45, (1.70, 3.1, Z1 - 0.02), (0, 2, 0))
VEL_ = lamina(S, 'veladora-chica', 1.02, (3.06, 3.20, Z1 - 0.02), onda=0)
GAL_ = lamina(S, 'galletas-chica', 2.86, (2.86, 3.20, Z2 - 0.03), onda=0)
lamina(S, 'sabila', 0.98, (0.92, 3.15, Z2 - 0.05))
COBIJA = Cobija(S, 4.55, 0.62, -3.25, 0.0, N=int(os.environ.get('PELOS', 90000)))  # colgada, como en el tianguis
S.luz('cobija-l', (-3.2, -13, 2.6), (0.6, -3.3, -1.75), 1.6, 640, lineal(255, 222, 176), abre=24)
NUEVO = []
lamina(S, 'rotulo-chico', 1.95, (-1.98, 3.9, 0.92), (0, -3, 0), onda=0)
lamina(S, 'calendario', 0.98, (2.30, 3.95, 2.30), (0, 3, 0))

# el reloj: un plato de peltre, con tenedor y cuchillo
RX, RY, RZ = -1.42, 3.95, 7.42
MAN = plato(S, G, RX, RY, RZ, 1.34)

# el foco, con su pantalla
LX, LZ = 0.42, 8.18
S.cilindro('cabl', 0.03, 9, (LX, -0.4, LZ + 0.62), G.negro, bisel=0.002, pasos=8)
o = revol('pantalla', [(0.10, 0.66), (0.20, 0.64), (0.30, 0.50), (0.62, 0.22), (0.98, -0.06), (1.02, -0.10)], G.pap('i2', (0.0, 0.1, 0.9, 0.5), tono=1.0, color=T_['BOTELLA'], clara=0.35), col)
o.location = (LX, -0.4, LZ)
o = revol('pantalla-d', [(1.01, -0.10), (0.96, -0.06), (0.60, 0.20), (0.28, 0.46)], S.brilla('adentro', lineal(255, 214, 140), 2.2), col)
o.location = (LX, -0.4, LZ)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.30, location=(LX, -0.4, LZ - 0.02), segments=32, ring_count=16)
bpy.context.object.data.materials.append(S.brilla('bulbo', lineal(255, 224, 160), 12))
FOCO = S.foco('foquito', (LX, -1.5, 7.35), 2500, lineal(255, 206, 140), 0.35)
PAS = S.luz('pasillo', (-7, -17, 9), (0, -1, 1.2), 4, 2300, lineal(255, 206, 166))
S.luz('frente-luz', (2, -19, 1.0), (0.3, 0, 3.2), 5, 300, lineal(255, 216, 200), abre=70)
CON = S.luz('contra', (5.2, 2.6, 7.6), (0.3, 0.6, 2.6), 1.6, 620, lineal(255, 226, 150), abre=80)  # dibuja la orilla del lado derecho
CON2 = S.luz('contra2', (-5.4, 2.4, 5.6), (0.2, 0.6, 2.4), 1.6, 420, lineal(255, 150, 130), abre=80)

# ── lo que sale a escena ──
with en(vacio('tel', None, (2.66, -1.5, 0)), (0, 0, 0)) as TEL:
    lamina(S, 'celular-nuevo', 2.06, (-0.10, 0, -0.02), (0, 0, -4), onda=0)
with en(vacio('tel2', None, (2.66, -1.5, 0)), (0, 0, 0)) as TEL2:
    P['celular'](0, 0, 0.42, 0.70, -8, 'pantalla-mensajes.png', 1.6)
with en(vacio('tel3', None, (2.66, -1.5, 0)), (0, 0, 0)) as TEL3:
    patas(S, G)
GLO = []
for n, w, x, z, g in (('nota-hola', 1.80, 2.62, 4.45, 5), ('nota-tiene', 1.62, 1.32, 5.28, -6), ('nota-siguen', 3.05, 2.02, 6.22, 3), ('nota-hooola', 2.50, 2.30, 7.30, -5)):
    q = vacio('nota', None, (x, -1.55, z))
    with en(q):
        lamina(S, n, w, centro=True)
    GLO.append((q, Vector((x, -1.55, z)), g))
CAJA, BAND, CAJON, CAJA_O = caja_chueca(S, G)
CAJA.location = (-1.50, -2.00, 0)
CARTU = vacio('cartu', None, (-1.0, -5.5, 3.9))
with en(CARTU) as CARTU_O:
    lamina(S, 'nota-cartulina', 2.05, centro=True)
c.pila(0.9, -2.5, 4, 0.56); c.moneda(1.62, -2.75, 0, 0.56, (0, 0, 30), True, True)
with en(vacio('ella', None, (-1.02, -5.3, 0))) as ELLA:
    dona(S, G, P)
Z = Senor(G)
with en(Z.K) as q:
    casita(S, G)
Z.K_mas = q.son

# ── las bolas ──
mb = [G.pap(h, (0.0, 0.1, 0.9, 0.55), tono=1.0, arruga=0.3, color=T_[t], clara=k) for h, t, k in (('i1', 'PAPEL', 0), ('c1', 'MOSTAZA', 0.3), ('p1', 'PAPEL', 0), ('i2', 'ROSA', 0.3), ('c2', 'PAPEL', 0), ('i4', 'BERM', 0.3), ('i3', 'PAPEL', 0), ('c1', 'SALVIA', 0.3))]
q0 = np.random.default_rng(12)
RADIOS = [0.58, 0.60, 0.64] + list(q0.uniform(0.36, 0.74, 84))
BOL = []
for i, R in enumerate(RADIOS):
    o, _ = G.bola((0, 0, 0), R, mb[(1, 2, 3)[i] if i < 3 else i % 8], 1.0, n=30, giro=q0.uniform(0, 90))
    BOL.append(o)
GIRO = q0.uniform(-math.pi, math.pi, (len(BOL), 3))

# ── el tiempo ──
suave = lambda p: p * p * (3 - 2 * p)
frena = lambda p: 1 - (1 - p) ** 2.4
acel = lambda p: p ** 2.2
pasa = lambda p: 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2
recto = lambda p: p


def K(f, *p):
    """El valor en el cuadro `f`: (cuadro, valor, curva con la que se llega)."""
    if f <= p[0][0]:
        return p[0][1]
    for a, b in zip(p, p[1:]):
        if f <= b[0]:
            w = (b[2] if len(b) > 2 else suave)((f - a[0]) / (b[0] - a[0]))
            return a[1] + (b[1] - a[1]) * w if isinstance(a[1], (int, float)) else tuple(m + (n - m) * w for m, n in zip(a[1], b[1]))
    return p[-1][1]


def brincos(f, f0, n, per, x0, x1):
    """Se va a saltitos, como títere en su palo: (x, cuánto sube, ladeo, aplaste)."""
    t = min(max((f - f0) / per, 0), n)
    i, d = min(int(t), n - 1), 1 if x1 > x0 else -1
    p = t - i
    return x0 + (x1 - x0) * (i + suave(p)) / n, 0.46 * math.sin(math.pi * p), d * 9 * math.sin(math.pi * p), 1 + 0.07 * math.sin(math.pi * p) - 0.09 * (abs(math.cos(math.pi * p)) ** 6 if 0 < t < n else 0)


def tiro(f, sale, pega, de, a, cae, z):
    """Una bola que viene, pega en `a` y rebota hasta quedarse en `cae`."""
    if f < sale:
        return None
    if f <= pega:
        w = (f - sale) / (pega - sale)
        return tuple(m + (n - m) * w for m, n in zip(de, a))
    w = min(1, (f - pega) / 8)
    b = abs(math.sin(math.pi * (w * 1.9))) * (1 - w) ** 1.2
    return (a[0] + (cae[0] - a[0]) * frena(w), a[1] + (cae[1] - a[1]) * frena(w), max(z, a[2] + (z - a[2]) * acel(min(1, w * 1.9)) if w < 0.53 else z + b * 1.5))


def avalancha(cuadros=26):
    """Caen sesenta bolas y se acomodan donde quepan. Él también cuenta: se le juntan alrededor."""
    n = len(BOL) - 3
    R = np.array(RADIOS[3:])
    g = np.random.default_rng(31)
    p = np.c_[g.normal(0.5, 2.0, n).clip(-3.6, 4.8), g.uniform(-2.9, 2.2, n), 11.5 + np.sort(g.uniform(0, 19, n))]
    queda = g.uniform(size=n) < 0.72  # las demás se van de boca por el frente
    vel = np.zeros((n, 3))
    fijas = np.array([REP1, REP2, REP3])
    rf = np.array(RADIOS[:3])
    T = []
    for f in range(cuadros):
        for _ in range(10):
            dt = 1 / 120
            vel[:, 2] -= 62 * dt
            vel *= 0.997
            antes = p.copy()
            p = p + vel * dt
            hz = K(f, (4, 2.95), (20, 2.35))
            for _ in range(5):
                d = p[:, None] - p[None]
                L = np.sqrt((d ** 2).sum(2)) + np.eye(n) * 99
                enc = np.maximum(0, (R[:, None] + R[None]) * 0.88 - L)
                p += (d / L[..., None] * enc[..., None]).sum(1) * 0.32
                for q, rq in [(x, y) for x, y in zip(fijas, rf)] + [(np.array([0.25, 1.07, hz]), 1.10), (np.array([0.25, 0.15, hz + 0.25]), 1.05), (np.array([0.25, 1.15, hz - 1.5]), 1.15), (np.array([-1.35, -0.3, hz + 1.1]), 0.72), (np.array([-1.5, -2.0, 1.0]), 1.0), (np.array([2.66, -1.45, 1.4]), 0.80)]:
                    d = p - q
                    L = np.sqrt((d ** 2).sum(1)) + 1e-6
                    p += d / L[:, None] * np.maximum(0, (R + rq) * 0.90 - L)[:, None] * 0.6
                p[:, 1] = np.minimum(p[:, 1], 2.9 - R)
                p[:, 1] = np.where(queda, np.maximum(p[:, 1], -3.0), p[:, 1])
                p[:, 0] = p[:, 0].clip(-3.5, 4.5)
                barra = p[:, 1] > -3.25
                p[:, 2] = np.where(barra, np.maximum(p[:, 2], R * 0.86), p[:, 2])
            vel = (p - antes) / dt
            toca = (p[:, 2] < R * 1.0) & barra
            vel[toca, :2] *= 0.82
            vel = np.clip(vel, -45, 12)
            vel[:, :2] *= 0.985
        T.append(p.copy())
    return T


REP1, REP2, REP3 = (1.95, -2.05, 0.52), (-2.75, -1.35, 0.54), (0.45, -2.45, 0.57)
NADA = (0, 0, -40)
A0, B0, C0, D0, E0, FIN = 0, 48, 102, 150, 192, 240
B1, C1, D1 = B0 + 40, C0 + 30, D0 + 29  # cuándo pega cada bola
LLUVIA = None
IZQ, DER = (-1.02, -1.32, 0.95), (1.02, -1.32, 0.95)


def pose(f):
    """Qué hace el señor en el cuadro f. None: no está."""
    if f < B0:  # ya te ibas
        x, b, l, sq = brincos(f, 28, 5, 4, 0.35, -5.6)
        if f >= 46:
            return None
        sube = K(f, (10, (1.35, -1.25, 0.10)), (17, (0.98, -0.90, 4.30), suave), (20, (1.05, -1.0, 3.6)), (24, DER))
        pon = f >= 18
        return dict(x=x, bob=b, lean=l + K(f, (24, 0), (27, 7), (28, 0)), sq=sq * K(f, (17, 1), (18, 0.90), (20, 1.05), (22, 1)) * K(f, (24, 1), (27, 0.92), (28, 1)),
                    cab=K(f, (0, (-9, -12, -24)), (8, (-9, -12, -24)), (11, (0, 0, 0)), (20, (0, 0, 0)), (23, (9, 0, 5)), (28, (-4, 0, -14))), ojos=K(f, (0, (-0.9, 0.9)), (8, (-0.9, 0.9)), (10, (0, 0)), (26, (0, 0)), (29, (-0.8, 0))),
                    cejas=K(f, (0, (2, 0.10)), (11, (0, 0.13)), (30, (0, 0.13))), abre=(1, 0.1) if f in (23, 24, 25) else 0.1 if f in (9, 31) else 1, lentes='ojos' if pon else 'frente',
                    sombrero='cabeza' if pon else None if f < 10 else None, _somb=None if pon or f < 11 else 1, manos=(K(f, (17, IZQ), (21, (-1.50, -1.15, 2.60), pasa)), sube), gestos=('puno', 'puno'),
                    llaves=0 if f >= 18 else None, swing=26 * math.sin(f * 2.1) if f < 28 else 20 * math.sin(f * 1.57), bigote=3 * math.sin(f * 1.3) if 20 < f < 27 else 0)
    if f < C0:  # pero te escribieron
        g = f - B0
        if g < 6:
            return None
        if g < 14:
            return dict(x=K(g, (6, -5.2), (9, -3.0, pasa)), lean=K(g, (6, 0), (9, 12, pasa)), cab=(14, 0, 22), ojos=(1, 0.1), cejas=(10, 0.14), boca='nada', lentes='ojos', sombrero='cabeza', llaves=0, abre=0.1 if g == 12 else 1.12)
        x, b, l, sq = brincos(g, 14, 3, 4, -3.0, 0.3)
        pegado = g >= 40
        sus = sum(math.exp(-(g - t) / 1.6) for t in (27, 31, 35) if g >= t)  # cada globo lo asusta
        t = g - 40
        gol = math.exp(-t / 3.2) * math.cos(t * 1.15) if pegado else 0
        dedo = K(g, (45, 0), (48, 1, pasa))
        so = 'cabeza'
        sg = (0, 0, 0)
        if 40 <= g < 47:
            w = (g - 40) / 7
            so, sg = (0.45 - 0.9 * w * (1 - w) * 2, 0.9, 3.55 + 1.1 + 2.1 * 4 * w * (1 - w) * 0.9), (-360 * w, -30 * w, 0)
        return dict(x=x - 0.5 * gol, bob=b, lean=l - 9 * gol - 4 * sus, sq=sq * (1 - 0.05 * sus) * (1 - 0.10 * (t == 0)), cab=(-6 * sus - 26 * gol + 7 * dedo, -4 * sus + 6 * dedo, K(g, (14, 20), (26, 24), (39, 22), (46, 0))), cdz=-0.10 * sus,
                    ojos=K(g, (14, (1, 0)), (26, (1, 0.7)), (39, (1, 0.9)), (45, (0.9, 0.2))), abre=0.1 if 40 <= g <= 42 or g == 50 else 1 + 0.25 * min(1, sus), cejas=(10 + 6 * dedo, 0.12 + 0.05 * sus), boca='o' if sus > 0.4 or 40 <= g < 44 else 'nada',
                    lentes='ojos', sombrero=so, sgiro=sg if so != 'cabeza' else (0, 9 if g >= 47 else 0, 0), nivel=1 if pegado else 0, llaves=0, swing=18 * math.sin(g * 1.9) * (1 if g < 27 or 40 <= g < 46 else 0.2),
                    manos=((-1.02, -1.32, 0.95), (1.02 + 0.45 * dedo, -1.32 + 0.1 * dedo, 0.95 + 1.9 * dedo)), gestos=('puno', 'dedo' if g >= 46 else 'puno'))
    if f < D0:  # pero no cuadró la caja
        g = f - C0
        x, b, l, sq = brincos(g, 1, 2, 4, 0.3, -1.4)
        t = g - 30
        gol = math.exp(-t / 3.2) * math.cos(t * 1.15) if t >= 0 else 0
        rasca = K(g, (35, 0), (38, 1, pasa))
        x = K(g, (9, x), (13, 0.3, pasa))
        so, sg = 'cabeza', (0, 9, 0)
        if 30 <= g < 36:
            w = (g - 30) / 6
            so, sg = (0.45 + 0.5 * w * (1 - w) * 4, 0.9, 4.60 + 1.5 * 4 * w * (1 - w)), (0, 40 * math.sin(w * 3.14), 0)
        return dict(x=x + 0.5 * gol, bob=b if g < 9 else 0, lean=(l if g < 9 else 0) + K(g, (9, 0), (11, 11, pasa), (16, 11), (20, -8), (29, -8), (30, 0)) + 9 * gol, sq=(sq if g < 9 else 1) * K(g, (9, 1), (11, 1.09), (14, 1)) * (1 - 0.10 * (t == 0)),
                    cab=(K(g, (8, -4), (11, 8), (16, 8), (20, -13), (29, -13), (30, 0)) + 26 * gol, K(g, (8, 0), (16, 0), (20, 13), (29, 13), (32, 4)), K(g, (0, 0), (3, -22), (16, -20), (29, -24), (36, 0))), ojos=K(g, (0, (-0.9, 0)), (11, (-0.9, -0.5)), (29, (-0.9, -0.8)), (36, (0, 0))),
                    abre=0.1 if 30 <= g <= 32 or g == 42 else K(g, (9, 1), (11, 1.3), (24, 1.3), (28, 1.05)), cejas=K(g, (0, (8, 0.10)), (9, (8, 0.10)), (11, (14, 0.24)), (26, (18, 0.16)), (47, (22, 0.10))), boca='o' if 10 <= g < 18 or 30 <= g < 34 else 'nada',
                    lentes='chuecos' if t >= 0 else 'ojos', sombrero=so, sgiro=sg if so != 'cabeza' else (0, 9 if t < 0 else -13, 0), nivel=2 if t >= 0 else 1, llaves=0, swing=18 * math.sin(g * 1.9) * (1 if g < 14 else 0.25),
                    manos=(IZQ, (1.02 + 0.10 * rasca, -1.32 + 0.66 * rasca, 0.95 + (2.75 + 0.16 * math.sin(g * 2.4)) * rasca)), bigote=4 * math.sin(g * 2.0) * (20 < g < 29))
    if f < E0:  # pero llegó alguien
        g = f - D0
        x, b, l, sq = brincos(g, 0, 1, 5, 0.3, 0.72)
        t = g - 29
        gol = math.exp(-t / 3.2) * math.cos(t * 1.15) if t >= 0 else 0
        so, sg = 'cabeza', (0, -13, 0)
        return dict(x=x - 0.4 * gol, bob=b, lean=l + K(g, (6, 0), (9, 9, pasa), (26, 5)) - 8 * gol, sq=sq * K(g, (6, 1), (9, 0.86, pasa), (28, 0.90)) * (1 - 0.12 * (t == 0)),
                    cab=(K(g, (5, -4), (9, 6), (16, 6), (19, 0)) - 24 * gol, K(g, (6, 0), (9, 10), (16, 10), (19, 0)), K(g, (0, -18), (16, -16), (19, 0))), ojos=K(g, (0, (-0.8, 0)), (8, (-0.7, -0.9)), (15, (-0.7, -0.9)), (18, (0, 0))),
                    abre=0.1 if g in (17, 24) or 29 <= g <= 31 else K(g, (6, 1), (9, 1.2), (20, 0.95)), cejas=K(g, (0, (20, 0.10)), (9, (22, 0.22)), (19, (24, 0.12))), boca='nada' if t < 0 or t > 4 else 'o', lentes='chuecos', sombrero=so, sgiro=sg, nivel=3 if t >= 0 else 2,
                    llaves=0, swing=8 * math.sin(g * 1.9) * math.exp(-g / 10), manos=(IZQ, DER))
    g = f - E0  # y te hiciste bolas
    hz = K(g, (5, 0), (22, -0.62))
    return dict(x=0.25, z=-0.55 + hz, sq=K(g, (3, 0.92), (6, 0.84), (24, 0.92)), cab=K(g, (0, (0, 0, 0)), (3, (0, -15, 0)), (8, (0, -12, 0)), (20, (5, 2, 0)), (47, (5, 2, 0))), ojos=K(g, (0, (0, 0)), (3, (0.1, 1)), (10, (0, 1)), (20, (0, 0)), (33, (0, 0)), (36, (1.0, -0.1))),
                abre=0.1 if g in (26, 27, 42) else 1.1 if g < 20 else 0.95, cejas=K(g, (0, (24, 0.12)), (3, (16, 0.24)), (22, (26, 0.10))), boca='nada', lentes='chuecos', sombrero='cabeza', sgiro=(0, K(g, (4, -13), (6, -22), (22, 14)), 0), nivel=3, llaves=0, swing=9 * math.sin(g * 0.9) * (0.35 if g > 30 else 1),
                manos=(K(g, (6, IZQ), (14, (-1.50, -1.3, 3.9)), (22, (-1.60, -1.45, 4.55))), DER))


def escena(f):
    """Acomoda todo como va en el cuadro f y dice qué pedazo cambió: (fondo, [x0, x1, z0, z1]) en medidas del cuarto."""
    global LLUVIA
    est = 0 if f < B1 else 1 if f < C1 else 2 if f < D1 else 3
    for i, m in enumerate(MUROS):
        for o in m:
            o.hide_render = i != est
    FOCO.data.color = lineal(255, (206, 192, 172, 150)[est], (140, 120, 96, 78)[est])
    PAS.data.color = lineal(255, (206, 186, 164, 140)[est], (166, 146, 130, 120)[est])
    h = K(f, (0, 20.08), (B0 + 6, 20.12), (B0 + 26, 21.35), (C0 + 2, 21.5), (C0 + 12, 22.7), (D0 + 2, 22.8), (D0 + 10, 23.5), (E0 + 8, 23.8))
    MAN[0].rotation_euler, MAN[1].rotation_euler = (0, rad(h % 12 * 30), 0), (0, rad(h % 1 * 360), 0)
    cajas = []
    p = pose(f)
    if p is None:
        Z.ve(False)
    else:
        so = p.pop('_somb', None)
        if so:  # el sombrero viene en la mano
            p['sombrero'] = tuple(Vector(p['manos'][1]) + Vector((p['x'] - 0.75, 1.05, -0.62 + 0.0)))
            p['sgiro'] = (0, 14, 0)
        Z.pon(**p)
        h0 = Z.cabeza
        cajas.append((h0.x - 2.75, h0.x + 2.85, -0.45, h0.z + (3.3 if isinstance(p['sombrero'], tuple) and f >= B0 else 1.75)))
    # el teléfono y los globos
    g = f - B0
    for o in TEL.son:
        o.hide_render = f >= B0 + 26
    for o in TEL2.son:
        o.hide_render = f < B0 + 26
    for o in TEL3.son:
        o.hide_render = False
    zum = 4.5 * math.sin(f * 2.9) if 0 <= g < 6 or 26 <= g < 38 else 0
    TEL.v.rotation_euler = TEL2.v.rotation_euler = (0, rad(zum), 0)
    TEL3.v.rotation_euler = (0, rad(zum * 0.5), 0)
    TEL.v.location.z = TEL2.v.location.z = TEL3.v.location.z = 0.16 * abs(math.sin(f * 1.57)) if zum else 0
    for (q, fin, gr), t in zip(GLO, (2, 27, 31, 35)):  # salen del teléfono, dan la vuelta y se pegan
        w = min(1, max(0, (g - t + 1) / 5))
        de = Vector((2.66, -1.60, 3.5))
        q.location = de.lerp(fin, frena(w)) + Vector((0.5 * math.sin(math.pi * w), 0, 0.7 * math.sin(math.pi * w)))
        q.rotation_euler = (0, rad(gr + (1 - w) * (150 if gr > 0 else -150)), 0)
        q.scale = (max(0.001, K(g, (t - 1, 0.15), (t + 3, 1.10, frena), (t + 5, 1)) if g >= t else 0.001),) * 3
        for o in q.children:
            o.hide_render = g < t
    if 0 <= g < 54:
        cajas.append((0.3, 4.6, -0.3, 8.6 if g >= 27 else 5.4))
    # la caja brinca del mostrador, saca el cajón y avisa
    g = f - C0
    CAJA.location.z = K(g, (8, -3.2), (11, 0.9, frena), (14, 0, acel))
    CAJA.scale = (1, 1, K(g, (8, 1.15), (14, 1), (15, 0.84), (17, 1.05), (19, 1)))
    CAJA.rotation_euler = (0, rad(K(g, (11, -7), (14, 0), (16, 3), (18, 0)) + (2.2 * math.sin(f * 1.3) if 20 <= g < 30 else 0)), 0)
    BAND.location.z = K(g, (15, -0.62), (17, 0.10, frena), (19, 0))
    CAJON.location.y = K(g, (15, 0), (17, -0.56, pasa))
    for o in CAJA_O:
        o.hide_render = g < 8
    if 8 <= g < 48:
        cajas.append((-2.9, -0.2, -0.3, 3.6))
    # ella sale como títere
    g = f - D0
    z = K(g, (4, -13), (10, -3.45, pasa), (42, -3.45), (47, -13, acel)) + (0.07 * abs(math.sin(g * 0.8)) if 12 < g < 42 else 0)
    ELLA.v.location.z = z
    for o in ELLA.son:
        o.hide_render = not 4 <= g < 48
    w = K(g, (13, 0.001), (16, 1.12, frena), (18, 1), (41, 1), (44, 0.001))
    CARTU.scale, CARTU.rotation_euler, CARTU.location.z = (w, w, w), (0, rad(-5 + (1 - min(1, w)) * 60), 0), 5.05 + ELLA.v.location.z + 3.45
    for o in CARTU_O.son:
        o.hide_render = not 13 <= g < 44
    GATO2.hide_render = f < E0 + 7
    for o in GATO.E.children_recursive:
        o.hide_render = f >= E0 + 7
    if f < E0 + 7:
        GATO.pon()
    if 4 <= g < 48:
        cajas.append((-3.4, 1.9, -7, 6.6 if g >= 13 else 4.8))
    # las tres que le pegan
    for o in BOL:
        o.location = NADA
        o.hide_render = True
    cz = 3.55
    for i, (t, pg, de, a, cae) in enumerate(((B1 - 4, B1, (5.4, -0.9, 9.6), (1.25, 0.2, cz + 0.35), REP1), (C1 - 4, C1, (-4.6, -0.9, 9.4), (-0.35, 0.2, cz + 0.35), REP2), (D1 - 4, D1, (3.4, -1.2, 11.5), (0.45, 0.0, cz + 1.0), REP3))):
        q = tiro(f, t, pg, de, a, cae, cae[2])
        if q:
            BOL[i].location, BOL[i].hide_render = q, False
            BOL[i].rotation_euler = (f * 0.7 if f < pg + 8 else pg * 0.7, 0.4 * i, 0.2)
            if f < pg + 9:
                cajas.append((min(q[0], cae[0]) - 0.9, max(q[0], cae[0]) + 0.9, -0.3, max(q[2] + 0.9, 1.5)))
    if f >= E0 + 3:
        if LLUVIA is None:
            LLUVIA = avalancha()
        i = min(f - E0 - 3, len(LLUVIA) - 1)
        for j, (o, q) in enumerate(zip(BOL[3:], LLUVIA[i])):
            o.location, o.hide_render = q, bool(q[2] > 11.5 or q[2] < -8)
            w = min(i, 20)
            o.rotation_euler = GIRO[j] * (1 + 0.16 * w * (1 if w < 20 else 1))
        cajas = [(-9, 9, -9, 20)] if f < E0 + 30 else [(-3.2, 3.6, 0.2, 5.2)]
    fondo = 'a' if f < B1 else 'b' if f < C1 else 'c' if f < D1 else 'd' if f < E0 + 3 else 'e'
    return fondo, cajas


def cuadro(f):
    """Donde nadie se mueve, el dibujo se sostiene: de a dos o de a tres, como en stop motion."""
    for a, b, p in ((0, 10, 10), (20, 28, 2), (B0 + 10, B0 + 14, 4), (B0 + 47, C0, 2), (C0 + 17, C0 + 29, 3), (C0 + 37, D0, 2), (D0 + 12, D0 + 28, 3), (D0 + 34, E0, 3), (E0 + 24, FIN, 3)):
        if a <= f < b:
            return a + (f - a) // p * p
    return f


GRUPOS = [('senor', None), ('ella', None), ('calc', None), ('tel', None), ('globos', None)]


def capas():
    """Cada cosa por su lado: color, luz, hacia dónde mira, qué tan lejos está y de quién es."""
    vl = S.s.view_layers[0]
    vl.use_pass_diffuse_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_emit = vl.use_pass_diffuse_direct = vl.use_pass_diffuse_indirect = True
    S.s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'
    S.s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
    S.s.render.image_settings.color_depth = '16'
    S.s.render.image_settings.exr_codec = 'DWAB'
    Z.pon()
    for k, l in ((1, Z.todo), (2, ELLA.son), (3, CAJA_O), (4, TEL.son + TEL2.son + TEL3.son), (5, [o for q, *_ in GLO for o in q.children] + CARTU_O.son)):
        for o in l:
            for n in [o, *o.children_recursive]:
                n.pass_index = k
    for i, o in enumerate(BOL):
        o.pass_index = 10 + i
    for k, o in ((6, COBIJA.piso), (6, COBIJA.pelo), (7, VEL_), (7, GAL_), *((7, q) for q in CUAD_T)):
        o.pass_index = k
    for o in GATO.E.children_recursive:
        o.pass_index = 9 if o.name.startswith('billete') else 8


if CERCA:
    S.camara((-1.35, -22, 5.5), (-1.86, 3, 4.78), 225)
else:
    S.camara((0.6, -22, 4.7), (0.6, 0, 2.34), 55)


def corto(f, N=116):
    """«Ya, ya»: él anda buscando sus 300 y el gato los trae abajo de la panza. 12 por segundo; el último cuadro empata con el primero."""
    escena(47)
    w, B, g = 2 * math.pi * f / N, BRAZO, f - 12
    # él pasa agachado, busca, se endereza, se le queda viendo, y se va
    camina = 13 < g < 31 or 72 < g < 90
    x = K(g, (13, 2.9), (31, -1.74, frena), (72, -1.74), (90, -6.8, acel))
    bob = K(g, (45, -0.86), (51, -0.10, frena), (70, -0.10), (75, -0.86)) + (0.10 * abs(math.sin(g * 1.05)) if camina else 0) - sum(0.10 * math.exp(-((g - c) / 0.9) ** 2) for c in (59, 63, 67))
    Z.pon(x=x, bob=bob, lean=K(g, (14, -4), (29, -5), (32, 2), (34, 0), (70, 0), (74, -5), (90, -7)), sombrero='cabeza', lentes='ojos', boca='sonrisa',
          cab=(K(g, (31, 0), (33, -5), (37, 5), (41, -5), (45, 0)), K(g, (45, 10), (50, -13, frena), (57, -13), (59, 3), (70, 4), (74, 10)), K(g, (31, -12), (33, -30), (36, -30), (39, 28), (42, 28), (45, 0), (72, 0), (75, -14))),
          ojos=K(g, (45, (0, -0.6)), (49, (0, 1)), (57, (0, 1)), (60, (0, -0.7))), abre=0.12 if g in (47, 54, 61, 62) else 1, cejas=K(g, (54, (2, 0.12)), (59, (-14, 0.04))))
    # el gato
    d = lambda a, b, c: B['cuelga'] + np.array([(0, 0), (0, 0), (0, 0), a, b, c], float)
    brazo = np.array(K(g, (30, B['cuelga']), (33, B['toca']), (34, B['toca']), (37, B['empuja'], acel), (38, B['empuja']), (40, B['alcanza']), (41, B['alcanza']), (44, B['remata'], acel), (47, B['arriba']), (57, B['arriba']), (59, B['sombrero'], acel),
                       (61, B['arriba']), (63, B['sombrero'], acel), (65, B['arriba']), (67, B['sombrero'], acel), (71, B['sombrero']), (74, d((-0.1, 0), (-0.3, 0), (-0.5, 0.1))), (77, d((0.1, 0), (0.2, 0), (0.3, 0))), (80, B['cuelga'])))
    sale = lambda a, b, c: K(g, (a, 0), (a + 3, b, acel), *(((41, b), (44, 1, acel)) if b < 1 else ()), (c, 1), (c + 2, -0.10, frena), (c + 4, 0))
    GATO.pon(aire=math.sin(3 * w), mece=0.34 * math.sin(2 * w) + K(g, (26, 0), (30, 0.5), (34, -0.5), (38, 0.5), (42, -0.5), (46, 0.4), (50, 0)), ojo=27 <= g < 57, brazo=brazo, lejos=K(g, (44, 0), (50, 11.5), (70, 11.5), (74, 0)),
             orejas=(K(g, (24, 0), (26, -9), (52, -9), (56, 0)), K(g, (1, 0), (2, 13), (4, 0), (5, 9), (7, 0), (23, 0), (25, 15), (52, 15), (56, 0))), mete=(sale(34, 1, 88), sale(34, 0.5, 92), sale(41, 1, 96)), hierve=f // 3, cab=K(g, (26, 0), (29, -2.5), (54, -2.5), (59, 0)))


def region(cajas, m=10):
    q = [S.px((x, 1.0, z)) for x0, x1, z0, z1 in cajas for x in (x0, x1) for z in (z0, z1)]
    x0, y0 = max(0, int(min(a for a, _ in q)) - m), max(0, int(min(b for _, b in q)) - m)
    x1, y1 = min(S.W, int(max(a for a, _ in q)) + m), min(S.H, int(max(b for _, b in q)) + m)
    return [x0, y0, x1, y1]


if os.environ.get('PEDAZO'):  # en movimiento: menos rebotes y una limpiada rápida
    S.s.cycles.max_bounces, S.s.cycles.diffuse_bounces = 3, 2
    S.s.cycles.denoising_prefilter, S.s.cycles.denoising_quality = 'FAST', 'FAST'
if MODO in ('capas', 'gato'):  # gag.py capas <escala> <muestras> <salida> f1,f2,…
    capas()
    for f in map(int, sys.argv[5].split(',')):
        if os.path.exists(os.path.join(S.dir, f'{sys.argv[4]}-{f:03d}.exr')) and os.environ.get('SIGUE'):
            continue
        (corto if CERCA else escena)(f)
        S._render(os.path.join(S.dir, f'{sys.argv[4]}-{f:03d}.exr'), MU, [0, round(S.H * 0.285), S.W, S.H] if CERCA and os.environ.get('PEDAZO') == '1' else None)
    print('capas listas', flush=True)
elif MODO == 'fotos':
    for f in map(int, sys.argv[5].split(',')):
        escena(f)
        S._render(os.path.join(S.dir, f'{sys.argv[4]}-{f:03d}.png'), MU)
    print('fotos listas', flush=True)
elif MODO == 'fondos':  # el cuarto de cada momento, sin nadie
    for n, f in (('a', 47), ('b', C0 + 7), ('c', D0 + 3), ('d', E0 + 2), ('e', FIN - 1)):
        if not os.path.exists(os.path.join(S.dir, f'gf-{n}.png')):
            escena(f)
            if n != 'e':
                Z.ve(False)
                for o in ELLA.son:
                    o.hide_render = True
            S._render(os.path.join(S.dir, f'gf-{n}.png'), MU + 8)
    print('fondos listos', flush=True)
else:
    reloj = None
    for f in range(int(sys.argv[4]), int(sys.argv[5])):
        ruta = os.path.join(S.dir, f'g-{f:03d}')
        q = os.path.join(S.dir, f'g-{cuadro(f):03d}.json')
        if os.path.exists(ruta + '.json'):
            continue
        if cuadro(f) != f and os.path.exists(q):
            open(ruta + '.json', 'w').write(open(q).read())
            continue
        fondo, cajas = escena(cuadro(f))
        k = (round(MAN[1].rotation_euler.y, 2), fondo)
        if reloj is None or reloj[0] != k:  # las manecillas van en su propio pedacito
            q = region([(RX - 1.5, RX + 1.5, RZ - 1.55, RZ + 1.5)], 2)
            if not os.path.exists(ruta + '-r.png'):
                S._render(ruta + '-r.png', MU, q)
            reloj = (k, [f'g-{f:03d}-r', *q])
        partes = [reloj[1]]
        if cajas:
            q = region(cajas)
            if not os.path.exists(ruta + '.png'):
                S._render(ruta + '.png', MU, q)
            partes.append([f'g-{f:03d}', *q])
        json.dump([fondo, partes], open(ruta + '.json', 'w'))
    print('tramo listo', sys.argv[4], sys.argv[5], flush=True)
