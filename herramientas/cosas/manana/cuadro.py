"""El cuadro de «mañana»: el sol es un papalote que se atoró en el árbol, y el hilo, de tan enredado, dice mañana.
Tres tintas: papel, rojo y negro. Aquí se dibuja; `estampa.py` lo imprime."""
import os
AQUI_R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + os.sep
import math
import sys

sys.path[:0] = [AQUI_R, (AQUI_R + '3d')]
import cv2
import numpy as np

import arbol as A
import cursiva as C
import gato_forma as F
import modelo as MO
from arbol import H, SOL, W, a_paso, tiras
from figura import Figura, N, P, R

E = 142.0                       # alto de la x
X0, Y0 = SOL[0] - 8.16 * E / 2, 1402.0


def curva(p, n=14):
    return F.tramo(np.asarray(p, float), n)


def hilo():
    """Una sola línea: sale de atrás del tronco, dice mañana, hace su rúbrica, se atora en la rama y baja a las manos del señor."""
    p, _, _ = C.palabra('mañana')
    x = X0 + p[:, 0] * E
    P = np.c_[x, Y0 - p[:, 1] * E + 22 * (1 - ((x - SOL[0]) / 560) ** 2)]
    antes = curva([(190, 1688), (262, 1672), (352, 1640), (430, 1600), (438, 1560), (352, 1566), (252, 1584), (196, 1560), (262, 1512), (352, 1486), (426, 1452), (476, 1386), P[0]])
    sale = curva([P[-1], (1674, 1372), (1728, 1400), (1740, 1470), (1672, 1538), (1540, 1560), (1420, 1588), (1364, 1668), (1386, 1776), (1428, 1862), (1412, 1910), (1364, 1880), (1358, 1800), (1400, 1738), (1452, 1764), ATORO])
    return antes, P, sale




def pincel(p, fino=13.0, gordo=26.0):
    """La palabra va con pincel: aprieta cuando baja y suelta cuando sube."""
    g = np.gradient(p, axis=0)
    g = g / (np.hypot(*g.T)[:, None] + 1e-9)
    w = fino + (gordo - fino) * np.clip(0.28 + 0.80 * g[:, 1], 0, 1) ** 0.9
    return A.borroso(w[:, None], 9)[:, 0]


class Capa:
    def __init__(s, ss):
        s.ss = ss
        s.m = np.zeros((H * ss, W * ss), np.uint8)

    def poli(s, *ps, v=255):
        for p in ps:
            cv2.fillPoly(s.m, [(np.asarray(p, float) * s.ss * 16).round().astype(np.int32)], v, cv2.LINE_AA, 4)
        return s

    def linea(s, p, w, v=255, vueltas=False):
        """Un trazo con ancho variable, sin hoyos en las vueltas ni orilla de bolitas."""
        q, _ = a_paso(np.c_[p, np.broadcast_to(w, len(p))], 2.0)
        for t in tiras(q, 2 if vueltas else 14):
            cv2.fillPoly(s.m, [(t * s.ss * 16).round().astype(np.int32)], v, cv2.LINE_AA, 4)
        for x, y, a in (q if vueltas else (q[0], q[-1])):
            cv2.circle(s.m, (round(x * s.ss * 16), round(y * s.ss * 16)), max(6, round(a * s.ss * 8) - (3 if vueltas else 0)), v, -1, cv2.LINE_AA, 4)
        return s

    def f(s):
        return s.m.astype(np.float32) / 255


def cerro():
    c = curva([(-60, 2800), (120, 2752), (330, 2742), (640, 2806), (1000, 2846), (1380, 2822), (1690, 2782), (2070, 2822)], 30)
    return c


# ── el gato: el mismo de la tienda, con sus medidas ──
GK, GX, GY = 47.0, 1362.0, 1004.0


def pon_gato(p):
    return np.c_[GX - np.asarray(p, float)[:, 0] * GK, GY - np.asarray(p, float)[:, 1] * GK]


