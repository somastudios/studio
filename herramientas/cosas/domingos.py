"""La tapa de la lata de galletas: el domingo que no ha tenido. → 3d/deco/tapa.png"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import math

import numpy as np
from PIL import Image

from dibujo import *

D = (AQUI_R + '3d/deco/')
N, C = 1500, 750
AGUA, AGUA2, AGUA3 = (64, 148, 122), (46, 122, 102), (124, 186, 156)
L = Lienzo(N, N, (246, 190, 120), 9, 0.14)
q = np.random.default_rng(6)
L.degrada(C, 420, 700, 420, (250, 214, 130), 0.9)
L.ovalo(C + 330, 330, 168, 168, BER, 3); L.ovalo(C + 330, 330, 150, 150, (232, 84, 44), 3)
# el cerro y el agua
L.mancha([(-60, 640), (200, 470), (420, 560), (640, 430), (900, 560), (1180, 470), (1560, 620), (1560, 760), (-60, 760)], (196, 96, 52), 4)
L.mancha([(-60, 690), (260, 590), (560, 640), (980, 580), (1300, 640), (1560, 600), (1560, 800), (-60, 800)], VER, 4)
L.mancha([(-20, 700), (N + 20, 700), (N + 20, N + 20), (-20, N + 20)], AGUA, 3, curva=False)
L.degrada(C + 330, 860, 260, 260, (244, 214, 140), 0.55)
for i in range(44):
    y = 730 + (i / 44) ** 1.25 * 760
    x, w = q.uniform(-40, N), q.uniform(90, 250) * (0.6 + i / 50)
    L.raya([(x, y), (x + w * 0.3, y - 12), (x + w * 0.6, y + 8), (x + w, y - 4)], 9 + i * 0.28, AGUA3 if i % 3 else AGUA2)
# la cámara de llanta: la mitad de atrás
def aro(a0, a1, rx, ry, g, c, cx=C, cy=980):
    t = np.linspace(math.radians(a0), math.radians(a1), 26)
    L.palo(list(np.c_[cx + rx * np.cos(t), cy + ry * np.sin(t)][::2]), g, c)
L.ovalo(C, 1120, 620, 190, AGUA2, 14, 0.8)
aro(178, 362, 440, 190, 214, NEG); aro(184, 356, 440, 186, 150, (62, 34, 58))
aro(196, 262, 452, 214, 26, (116, 78, 104))
# él: la panza con su camiseta
L.mancha([(C - 236, 800), (C + 236, 800), (C + 306, 960), (C + 250, 1110), (C, 1160), (C - 250, 1110), (C - 306, 960)], NEG, 3)
L.mancha([(C - 222, 812), (C + 222, 812), (C + 290, 960), (C + 238, 1100), (C, 1146), (C - 238, 1100), (C - 290, 960)], CRE, 3)
for k in range(-4, 5):
    L.raya([(C + k * 46, 850), (C + k * 62, 960), (C + k * 52, 1090)], 8, (222, 200, 164))
L.ovalo(C, 1006, 13, 18, (206, 176, 140), 2)
L.mancha([(C - 120, 790), (C + 120, 790), (C + 84, 872), (C, 896), (C - 84, 872)], DUR, 3)
for x, y in ((-36, 842), (-8, 858), (24, 846), (44, 830), (-58, 826), (8, 834)):
    L.raya([(C + x, y), (C + x + 7, y + 12), (C + x + 3, y + 22)], 7, NEG)
# los brazos, recargados en la llanta
for s in (-1, 1):
    b = [(C + s * 222, 838), (C + s * 372, 866), (C + s * 470, 960), (C + s * 540, 1040 if s < 0 else 930)]
    L.palo(b, 116, NEG); L.palo(b, 98, DUR)
L.ovalo(C - 556, 1062, 62, 50, NEG); L.ovalo(C - 556, 1062, 52, 41, DUR)
for k in range(4):
    a = [(C - 590 + k * 25, 1084), (C - 596 + k * 25, 1128 + (k % 2) * 8)]
    L.palo(a, 32, NEG, 2); L.palo(a, 21, DUR, 2)
# en la otra mano, el agua de jamaica
V = [(C + 486, 700), (C + 640, 700), (C + 618, 930), (C + 508, 930)]
L.mancha([(x + (x - C - 563) * 0.12, y + (10 if y > 800 else -8)) for x, y in V], NEG, 2, curva=False); L.mancha(V, (250, 240, 222), 2, curva=False)
L.mancha([(C + 494, 760), (C + 632, 760), (C + 614, 922), (C + 512, 922)], (186, 30, 52), 2, curva=False)
L.mancha([(C + 494, 760), (C + 632, 760), (C + 630, 778), (C + 496, 778)], (222, 84, 92), 2, curva=False)
L.palo([(C + 590, 860), (C + 640, 660), (C + 690, 640)], 24, NEG, 2); L.palo([(C + 590, 860), (C + 640, 660), (C + 690, 640)], 14, MOS, 2)
for k in range(4):
    y = 806 + k * 32
    L.palo([(C + 478, y), (C + 560, y + 4)], 44, NEG, 2); L.palo([(C + 480, y), (C + 558, y + 4)], 31, DUR, 2)
# la cara: lentes oscuros y sonrisa debajo del bigote
Y = 650
for s in (-1, 1):
    L.ovalo(C + s * 178, Y + 24, 38, 52, NEG); L.ovalo(C + s * 176, Y + 24, 31, 44, DUR)
F = [(0, -130), (140, -104), (182, 6), (160, 132), (86, 204), (0, 222), (-86, 204), (-160, 132), (-182, 6), (-140, -104)]
L.mancha([(C + x * 1.045, Y + y * 1.045) for x, y in F], NEG, 3); L.mancha([(C + x, Y + y) for x, y in F], DUR, 3)
for s in (-1, 1):
    L.ovalo(C + s * 118, Y + 104, 42, 28, ROS, 10, 0.8)
    L.ovalo(C + s * 80, Y + 8, 76, 68, NEG, 2); L.ovalo(C + s * 80, Y + 8, 62, 54, (72, 32, 66), 2)
    L.raya([(C + s * 80 - 34, Y + 24), (C + s * 80 - 6, Y - 6), (C + s * 80 + 14, Y - 30)], 20, (176, 120, 150))
L.palo([(C - 10, Y), (C + 10, Y)], 14, NEG, 2)
L.mancha([(C - 74, Y + 138), (C, Y + 152), (C + 74, Y + 138), (C + 44, Y + 184), (C, Y + 196), (C - 44, Y + 184)], VIN, 2)
L.mancha([(C - 62, Y + 142), (C, Y + 154), (C + 62, Y + 142), (C + 52, Y + 160), (C, Y + 168), (C - 52, Y + 160)], (255, 250, 238), 2)
for s in (-1, 1):
    L.mancha([(C + s * 2, Y + 102), (C + s * 56, Y + 86), (C + s * 122, Y + 116), (C + s * 170, Y + 112), (C + s * 200, Y + 64), (C + s * 200, Y + 130), (C + s * 134, Y + 166), (C + s * 52, Y + 156), (C + s * 2, Y + 142)], NEG, 3)
    L.raya([(C + s * 30, Y + 118), (C + s * 90, Y + 130), (C + s * 152, Y + 138)], 9, (92, 46, 78))
# el sombrero, de ladito
def g(p, a=-7, cx=C, cy=540):
    a = math.radians(a)
    return [(cx + (x - cx) * math.cos(a) - (y - cy) * math.sin(a), cy + (x - cx) * math.sin(a) + (y - cy) * math.cos(a)) for x, y in p]
L.mancha(g([(410, 548), (480, 506), (610, 518), (C, 536), (890, 518), (1020, 506), (1090, 548), (1010, 584), (870, 594), (C, 598), (630, 594), (490, 584)]), NEG, 3)
L.mancha(g([(580, 542), (586, 428), (616, 330), (680, 300), (C, 330), (820, 300), (884, 330), (914, 428), (920, 542), (C, 562)]), NEG, 3)
L.mancha(g([(598, 518), (602, 432), (630, 350), (684, 322), (C, 352), (816, 322), (870, 350), (898, 432), (902, 518), (C, 538)]), (76, 34, 72), 4)
L.mancha(g([(584, 488), (C, 514), (916, 488), (920, 540), (C, 564), (580, 540)]), BER, 3, curva=False)
# la mitad de enfrente de la llanta, y las patas con calcetines
aro(2, 178, 440, 196, 214, NEG); aro(5, 175, 440, 192, 166, (62, 34, 58)); aro(24, 84, 446, 166, 24, (116, 78, 104))
L.palo([(C - 300, 1170), (C - 270, 1214)], 20, MOS, 2)
for s, (a, b, p) in ((1, ((C - 120, 1060), (C - 60, 1190), (C + 26, 1276))), (-1, ((C + 130, 1060), (C + 76, 1200), (C - 24, 1300)))):
    L.palo([a, b], 124, NEG); L.palo([a, b], 106, DUR)
    c = np.array(p) + np.array((s * 64, 34))
    t = [((b[0] + a[0]) / 2 * 0.35 + b[0] * 0.65, (b[1] + a[1]) / 2 * 0.35 + b[1] * 0.65), b, p, tuple(c)]
    L.palo(t, 130, NEG); L.palo(t, 112, CRE)
    u = suave(t, 14, False)
    d = np.gradient(u, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]
    for k in (1, 7, 24, 31, 38):
        n = np.array((-d[k][1], d[k][0])) * 50
        L.palo([u[k] - n, u[k] + n], 17, BER, 2)
for i in range(7):  # las ondas que hace
    a = i / 6
    L.raya([(C - 660 + i * 190, 1330 + 30 * math.sin(i * 2)), (C - 600 + i * 190, 1312 + 30 * math.sin(i * 2)), (C - 520 + i * 190, 1334 + 30 * math.sin(i * 2))], 15, CRE)
# el filo de la tapa
y, x = np.mgrid[0:N, 0:N]
d = np.hypot(x - C, y - C)
for r0, c in ((C + 400, VIN), (C - 74, MOS), (C - 54, NEG), (C - 40, VIN)):
    pass
for a, b, c in ((664, 682, MOS), (682, 1200, VIN)):
    L.X[(d >= a) & (d < b)] = c
for k in range(48):  # las galletitas de la orilla
    a = 2 * math.pi * k / 48
    L.ovalo(C + 714 * math.cos(a), C + 714 * math.sin(a), 19, 19, NEG, 1.5); L.ovalo(C + 714 * math.cos(a), C + 714 * math.sin(a), 15, 15, MOS if k % 2 else CRE, 1.5)
Image.fromarray(L.X.clip(0, 255).astype(np.uint8)).save(D + 'tapa.png'); print('tapa lista')
