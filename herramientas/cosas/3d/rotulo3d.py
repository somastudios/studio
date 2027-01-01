"""«Hoy no se fía. Mañana sí.» El letrero completo, en capas de papel. rotulo3d.py <capas|fotos> <escala> <muestras> <salida> f1,f2,…
24 cuadros dormido (0-23), 10 para voltearse (24-33) y 24 del otro lado (34-57)."""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), '..', '3d'))
sys.path.insert(0, AQUI)
import bpy
import numpy as np
from mathutils import Matrix, Vector

import base
import capas as capas_
from muneco import TINTAS, en, revol, vacio
from npc import Gente, H
from papel import campo, lineal, malla, papel

MODO = sys.argv[1]
base.ESCALA = float(sys.argv[2])
MU = int(sys.argv[3])
S = base.Set('rotulo', 1080, 1920, MU, fondo=(0.30, 0.10, 0.22), luz_fondo=0.30, look='AgX - Medium High Contrast')
S.s.cycles.seed = 3
S.dir = os.environ['SOMA_3D']
G = Gente(S, 6)
r = np.random.default_rng(2)
col = S.s.collection
rad = math.radians
T_ = {k: lineal(*q) for k, q in TINTAS.items()}
T_['AZUL'] = lineal(28, 104, 255)
T_['NOCHE'] = lineal(64, 24, 62)
globals().update(capas_.arma(S, G, r, T_, AQUI))


# ── la tabla: recta abajo y de arco arriba, como retablo ──
HT, RA = 12.0, 3.55


def recta(m=0.0, z0=0.0, z1=None):
    w, h, e = 5.0 - m, (HT - m if z1 is None else z1), 0.42
    return [(-w, z0 + m), (w, z0 + m), (w, h - e), (w - e, h), (-w + e, h), (-w, h - e)]


arco = lambda m=0.0: [((RA - m) * math.cos(a), HT - 0.3 + (RA - m) * math.sin(a)) for a in np.linspace(-0.12, math.pi + 0.12, 36)]


def contorno(m=0.0):
    a0 = math.acos((RA - m) / (RA - m))
    w, h, e = 5.0 - m, HT - m, 0.42
    a0 = math.asin((m + 0.0 - m + 0.3 - m) / (RA - m)) if RA > m else 0
    return [(-w, m), (w, m), (w, h - e), (w - e, h), ((RA - m) * math.cos(a0), h)] + [((RA - m) * math.cos(a), HT - 0.3 + (RA - m) * math.sin(a)) for a in np.linspace(a0, math.pi - a0, 30)] + [(-(RA - m) * math.cos(a0), h), (-w + e, h), (-w, h - e)]


def tabla(marco, campo_, noche):
    pieza(arco(0), marco, 0.06, 0.10, 0.34, 0.25, 'i4', 'tabla')
    pieza(recta(0), marco, 0.0, 0.10, 0.34, 0.25, 'i4', 'tabla')
    pieza(arco(0.52), noche, -0.24, 0.05, 0.08, 0.2, 'i3', 'cielo')
    pieza(recta(0.52), noche, -0.27, 0.05, 0.08, 0.2, 'i3', 'cielo')
    w = 4.46
    pieza([(-w, 0.54), (w, 0.54), (w, 8.25), (2.9, 7.98), (1.0, 8.36), (-0.9, 7.96), (-2.8, 8.32), (-w, 8.02)], campo_, -0.33, 0.07, 0.06, 0.86, 'c1', 'campo')
    for p in ([(-4.18, 0.80), (4.18, 0.80)], [(-4.18, 0.80), (-4.18, 7.6)], [(4.18, 0.80), (4.18, 7.6)]):  # el filete
        p = np.linspace(p[0], p[1], 12)
        d = np.array([(p[-1] - p[0])[1], -(p[-1] - p[0])[0]]) / np.linalg.norm(p[-1] - p[0]) * 0.035
        G.hoja([tuple(v) for v in np.r_[p + d, p[::-1] - d]], 'filete', tinta('BERM', 0.3), 0.02, (0, -0.38, 0))


