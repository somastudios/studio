"""«Tiempo»: la tarjeta de tiempo aire que se raspa. La moneda se siguió de largo y raspó también el mostrador. tarjeta3d.py <fotos|capas> <escala> <muestras> <salida> f1,f2,…"""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), '..', '3d'))
sys.path.insert(0, AQUI)
sys.path.insert(0, os.path.join(AQUI, '..'))
import bpy
import numpy as np
from mathutils import Vector

import cursiva
from mostrador import BORDE, FRENTE, Mostrador, rad
from muneco import en, revol, vacio
from papel import campo, lineal, malla

M = Mostrador('tarjeta', sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4], mira=1.25)
S, G, r, col = M.S, M.G, M.r, M.col
DECO = os.path.join(AQUI, 'deco')
# ── la tarjeta ──
W_, H_ = 4.05, 4.05 * 1960 / 1400
im = S.textura(S.mat('tarjeta', (1, 1, 1), rug=0.72), os.path.join(DECO, 'aire-1.png'))
im.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.25
TA = vacio('tarjeta-e', None, (-0.55, -0.72, 0.03))
R = 0.22


def redondo(w, h, R, n=10):
    p = []
    for cx, cz, g in ((w / 2 - R, h - R, 0), (-w / 2 + R, h - R, 90), (-w / 2 + R, R, 180), (w / 2 - R, R, 270)):
        p += [(cx + R * math.cos(rad(g + t)), cz + R * math.sin(rad(g + t))) for t in np.linspace(0, 90, n)]
    return p


with en(TA):
    o = G.hoja(redondo(W_, H_, R), 'tarjeta', im, 0.045, (0, 0, 0))
    for l in o.data.loops:
        v = o.data.vertices[l.vertex_index].co
        o.data.uv_layers[0].data[l.index].uv = (v.x / W_ + 0.5, v.z / H_)
TA.rotation_euler = (rad(-13), 0, rad(-5))
# la taza donde se recarga
pel = S.textura(S.mat('peltre', (1, 1, 1), rug=0.25), os.path.join(DECO, 'peltre.png'))
T = vacio('taza', None, (1.15, 1.05, 0))
with en(T):
    revol('taza', [(0.02, 0.0), (0.84, 0.0), (0.94, 0.08), (1.0, 1.75), (1.07, 1.84), (0.99, 1.87), (0.91, 1.76), (0.88, 1.45), (0.001, 1.45)], pel, col)
    revol('cafe', [(0.001, 1.5), (0.90, 1.5)], S.mat('cafe', lineal(58, 22, 18), rug=0.15), col)
    G.tubo([(0.92, 0.05, 1.55), (1.55, 0.0, 1.45), (1.60, 0.0, 0.78), (0.94, 0.05, 0.48)], 0.14, pel, 14)
T.rotation_euler = (0, 0, rad(-14))

# ── la raspada: se sale de la tarjeta y se sigue ──
mad = S.mat('madera-viva', lineal(244, 206, 150), rug=0.85, relieve=(9, 0.35, (1, 1, 8)))
orilla = S.mat('pintura-levantada', lineal(16, 58, 48), rug=0.7)
YF = BORDE + 0.27