def tilde(m=0.0):
    """La cola cuelga de la rama y remata en la tilde de la ñ."""
    p = [(930, 965), (903, 1012), (890, 1075), (893, 1136), (918, 1186), (962, 1184), (1000, 1160), (1036, 1160), (1072, 1182), (1108, 1172), (1130, 1138)]
    p = [(x + m * 10 * k / 10, y + 2.5 * m * math.sin(k * 0.9)) for k, (x, y) in enumerate(p)]
    return curva(p, 16), np.array((44, 44, 42, 40, 38, 36, 35, 35, 33, 24, 7), float)


def gato(m=0.0):
    r = np.random.default_rng(5)
    f = Figura((820, 740, 1460, 1240), 4)
    Pz = {n: pon_gato(c) for n, c, _ in F.piezas()}
    o = F.orejas()
    q, w = tilde(m)
    f.linea(N, q, np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(w)), w))
    f.poli(N, Pz['cuerpo'], Pz['anca'], Pz['pie'])
    a = pon_gato(F.anca_fleco(r))
    n = len(a)
    f.linea(P, a[int(n * 0.03):int(n * 0.47)], np.r_[np.linspace(1, 5, 30), np.full(int(n * 0.47) - int(n * 0.03) - 60, 5.0), np.linspace(5, 1, 30)])
    ca = pon_gato(F.cabeza_fleco(r))
    f.poli(N, pon_gato(o['izq'][0]), pon_gato(o['der'][0]))
    f.linea(P, ca, 9, True)
    f.poli(N, ca, Pz['cabeza'])
    # se le quita la raya donde la cabeza da al aire: solo se recorta contra el cuerpo
    f.poli(N, pon_gato(F.orejas()['izq'][0]), pon_gato(F.orejas()['der'][0]))
    for i in ('izq', 'der'):
        e = pon_gato(o[i][1])
        f.poli(R, e.mean(0) + (e - e.mean(0)) * 0.80)
    for e in F.PARPADOS:
        e = pon_gato(curva(e))
        f.linea(P, e, np.sin(np.linspace(0.25, math.pi - 0.25, len(e))) * 6.5)
    f.poli(R, pon_gato(F.NARIZ))
    for e in F.BOCA:
        e = pon_gato(curva(e))
        f.linea(P, e, np.linspace(4, 2, len(e)))
    for a_, b_, c_, d_ in ((1.02, 0.96, -0.55, 1.18), (1.02, 0.80, -0.50, 0.62), (3.46, 0.96, 5.0, 1.16), (3.46, 0.80, 4.95, 0.60)):
        e = pon_gato(curva([(a_, b_), ((a_ + c_) / 2, (b_ + d_) / 2 + 0.05), (c_, d_)]))
        f.linea(P, e, np.linspace(3.6, 1.2, len(e)))
    # el pelo del lomo, a tijera
    lomo = pon_gato(F.pelos(F.cierra([(1.5, 0.0), (1.35, 1.5), (2.3, 3.05), (3.9, 3.55), (5.3, 3.72), (6.9, 4.25), (8.3, 3.85), (9.25, 2.6), (9.45, 1.2), (9.0, 0.05)], [(9.0, 0.05), (5.0, -0.14), (1.5, 0.0)]), 0.20, 0.60, 30, 0.30, 0.9, r))
    g = Figura((820, 740, 1460, 1240), 4).poli(N, lomo)
    f.c[N] = np.maximum(f.c[N], g.c[N] * (1 - np.clip(f.c.sum(0), 0, 1)))
    return f


# ── el señor: el de la tienda. Jala con todo el cuerpo ──
ATORO = (1488.0, 1872.0)      # de esta rama cuelga ya libre el hilo
MANOS = (1590.0, 2330.0)
ECHA = -math.degrees(math.atan2(MANOS[0] - ATORO[0], MANOS[1] - ATORO[1]))


