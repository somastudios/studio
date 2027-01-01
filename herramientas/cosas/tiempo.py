"""La tarjeta de tiempo aire: el señor, en el aire, colgado de puros relojes. Abajo, lo que se raspa: no hay. → 3d/deco/aire-0.png (sin raspar) y aire-1.png"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import math

import cv2
import numpy as np
from PIL import Image

import cursiva
from dibujo import *

D = (AQUI_R + '3d/deco/')
W, H, C = 1400, 1960, 700
L = Lienzo(W, H, (238, 150, 96), 8, 0.14)
q = np.random.default_rng(12)
L.degrada(C, 300, 900, 520, (250, 206, 128), 0.9)
L.degrada(C, 1500, 900, 420, (226, 104, 70), 0.8)
for x, y, k in ((190, 420, 1.0), (1220, 640, 1.2), (150, 980, 0.9), (1240, 1120, 0.8)):  # nubes
    for a, b, r in ((-90, 20, 62), (-20, -18, 84), (66, 4, 70), (130, 26, 48)):
        L.ovalo(x + a * k, y + b * k, r * k, r * 0.72 * k, CRE, 4)
    L.mancha([(x - 150 * k, y + 24 * k), (x + 180 * k, y + 24 * k), (x + 170 * k, y + 66 * k), (x - 140 * k, y + 66 * k)], CRE, 5)
# el pueblo, allá abajo
L.mancha([(-40, 1420), (240, 1340), (560, 1400), (900, 1330), (1440, 1410), (1440, 1600), (-40, 1600)], VER, 4)
for k in range(13):
    x, y, w, h = 30 + k * 108, 1400 - 18 * math.sin(k * 1.3), 84, 70 + 26 * (k % 3)
    c = (CRE, BER, MOS, ROS)[k % 4]
    L.mancha([(x, y), (x + w, y), (x + w, y - h), (x + w / 2, y - h - 38), (x, y - h)], NEG, 2, curva=False)
    L.mancha([(x + 7, y), (x + w - 7, y), (x + w - 7, y - h + 2), (x + w / 2, y - h - 27), (x + 7, y - h + 2)], c, 2, curva=False)
    L.mancha([(x + 32, y), (x + 54, y), (x + 54, y - 38), (x + 32, y - 38)], NEG, 1, curva=False)
# los hilos de los globos, que son relojes
REL = [(400, 330, 128, 8.1, 1), (700, 218, 150, 8.1, 1), (1000, 340, 124, 2.4, 5), (536, 520, 104, 5.2, 10), (860, 528, 110, 11.5, 7), (700, 470, 96, 4.0, 2)]
M_ = (812, 716)
for x, y, r, *_ in REL:
    L.raya([(x, y + r), ((x + M_[0]) / 2 + (x - M_[0]) * 0.10, (y + M_[1]) / 2 + 24), M_], 8, NEG, punta=1.2)
for k, (x, y, r, h, m) in enumerate(REL):
    L.ovalo(x, y, r + 9, r + 9, NEG, 2); L.ovalo(x, y, r, r, (BER, VER, MOS, VIN, ROS, NAR)[k], 2); L.ovalo(x, y, r * 0.79, r * 0.79, CRE, 2)
    for i in range(12):
        a = math.radians(i * 30)
        u = np.array((math.sin(a), -math.cos(a))) * r
        L.palo([(x + u[0] * 0.60, y + u[1] * 0.60), (x + u[0] * 0.70, y + u[1] * 0.70)], r * (0.10 if i % 3 == 0 else 0.055), NEG, 1.5)
    for v, l, g in ((h, 0.36, 0.13), (m, 0.56, 0.09)):
        a = math.radians(v * 30)
        L.palo([(x, y), (x + math.sin(a) * r * l, y - math.cos(a) * r * l)], r * g, NEG, 1.5)
    L.ovalo(x, y, r * 0.09, r * 0.09, BER, 1.5)
    L.raya([(x - r * 0.62, y - r * 0.62), (x - r * 0.30, y - r * 0.83), (x + r * 0.05, y - r * 0.88)], r * 0.07, (255, 250, 236))
    L.mancha([(x - 14, y + r + 20), (x + 14, y + r + 20), (x, y + r)], NEG, 1.5, curva=False)
# él: colgado de una mano, y con la otra se agarra el sombrero
for a, b in (([(676, 1190), (640, 1290), (560, 1352)], 0), ([(752, 1190), (800, 1284), (884, 1316)], 1)):  # las piernas, pataleando
    L.palo(a, 92, NEG); L.palo(a, 74, (88, 40, 82))
    p, v = np.array(a[-1], float), np.array(a[-1], float) - np.array(a[-2], float)
    v /= np.linalg.norm(v)
    n = np.array((-v[1], v[0]))
    t = [tuple(p - v * 6), tuple(p + v * 54), tuple(p + v * 84 + n * (-50 if b == 0 else -46))]
    L.palo(t, 78, NEG); L.palo(t, 60, CRE)
    for k in (8, 34, 58):
        L.palo([tuple(p + v * k - n * 27), tuple(p + v * k + n * 27)], 12, BER, 2)
L.mancha([(622, 1010), (778, 1010), (808, 1120), (790, 1220), (700, 1240), (610, 1220), (592, 1120)], NEG, 3)
L.mancha([(632, 1018), (768, 1018), (797, 1120), (780, 1211), (700, 1230), (620, 1211), (603, 1120)], (232, 166, 54), 3)
L.mancha([(640, 1092), (760, 1092), (786, 1214), (700, 1232), (614, 1214)], VER2, 2, curva=False)
L.palo([(660, 1030), (648, 1100)], 20, VER2); L.palo([(740, 1030), (752, 1100)], 20, VER2)
b = [(756, 1040), (850, 960), (852, 850), (816, 760)]
L.palo(b, 76, NEG); L.palo(b, 59, (232, 166, 54))
b = [(640, 1036), (540, 1016), (516, 930), (566, 884)]
L.palo(b, 76, NEG); L.palo(b, 59, (232, 166, 54))
Y = 926
for s in (-1, 1):
    L.ovalo(C - 14 + s * 92, Y + 6, 23, 32, NEG); L.ovalo(C - 14 + s * 91, Y + 6, 17, 26, DUR)
F = [(0, -66), (72, -52), (93, 4), (82, 70), (44, 106), (0, 114), (-44, 106), (-82, 70), (-93, 4), (-72, -52)]
L.mancha([(C - 14 + x * 1.08, Y + y * 1.08) for x, y in F], NEG, 2.5); L.mancha([(C - 14 + x, Y + y) for x, y in F], DUR, 2.5)
for s in (-1, 1):
    L.ovalo(C - 14 + s * 60, Y + 52, 22, 15, ROS, 6, 0.8)
    L.ovalo(C - 14 + s * 41, Y, 38, 38, NEG, 2); L.ovalo(C - 14 + s * 41, Y, 30, 30, (255, 250, 236), 1.5)
    L.ovalo(C - 14 + s * 39, Y + 15, 12, 13, NEG, 1)  # viendo para abajo
    L.raya([(C - 14 + s * 16, Y - 52), (C - 14 + s * 44, Y - 62), (C - 14 + s * 76, Y - 44)], 14, NEG)
L.palo([(C - 20, Y), (C - 8, Y)], 8, NEG, 1.5)
L.ovalo(C - 14, Y + 84, 15, 17, VIN, 2)
for s in (-1, 1):
    L.mancha([(C - 14 + s, Y + 52), (C - 14 + s * 30, Y + 44), (C - 14 + s * 62, Y + 58), (C - 14 + s * 88, Y + 54), (C - 14 + s * 102, Y + 30), (C - 14 + s * 100, Y + 66), (C - 14 + s * 68, Y + 82), (C - 14 + s * 28, Y + 76), (C - 14 + s, Y + 70)], NEG, 2)
def g(p, a=9, cx=C - 14, cy=870):
    a = math.radians(a)
    return [(cx + (x - cx) * math.cos(a) - (y - cy) * math.sin(a), cy + (x - cx) * math.sin(a) + (y - cy) * math.cos(a)) for x, y in p]
L.mancha(g([(510, 874), (552, 850), (620, 858), (686, 866), (752, 858), (820, 850), (862, 874), (816, 896), (686, 902), (556, 896)]), NEG, 2.5)
L.mancha(g([(600, 868), (604, 804), (622, 758), (654, 744), (686, 760), (718, 744), (750, 758), (768, 804), (772, 868), (686, 880)]), NEG, 2.5)
L.mancha(g([(610, 856), (614, 806), (630, 768), (656, 755), (686, 772), (716, 755), (742, 768), (758, 806), (762, 856), (686, 868)]), (76, 34, 72), 3)
L.mancha(g([(602, 838), (686, 852), (770, 838), (772, 866), (686, 882), (600, 866)]), BER, 2, curva=False)
L.ovalo(812, 728, 46, 42, NEG, 2); L.ovalo(812, 728, 37, 33, DUR, 2)
for k in range(4):  # el puño, bien agarrado
    L.palo([(786 + k * 17, 712), (784 + k * 17, 740)], 24, NEG, 1.5); L.palo([(786 + k * 17, 712), (784 + k * 17, 740)], 15, DUR, 1.5)
L.ovalo(572, 874, 36, 33, NEG, 2); L.ovalo(572, 874, 27, 24, DUR, 2)
L.mancha(g([(636, 1040), (686, 1060), (736, 1040), (744, 1078), (686, 1066), (628, 1078)], 0), BER, 2)
# abajo: «Tiempo aire», nada más el apellido, y lo que se raspa
L.mancha([(0, 1470), (W, 1470), (W, H), (0, H)], VIN, 2, curva=False); L.mancha([(0, 1462), (W, 1462), (W, 1482), (0, 1482)], MOS, 2, curva=False)
caja = (150, 1560, 1250, 1830)


def escribe(t, cx, y, e, gr, col, borde=NEG, ex=1.1):
    p, s_, w = cursiva.palabra(t, [(0.14, 0.26)])
    p = p * (e * ex, -e) + (cx - w * e * ex / 2, y)
    for g_, c in ((gr + 14, borde), (gr, col)):
        if c is None:
            continue
        for k in range(len(p) - 1):
            cv2.line(L.X, tuple(int(v) for v in p[k].round()), tuple(int(v) for v in p[k + 1].round()), c, g_, cv2.LINE_AA)
    return p


def filo():
    for w_, c in ((48, NEG), (36, MOS), (11, VIN)):
        L.X[:w_] = c; L.X[-w_:] = c; L.X[:, :w_] = c; L.X[:, -w_:] = c


base = L.X.copy()
x0, y0, x1, y1 = caja
plata = np.array((196, 184, 180), np.float32)
for n in (0, 1):
    L.X = base.copy()
    cv2.rectangle(L.X, (x0 - 14, y0 - 14), (x1 + 14, y1 + 14), NEG, -1)
    cv2.rectangle(L.X, (x0, y0), (x1, y1), CRE, -1)
    p_ = escribe('mañana', (x0 + x1) / 2, y0 + 212, 104, 24, BER, None, 1.14)
    xt = (x0 + x1) / 2 - 8.3 * 104 * 1.14 / 2 + (1.98 + 1.16 + 0.66) * 104 * 1.14
    L.raya([(xt - 54, y0 + 62), (xt - 24, y0 + 40), (xt + 8, y0 + 54), (xt + 34, y0 + 66), (xt + 62, y0 + 42)], 30, BER)
    P = np.zeros((H, W), np.float32)
    P[y0:y1, x0:x1] = 1
    if n:  # raspada con una moneda, a lo bestia
        m = np.zeros((H, W), np.uint8)
        k, pts = 0, []
        for i in range(34):
            x = x0 + 50 + (x1 - x0 - 110) * i / 33
            pts.append((int(x + q.normal() * 12), int((y0 + 40 if i % 2 else y1 - 34) + q.normal() * 12)))
        for a, b in zip(pts, pts[1:]):
            cv2.line(m, a, b, 255, int(q.uniform(30, 46)))
        r = cv2.GaussianBlur(q.normal(size=(H, W)).astype(np.float32), (0, 0), 3)
        m = np.clip((cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 3) - 0.5 + 0.9 * r) * 5 + 0.5, 0, 1)
        P = P * (1 - m)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    br = 0.90 + 0.14 * np.sin((x + y) * 0.045) + 0.03 * q.normal(size=(H, W))
    dib = np.zeros((H, W), np.uint8)
    for i in range(16):
        for j in range(5):
            cv2.putText(dib, '$', (x0 + 18 + i * 70 + (j % 2) * 34, y0 + 52 + j * 54), cv2.FONT_HERSHEY_DUPLEX, 1.1, 255, 3, cv2.LINE_AA)
    pl = plata * (br * (1 - 0.16 * dib.astype(np.float32) / 255))[..., None]
    L.X = L.X * (1 - P[..., None]) + pl * P[..., None]
    filo()
    Image.fromarray(L.X.clip(0, 255).astype(np.uint8)).save(D + f'aire-{n}.png')
a = Image.open(D + 'aire-0.png').resize((700, 980)); b = Image.open(D + 'aire-1.png').resize((700, 980)); o = Image.new('RGB', (1410, 980)); o.paste(a, (0, 0)); o.paste(b, (710, 0)); o.save(D + '../gn.png'); print('tarjeta lista')
