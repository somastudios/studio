"""La etiqueta de la veladora: Santa Paciencia, en la línea de espera. → 3d/deco/santa.png"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import math

import numpy as np
from PIL import Image

import cursiva
from dibujo import *

D = (AQUI_R + '3d/deco/')
W, H, CX = 1400, 2000, 700
L = Lienzo(W, H, (150, 34, 38), 5, 0.14)
L.degrada(CX, 760, 560, 700, (222, 92, 40), 0.9)
for i in range(40):  # los rayos
    a = 2 * math.pi * i / 40 + 0.04
    L.mancha([(CX + 300 * math.cos(a - 0.01), 740 + 300 * math.sin(a - 0.01)), (CX + 1500 * math.cos(a - 0.034), 740 + 1500 * math.sin(a - 0.034)), (CX + 1500 * math.cos(a + 0.034), 740 + 1500 * math.sin(a + 0.034)), (CX + 300 * math.cos(a + 0.01), 740 + 300 * math.sin(a + 0.01))], MOS, 3, 0.9 if i % 2 else 0.42, curva=False)
# la aureola es el reloj
Y = 690
L.ovalo(CX, Y, 470, 470, NEG); L.ovalo(CX, Y, 456, 456, VER)
q = np.random.default_rng(3)
for _ in range(330):
    a, r, t = q.uniform(0, 6.283), q.uniform(390, 448), q.uniform(2, 6)
    L.ovalo(CX + r * math.cos(a), Y + r * math.sin(a), t, t * q.uniform(0.7, 1.2), CRE, 1.0)
L.ovalo(CX, Y, 382, 382, MOS); L.ovalo(CX, Y, 368, 368, CRE)
for h in range(12):
    a = math.radians(h * 30)
    u = np.array((math.sin(a), -math.cos(a)))
    L.palo([np.array((CX, Y)) + u * 300, np.array((CX, Y)) + u * 342], 30 if h % 3 == 0 else 17, BER if h == 8 else NEG, 2)
for h, l, g in ((8.1, 250, 26), (1.0, 336, 20)):  # las ocho y cinco
    a = math.radians(h * 30)
    u = np.array((math.sin(a), -math.cos(a)))
    L.raya([np.array((CX, Y)), np.array((CX, Y)) + u * l * 0.5, np.array((CX, Y)) + u * l], g * 1.5, NEG, punta=0.5)
# el manto
M = [(470, 690), (360, 900), (230, 1130), (150, 1420), (130, 1660), (1270, 1660), (1250, 1420), (1170, 1130), (1040, 900), (930, 690)]
L.mancha([(x + (x - CX) * 0.022, y - 8) for x, y in M], NEG, 3); L.mancha(M, VER, 4)
L.degrada(CX - 330, 1250, 170, 330, (44, 120, 92), 0.55)
for _ in range(74):  # sus lunares
    x, y = q.uniform(170, 1230), q.uniform(880, 1640)
    if abs(x - CX) < 130 + (y - 860) * 0.42 or abs(x - CX) > 330 + (y - 900) * 0.30:
        continue
    L.ovalo(x, y, 9, 9, MOS, 1.5)
A = [(620, 900), (560, 1080), (500, 1330), (450, 1660), (950, 1660), (900, 1330), (840, 1080), (780, 900)]
L.mancha([(x + (x - CX) * 0.10, y) for x, y in A], MOS, 4)
L.mancha(A, NEG, 3); L.mancha([(x - (x - CX) * 0.05, y + 4) for x, y in A], (232, 166, 54), 3)
for s in (-1, 1):  # el mandil
    L.palo([(CX + s * 96, 960), (CX + s * 118, 1240)], 30, VER2)
L.mancha([(560, 1210), (840, 1210), (900, 1660), (500, 1660)], VER2, 3, curva=False)
# el cuello y el moño
L.mancha([(630, 850), (770, 850), (780, 940), (700, 980), (620, 940)], (222, 156, 112), 4)
for s in (-1, 1):
    L.mancha([(CX, 972), (CX + s * 96, 920), (CX + s * 112, 984), (CX + s * 92, 1036)], BER, 3)
L.ovalo(CX, 974, 26, 30, VIN)
# la cara
for s in (-1, 1):
    L.ovalo(CX + s * 186, 716, 40, 56, NEG); L.ovalo(CX + s * 184, 716, 33, 48, DUR)
L.mancha([(CX, 560), (CX + 150, 590), (CX + 190, 700), (CX + 168, 830), (CX + 90, 912), (CX, 932), (CX - 90, 912), (CX - 168, 830), (CX - 190, 700), (CX - 150, 590)], NEG, 3)
L.mancha([(CX, 560), (CX + 142, 590), (CX + 181, 700), (CX + 159, 826), (CX + 84, 903), (CX, 922), (CX - 84, 903), (CX - 159, 826), (CX - 181, 700), (CX - 142, 590)], DUR, 3)
for s in (-1, 1):
    L.ovalo(CX + s * 122, 812, 44, 30, ROS, 10, 0.75)
    L.ovalo(CX + s * 84, 704, 76, 76, NEG, 2); L.ovalo(CX + s * 84, 704, 60, 60, (255, 250, 236), 2)
    L.ovalo(CX + s * 80, 674, 22, 24, NEG, 1.5); L.ovalo(CX + s * 80 - 7, 667, 6, 6, (255, 255, 255), 1)  # viendo para arriba
    L.raya([(CX + s * 30, 660), (CX + s * 84, 640), (CX + s * 140, 664)], 15, DUR)
    L.raya([(CX + s * 30, 668), (CX + s * 84, 648), (CX + s * 140, 672)], 11, NEG)
    L.raya([(CX + s * 46, 800), (CX + s * 88, 808), (CX + s * 128, 792)], 9, (196, 120, 92))  # las ojeras
    L.raya([(CX + s * 40, 604), (CX + s * 88, 612), (CX + s * 150, 642)], 26, NEG)  # las cejas, de «ay, Dios»
L.palo([(CX - 12, 700), (CX + 12, 700)], 13, NEG, 2)
for s in (-1, 1):  # el bigote
    L.mancha([(CX + s * 2, 808), (CX + s * 56, 794), (CX + s * 120, 830), (CX + s * 166, 838), (CX + s * 196, 800), (CX + s * 190, 862), (CX + s * 130, 890), (CX + s * 52, 872), (CX + s * 2, 852)], NEG, 3)
    L.raya([(CX + s * 30, 826), (CX + s * 90, 842), (CX + s * 150, 866)], 9, (92, 46, 78))
# el sombrero
L.mancha([(360, 590), (430, 548), (560, 560), (CX, 578), (840, 560), (970, 548), (1040, 590), (960, 626), (820, 636), (CX, 640), (580, 636), (440, 626)], NEG, 3)
L.mancha([(530, 584), (536, 470), (566, 372), (630, 342), (CX, 372), (770, 342), (834, 372), (864, 470), (870, 584), (CX, 604)], NEG, 3)
L.mancha([(548, 560), (552, 474), (580, 392), (634, 364), (CX, 394), (766, 364), (820, 392), (848, 474), (852, 560), (CX, 580)], (76, 34, 72), 4)
L.mancha([(534, 530), (CX, 556), (866, 530), (870, 582), (CX, 606), (530, 582)], BER, 3, curva=False)
L.raya([(400, 588), (560, 600), (CX, 612), (840, 600), (1000, 588)], 10, (96, 48, 88))
# la mano que pide tantito
L.palo([(210, 1560), (250, 1380), (318, 1230)], 190, NEG); L.palo([(214, 1556), (253, 1380), (318, 1234)], 172, (232, 166, 54))
L.palo([(286, 1216), (350, 1252)], 52, NEG); L.palo([(286, 1216), (350, 1252)], 36, CRE)
L.ovalo(340, 1120, 104, 108, NEG, 3); L.ovalo(340, 1120, 92, 96, DUR, 3)
for k, (a, b) in enumerate((((262, 1060), (300, 1140)), ((298, 1042), (344, 1136)), ((340, 1040), (388, 1128)))):  # los tres doblados
    L.palo([a, b], 62, NEG, 2); L.palo([a, b], 47, DUR, 2)
L.palo([(262, 1060), (246, 960), (288, 884), (356, 874)], 64, NEG, 2); L.palo([(262, 1060), (246, 960), (288, 884), (354, 874)], 47, DUR, 2)
L.palo([(412, 1100), (430, 1030), (396, 966)], 66, NEG, 2); L.palo([(412, 1100), (430, 1030), (398, 969)], 49, DUR, 2)
for a, b in (((430, 906), (486, 890)), ((432, 934), (492, 944)), ((414, 872), (450, 830))):  # así, tantito
    L.raya([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b], 13, NEG)
# el teléfono, en la otra oreja
T = [(914, 640), (1000, 700), (1020, 800), (980, 900), (900, 940)]
L.palo(T, 96, NEG); L.palo([(912, 640), (880, 652)], 130, NEG); L.palo([(900, 940), (868, 926)], 130, NEG)
L.palo(T, 76, BER); L.palo([(912, 640), (880, 652)], 110, BER); L.palo([(900, 940), (868, 926)], 110, BER)
L.raya([(950, 660), (1022, 730), (1030, 810), (1004, 880)], 14, (240, 120, 92))
L.palo([(1190, 1560), (1160, 1330), (1100, 1120), (1060, 960)], 180, NEG); L.palo([(1186, 1556), (1157, 1330), (1098, 1122), (1060, 964)], 162, (232, 166, 54))
L.palo([(1006, 952), (1106, 930)], 52, NEG); L.palo([(1006, 952), (1106, 930)], 36, CRE)
L.ovalo(1050, 836, 72, 92, NEG, 3); L.ovalo(1050, 836, 60, 80, DUR, 3)
for k, y in enumerate((772, 820, 868, 912)):
    L.palo([(1070, y - 6), (1006, y), (962, y - 10)], 50, NEG, 2); L.palo([(1070, y - 6), (1006, y), (964, y - 10)], 36, DUR, 2)
# abajo: su nombre de pila, y las flores
L.mancha([(0, 1640), (W, 1640), (W, H), (0, H)], VIN, 2, curva=False)
L.mancha([(0, 1632), (W, 1632), (W, 1652), (0, 1652)], MOS, 2, curva=False)
p, s_, w = cursiva.palabra('Santa', [(0.16, 0.30)])
e = 104
p = p * (e * 1.12, -e) + (CX - w * e * 1.12 / 2 - 10, 1868)
for g, c in ((34, NEG), (20, CRE)):
    for k in range(0, len(p) - 1):
        cv2.line(L.X, tuple(int(v) for v in p[k].round()), tuple(int(v) for v in p[k + 1].round()), c, g, cv2.LINE_AA)
x = CX - w * e * 1.12 / 2 - 10 + (1.20 + 1.16 + 1.42 + 0.38) * e * 1.12
for g, c in ((34, NEG), (20, CRE)):
    cv2.line(L.X, (int(x - 46), 1766), (int(x + 52), 1758), c, g, cv2.LINE_AA)
for s in (-1, 1):
    fx, fy = CX + s * 520, 1810
    for a in (30, 150, 270):
        g = math.radians(a + s * 8)
        L.raya([(fx + 50 * math.cos(g), fy + 50 * math.sin(g)), (fx + 110 * math.cos(g + 0.2), fy + 110 * math.sin(g + 0.2)), (fx + 158 * math.cos(g), fy + 158 * math.sin(g))], 74, VER)
    for r, c in ((98, NEG), (88, BER), (64, (236, 92, 60)), (44, BER), (24, VIN)):
        L.ovalo(fx + (4 if r < 70 else 0), fy - (4 if r < 70 else 0), r, r, c, 3)
for w_, c in ((52, NEG), (40, MOS), (12, VIN)):  # el filo
    L.X[:w_] = c; L.X[-w_:] = c; L.X[:, :w_] = c; L.X[:, -w_:] = c
Image.fromarray(L.X.clip(0, 255).astype(np.uint8)).save(D + 'santa.png'); print('santa lista')