def foquitos(n=62):
    p = np.array(contorno(0.26) + [contorno(0.26)[0]])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    L = []
    for i in range(n):
        s = d[-1] * i / n
        x, z = np.interp(s, d, p[:, 0]), np.interp(s, d, p[:, 1])
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.125, location=(x, -0.24, z), segments=14, ring_count=8)
        o = bpy.context.object
        o.data.materials.append(None)
        L.append(o)
    return L


PRE = S.brilla('foquito-si', lineal(255, 226, 160), 16)
APA = S.mat('foquito-no', lineal(214, 176, 110), rug=0.3)


def estrella(cx, cz, R, t='PAPEL', y=-0.42, g=0.2):
    return pieza([(cx + (R if i % 2 == 0 else R * 0.42) * math.sin(i * math.pi / 5 + g), cz + (R if i % 2 == 0 else R * 0.42) * math.cos(i * math.pi / 5 + g)) for i in range(10)], t, y, 0, 0.05)


def sol(cx, cz, R, despierto=False):
    """El sol. Dormido trae gorro; despierto, los ojos pelones."""
    ra = []
    for k, (n, r0, r1, t, y) in enumerate(((20, R * 0.9, R * 2.5, 'VINO' if not despierto else 'MOSTAZA', -0.38), (20, R * 0.9, R * 1.66, 'BERM', -0.46))):
        v = vacio(f'rayos{k}', None, (cx, 0, cz))
        with en(v):
            for i in range(n):
                a, w = 2 * math.pi * (i + 0.5 * k) / n, math.pi / n * 0.52
                f = lambda g, q: (q * math.sin(g), q * math.cos(g))
                G.hoja([f(a - w * 1.1, r0), f(a + w * 1.1, r0), f(a + w * 0.9, r1 * (0.92 if i % 2 else 1)), f(a, r1 * (1.02 if i % 2 else 1.10)), f(a - w * 0.9, r1 * (0.92 if i % 2 else 1))], 'rayo', tinta(t, 0.3), 0.05, (0, y, 0))
        ra.append(v)
    c = vacio('cara-sol', None, (cx, 0, cz))
    with en(c):
        pieza(ovalo(0, 0, R, R, 40), 'MOSTAZA', -0.60, 0.07, 0.12, 0.45, 'c1', 'sol')
        for s in (-1, 1):
            pieza(ovalo(s * R * 0.56, -R * 0.20, R * 0.17, R * 0.13), 'ROSA', -0.69, 0, 0.04, 0.6)
            if despierto:
                pieza(ovalo(s * R * 0.32, R * 0.14, R * 0.17, R * 0.21), 'PAPEL', -0.70, 0, 0.05, 0.95)
                pieza(ovalo(s * R * 0.30, R * 0.10, R * 0.085, R * 0.12), 'CIRUELA', -0.75, 0, 0.05)
            else:
                t = np.linspace(-1, 1, 11)
                pieza(linea(np.c_[s * R * 0.33 + t * R * 0.20, R * 0.02 - (1 - t * t) * R * 0.13], R * 0.085), 'CIRUELA', -0.70, 0, 0.05)
                for q in (-0.7, 0, 0.7):
                    pieza(linea(np.c_[np.linspace(s * R * 0.33 + q * R * 0.19, s * R * 0.33 + q * R * 0.27, 4), np.linspace(R * 0.02 - (1 - q * q) * R * 0.13, -R * 0.02 - (1 - q * q) * R * 0.13 - R * 0.11, 4)], R * 0.05), 'CIRUELA', -0.70, 0, 0.04)
        t = np.linspace(-1, 1, 13)
        if despierto:
            pieza([(R * 0.36 * v, -R * 0.24) for v in t] + [(R * 0.36 * v, -R * 0.24 - (1 - v * v) * R * 0.34) for v in t[::-1]], 'CIRUELA', -0.70, 0, 0.05)
        else:
            pieza(ovalo(0, -R * 0.36, R * 0.085, R * 0.105), 'CIRUELA', -0.70, 0, 0.05)
            g = suaviza([(-0.98, 0.30), (-0.86, 0.86), (-0.28, 1.26), (0.50, 1.34), (1.22, 1.02), (1.58, 0.42), (1.42, 0.30), (1.16, 0.66), (0.98, 0.44), (0.30, 0.60), (-0.40, 0.52)]) * R
            pieza(g, 'BOTELLA', -0.80, 0.06, 0.09, 0.3, 'i2', 'gorro')
            for a, b in (((-0.62, 0.62), (-0.30, 1.16)), ((0.02, 0.66), (0.24, 1.26)), ((0.66, 0.62), (0.90, 1.14))):
                pieza(linea(np.array([np.array(a) * R + (np.array(b) - a) * R * v for v in np.linspace(0, 1, 6)]), R * 0.13), 'SALVIA', -0.86, 0, 0.03)
            pieza(ovalo(1.52 * R, 0.24 * R, 0.19 * R, 0.19 * R), 'PAPEL', -0.90, 0.02, 0.10, 0.9)
            pieza(linea(np.c_[np.linspace(-0.97, 0.94, 14) * R, (0.36 + 0.20 * np.sin(np.linspace(0, math.pi, 14))) * R], R * 0.24), 'PAPEL', -0.90, 0, 0.09, 0.9)
    return ra, c


