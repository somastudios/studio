"""El gato de la tienda, en recortes: cada pieza es un contorno. Medidas suyas: 10 de largo, la repisa en z = 0."""
import math

import numpy as np


def tramo(p, n=12):
    """Curva suave que pasa por los puntos, abierta."""
    p = np.array(p, float)
    if len(p) < 3:
        return np.array([p[0] + (p[-1] - p[0]) * t for t in np.linspace(0, 1, n, endpoint=False)])
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    s = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=False):
            s.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(s)


def cierra(*tramos, n=12):
    """Contorno cerrado de varios tramos: donde se juntan dos, queda esquina."""
    return np.vstack([tramo(t, n) for t in tramos])


def pelos(p, a, b, n, largo, acuesta=0.5, r=None, q=0.45):
    """Entre las fracciones a y b del contorno le corta `n` mechones, acostados hacia donde avanza."""
    r = r or np.random.default_rng(3)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([p, p[:1]]), axis=0), axis=1))]
    c = np.vstack([p, p[:1]])
    en = lambda t: np.array([np.interp(t % 1 * d[-1], d, c[:, i]) for i in (0, 1)])
    s = [en(t) for t in np.linspace(0, a, max(2, int(a * 160)), endpoint=False)]
    cor = np.cumsum(np.r_[0, r.uniform(1 - q, 1 + q, n)])
    cor = a + (b - a) * cor / cor[-1]
    giro = np.sign(np.sum(c[:-1, 0] * c[1:, 1] - c[1:, 0] * c[:-1, 1]))
    for u, v in zip(cor[:-1], cor[1:]):
        A, B = en(u), en(v)
        t = (B - A) / (np.linalg.norm(B - A) + 1e-9)
        f = np.array((t[1], -t[0])) * giro
        h = largo * r.uniform(0.6, 1.25) * math.sin(math.pi * (0.12 + 0.76 * ((u + v) / 2 - a) / (b - a))) ** 0.5
        if acuesta < 0:  # acostado para el otro lado
            P = A + t * h * acuesta + f * h
            for X, Y, e, m in ((A, P, -0.10, 5), (P, B, 0.22, 7)):
                N = (X + Y) / 2 + f * h * e
                for k in np.linspace(0, 1, m, endpoint=False):
                    s.append((1 - k) ** 2 * X + 2 * k * (1 - k) * N + k * k * Y)
            continue
        P = B + t * h * acuesta + f * h
        M = (A + P) / 2 + f * h * 0.22
        for k in np.linspace(0, 1, 7, endpoint=False):
            s.append((1 - k) ** 2 * A + 2 * k * (1 - k) * M + k * k * P)
        N = (P + B) / 2 - f * h * 0.10 + t * h * 0.02
        for k in np.linspace(0, 1, 5, endpoint=False):
            s.append((1 - k) ** 2 * P + 2 * k * (1 - k) * N + k * k * B)
    s += [en(t) for t in np.linspace(b, 1, max(2, int((1 - b) * 160)), endpoint=False)]
    return np.array(s)


def cinta(eje, anchos, n=16, punta=True):
    """Un tubo: cola, brazo, dedo. Va por el eje con esos anchos."""
    t = tramo(eje, n)
    t = np.vstack([t, np.array(eje[-1], float)])
    w = np.interp(np.linspace(0, 1, len(t)), np.linspace(0, 1, len(anchos)), anchos)[:, None] / 2
    d = np.gradient(t, axis=0)
    m = np.c_[-d[:, 1], d[:, 0]] / (np.linalg.norm(d, axis=1)[:, None] + 1e-9)
    k = np.linspace(-math.pi / 2, math.pi / 2, 12)[1:-1, None]
    u = d[-1] / np.linalg.norm(d[-1]) * w[-1]
    fin = t[-1] + np.cos(k) * u - np.sin(k) * m[-1] * w[-1]
    return np.vstack([t + m * w, fin, (t - m * w)[::-1]])


def elipse(x, z, a, b, g=0, n=48):
    t = np.linspace(0, 2 * math.pi, n, endpoint=False)
    g = math.radians(g)
    return np.c_[x + a * np.cos(t) * math.cos(g) - b * np.sin(t) * math.sin(g), z + a * np.cos(t) * math.sin(g) + b * np.sin(t) * math.cos(g)]


def gira(p, g, en=(0, 0)):
    g = math.radians(g)
    d = np.asarray(p, float) - en
    return np.c_[d[:, 0] * math.cos(g) - d[:, 1] * math.sin(g), d[:, 0] * math.sin(g) + d[:, 1] * math.cos(g)] + en