def senor(manos=MANOS, echa=ECHA, mira=(-0.50, 0.80), cabecea=10.0, patas=((-62, -8), (38, -52)), parpadea=0.0, caja=None, feliz=False):
    """Colgado del hilo con las dos manos. `echa`, para dónde va el cuerpo; `patas`, muslo y espinilla de cada pierna (0 es derecho para abajo)."""
    k = 64.0
    def giro(g, c):
        cs, sn = math.cos(-math.radians(g)), math.sin(-math.radians(g))
        return lambda p: ((np.asarray(p, float) - c) @ np.array(((cs, sn), (-sn, cs)))) + c
    H0 = np.array((-1.34, 1.34))  # las manos, en medidas suyas
    G1 = giro(echa, H0)
    G2 = giro(cabecea, np.array((0.08, -0.98)))
    M = np.array(manos)
    pon = lambda p: M + (G1(p) - H0) * (k, -k)
    cab = lambda p: pon(G2(np.asarray(p, float) + (0.10, 0.0)))
    el = lambda x, y, a, b, gi=0, n=80: F.elipse(x, y, a, b, gi, n)
    f = Figura(caja or (1380, 2200, 2000, 2860), 5)
    OR = 5.0
    def forma(t, p, orilla=OR, de=None):
        f.linea(de if de is not None else (N if t == P else P), p, 2 * orilla, True)
        f.poli(t, p)
    def tubo(e, w0, w1, t):
        e = curva(e, 14)
        w = np.linspace(w0, w1, len(e))
        f.linea(N if t == P else P, e, w + 2 * OR)
        f.linea(t, e, w)
        return e, w
    # las piernas, en el aire
    for (x, y), (a, b), z in (((0.44, -2.60), patas[1], 1), ((-0.34, -2.66), patas[0], -1)):
        d = lambda g: np.array((math.sin(math.radians(g)), -math.cos(math.radians(g))))
        ro = np.array((x, y)) + d(a) * 0.88
        to = ro + d(b) * 0.92
        fin = ro + d(b) * 0.76
        tubo(pon([(x, y), (x, y) + d(a) * 0.52, ro - d(a) * 0.06 + d(b) * 0.10, ro + d(b) * 0.42, fin]), 47, 35, N)
        g = b - 62 * z if z < 0 else b - 78
        q = giro(0, (0, 0))(F.cierra([(-0.22, 0.14), (-0.24, -0.12), (0.10, -0.17), (0.62, -0.16)], [(0.62, -0.16), (0.80, -0.06), (0.74, 0.14), (0.46, 0.24), (0.16, 0.30)], [(0.16, 0.30), (0.0, 0.28), (-0.22, 0.14)]))
        an = math.radians(b) + (0.10 if z > 0 else -0.10)
        q = q * (-1, 1)
        R_ = np.array(((math.cos(an), math.sin(an)), (-math.sin(an), math.cos(an))))
        zap = to + q @ R_
        forma(N, pon(zap))
        sue = to + np.array([(0.20, -0.055), (-0.10, -0.095), (-0.66, -0.075)]) @ R_
        f.linea(P, pon(sue), 2.6)
    hA, hB = np.array((-0.66, -1.34)), np.array((-0.02, -1.44))
    # el brazo de atrás
    tubo(pon([hA, hA * 0.66 + H0 * 0.34 + (-0.06, 0), hA * 0.33 + H0 * 0.67 + (-0.05, 0), H0 + (-0.02, 0.02)]), 33, 25, P)
    # el cuerpo, con su overol
    cu = pon(F.cierra([(-0.70, -0.98), (-0.96, -1.80), (-0.86, -2.80)], [(-0.86, -2.80), (0.04, -2.98), (0.96, -2.80)], [(0.96, -2.80), (1.00, -1.80), (0.66, -0.98)], [(0.66, -0.98), (0, -0.84), (-0.70, -0.98)]))
    forma(P, cu)
    f.poli(N, pon(F.cierra([(-0.60, -1.66), (-0.95, -2.04), (-0.90, -2.86)], [(-0.90, -2.86), (0.04, -3.04), (0.99, -2.86)], [(0.99, -2.86), (0.99, -2.04), (0.48, -1.66)], [(0.48, -1.66), (-0.06, -1.60), (-0.60, -1.66)])))
    for a, b in ((-0.52, -0.50), (0.44, 0.40)):
        f.linea(N, pon(curva([(a, -0.94), (b, -1.76)])), 13)
        f.poli(P, pon(el(b, -1.84, 0.062, 0.062)))
    f.linea(P, pon(curva([(-0.36, -2.12), (-0.35, -2.44), (-0.05, -2.52), (0.25, -2.44), (0.26, -2.12)])), 3.0)
    f.linea(P, pon([(-0.36, -2.12), (0.26, -2.12)]), 3.0)
    # el moño
    for z_ in (-1, 1):
        q = pon([(0.0, -1.16), (z_ * 0.28, -1.00), (z_ * 0.54, -0.90), (z_ * 0.48, -1.15), (z_ * 0.55, -1.44), (z_ * 0.26, -1.30)])
        forma(R, q, 3.5)
    forma(R, pon(el(0.0, -1.15, 0.11, 0.12)), 3.0)
    # la cabeza: una bola
    forma(P, cab(el(0, 0, 1.10, 1.07)))
    for x, y in ((-0.82, -0.27), (0.70, -0.31)):
        f.poli(R, cab(el(x, y, 0.19, 0.165)))
    for x, y, c in ((-0.47, 0.12, 0), (0.40, 0.09, 1)):  # los lentes, y los ojos puestos en el sol
        f.linea(N, cab(el(x, y, 0.385, 0.385)), 7.5, True)
        u = (x + 0.135 * mira[0], y + 0.135 * mira[1])
        if parpadea > 0.5:
            f.linea(N, cab(curva([(x - 0.20, y - 0.01), (x, y - 0.06), (x + 0.20, y - 0.01)])), 6)
        else:
            f.poli(N, cab(el(*u, 0.165, 0.185)))
            f.poli(P, cab(el(u[0] + 0.055, u[1] + 0.075, 0.050, 0.055)))
        f.linea(N, cab([(x - 0.22, y + 0.50 + (0.10 if not c else -0.02)), (x + 0.22, y + 0.50 + (-0.02 if not c else 0.10))]), 10.5)  # cejas de susto
    f.linea(N, cab(curva([(-0.095, 0.15), (-0.035, 0.19), (0.025, 0.14)])), 6)
    f.poli(N, cab(F.cierra([(-0.04, -0.32), (-0.30, -0.33), (-0.56, -0.47), (-0.84, -0.40)], [(-0.84, -0.40), (-0.72, -0.64), (-0.50, -0.70)], [(-0.50, -0.70), (-0.34, -0.60), (-0.18, -0.66), (-0.04, -0.54)], [(-0.04, -0.54), (0.10, -0.67), (0.26, -0.61), (0.42, -0.72)], [(0.42, -0.72), (0.66, -0.66), (0.76, -0.42)], [(0.76, -0.42), (0.48, -0.49), (0.22, -0.34), (-0.04, -0.32)])))
    if feliz:
        bo = cab(F.cierra([(-0.34, -0.72), (-0.05, -0.76), (0.26, -0.73)], [(0.26, -0.73), (0.14, -0.96), (-0.06, -1.00), (-0.24, -0.93), (-0.34, -0.72)]))
        f.poli(N, bo)
        f.poli(R, cab(el(-0.04, -0.93, 0.13, 0.055)))
    else:
        f.poli(N, cab(el(-0.05, -0.83, 0.10, 0.10)))
    # el sombrero, que ya se le va
    S0 = giro(9, np.array((0.9, 0.6)))
    so = lambda p: cab(S0(np.asarray(p, float) + (0.06, 0.20)))
    forma(N, so(F.cierra([(-0.96, 0.56), (-0.93, 1.26), (-0.78, 1.58)], [(-0.78, 1.58), (-0.30, 1.70), (0.02, 1.57), (0.36, 1.70), (0.82, 1.56)], [(0.82, 1.56), (0.95, 1.24), (0.98, 0.54)], [(0.98, 0.54), (0, 0.42), (-0.96, 0.56)])))
    f.poli(R, so(F.cierra([(-0.98, 0.64), (-0.955, 1.00)], [(-0.955, 1.00), (0, 0.88), (0.965, 1.00)], [(0.965, 1.00), (0.99, 0.64)], [(0.99, 0.64), (0, 0.50), (-0.98, 0.64)])))
    forma(N, so(F.cierra([(-1.62, 0.70), (-1.0, 0.46), (0, 0.34), (1.0, 0.46), (1.70, 0.74)], [(1.70, 0.74), (1.0, 0.78), (0, 0.70), (-1.0, 0.78), (-1.62, 0.70)])), 4)
    f.linea(P, so(curva([(-0.66, 1.16), (-0.60, 1.38), (-0.44, 1.48)])), 3.0)
    # el brazo de enfrente, por fuera de la cara, y las manos con sus dedos
    h1 = H0 + (0.05, -0.42)
    e, w = tubo(pon([hB, (-0.72, -1.10), (-1.20, -0.28), h1]), 35, 26, P)
    d = np.gradient(e, axis=0)
    d = d / np.hypot(*d.T)[:, None]
    nn = np.c_[-d[:, 1], d[:, 0]]
    m = len(e) // 3 + 3
    for i, a in ((m - 3, 0.46), (m + 2, 0.34)):
        f.linea(N, [e[i] - nn[i] * w[i] * 0.46, e[i] - nn[i] * w[i] * 0.46 + nn[i] * w[i] * a + d[i] * 5], np.array((3.2, 1.0)))
    i = len(e) - 7
    f.linea(N, [e[i] - nn[i] * w[i] * 0.5, e[i] + nn[i] * w[i] * 0.5], 3.2)
    for q in (pon([h1])[0], pon([H0])[0]):
        forma(P, F.elipse(q[0], q[1], 21, 16.5, -echa * 0.5), 4.2)
        for z_ in (-5.5, 1.5, 8):
            f.linea(N, [(q[0] + 2, q[1] - 2 + z_), (q[0] + 16 - abs(z_ - 1) * 0.5, q[1] - 2 + z_)], np.array((1.2, 2.6)))
    return f