def gallo(cx, cz, k, canta=False):
    """El gallo: dormido trae antifaz y la cabeza caída; despierto, canta con el pico abierto."""
    Q = vacio('gallo', None, (cx, 0, cz))
    f = lambda p: np.array(p, float) * k
    with en(Q):
        for i, (t, a, l) in enumerate((('CIRUELA', 12, 2.3), ('BOTELLA', 30, 2.45), ('BERM', 48, 2.4), ('MOSTAZA', 66, 2.15), ('SALVIA', 84, 1.85))):  # la cola
            u = np.linspace(0, 1, 12)
            g = rad(a)
            x = 0.85 + u * l * math.sin(g) * 0.95
            z = 1.55 + (u * 1.75 - u * u * (0.55 + 0.012 * a)) * l * 0.62
            pieza(linea(f(np.c_[x, z]), 0.46 * k), t, -0.50 - i * 0.05, 0.045, 0.05, 0.25, 'i3', 'pluma')
        for s in (-0.18, 0.22):
            pieza(linea(f([(s, 1.0), (s - 0.02, 0.5), (s - 0.05, 0.02)]), 0.13 * k), 'MOSTAZA', -0.66, 0, 0.06)
            pieza(linea(f([(s - 0.42, 0.02), (s - 0.05, 0.07), (s + 0.26, 0.02)]), 0.11 * k), 'MOSTAZA', -0.70, 0, 0.06)
        pieza(suaviza(f([(0.10, 0.82), (-0.66, 1.02), (-1.02, 1.62), (-0.90, 2.20), (-0.30, 2.06), (0.34, 1.72), (1.02, 1.98), (1.24, 1.62), (1.0, 1.08), (0.58, 0.84)])), 'CIRUELA', -0.76, 0.05, 0.09, 0.25, 'i4', 'cuerpo')
        pieza(suaviza(f([(-0.42, 1.80), (0.20, 1.92), (0.84, 1.58), (1.04, 1.16), (0.70, 1.28), (0.60, 1.02), (0.34, 1.20), (0.16, 0.98), (-0.12, 1.22), (-0.40, 1.34)]), 5), 'BOTELLA', -0.86, 0.045, 0.06, 0.3, 'i2', 'ala')
        cab = vacio('cab-gallo', Q, tuple(Vector((-0.62 * k, 0, 2.1 * k))))
        b = Vector((-0.62 * k, 0, 2.1 * k))
        with en(cab, b) as w:
            for x, z, q in ((-1.14, 3.28, 0.20), (-0.88, 3.42, 0.24), (-0.60, 3.30, 0.20)):
                pieza(ovalo(x * k, z * k, q * k, q * 1.25 * k, 16), 'BERM', -0.90, 0.03, 0.06)
            pieza(f([(-1.20, 2.55), (-0.52, 2.62), (-0.22, 2.1), (-0.30, 1.50), (-0.48, 1.78), (-0.62, 1.34), (-0.80, 1.72), (-0.98, 1.38), (-1.08, 1.84), (-1.24, 2.2)]), 'MOSTAZA', -0.96, 0.05, 0.07, 0.35, 'c1', 'golilla')
            pieza(ovalo(-0.88 * k, 2.86 * k, 0.43 * k, 0.45 * k), 'MOSTAZA', -1.00, 0.04, 0.08, 0.5, 'c1')
            pieza(ovalo(-1.20 * k, 2.44 * k, 0.13 * k, 0.24 * k, 16), 'BERM', -1.06, 0.03, 0.05)
            if canta:
                pieza(f([(-1.24, 3.00), (-1.86, 3.26), (-1.20, 2.86)]), 'DURAZNO', -1.08, 0.03, 0.06)
                pieza(f([(-1.22, 2.82), (-1.74, 2.60), (-1.18, 2.66)]), 'DURAZNO', -1.08, 0.03, 0.06)
                pieza(ovalo(-0.98 * k, 2.98 * k, 0.12 * k, 0.13 * k, 16), 'PAPEL', -1.10, 0, 0.05, 0.95)
                pieza(ovalo(-1.00 * k, 2.98 * k, 0.06 * k, 0.07 * k, 12), 'CIRUELA', -1.14, 0, 0.05)
            else:
                pieza(f([(-1.24, 2.98), (-1.82, 2.72), (-1.22, 2.70)]), 'DURAZNO', -1.08, 0.03, 0.06)
                pieza(f([(-1.30, 3.08), (-0.46, 3.06), (-0.46, 2.94), (-1.30, 2.90)]), 'CIRUELA', -1.08, 0, 0.04)
                pieza(suaviza(f([(-1.32, 3.10), (-1.02, 3.16), (-0.74, 3.08), (-0.76, 2.84), (-1.00, 2.76), (-1.30, 2.84)])), 'ROSA', -1.13, 0.03, 0.06, 0.6)
                t = np.linspace(-1, 1, 9)
                pieza(linea(f(np.c_[-1.03 + t * 0.15, 2.94 - (1 - t * t) * 0.07]), 0.06 * k), 'CIRUELA', -1.18, 0, 0.03)
    return Q, cab