def cola(mece=0.0):
    """Cuelga de la repisa y se mece; la punta llega tarde."""
    m = mece
    eje = [(8.6, 1.25), (9.35, 0.85), (9.62, 0.05), (9.50 + m * 0.10, -1.0), (9.18 + m * 0.34, -2.0), (9.10 + m * 0.72, -2.9), (9.55 + m * 1.08, -3.55), (10.15 + m * 1.30, -3.35 + abs(m) * 0.1)]
    return cinta(eje, (1.15, 1.10, 1.0, 0.92, 0.90, 0.95, 0.90, 0.46), 12)


def piezas(mece=0.0, ojo=0.0, pata=0.0):
    """De atrás para adelante: (nombre, contorno, tono 0-1). `ojo` 0 cerrado a 1 abierto; `pata` 0 colgando a 1 jalando el billete."""
    r = np.random.default_rng(8)
    P = []
    cuerpo = cierra([(1.5, 0.0), (1.35, 1.5), (2.3, 3.05), (3.9, 3.55), (5.3, 3.72), (6.9, 4.25), (8.3, 3.85), (9.25, 2.6), (9.45, 1.2), (9.0, 0.05)], [(9.0, 0.05), (5.0, -0.14), (1.5, 0.0)])
    P.append(('cuerpo', pelos(cuerpo, 0.20, 0.60, 26, 0.24, 0.9, r), 0.35))
    P.append(('cola', cola(mece), 0.25))
    anca = cierra([(5.15, 0.28), (5.05, 1.5), (5.75, 2.9), (7.0, 3.45), (8.2, 2.95), (8.85, 1.7), (8.6, 0.2)], [(8.6, 0.2), (7.0, -0.1), (5.15, 0.28)])
    P.append(('anca', pelos(anca, 0.05, 0.30, 12, 0.24, 0.8, r), 0.60))
    P.append(('pie', cierra([(7.6, 0.72), (6.4, 0.86), (5.2, 0.80), (4.75, 0.42), (5.0, 0.02), (6.2, -0.10), (7.9, -0.05)], [(7.9, -0.05), (8.2, 0.35), (7.6, 0.72)]), 0.78))
    brazo = [(3.05, 1.5), (3.95, 0.75), (4.12, 0.0), (4.05, -0.9), (4.0, -1.75), (4.0, -2.25)]
    P.append(('brazo', cinta(brazo, (1.2, 1.25, 1.10, 1.02, 1.10, 1.30), 12), 0.70))
    cabeza = cierra([(0.42, 0.62), (0.02, 1.35), (0.18, 2.20), (0.72, 2.72)], [(0.72, 2.72), (0.52, 3.35), (0.62, 4.02)], [(0.62, 4.02), (1.25, 3.72), (1.78, 3.16)], [(1.78, 3.16), (2.35, 3.24), (2.92, 3.10)],
                    [(2.92, 3.10), (3.55, 3.55), (4.22, 3.72)], [(4.22, 3.72), (4.22, 3.05), (3.98, 2.46)], [(3.98, 2.46), (4.42, 1.85), (4.36, 1.10), (3.86, 0.48)], [(3.86, 0.48), (3.0, 0.06), (2.1, 0.0), (1.2, 0.10), (0.42, 0.62)])
    P.append(('cabeza', cabeza, 0.55))
    return P


ANCHO_COLA = (1.15, 1.12, 1.05, 0.98, 0.94, 0.95, 0.97, 0.96, 0.90, 0.76, 0.48, 0.06)
ANCHO_BRAZO = (1.15, 1.22, 1.20, 1.16, 1.12, 1.08, 1.05, 1.04, 1.05, 1.08, 1.12, 1.18, 1.25, 1.29, 1.28, 1.17, 0.90, 0.30)


def eje_cola(m=0.0):
    if not isinstance(m, (int, float)):  # cada coyuntura llega un poco más tarde que la de arriba
        a, b, c, d, e = (float(v) for v in m)
        return [(8.5, 1.45), (9.25, 1.0), (9.60, 0.12), (9.52 + a * 0.10, -1.0), (9.18 + b * 0.34, -2.0), (9.02 + c * 0.72, -2.85), (9.22 + d * 1.05, -3.60), (9.78 + e * 1.30, -4.05 + abs(e) * 0.06), (10.45 + e * 1.50, -3.98 + abs(e) * 0.25)]
    return [(8.5, 1.45), (9.25, 1.0), (9.60, 0.12), (9.52 + m * 0.10, -1.0), (9.18 + m * 0.34, -2.0), (9.02 + m * 0.72, -2.85), (9.22 + m * 1.05, -3.60), (9.78 + m * 1.30, -4.05), (10.45 + m * 1.50, -3.98 + abs(m) * 0.1)]


