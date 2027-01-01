"""La cobija de tigre: el dibujo tejido, dormido y con un ojo abierto. tigre.py → 3d/deco/cobija-0.png y cobija-1.png"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import math
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = (AQUI_R + '3d/deco/')
W, H = 2400, 1760  # acostada, como matrimonial
q = np.random.default_rng(11)
NAR, NAR2, CAFE, NEG, CRE, ROS, VIN, VER, VER2, MOS = (226, 128, 44), (196, 92, 28), (112, 50, 26), (34, 14, 24), (250, 236, 206), (226, 128, 112), (122, 24, 40), (26, 84, 66), (16, 54, 46), (240, 178, 60)


def suave(p, n=14, cerrada=True):
    p = np.array(p, float)
    m, s = len(p), []
    for i in range(m if cerrada else m - 1):
        a, b, c, d = (p[(i + k) % m] if cerrada else p[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, n, endpoint=False):
            s.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(s)


AZUL = os.environ.get('OJO') == 'azul'  # la idea de que el tigre sea quien trae a Soma, sin aprobar


class Lienzo:
    def __init__(s):
        s.X = np.zeros((H, W, 3), np.float32)

    def ovalo_(s, x, y, a, b, c, borde=3.0, al=1.0):
        t = np.linspace(0, 2 * math.pi, 30, endpoint=False)
        s.mancha(np.c_[x + a * np.cos(t), y + b * np.sin(t)], c, borde, al, curva=False)

    def mancha(s, p, c, borde=3.0, a=1.0, curva=True):
        """Una mancha de color con la orilla despeinada, como sale en el pelo."""
        m = np.zeros((H, W), np.uint8)
        cv2.fillPoly(m, [(suave(p) if curva else np.array(p, float)).round().astype(np.int32)], 255)
        m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), borde)
        r = cv2.GaussianBlur(q.normal(size=(H // 4, W // 4)).astype(np.float32), (0, 0), 1.2)
        r = cv2.resize(r / r.std(), (W, H))
        m = np.clip((m - 0.5) * 2.4 + 0.5 + 0.20 * r * (m > 0.02) * (m < 0.98), 0, 1)[..., None] * a
        s.X = s.X * (1 - m) + np.array(c, np.float32) * m

    def degrada(s, cx, cy, rx, ry, c, a=0.6):
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        g = np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))[..., None] * a
        s.X = s.X * (1 - g) + np.array(c, np.float32) * g


L = Lienzo()
CX, CY = 1200, 640
par = lambda p: [[(CX + x, CY + y) for x, y in p], [(CX - x, CY + y) for x, y in p][::-1]]
# el monte
L.X[:] = VER2
for i in range(46):  # hojas grandes
    x, y, a, l = q.uniform(150, W - 150), q.uniform(150, 1180), q.uniform(0, 2 * math.pi), q.uniform(190, 430)
    w = l * 0.17
    e, n = np.array((math.cos(a), math.sin(a))), np.array((-math.sin(a), math.cos(a)))
    c = np.array((x, y))
    L.mancha([c, c + e * l * 0.35 + n * w, c + e * l * 0.7 + n * w * 0.8, c + e * l, c + e * l * 0.7 - n * w * 0.8, c + e * l * 0.35 - n * w], [VER, (40, 112, 84), (20, 66, 56), (70, 130, 92)][i % 4], 4)
L.degrada(CX, 240, 620, 330, MOS, 0.72)  # la luna del monte
L.mancha([(CX + 250 * math.cos(a), 262 + 250 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)], (250, 214, 130), 6, 0.9)
# el lomo, atrás
L.mancha([(560, 1180), (610, 820), (800, 600), (1060, 520), (1400, 500), (1700, 560), (1920, 720), (2040, 960), (2060, 1200)], NAR2, 5)
L.degrada(1500, 760, 460, 300, NAR, 0.7)
for i, x in enumerate((1640, 1730, 1820, 1910, 1985)):
    y = 560 + (x - 1640) ** 2 * 0.0021
    L.mancha([(x - 34, y - 12), (x + 30, y + 6), (x + 62, y + 150), (x + 30, y + 330), (x + 8, y + 330), (x + 10, y + 160)], NEG, 4)
for i, x in enumerate((780, 690, 620)):
    y = 640 + (780 - x) ** 2 * 0.006
    L.mancha([(x + 30, y - 24), (x - 26, y + 6), (x - 50, y + 150), (x - 20, y + 310), (x + 2, y + 300), (x - 4, y + 150)], NEG, 4)
# orejas
for s, p in zip((1, -1), par([(250, -250), (290, -420), (420, -470), (520, -380), (500, -220), (400, -130)])):
    L.mancha(p, NEG, 5)
for p in par([(290, -240), (325, -370), (415, -410), (475, -345), (455, -225), (385, -160)]):
    L.mancha(p, CRE, 6)
for p in par([(320, -230), (350, -320), (410, -345), (440, -300), (420, -220), (375, -175)]):
    L.mancha(p, ROS, 8, 0.75)
# la cara
L.mancha([(CX, CY - 400), (CX + 190, CY - 380), (CX + 370, CY - 260), (CX + 480, CY - 60), (CX + 520, CY + 130), (CX + 430, CY + 330), (CX + 240, CY + 450), (CX, CY + 480), (CX - 240, CY + 450), (CX - 430, CY + 330), (CX - 520, CY + 130), (CX - 480, CY - 60), (CX - 370, CY - 260), (CX - 190, CY - 380)], NAR, 5)
L.degrada(CX, CY - 170, 260, 260, (244, 156, 62), 0.75)
for p in par([(300, 40), (430, 10), (540, 130), (610, 300), (520, 300), (560, 430), (430, 400), (420, 520), (300, 430), (190, 400)]):  # los cachetes de pelo blanco
    L.mancha(p, CRE, 6, curva=False)
for p in par([(70, -130), (150, -230), (290, -210), (340, -110), (240, -60), (110, -50)]):  # lo blanco de los ojos
    L.mancha(p, CRE, 7)
L.mancha([(CX - 92, CY - 60), (CX - 70, CY - 240), (CX, CY - 290), (CX + 70, CY - 240), (CX + 92, CY - 60), (CX + 130, CY + 110), (CX, CY + 170), (CX - 130, CY + 110)], (240, 150, 60), 8, 0.9)  # el puente de la nariz
# el hocico
for p in par([(0, 130), (110, 110), (230, 170), (270, 280), (190, 380), (60, 390), (0, 330)]):
    L.mancha(p, CRE, 6)
L.mancha([(CX - 150, CY + 350), (CX + 150, CY + 350), (CX + 120, CY + 460), (CX, CY + 500), (CX - 120, CY + 460)], CRE, 6)
L.degrada(CX, CY + 420, 130, 60, (214, 186, 150), 0.6)
L.mancha([(CX - 104, CY + 108), (CX - 60, CY + 84), (CX + 60, CY + 84), (CX + 104, CY + 108), (CX + 60, CY + 182), (CX, CY + 212), (CX - 60, CY + 182)], ROS, 4)
L.mancha([(CX - 84, CY + 104), (CX + 84, CY + 104), (CX + 60, CY + 122), (CX - 60, CY + 122)], (246, 172, 150), 5, 0.8)
for p in par([(26, 168), (66, 140), (78, 160), (44, 188)]):
    L.mancha(p, NEG, 3)


def raya(p, g, c=NEG, a=1.0):
    """Una raya gorda en medio y delgada en las puntas."""
    s = suave(p, 16, False)
    t = np.gradient(s, axis=0)
    n = np.c_[-t[:, 1], t[:, 0]] / (np.linalg.norm(t, axis=1)[:, None] + 1e-6)
    w = (np.sin(np.linspace(0.12, math.pi - 0.12, len(s))) ** 0.75)[:, None] * g / 2
    L.mancha(np.r_[s + n * w, (s - n * w)[::-1]], c, 3, a, curva=False)


raya([(CX, CY + 206), (CX, CY + 300)], 16)
for p in par([(0, 296), (60, 346), (150, 330), (220, 270)]):
    raya(p, 20)
# las rayas
raya([(CX, CY - 392), (CX, CY - 250), (CX, CY - 170)], 46)
for p, g in (([(46, -360), (60, -270), (20, -200)], 30), ([(120, -372), (150, -300), (92, -232)], 42), ([(210, -350), (236, -280), (170, -230)], 40), ([(330, -262), (300, -190), (348, -120)], 40), ([(466, -70), (400, -40), (360, -56)], 44), ([(506, 60), (430, 62), (372, 30)], 46), ([(524, 180), (452, 176), (386, 128)], 46), ([(486, 290), (428, 262), (372, 212)], 40), ([(420, 378), (372, 330), (330, 290)], 34), ([(112, -40), (150, 24), (140, 80)], 24)):
    for k in par(p):
        raya(k, g)
# los bigotes y sus puntitos
for k, (y0, x1, y1) in enumerate(((210, 620, 120), (244, 660, 226), (280, 630, 340), (310, 560, 430))):
    for p in par([(150, y0), (360, (y0 + y1) / 2 - 24), (x1, y1)]):
        raya(p, 11, CRE)
for x, y in ((120, 214), (160, 236), (118, 256), (164, 282), (206, 250)):
    for p in par([(x - 9, y - 9), (x + 9, y - 9), (x + 9, y + 9), (x - 9, y + 9)]):
        L.mancha(p, CAFE, 3)
# las manos, cruzadas debajo de la barba
for s, x0 in ((1, 620), (-1, 1780)):
    L.mancha([(x0 - s * 60, 1010), (x0 + s * 200, 960), (x0 + s * 480, 1010), (x0 + s * 610, 1100), (x0 + s * 600, 1210), (x0 + s * 440, 1260), (x0 + s * 120, 1250), (x0 - s * 90, 1180)], NAR, 5)
    L.mancha([(x0 + s * 400, 1016), (x0 + s * 540, 1030), (x0 + s * 618, 1110), (x0 + s * 596, 1212), (x0 + s * 440, 1256), (x0 + s * 370, 1150)], CRE, 7)
    for k in (455, 530):
        raya([(x0 + s * k, 1252), (x0 + s * (k + 8), 1190), (x0 + s * (k - 4), 1140)], 15)
    for k in (40, 140, 240):
        raya([(x0 + s * k, 976), (x0 + s * (k + 46), 1070), (x0 + s * (k + 20), 1160)], 40)


def ojo(s, abierto):
    x = CX + s * 212
    if not abierto:
        raya([(x - 104, CY - 138), (x - 50, CY - 96), (x + 30, CY - 92), (x + 104, CY - 140)], 34)
        for k in (-60, 0, 62):
            raya([(x + k, CY - 104), (x + k * 1.25, CY - 62)], 14)
    else:  # bien pelón, para que se vea hasta atrás
        L.mancha([(x - 138, CY - 118), (x - 64, CY - 208), (x + 56, CY - 214), (x + 140, CY - 146), (x + 64, CY - 52), (x - 60, CY - 46)], NEG, 3)
        L.mancha([(x - 104, CY - 122), (x - 48, CY - 184), (x + 46, CY - 188), (x + 106, CY - 142), (x + 50, CY - 72), (x - 48, CY - 68)], (34, 112, 255) if AZUL else (255, 240, 120), 3)
        if AZUL:
            L.ovalo_(x + 2, CY - 128, 34, 30, (150, 200, 255), 8, 0.55)
        L.mancha([(x - 36, CY - 128), (x + 2, CY - 180), (x + 40, CY - 130), (x + 2, CY - 76)], NEG, 2)
        L.mancha([(x - 40, CY - 168), (x - 10, CY - 168), (x - 10, CY - 140), (x - 40, CY - 140)], (255, 255, 250), 2)


COLA = [(0.96, 1.52), (0.84, 1.80), (0.50, 1.90), (0.20, 1.66), (0.26, 1.28), (0.62, 1.02), (0.90, 0.70), (0.84, 0.24), (0.46, 0.00), (0.10, 0.12), (0.04, 0.36), (0.24, 0.44), (0.56, 0.20), (0.92, 0.02), (1.26, 0.18), (1.44, 0.62),
        (1.50, 1.00), (1.46, 0.56), (1.54, 0.14), (1.82, 0.00), (2.10, 0.24), (2.20, 0.66), (2.24, 1.00), (2.20, 0.50), (2.28, 0.10), (2.52, 0.04),
        (2.80, 0.28), (3.08, 0.56), (3.22, 0.84), (3.06, 1.02), (2.84, 0.90), (2.76, 0.52), (2.88, 0.14), (3.16, 0.00), (3.44, 0.18),
        (3.62, 0.56), (3.74, 0.92), (3.88, 0.98), (3.95, 0.70), (3.93, 0.04), (3.97, 0.52), (4.16, 0.92), (4.42, 0.98), (4.58, 0.72), (4.58, 0.28), (4.70, 0.02), (4.92, 0.10),
        (5.06, 0.40), (5.30, 0.84), (5.60, 1.00), (5.36, 0.96), (5.12, 0.66), (5.14, 0.24), (5.42, 0.00), (5.72, 0.16), (5.84, 0.56), (5.70, 0.92), (5.60, 1.00),
        (5.86, 0.78), (6.24, 0.62), (6.66, 0.34), (7.06, 0.30), (7.38, 0.70), (7.40, 1.50), (7.10, 2.62)]
AX, AY, X0, Y0 = 250, 212, 330, 1628


def cola(X):
    """La palabra, de un solo trazo: sale de la punta (la S) y acaba en el tigre."""
    K = 2
    s = suave(COLA, 40, False)
    s = np.c_[X0 + s[:, 0] * AX, Y0 - s[:, 1] * AY]
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s, axis=0), axis=1))]
    t = np.arange(0, d[-1], 3.0)
    P = np.c_[np.interp(t, d, s[:, 0]), np.interp(t, d, s[:, 1])]
    C = np.zeros((H * K // 2, W * K // 2, 3), np.uint8)
    A = np.zeros((H * K // 2, W * K // 2), np.uint8)
    n = len(P)
    g = 22 + 7 * np.clip(t / d[-1], 0, 1) ** 2  # en la punta es más delgada
    g *= np.clip(0.55 + t / 130, 0.55, 1)
    tg = np.gradient(P, axis=0)
    tg /= np.linalg.norm(tg, axis=1)[:, None]
    for k in range(0, n):  # se pinta en orden: lo que pasa después va encima
        c = tuple(int(v) for v in P[k].round())
        b = max(0, k - 16)
        cv2.circle(A, c, int(g[k] + 7), 255, -1, cv2.LINE_AA)
        cv2.circle(C, c, int(g[k] + 7), NEG, -1, cv2.LINE_AA)
        for m in range(b, k + 1):
            if m < 3:
                continue
            e = (t[m] - 30) % 104
            col = NEG if t[m] < 74 or e < 27 else NAR
            cm = tuple(int(v) for v in P[m].round())
            if m == k or m == b:
                cv2.circle(C, cm, int(g[m]), col, -1, cv2.LINE_AA)
            else:
                w = np.array((-tg[m][1], tg[m][0])) * g[m]
                a_, b_ = P[m] - w, P[m] + w
                cv2.line(C, tuple(int(v) for v in a_.round()), tuple(int(v) for v in b_.round()), col, 5, cv2.LINE_AA)
    # un lomito de luz arriba de todo el trazo
    L_ = np.zeros((H, W), np.uint8)
    cv2.polylines(L_, [(P - (3, 8)).round().astype(np.int32)], False, 255, 11, cv2.LINE_AA)
    L_ = cv2.GaussianBlur(L_, (0, 0), 5).astype(np.float32)[..., None] / 255
    C = C.astype(np.float32)
    nar = np.clip((C[..., 0] - C[..., 2] - 60) / 90, 0, 1)[..., None]
    C = C * (1 - 0.42 * L_ * nar) + np.array((255, 196, 112), np.float32) * 0.42 * L_ * nar
    # la orilla, despeinada
    r = [cv2.resize(cv2.GaussianBlur(q.normal(size=(H // 3, W // 3)).astype(np.float32), (0, 0), 1.1), (W, H)) for _ in range(2)]
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    mx, my = x + r[0] * 6.5, y + r[1] * 6.5
    C, A = cv2.remap(C, mx, my, cv2.INTER_LINEAR), cv2.remap(A, mx, my, cv2.INTER_LINEAR)
    a = (A.astype(np.float32) / 255)[..., None]
    return X * (1 - a) + C * a


def letrero():
    """La cenefa, la orilla de satín, la cola que escribe y la raya que se le cayó."""
    im = Image.fromarray(L.X.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 1276, W, H), fill=VIN)
    d.rectangle((0, 1276, W, 1296), fill=MOS)
    L.X = np.asarray(im, np.float32)
    L.X = cola(L.X)
    cx, cy = X0 + 4.22 * AX, Y0 - 1.46 * AY
    raya([(cx - 108, cy + 26), (cx - 50, cy - 30), (cx + 8, cy - 2), (cx + 58, cy + 26), (cx + 112, cy - 32)], 74, NEG)
    raya([(cx - 98, cy + 22), (cx - 48, cy - 26), (cx + 8, cy), (cx + 56, cy + 23), (cx + 102, cy - 26)], 50, NAR)
    im = Image.fromarray(L.X.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for w, c in ((84, NEG), (64, VIN), (20, MOS)):  # la orilla de satín
        d.rectangle((0, 0, W, w), fill=c); d.rectangle((0, H - w, W, H), fill=c); d.rectangle((0, 0, w, H), fill=c); d.rectangle((W - w, 0, W, H), fill=c)
    return im


base = L.X.copy()
for n, ab in ((0, (False, False)), (1, (True, False))):
    L.X = base.copy()
    ojo(-1, ab[0]); ojo(1, ab[1])
    letrero().save(D + f'cobija-{n}.png')
a = Image.open(D + 'cobija-0.png').resize((1200, 880)); b = Image.open(D + 'cobija-1.png').crop((600, 150, 1800, 1030)).resize((1200, 880))
o = Image.new('RGB', (2410, 880)); o.paste(a, (0, 0)); o.paste(b, (1210, 0)); o.resize((1600, 584)).save(D + 'hoja4.png'); print('tigre listo')