def liston(t, cx, cz, w, y, color='BOTELLA', letra_='PAPEL'):
    """Un listón que se dobla en las puntas."""
    for s in (-1, 1):
        pieza([(cx + s * (w / 2 - 0.55), cz - 0.95), (cx + s * (w / 2 + 0.62), cz - 0.72), (cx + s * (w / 2 + 0.30), cz - 0.08), (cx + s * (w / 2 + 0.70), cz + 0.62), (cx + s * (w / 2 - 0.55), cz + 0.35)][::s], 'NOCHE' if color == 'BOTELLA' else 'VINO', y + 0.14, 0.05, 0.05, 0.2)
    u = np.linspace(-1, 1, 30)
    f = lambda v, d: np.c_[cx + v * w / 2, cz + d + 0.20 * np.cos(v * 2.6)]
    pieza(np.r_[f(u, -0.78), f(u[::-1], 0.78)], color, y, 0.07, 0.10, 0.3, 'i2', 'liston')
    for d in (-0.58, 0.58):
        pieza(linea(f(u, d), 0.07), 'SALVIA' if color == 'BOTELLA' else 'DURAZNO', y - 0.07, 0, 0.02)
    return letras(t, w * 0.84, cx, cz + 0.16, y - 0.12, letra_, 'CIRUELA', 0.0, 0.10)