H_ = [(3.05, 1.5), (3.92, 0.74)]
BRAZO = {k: np.array(H_ + v, float) for k, v in {
    'cuelga': [(4.12, 0.0), (4.05, -0.9), (4.0, -1.75), (4.0, -2.62)],
    'toca': [(4.20, -0.10), (4.42, -1.00), (5.02, -1.62), (5.85, -1.62)],       # llega a los billetes
    'empuja': [(4.22, 0.00), (4.46, -0.42), (5.00, -0.52), (5.78, -0.20)],      # y los mete debajo de la panza
    'alcanza': [(4.25, -0.10), (4.62, -0.98), (5.90, -1.50), (7.25, -1.42)],    # el que se quedó afuera
    'remata': [(4.25, 0.00), (4.62, -0.40), (5.80, -0.50), (7.05, -0.16)],
    'arriba': [(4.20, 0.10), (4.42, 0.02), (4.92, 0.20), (5.55, 0.52)],         # toma vuelo
    'sombrero': [(4.20, 0.05), (4.36, -0.34), (4.86, -0.62), (5.60, -0.66)],    # ya, ya
}.items()}


def cabeza():
    return cierra([(0.42, 0.62), (0.02, 1.30), (0.20, 2.12), (0.90, 2.84), (1.80, 3.14), (2.80, 3.10), (3.70, 2.72), (4.32, 1.95), (4.38, 1.12), (3.90, 0.48), (3.0, 0.08), (2.1, 0.02), (1.2, 0.12), (0.42, 0.62)])


def orejas():
    """Por lado: contorno, lo rosa de adentro y de dónde gira. A la derecha le falta un pedacito: es de la calle."""
    return {'izq': (cierra([(0.45, 2.0), (0.42, 3.1), (0.58, 4.10)], [(0.58, 4.10), (1.30, 3.76), (2.05, 2.90)], [(2.05, 2.90), (1.2, 2.3), (0.45, 2.0)]),
                    cierra([(0.76, 2.60), (0.68, 3.30), (0.77, 3.76)], [(0.77, 3.76), (1.20, 3.50), (1.60, 2.98)], [(1.60, 2.98), (1.15, 2.72), (0.76, 2.60)]), (1.2, 2.7)),
            'der': (cierra([(2.55, 2.95), (3.35, 3.62), (4.24, 3.90)], [(4.24, 3.90), (4.33, 3.52)], [(4.33, 3.52), (3.98, 3.30)], [(3.98, 3.30), (4.36, 3.00)], [(4.36, 3.00), (4.34, 2.5), (4.2, 1.9)], [(4.2, 1.9), (3.3, 2.3), (2.55, 2.95)]),
                    cierra([(3.05, 3.00), (3.55, 3.40), (4.04, 3.60)], [(4.04, 3.60), (3.88, 3.28), (4.06, 2.98), (4.02, 2.55)], [(4.02, 2.55), (3.5, 2.66), (3.05, 3.00)]), (3.5, 2.6))}


PARPADOS = ([(0.92, 1.74), (1.14, 1.52), (1.42, 1.44), (1.80, 1.52)], [(2.70, 1.50), (3.06, 1.40), (3.36, 1.46), (3.60, 1.66)])
OJO = cierra([(0.84, 1.76), (1.38, 1.80), (1.94, 1.66)], [(1.94, 1.66), (1.80, 1.34), (1.42, 1.20), (1.04, 1.36), (0.84, 1.76)])  # a media asta: «a mí ni me mires»
NARIZ = cierra([(2.02, 1.22), (2.25, 1.28), (2.48, 1.21)], [(2.48, 1.21), (2.37, 1.03), (2.25, 0.97), (2.12, 1.04), (2.02, 1.22)])
BOCA = ([(2.25, 0.97), (2.25, 0.80), (2.08, 0.62), (1.80, 0.68)], [(2.25, 0.97), (2.26, 0.80), (2.44, 0.62), (2.72, 0.70)])


def anca():
    return cierra([(5.15, 0.28), (5.05, 1.5), (5.75, 2.9), (7.0, 3.45), (8.2, 2.95), (8.85, 1.7), (8.6, 0.2)], [(8.6, 0.2), (7.0, -0.1), (5.15, 0.28)])


def anca_fleco(r):
    return pelos(anca(), 0.06, 0.46, 15, 0.27, 0.95, r)


def cabeza_fleco(r):
    """La cabeza con los cachetes esponjados: a tijera, mechones grandes y hacia abajo."""
    p = cabeza()
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([p, p[:1]]), axis=0), axis=1))]
    f = lambda p, x, z: (np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([p, p[:1]]), axis=0), axis=1))][np.argmin(np.linalg.norm(p - (x, z), axis=1))]) / np.sum(np.linalg.norm(np.diff(np.vstack([p, p[:1]]), axis=0), axis=1))
    p = pelos(p, f(p, 3.72, 2.70), f(p, 4.36, 1.02), 6, 0.27, 0.75, r)
    return pelos(p, f(p, 0.04, 1.02), f(p, 0.50, 2.50), 6, 0.27, -0.75, r)