def raspa(P, arriba, ancho, mat, nombre, chueco=0.16, semilla=1):
    """Una raspada sobre una superficie: un listón pegado, con la orilla mordida."""
    q = np.random.default_rng(semilla)
    P = np.array(P, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    t = np.linspace(0, d[-1], int(d[-1] / 0.028))
    P = np.c_[[np.interp(t, d, P[:, k]) for k in range(3)]].T
    T_ = np.gradient(P, axis=0)
    T_ /= np.linalg.norm(T_, axis=1)[:, None] + 1e-9
    n = np.cross(T_, np.array(arriba, float))
    n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
    j = lambda: np.convolve(q.normal(size=len(t) + 4), np.ones(5) / 5, 'valid') * 1.6
    a, b = ancho / 2 * (1 + chueco * j()), ancho / 2 * (1 + chueco * j())
    return malla(nombre, np.array([P + n * a[:, None], P - n * b[:, None]]), mat, col)


p, suelto, w = cursiva.palabra('Tiempo')
AX, AZ, Z0 = 1.20, 1.10, -3.0
x0 = -w * AX / 2 - 0.05
fin = [(x0 + a * AX, YF - 0.012, Z0 + b * AZ) for a, b in p[::-1]]
baja = [(fin[0][0] + 0.9, YF - 0.012, -0.44), (fin[0][0] + 0.86, YF - 0.012, -0.9), (fin[0][0] + 0.60, YF - 0.012, fin[0][2] + 0.2)]
s_ = cursiva.suave(np.array([(q[0], q[2]) for q in baja] + [(fin[0][0], fin[0][2])]), 14)
frente = [(a, YF - 0.012, b) for a, b in s_] + fin
xs = fin[0][0] + 0.9
arr = cursiva.suave(np.array([(0.95, -0.70), (1.7, -0.92), (2.5, -0.66), (3.3, -0.95), (xs, -1.20), (xs, BORDE - 0.03)]), 14)
for mat, g, dy, sm in ((orilla, 0.30, 0.0, 3), (mad, 0.215, 0.006, 5)):
    raspa([(a, y - dy - 0.07 * i / len(frente), z) for i, (a, y, z) in enumerate(frente)], (0, -1, 0), g, mat, 'raspada', semilla=sm)  # cada pasada, un pelito más afuera
    raspa([(a, b, 0.006 + dy) for a, b in arr], (0, 0, 1), g, mat, 'raspada', semilla=sm + 1)
    raspa([(xs, BORDE - 0.065 - dy, z) for z in np.linspace(0.0, -0.42, 8)], (0, -1, 0), g, mat, 'raspada', semilla=sm + 2)
RASP = [o for o in bpy.data.objects if o.name.startswith('raspada')]
# las virutas que fue dejando
vi = S.mat('viruta', lineal(206, 196, 190), metal=0.35, rug=0.5)
vv = S.mat('viruta-v', lineal(40, 116, 96), rug=0.6)
for k in range(54):
    e = k % 3
    if e < 2:
        i = r.integers(0, len(arr) - 12)
        c = np.array((arr[i][0] + r.normal() * 0.34, arr[i][1] + r.normal() * 0.26 - 0.06, 0.03))
        if c[1] < BORDE + 0.05:
            continue
    else:
        c = np.array((r.uniform(-2.2, 1.2), r.uniform(-1.42, -1.0), 0.03))
    L, g, h = r.uniform(0.10, 0.30), r.uniform(0, 6.28), r.uniform(0.03, 0.08)
    t = np.linspace(0, 1, 12)
    eje = np.c_[c[0] + (t - 0.5) * L * math.cos(g), c[1] + (t - 0.5) * L * math.sin(g), c[2] + h * np.abs(np.sin(t * r.uniform(5, 11)))]
    n = np.array((-math.sin(g), math.cos(g), 0)) * 0.028
    malla('viruta', np.array([eje + n, eje - n]), vi if k % 4 else vv, col)
# la moneda, al final de la raya: trae su sombrero
oro, pla = S.mat('oro', lineal(240, 176, 62), metal=0.62, rug=0.32, relieve=(20, 0.06)), S.mat('plata', lineal(226, 220, 214), metal=0.55, rug=0.32, relieve=(20, 0.06))
MO = vacio('moneda', None, (fin[-1][0] - 0.44, YF - 0.30, fin[-1][2] + 0.10))
with en(MO):
    a = np.linspace(0, 2 * np.pi, 81)[None]
    for pf, m in (([(0.001, -0.05), (0.40, -0.05), (0.42, -0.035)], pla), ([(0.42, -0.035), (0.44, -0.06), (0.60, -0.06), (0.63, -0.08), (0.68, -0.08), (0.70, -0.05), (0.70, 0.05), (0.001, 0.05)], oro)):
        pf = np.array(pf)
        malla('moneda', np.dstack([pf[:, :1] * np.cos(a), pf[:, 1:] * np.ones_like(a), pf[:, :1] * np.sin(a)]), m, col)
    G.hoja([(-0.30, -0.10), (-0.26, -0.15), (0.26, -0.15), (0.30, -0.10), (0.17, -0.08), (0.14, 0.15), (0.06, 0.19), (0, 0.14), (-0.06, 0.19), (-0.14, 0.15), (-0.17, -0.08)], 'sombrerito', oro, 0.05, (0, -0.06, 0))
MO.rotation_euler = (0, rad(-18), rad(-24))
for _, x, z in suelto:  # el punto de la i, otro raspón
    for mat, g, dy in ((orilla, 0.34, 0), (mad, 0.25, 0.006)):
        t = np.linspace(0, 2 * np.pi, 22, endpoint=False)
        k = 1 + 0.14 * np.sin(t * 5 + 1) + 0.08 * np.sin(t * 9)
        o = G.hoja([(x0 + x * AX / AX * 1.0 - 0 + g * 0.55 * q * math.cos(v), Z0 + z * AZ / AZ * 1.0 + g * 0.55 * q * math.sin(v)) for v, q in zip(t, k)], 'raspada-p', mat, 0.004, (0, YF - 0.05 - dy, 0))


def escena(f):
    w = 2 * math.pi * f / 48
    MO.rotation_euler[1] = rad(-18 + 2.5 * math.sin(w))


for o in bpy.data.objects:  # la raspada es del mostrador: no lleva orilla de papel
    if o.name.startswith(('raspada', 'viruta')):
        M.lugar.add(o)
M.corre(escena, map(int, sys.argv[5].split(',')))