def flaco(cx, cz, k):
    """El que fió: las bolsas de fuera y un ratón."""
    f = lambda p: np.array([(cx + x * k, cz + z * k) for x, z in p])
    pieza(f([(-0.16, 0), (-0.10, 1.0), (-0.20, 1.75), (0.20, 1.75), (0.10, 1.0), (0.18, 0), (0.06, 0), (0, 0.9), (-0.05, 0)]), 'CIRUELA', -0.46, 0.035, 0.06)
    for s in (-1, 1):
        pieza(f([(s * 0.18, 1.70), (s * 0.48, 1.30), (s * 0.30, 0.98), (s * 0.24, 1.04), (s * 0.36, 1.30), (s * 0.14, 1.52)][::s]), 'CIRUELA', -0.50, 0.03, 0.05)
        pieza(f([(s * 0.12, 0.98), (s * 0.44, 0.94), (s * 0.34, 0.66), (s * 0.16, 0.80)][::s]), 'PAPEL', -0.54, 0.02, 0.05, 0.9)
    pieza(ovalo(cx, cz + 2.06 * k, 0.22 * k, 0.30 * k), 'DURAZNO', -0.50, 0.03, 0.06, 0.7)
    pieza(f([(-0.30, 2.22), (0.30, 2.22), (0.28, 2.30), (0.15, 2.32), (0.13, 2.50), (-0.13, 2.50), (-0.15, 2.32), (-0.28, 2.30)]), 'VINO', -0.57, 0.02, 0.05)
    t = np.linspace(-1, 1, 8)
    pieza(linea(np.c_[cx + t * 0.11 * k, cz + (1.92 + 0.05 * (1 - t * t)) * k], 0.045 * k), 'CIRUELA', -0.55, 0, 0.03)
    for s in (-1, 1):
        pieza(ovalo(cx + s * 0.075 * k, cz + 2.10 * k, 0.035 * k, 0.05 * k, 10), 'CIRUELA', -0.55, 0, 0.03)
    pieza(suaviza(f([(0.46, 0.04), (0.56, 0.22), (0.78, 0.20), (0.92, 0.04)])), 'VINO', -0.50, 0.02, 0.05)
    pieza(linea(f([(0.90, 0.06), (1.06, 0.16), (1.16, 0.04)]), 0.05 * k), 'VINO', -0.48, 0, 0.03)


def gordo(cx, cz, k):
    """El que no fió: barrigón, con su puro y sus monedas."""
    f = lambda p: np.array([(cx + x * k, cz + z * k) for x, z in p])
    for s in (-1, 1):
        pieza(f([(s * 0.10, 0), (s * 0.12, 0.5), (s * 0.44, 0.5), (s * 0.40, 0)][::s]), 'CIRUELA', -0.46, 0.03, 0.06)
    pieza(ovalo(cx, cz + 1.02 * k, 0.70 * k, 0.72 * k), 'BERM', -0.50, 0.035, 0.07)
    pieza(ovalo(cx, cz + 0.94 * k, 0.40 * k, 0.56 * k), 'PAPEL', -0.56, 0, 0.04, 0.8)
    pieza(ovalo(cx, cz + 1.94 * k, 0.33 * k, 0.33 * k), 'DURAZNO', -0.55, 0.03, 0.06, 0.7)
    pieza(f([(-0.46, 2.12), (0.46, 2.12), (0.44, 2.22), (0.26, 2.24), (0.22, 2.56), (-0.22, 2.56), (-0.26, 2.24), (-0.44, 2.22)]), 'CIRUELA', -0.60, 0.03, 0.06)
    for s in (-1, 1):
        pieza(ovalo(cx + s * 0.18 * k, cz + 1.86 * k, 0.07 * k, 0.055 * k, 10), 'ROSA', -0.60, 0, 0.03)
        pieza(ovalo(cx + s * 0.11 * k, cz + 2.0 * k, 0.035 * k, 0.045 * k, 10), 'CIRUELA', -0.60, 0, 0.03)
    t = np.linspace(-1, 1, 8)
    pieza(linea(np.c_[cx + t * 0.15 * k, cz + (1.84 - 0.08 * (1 - t * t)) * k], 0.05 * k), 'CIRUELA', -0.60, 0, 0.03)
    for i in range(5):
        pieza(ovalo(cx - 0.98 * k, cz + (0.08 + i * 0.13) * k, 0.24 * k, 0.085 * k, 16), 'MOSTAZA', -0.50 - i * 0.02, 0.02, 0.05)


