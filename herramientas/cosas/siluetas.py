"""«Tú», sin cara: recortes negros de periódico, uno por negocio, con tres dibujos cada uno. siluetas.py [cuáles]"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
W, H = 720, 1560
ROJO, CREMA, NEGRO = (206, 34, 24), (240, 228, 204), (22, 19, 18)
NEG = np.asarray(Image.open(os.path.join(AQUI, 'hoja-i2.png')).convert('L').resize((1500, 2250)), np.float32) / 255
SUAVE = {}


def ruido(s, celda):
    q = np.random.default_rng(s)
    g = q.uniform(-1, 1, (H // celda + 2, W // celda + 2)).astype(np.float32)
    return np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC))


def gira(p, c, a):
    a = math.radians(a)
    return [((x - c[0]) * math.cos(a) - (y - c[1]) * math.sin(a) + c[0], (x - c[0]) * math.sin(a) + (y - c[1]) * math.cos(a) + c[1]) for x, y in p]


def pieza(lienzo, formas, color='negro', gira_en=None, ang=0, mueve=(0, 0), s=1, letra=0.55, orilla=1.0):
    """Un recorte: `formas` son polígonos, ('o', cx, cy, rx, ry) o ('c', x0, y0, x1, y1, grueso). Se rasga distinto con cada `s`."""
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    f_ = lambda p: [(x + mueve[0], y + mueve[1]) for x, y in (gira(p, gira_en, ang) if gira_en else p)]
    for f in formas:
        if f[0] == 'o':
            _, cx, cy, rx, ry = f
            d.polygon(f_([(cx + rx * math.cos(t), cy + ry * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 22)]), fill=255)
        elif f[0] == 'x':  # un hueco
            _, cx, cy, rx, ry = f
            d.polygon(f_([(cx + rx * math.cos(t), cy + ry * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 18)]), fill=0)
        elif f[0] == 'c':
            _, x0, y0, x1, y1, g = f
            n = math.hypot(x1 - x0, y1 - y0)
            nx, ny = -(y1 - y0) / n * g / 2, (x1 - x0) / n * g / 2
            d.polygon(f_([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]), fill=255)
        else:
            d.polygon(f_(f), fill=255)
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(9)), np.float32) / 255
    cerca = np.asarray(m.filter(ImageFilter.MaxFilter(21)), np.float32) / 255
    n = ruido(s, 9) * 0.20 + ruido(s + 50, 34) * 0.16
    fuera = np.clip((a + n * 0.55 - 0.36) * 9, 0, 1) * cerca
    dentro = np.clip((a + n * 0.8 - 0.36 - 0.34 * orilla) * 9, 0, 1) * cerca
    # la sombra
    so = np.asarray(Image.fromarray((fuera * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(13)), np.float32) / 255
    so = np.roll(so, (16, 9), (0, 1))
    lienzo *= (1 - 0.50 * so * (1 - fuera))[..., None]
    q = np.random.default_rng(s * 7 + 3)
    x0, y0 = int(q.integers(0, 1500 - W)), int(q.integers(0, 2250 - H))
    t = NEG[y0:y0 + H, x0:x0 + W]
    grano = 1 + 0.05 * ruido(s + 9, 3)[..., None]
    if color == 'negro':
        tinta = np.array(NEGRO, np.float32) + (1 - t)[..., None] * (np.array(CREMA, np.float32) - NEGRO) * letra
    elif color == 'crema':
        tinta = np.array(CREMA, np.float32) * (0.25 + 0.75 * t[..., None]) if letra else np.array(CREMA, np.float32)[None, None] * np.ones((H, W, 1), np.float32)
    else:
        tinta = np.array(color, np.float32) * (1 - 0.35 * letra * (1 - t))[..., None]
    fibra = np.array((250, 245, 233), np.float32) * grano
    lienzo[:] = lienzo * (1 - fuera[..., None]) + fibra * fuera[..., None]
    lienzo[:] = lienzo * (1 - dentro[..., None]) + tinta * grano * dentro[..., None]


CAB = [(246, 430), (262, 330), (318, 276), (402, 270), (462, 320), (484, 420), (470, 540), (420, 628), (352, 642), (286, 592)]
TOR = [(150, 790), (272, 716), (452, 712), (580, 780), (650, 1120), (700, 1600), (30, 1600), (86, 1120)]


def barberia(L, k):
    s = 10 + k
    pieza(L, [TOR], s=s, letra=0.35)
    pieza(L, [[(150, 800), (70, 960), (40, 1180), (150, 1210), (196, 990)]], s=s + 20, letra=0.5)  # el brazo de acá
    pieza(L, [CAB], s=s + 3)
    pieza(L, [[(228, 420), (214, 300), (262, 196), (372, 140), (498, 150), (560, 214), (520, 262), (566, 300), (478, 346), (380, 322), (300, 350), (262, 440)]], s=s + 4, letra=0.25)  # el copete
    pieza(L, [[(560, 800), (640, 850), (706, 760), (700, 640), (604, 612), (590, 700)]], s=s + 5)
    a = (26, 9, 17)[k]
    for g in (-1, 1):
        pieza(L, [[(596, 560), (632, 560), (622, 380), (604, 190), (590, 380)], ('o', 596 - g * 30, 648, 50, 62), ('x', 596 - g * 30, 648, 25, 36)], color='crema', gira_en=(612, 540), ang=g * a, s=s + 7 + g, letra=0.0)


def taller(L, k):
    s = 110 + k
    a = (-10, 8, -2)[k]
    pieza(L, [[(560, 1000), (612, 1000), (600, 300), (664, 232), (676, 130), (618, 70), (622, 160), (582, 190), (540, 160), (548, 70), (486, 130), (500, 232), (566, 300)]], color='crema', gira_en=(590, 930), ang=a, s=s + 2, letra=0.0)  # la llave
    pieza(L, [TOR], s=s, letra=0.35)
    pieza(L, [CAB], s=s + 3)
    pieza(L, [[(240, 400), (250, 290), (320, 226), (420, 226), (484, 290), (496, 384), (420, 372), (300, 380), (170, 424), (96, 420), (112, 372), (226, 344)]], s=s + 4, letra=0.25)  # la cachucha
    pieza(L, [[(560, 790), (676, 900), (690, 1010), (610, 1060), (500, 980), (474, 900)]], s=s + 5)
    pieza(L, [[(150, 800), (62, 980), (66, 1180), (170, 1190), (206, 1000)]], s=s + 6)


def vete(L, k):
    s = 210 + k
    pieza(L, [TOR], s=s, letra=0.35)
    pieza(L, [CAB, ('o', 418, 236, 82, 76)], s=s + 3)  # con su chongo
    col = (-22, 20, 0)[k]
    pieza(L, [('c', 560, 1120, 660, 930, 44)], color='crema', gira_en=(560, 1120), ang=col, s=s + 2, letra=0.5)  # la cola
    b = (0, -10, 4)[k]
    pieza(L, [[(180, 1000), (300, 900), (480, 930), (590, 1060), (570, 1250), (420, 1310), (230, 1270), (160, 1140)]], color='crema', s=s + 4, letra=0.6)  # el perro
    pieza(L, [[(300, 900), (330, 790), (280, 690), (200, 668), (150, 700), (70, 742), (64, 796), (130, 826), (180, 880), (216, 980)], [(284, 690), (350, 700), (378, 800), (350, 868), (306, 800)]], color='crema', gira_en=(260, 920), ang=b, s=s + 5, letra=0.6)
    pieza(L, [('o', 206, 742, 15, 18), ('o', 84, 756, 24, 20)], gira_en=(260, 920), ang=b, s=s + 6, letra=0, orilla=0.1)
    pieza(L, [[(150, 800), (40, 1000), (60, 1210), (330, 1260), (350, 1170), (190, 1110), (196, 1000)]], s=s + 7)
    pieza(L, [[(580, 790), (690, 1000), (660, 1180), (430, 1200), (420, 1110), (560, 1060), (540, 960)]], s=s + 8)


def gym(L, k):
    s = 310 + k
    y = (0, -46, -8)[k]
    pieza(L, [TOR], s=s, letra=0.35)
    for g in (-1, 1):
        x = lambda v: 360 + g * v
        pieza(L, [[(x(210), 800), (x(130), 760), (x(176), 560 + y * 0.5), (x(214), 300 + y), (x(300), 306 + y), (x(286), 580 + y * 0.5)]], s=s + 5 + g)
    pieza(L, [('c', -30, 268 + y, 750, 268 + y, 34)], s=s + 1, letra=0)
    for x in (34, 686):
        pieza(L, [('o', x, 268 + y, 70, 214)], color=ROJO, s=s + 2 + x, letra=0.8)
        pieza(L, [('o', x + (62 if x < 300 else -62), 268 + y, 36, 138)], s=s + 9 + x, letra=0.3)
    pieza(L, [CAB, [(244, 372), (488, 372), (486, 414), (244, 414)]], mueve=(0, 30), s=s + 3)
    pieza(L, [[(240, 392), (262, 384), (470, 380), (490, 390), (488, 424), (250, 430)]], color=ROJO, mueve=(0, 18), s=s + 4, letra=0)  # la banda


def idea(L, k):
    s = 410 + k
    on = k != 1
    if on:  # el resplandor
        y, x = np.mgrid[0:H, 0:W]
        g = np.exp(-(((x - 360) / 420) ** 2 + ((y - 420) / 430) ** 2) * 1.5)[..., None]
        L[:] = L * (1 - 0.55 * g) + np.array((255, 214, 130), np.float32) * 0.55 * g
    pieza(L, [TOR], s=s, letra=0.35)
    pieza(L, [[(300, 640), (420, 640), (414, 700), (396, 742), (324, 742), (306, 700)], ('c', 292, 664, 428, 652, 16), ('c', 296, 700, 424, 688, 16)], s=s + 1, letra=0)
    pieza(L, [('o', 360, 410, 190, 200), [(226, 520), (494, 520), (430, 648), (290, 648)]], color=(255, 226, 150) if on else NEGRO, s=s + 2, letra=0)
    pieza(L, [('c', 318, 640, 300, 470, 11), ('c', 300, 470, 340, 400, 11), ('c', 340, 400, 360, 470, 11), ('c', 360, 470, 380, 400, 11), ('c', 380, 400, 420, 470, 11), ('c', 420, 470, 402, 640, 11)], color=(196, 60, 20) if on else CREMA, s=s + 3, letra=0, orilla=0.0)
    pieza(L, [[(348, 760), (380, 760), (400, 800), (376, 1010), (362, 1060), (346, 1010), (326, 800)]], color=ROJO, s=s + 4, letra=0.5)  # la corbata


TODAS = {'barberia': (barberia, ROJO), 'taller': (taller, CREMA), 'vete': (vete, ROJO), 'gym': (gym, CREMA), 'idea': (idea, (150, 20, 14))}
if __name__ == '__main__':
    for n in (sys.argv[1].split(',') if len(sys.argv) > 1 else TODAS):
        f, fondo = TODAS[n]
        for k in range(3):
            L = np.ones((H, W, 3), np.float32) * np.array(fondo, np.float32)
            L *= 1 + 0.035 * ruido(900 + k, 3)[..., None] + 0.03 * ruido(950, 120)[..., None]
            f(L, k)
            Image.fromarray(L.clip(0, 255).astype(np.uint8)).save(os.path.join(AQUI, 'siluetas', f'{n}-{k}.png'))
    print('listas')