COLA = [(1060, 1852), (1050, 1948), (972, 2040), (930, 2140), (984, 2246), (1066, 2340), (1068, 2452), (978, 2536), (858, 2560), (770, 2612)]


def mono(c, a, k, r):
    """Un moñito de trapo de la cola del papalote: dos gajos, el nudo y dos puntas."""
    R_ = np.array(((math.cos(a), -math.sin(a)), (math.sin(a), math.cos(a))))
    S_ = []
    for z in (-1, 1):
        j = r.uniform(0.9, 1.12)
        S_.append(F.cierra([(0.06 * z, 0.05), (0.42 * z, 0.46 * j), (0.98 * z, 0.52 * j), (1.06 * z, 0.02)], [(1.06 * z, 0.02), (0.92 * z, -0.44), (0.44 * z, -0.34), (0.06 * z, -0.05)]))
        t = r.uniform(0.9, 1.25)
        S_.append(F.cierra([(0.02 * z, 0.0), (0.24 * z, -0.52 * t), (0.52 * z, -1.02 * t)], [(0.52 * z, -1.02 * t), (0.66 * z, -0.80 * t), (0.84 * z, -0.92 * t)], [(0.84 * z, -0.92 * t), (0.46 * z, -0.40 * t), (0.10 * z, 0.0)]))
    S_.append(F.elipse(0, 0, 0.17, 0.20))
    return [np.asarray(q) * k @ R_.T + np.array(c) for q in S_]