# ── el cuarto ──
with en(vacio('muro')):
    for k, x in enumerate(np.arange(-11, 11.4, 1.9)):
        u, v = np.meshgrid(np.linspace(0, 1, 5), np.linspace(0, 1, 26))
        malla('tira', np.dstack([x + u * 1.98, np.full_like(u, 0.62 - 0.05 * (k % 2)) + 0.05 * campo(26, 5, r), 26 - v * 36]), papel(f'muro-{k}', H(('i2', 'c1', 'i4')[k % 3]), ((k * 0.137) % 0.8, 0.05, (k * 0.137) % 0.8 + 0.18, 1.0), pasa=0, tono=1.0, gasta=0.4, detras=0, arruga=0.5, clara=0.5, color=lineal(*((236, 176, 128) if k % 2 else (226, 158, 110)))), col)
S.cilindro('clavo', 0.16, 0.5, (0, 0.5, 17.1), S.mat('clavo', T_['MOSTAZA'], metal=0.6, rug=0.3), bisel=0.04, giro=(90, 0, 0), pasos=20)
GIRA = vacio('gira', None, (0, 0, 17.1))
with en(GIRA, (0, 0, 17.1)):
    for s in (-1, 1):
        G.tubo([(s * 2.2, -0.05, 14.3), (s * 1.1, 0.0, 15.7), (0, 0.05, 17.1)], 0.05, tinta('PAPEL', 0.8), 8)
CARA = {}
for lado in ('no', 'si'):
    v = vacio('lado-' + lado, GIRA, (0, 0, -17.1))
    with en(v) as q:
        if lado == 'no':
            tabla('BOTELLA', 'PAPEL', 'NOCHE')
            FOQ1 = foquitos()
            for x, z, R in ((-3.95, 10.7, 0.28), (-4.1, 8.75, 0.15), (4.05, 8.75, 0.2), (-2.5, 13.3, 0.2), (1.75, 13.7, 0.26), (4.0, 10.9, 0.18), (-3.4, 11.3, 0.13), (2.5, 12.5, 0.16), (1.9, 10.7, 0.13)):
                estrella(x, z, R, 'PAPEL' if R > 0.15 else 'MOSTAZA', -0.40, x)
            RAYOS, SOL = sol(-0.75, 12.0, 1.66)
            letras('Hoy', 5.7, -1.25, 9.50, -0.95, 'PAPEL', 'CIRUELA', 0.10, 0.44, brillo=tinta('MOSTAZA', 0.5))
            letras('no', 7.1, -0.25, 6.55, -1.20, 'BERM', 'CIRUELA', 0.13, 0.66, brillo=tinta('PAPEL', 0.9))
            GALLO, GCAB = gallo(3.02, 7.98, 1.06)
            letras('se fía', 4.7, 0.05, 3.72, -0.66, 'BOTELLA', 'CIRUELA', 0.09, 0.22, brillo=tinta('PAPEL', 0.9))
            liston('mañana sí', 0, 1.62, 6.9, -0.62)
            flaco(-3.52, 2.62, 1.0)
            gordo(3.42, 2.62, 0.92)
            ZS = []
            for i in range(3):
                z_ = vacio('z', None, (0.0, 0, 0))
                with en(z_):
                    letras('z', 0.34 + i * 0.15, 0, 0, -1.15, 'PAPEL', 'CIRUELA', 0.03, 0.10)
                ZS.append(z_)
        else:
            tabla('MOSTAZA', 'PAPEL', 'DURAZNO')
            FOQ2 = foquitos()
            RAYOS2, SOL2 = sol(-0.1, 11.9, 1.78, True)
            letras('Hoy', 5.7, -1.25, 9.25, -0.95, 'CIRUELA', 'VINO', 0.10, 0.44, brillo=tinta('ROSA', 0.6))
            letras('sí.', 6.9, -0.05, 4.75, -1.20, 'AZUL', 'CIRUELA', 0.13, 0.66, brillo=S.mat('luz-azul', lineal(120, 176, 255), rug=0.6))
            GALLO2, GCAB2 = gallo(3.02, 7.9, 1.06, True)
    CARA[lado] = (v, [o for o in v.children_recursive])
for n_, (v_, os_) in CARA.items():
    for o in os_:
        o.pass_index = 20
