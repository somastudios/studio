"""Dibujar en plano como se teje o se imprime aquí: manchas con la orilla despeinada, rayas de punta delgada y cordones."""
import math

import cv2
import numpy as np

NAR, CAFE, NEG, CRE, ROS, VIN, VER, VER2, MOS, BER, DUR = (226, 128, 44), (112, 50, 26), (34, 14, 24), (250, 236, 206), (226, 128, 112), (122, 24, 40), (26, 84, 66), (16, 54, 46), (240, 178, 60), (206, 50, 30), (240, 184, 138)


def suave(p, n=14, cerrada=True):
    p = np.array(p, float)
    m, s = len(p), []
    for i in range(m if cerrada else m - 1):
        a, b, c, d = (p[(i + k) % m] if cerrada else p[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, n, endpoint=False):
            s.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(s)


class Lienzo:
    def __init__(s, W, H, fondo=VIN, semilla=11, despeina=0.20):
        s.W, s.H, s.q, s.de = W, H, np.random.default_rng(semilla), despeina
        s.X = np.zeros((H, W, 3), np.float32) + np.array(fondo, np.float32)
        r = cv2.GaussianBlur(s.q.normal(size=(H // 4, W // 4)).astype(np.float32), (0, 0), 1.2)
        s.r = cv2.resize(r / r.std(), (W, H))

    def mancha(s, p, c, borde=3.0, a=1.0, curva=True):
        p = (suave(p) if curva else np.array(p, float)).round().astype(np.int32)
        k = int(borde * 4 + 6)
        x0, y0 = np.maximum(p.min(0) - k, 0)
        x1, y1 = np.minimum(p.max(0) + k, (s.W, s.H))
        if x1 <= x0 or y1 <= y0:
            return
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        cv2.fillPoly(m, [p - (x0, y0)], 255)
        m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), borde)
        m = np.clip((m - 0.5) * 2.4 + 0.5 + s.de * s.r[y0:y1, x0:x1] * (m > 0.02) * (m < 0.98), 0, 1)[..., None] * a
        v = s.X[y0:y1, x0:x1]
        v[:] = v * (1 - m) + np.array(c, np.float32) * m

    def ovalo(s, x, y, a, b, c, borde=3.0, al=1.0, g=0):
        t = np.linspace(0, 2 * math.pi, 40, endpoint=False)
        g = math.radians(g)
        s.mancha(np.c_[x + a * np.cos(t) * math.cos(g) - b * np.sin(t) * math.sin(g), y + a * np.cos(t) * math.sin(g) + b * np.sin(t) * math.cos(g)], c, borde, al, curva=False)

    def degrada(s, cx, cy, rx, ry, c, a=0.6):
        y, x = np.mgrid[0:s.H, 0:s.W].astype(np.float32)
        g = np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))[..., None] * a
        s.X = s.X * (1 - g) + np.array(c, np.float32) * g

    def raya(s, p, g, c=NEG, a=1.0, punta=0.12):
        """Gorda en medio y delgada en las puntas. Con punta=1.57 queda pareja, como un palo."""
        t = suave(p, 16, False)
        d = np.gradient(t, axis=0)
        n = np.c_[-d[:, 1], d[:, 0]] / (np.linalg.norm(d, axis=1)[:, None] + 1e-6)
        w = (np.sin(np.linspace(punta, math.pi - punta, len(t))) ** 0.75)[:, None] * g / 2
        s.mancha(np.r_[t + n * w, (t - n * w)[::-1]], c, min(3, g / 6), a, curva=False)

    def palo(s, p, g, c, borde=3.0):
        """Un trazo parejo, con las puntas redondas: dedos, brazos, mangas."""
        t = suave(p, 14, False)
        d = np.gradient(t, axis=0)
        n = np.c_[-d[:, 1], d[:, 0]] / (np.linalg.norm(d, axis=1)[:, None] + 1e-6) * g / 2
        k = np.linspace(-math.pi / 2, math.pi / 2, 12)[:, None]
        u = d[-1] / np.linalg.norm(d[-1]) * g / 2
        v = -d[0] / np.linalg.norm(d[0]) * g / 2
        fin = t[-1] + np.cos(k) * u - np.sin(k) * n[-1]
        ini = t[0] + np.cos(k) * v + np.sin(k) * n[0]
        s.mancha(np.r_[t + n, fin, (t - n)[::-1], ini], c, borde, curva=False)