def cola_papalote(fase=0.0):
    f = Figura((640, 1830, 1220, 2760), 3)
    q = curva(COLA, 20)
    r = np.random.default_rng(3)
    f.linea(R, q, np.linspace(9, 6, len(q)))
    p, u = a_paso(q, 3)
    for k, s_ in enumerate(np.linspace(170, u[-1] - 6, 6)):
        i = int(np.searchsorted(u, s_).clip(1, len(p) - 2))
        t = p[i + 1] - p[i - 1]
        M_ = mono(p[i], math.atan2(t[1], t[0]) - math.pi / 2 + r.uniform(-0.25, 0.25), 58 - 4 * k, r)
        for m_ in M_:
            f.linea(P, m_, 5, True)
        f.poli(R, *M_)
        for z in (0, 2):  # un doblez en cada gajo
            m_ = M_[z]
            f.linea(P, [p[i] * 0.72 + m_.mean(0) * 0.28, p[i] * 0.05 + m_.mean(0) * 0.95], 2.6)
    return f


def sello():
    """Lo firma el gato."""
    f = Figura((1690, 2960, 1900, 3160), 4)
    c = F.cierra([(1722, 2988), (1795, 2982), (1868, 2990)], [(1868, 2990), (1874, 3060), (1866, 3134)], [(1866, 3134), (1790, 3140), (1720, 3132)], [(1720, 3132), (1716, 3060), (1722, 2988)])
    f.poli(R, c)
    f.linea(P, np.mean(c, 0) + (c - np.mean(c, 0)) * 0.87, 3.5, True)
    f.poli(P, F.cierra([(1795, 3054), (1828, 3078), (1834, 3104), (1810, 3112)], [(1810, 3112), (1795, 3106), (1780, 3112), (1756, 3104)], [(1756, 3104), (1762, 3078), (1795, 3054)]))
    for x, y, a, b, g in ((1750, 3056, 12, 17, 24), (1778, 3030, 12, 18, 8), (1812, 3030, 12, 18, -8), (1840, 3056, 12, 17, -24)):
        f.poli(P, F.elipse(x, y, a, b, g))
    return f