for k_, L in ((21, [GALLO, GALLO2]), (22, [SOL, SOL2] + RAYOS + RAYOS2)):
    for e_ in L:
        for o in e_.children_recursive:
            o.pass_index = k_
for o in bpy.data.objects:
    if o.type == 'FONT' and o.pass_index == 20:
        o.pass_index = 23
S.luz('sol-l', (-7, -24, 19), (0, 0, 8.2), 2.6, 9000, lineal(255, 226, 180), abre=30)
S.luz('relleno', (8, -22, 2), (0, 0, 6), 10, 1500, lineal(255, 206, 196))
S.luz('filo', (12, -3.5, 15), (0, 0, 8), 1.6, 2600, lineal(255, 200, 130))
S.camara((0.0, -40, 8.9), (0.0, 0, 8.55), 60)
suave = lambda p: p * p * (3 - 2 * p)


def escena(f):
    dorm = f < 24
    g = f % 24 if dorm else f - 34
    w = 2 * math.pi * (g % 24) / 24
    giro = 0 if f < 24 else 180 if f >= 34 else 180 * suave((f - 23) / 11)
    if 24 <= f < 34:
        giro = 180 * (lambda p: p * p * (3 - 2 * p))((f - 23) / 11)
    si = giro > 90
    GIRA.rotation_euler = (0, rad(1.3 * math.sin(w) if f < 24 or f >= 34 else 3.0 * math.sin((f - 24) * 0.6)), rad(giro - (180 if si else 0)))
    GIRA.location.y = -5.6 * math.sin(rad(giro))  # se sale de la pared para poder dar la vuelta
    for n, (v, os_) in CARA.items():
        for o in os_:
            o.hide_render = (n == 'si') != si
    for L in (FOQ1, FOQ2):
        for i, o in enumerate(L):
            o.material_slots[0].material = PRE if (i + f) % 3 or f % 24 in (11, 12) and False else APA
    b = 1 + 0.014 * math.sin(w * 2)
    SOL.scale, SOL.location.z = (b, 1, 1 / b), 12.0 + 0.05 * math.sin(w * 2)
    RAYOS[0].rotation_euler.y, RAYOS[1].rotation_euler.y = rad((f % 24) * 18 / 24), rad(-(f % 24) * 18 / 24)
    GCAB.rotation_euler.y = rad(-9 + 4 * math.sin(w))
    GALLO.scale = (1 + 0.012 * math.sin(w), 1, 1 + 0.018 * math.sin(w))
    for i, z_ in enumerate(ZS):
        p = ((f % 24) / 24 + i / 3) % 1
        z_.location = (0.30 + 1.5 * p + 0.18 * math.sin(p * 9), 0, 11.5 + 2.6 * p)
        z_.scale = (0.2 + p * 1.25, 1, 0.2 + p * 1.25) if p < 0.86 else ((1 - p) * 8.4,) * 3
        z_.rotation_euler.y = rad(14 * math.sin(p * 9))
    SOL2.scale = (1 + 0.03 * math.sin(w * 2), 1, 1 - 0.03 * math.sin(w * 2))
    RAYOS2[0].rotation_euler.y, RAYOS2[1].rotation_euler.y = rad((f % 24) * 18 / 24), rad(-(f % 24) * 18 / 24)
    ki = max(0, math.sin(w * 2))
    GCAB2.rotation_euler.y = rad(16 * ki - 4)
    GALLO2.location.z = 7.9 + 0.14 * ki


def capas():
    vl = S.s.view_layers[0]
    vl.use_pass_diffuse_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_emit = True
    i = S.s.render.image_settings
    i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format, i.color_depth, i.exr_codec = 'OPEN_EXR_MULTILAYER', '16', 'DWAB'


if MODO == 'capas':
    capas()
for f in map(int, sys.argv[5].split(',')):
    n = os.path.join(S.dir, f'{sys.argv[4]}-{f:03d}.' + ('exr' if MODO == 'capas' else 'png'))
    if MODO == 'fotos' or not os.path.exists(n):
        escena(f)
        S._render(n, MU)
print('listas', flush=True)