def volcan():
    """El de la casa: el Nevado y el de Fuego, donde otros pondrían el Fuji."""
    return curva([(560, 2900), (720, 2792), (850, 2700), (960, 2610), (1016, 2588), (1052, 2606), (1094, 2640), (1140, 2654), (1186, 2618), (1236, 2560), (1262, 2540), (1296, 2544), (1318, 2562), (1380, 2640), (1470, 2728), (1600, 2800), (1760, 2860), (1900, 2900)], 12)


def compon(ss=1, semilla=7):
    an, pal, sale = hilo()
    A.PALABRA = np.vstack([pal[::12], sale[::8], sale[-1] * (1 - np.linspace(0, 1, 50)[:, None]) + np.array(MANOS) * np.linspace(0, 1, 50)[:, None]])
    T = A.hazlo(semilla)
    M = np.array(MANOS)
    t = np.linspace(0, 1, 60)[1:, None]
    baja = sale[-1] * (1 - t) + M * t
    hil = np.vstack([an, pal, sale, baja])
    wh = np.r_[np.linspace(9, 16, len(an)), pincel(pal), np.interp(np.linspace(0, 1, len(sale)), (0, 0.12, 0.5, 1), (15, 17, 10.5, 8)), np.full(len(baja), 8.0)]
    wh = A.borroso(wh[:, None], 6)[:, 0]
    L = dict(T=T, hil=hil, wh=wh)
    polis = [T.contorno(b)[0] for b in T.ramas]
    suelo = np.vstack([cerro(), [(W + 80, H + 60), (-80, H + 60)]])
    L['arbol'] = Capa(ss).poli(*polis, suelo).f()
    L['suelo'] = Capa(ss).poli(suelo).f()
    L['grueso'] = Capa(ss).poli(*[q for q, b in zip(polis, T.ramas) if b['p'][:, 2].max() > 26], suelo).f()
    co = Capa(ss)
    r = np.random.default_rng(12)
    for p, w in A.corteza(T, r):
        co.linea(p, w)
    L['corteza'] = co.f()
    # el cerro: surcos tallados, y el pasto en la orilla
    su = Capa(ss)
    c = a_paso(cerro(), 4)[0]
    for k in range(13):
        baja_ = 26 + 24 * k + 1.1 * k * k
        x0 = r.uniform(-200, 500)
        while x0 < W + 100:
            la = r.uniform(160, 620)
            x = np.arange(x0, x0 + la, 6.0)
            y = np.interp(x, c[:, 0], c[:, 1]) * (1 - 0.05 * k) + (2830 * 0.05 * k) + baja_ + 3 * np.sin(x / 90 + k)
            su.linea(np.c_[x, y], np.sin(np.linspace(0, math.pi, len(x))) ** 0.6 * r.uniform(2.0, 4.6))
            x0 += la + r.uniform(40, 260)
    L['surcos'] = su.f()
    pa = Capa(ss)
    for x in np.r_[r.uniform(0, W, 420), r.normal(560, 60, 60), r.normal(1290, 50, 70), r.normal(1900, 50, 60)]:
        y = float(np.interp(x, c[:, 0], c[:, 1]))
        al, inc = r.gamma(3.0, 13) + 12, r.normal(0.22, 0.30)
        pa.linea(curva([(x, y + 8), (x + al * inc * 0.35, y - al * 0.6), (x + al * inc * 1.15, y - al)], 6), np.linspace(4.6, 0.8, 13)[:12 + 1] if False else np.linspace(4.6, 0.8, 12))
    L['pasto'] = pa.f()
    yy, xx = np.mgrid[0:H * ss, 0:W * ss].astype(np.float32) / ss
    L['sol'] = np.clip((SOL[2] - np.hypot(xx - SOL[0], yy - SOL[1])) * ss + 0.5, 0, 1)
    v = volcan()
    L['volcan'] = Capa(ss).poli(np.vstack([v, [(1900, 3000), (560, 3000)]])).f()
    hu = Capa(ss)
    hq = curva([(1284, 2536), (1300, 2490), (1340, 2462), (1352, 2424), (1400, 2398), (1470, 2392)], 14)
    hu.linea(hq, np.interp(np.linspace(0, 1, len(hq)), (0, 0.3, 0.7, 1), (10, 20, 17, 3)))
    L['humo'] = hu.f()
    va = Capa(ss)  # las varillas del papalote
    R0 = SOL[2] - 6
    for a in (0.62, 0.62 + math.pi / 2):
        d = np.array((math.cos(a), math.sin(a))) * R0
        n_ = np.array((-d[1], d[0])) / R0
        t_ = np.linspace(-1, 1, 60)[:, None]
        va.linea(np.array(SOL[:2]) + d * t_ + n_ * 16 * (1 - t_ ** 2), 6.0)
    L['varillas'] = va.f()
    L['gato'], L['senor'], L['cola'], L['sello'] = (f().capas(W, H, ss) for f in (gato, senor, cola_papalote, sello))
    L['hilo'] = Capa(ss).linea(hil, wh, vueltas=True).f()
    return L


PAPEL, ROJO, NEGRO = (np.array(c, np.float32) / 255 for c in ((244, 239, 228), (206, 36, 28), (21, 18, 20)))


def tintas(L):
    """Lo que lleva cada plancha: cuánto rojo y cuánto negro en cada punto. Todo lo demás es papel."""
    h, w = L['arbol'].shape
    yy = np.linspace(0, H, h, dtype=np.float32)[:, None]
    rojo = np.broadcast_to(np.clip(1 - yy / 360, 0, 1) ** 1.5 * 0.96, (h, w)).copy()
    hor = np.clip((yy - 2440) / 400, 0, 1) ** 2 * 0.34 * (yy < 2905)
    vo = L['volcan'] * np.clip(0.88 - (yy - 2540) / 250, 0, 1) ** 1.25
    rojo = np.maximum(rojo, np.maximum(hor * (1 - L['volcan'] * 0.6), vo))
    rojo = np.maximum(rojo, L['humo'] * 0.42) * (1 - L['suelo'])
    negro = np.zeros((h, w), np.float32)
    rojo = rojo * (1 - L['sol']) + L['sol'] * (1 - 0.13 * L['varillas'])
    def fig(c):
        nonlocal rojo, negro
        a = np.clip(c.sum(0), 0, 1)
        rojo, negro = rojo * (1 - a) + c[1], negro * (1 - a) + c[2]
    fig(L['cola'])
    ar = np.maximum(L['arbol'], L['pasto'])
    ar = ar * (1 - L['corteza'] * L['grueso']) * (1 - L['surcos'])
    negro = np.maximum(negro * (1 - L['arbol']), ar)
    fig(L['gato'])
    fig(L['senor'])
    # el hilo: blanco sobre el sol y sobre lo grueso; rojo donde hay puro papel
    sobre = np.clip(L['sol'] + L['grueso'], 0, 1)
    k = L['hilo'] * (1 - np.clip(L['senor'].sum(0), 0, 1))
    rojo = rojo * (1 - k) + k * (1 - sobre)
    negro = negro * (1 - k)
    fig(L['sello'])
    return rojo.clip(0, 1), negro.clip(0, 1)


def plano(L):
    """Sin imprimir todavía: para decidir el dibujo."""
    r, n = tintas(L)
    o = PAPEL * (1 - r[..., None]) + ROJO * r[..., None]
    return o * (1 - n[..., None]) + NEGRO * n[..., None]


def viento():
    """Lo que no lleva tinta: el aire que le falta al papalote. Va nomás prensado en el papel, y solo se ve con la luz de lado."""
    def rizo(x, y, largo, alza, r, v, sen=1):
        t = np.linspace(0, 1, 70)
        p = np.c_[x + largo * t, y - alza * np.sin(t * math.pi * 0.62) - 26 * np.sin(t * 5.2)]
        a = math.atan2(*(p[-1] - p[-2])[[1, 0]])
        q = np.linspace(0, v * 2 * math.pi, 90)
        rr = r * (1 - q / q[-1]) ** 0.8 + 5
        c = p[-1] + r * np.array((math.sin(a), -math.cos(a))) * sen
        g = a + math.pi / 2 * sen - sen * q
        return np.vstack([p, np.c_[c[0] + rr * np.cos(g), c[1] + rr * np.sin(g)]])
    return [rizo(1170, 560, 600, 250, 88, 1.35), rizo(1500, 400, 330, 90, 46, 1.1), rizo(560, 2330, 700, 190, 84, 1.3), rizo(640, 2420, 760, 150, 58, 1.2),
            rizo(1560, 1290, 300, 120, 50, 1.1), rizo(470, 640, 420, 130, 56, 1.2)]



if __name__ == '__main__':
    import time
    t = time.time()
    L = compon(1, int(sys.argv[1]) if len(sys.argv) > 1 else 7)
    o = (plano(L)[..., ::-1] * 255).clip(0, 255).astype(np.uint8)
    cv2.imwrite('c-full.png', o)
    cv2.imwrite('c1.png', cv2.resize(o, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA))
    print(len(L['T'].ramas), 'ramas', round(time.time() - t, 1), 's')
