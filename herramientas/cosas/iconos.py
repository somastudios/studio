"""Las apps del señor: cada icono es un recorte con su orilla de papel. Y su fondo de pantalla: la cena, con su silla vacía."""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import math, os
import numpy as np
from PIL import Image, ImageDraw
import siluetas as S
from decorado import BERM, BOTELLA, CIRUELA, DURAZNO, MOSTAZA, PAPEL, ROSA, SALVIA, VINO, letra
from decorado2 import encima
D = (AQUI_R + 'celu/i/')
BL = (255, 250, 240)


def cuadro(a=60, b=500, r=110):
    p = []
    for cx, cy, g in ((b - r, a + r, -90), (b - r, b - r, 0), (a + r, b - r, 90), (a + r, a + r, 180)):
        p += [(cx + r * math.cos(math.radians(g + t)), cy + r * math.sin(math.radians(g + t))) for t in range(0, 91, 15)]
    return p


def icono(n, base, dibuja, s):
    S.W = S.H = 560
    r = []
    for f in (0, 255):
        X = np.zeros((560, 560, 3), np.float32) + f
        S.pieza(X, [cuadro()], color=base, s=s, letra=0.22, orilla=0.75)
        dibuja(X, s)
        r.append(X)
    ne, bl = r
    al = np.clip(1 - (bl - ne).mean(2) / 255, 0, 1)
    rgb = np.where(al[..., None] > 0.01, ne / np.maximum(al, 0.01)[..., None], 0)
    Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8)).resize((232, 232), Image.LANCZOS).save(D + n + '.webp', quality=90)


P = lambda X, f, c, s, **k: S.pieza(X, f, color=c, s=s, **{'letra': 0, 'orilla': 0.55, **k})


def mensajes(X, s):
    P(X, [[(140, 180), (190, 148), (370, 148), (424, 186), (428, 300), (384, 344), (262, 350), (190, 414), (196, 346), (146, 318)]], BL, s + 1)
    for i, x in enumerate((210, 282, 354)):
        P(X, [('o', x, 250, 24, 24)], BOTELLA, s + 2 + i, orilla=0)


def llamadas(X, s):
    P(X, [[(168, 150), (232, 140), (262, 226), (222, 262), (256, 322), (312, 356), (346, 312), (428, 342), (420, 410), (366, 430), (280, 400), (196, 320), (150, 226)]], BL, s + 1)


def notas(X, s):
    P(X, [[(62, 62), (498, 62), (500, 176), (60, 180)]], MOSTAZA, s + 1, orilla=0.3)
    for i, (y, w) in enumerate(((250, 300), (318, 240), (386, 276))):
        P(X, [('c', 130, y, 130 + w, y, 26)], CIRUELA, s + 2 + i, orilla=0)


def caja(X, s):
    P(X, [[(168, 250), (420, 224), (440, 400), (150, 424)]], MOSTAZA, s + 1)
    P(X, [[(190, 152), (404, 134), (410, 224), (182, 244)]], BL, s + 2)
    encima(X, lambda d, im: d.text((298, 192), '−300', font=letra('abril-fatface', 84), fill=BERM, anchor='mm'))
    for i, (x, y) in enumerate(((226, 296), (290, 290), (356, 284))):
        P(X, [('o', x, y, 24, 22)], VINO, s + 4 + i, orilla=0)
    P(X, [[(186, 346), (404, 330), (408, 378), (182, 394)]], VINO, s + 8, orilla=0.2)


def reloj(X, s):
    P(X, [('o', 280, 280, 168, 168)], BL, s + 1)
    for i in range(12):
        a = i * math.pi / 6
        P(X, [('o', 280 + 132 * math.sin(a), 280 - 132 * math.cos(a), 9, 9)], CIRUELA if i != 8 else BERM, s + 2 + i, orilla=0)
    P(X, [('c', 280, 280, 200, 332, 24), [(168, 322), (190, 312), (206, 342), (180, 360)]], CIRUELA, s + 20, orilla=0)
    P(X, [('c', 280, 290, 312, 168, 20)], CIRUELA, s + 21, orilla=0)
    P(X, [('o', 280, 280, 20, 20)], BERM, s + 22, orilla=0)


def calcu(X, s):
    for i, (x, y, c) in enumerate(((196, 196, BL), (364, 196, MOSTAZA), (196, 364, BL), (364, 364, BERM))):
        P(X, [[(x - 66, y - 64), (x + 66, y - 66), (x + 64, y + 66), (x - 66, y + 64)]], c, s + 1 + i, orilla=0.35)
    P(X, [('c', 160, 196, 232, 196, 20), ('c', 196, 160, 196, 232, 20), ('c', 330, 196, 398, 196, 20), ('c', 168, 336, 224, 392, 20), ('c', 224, 336, 168, 392, 20), ('c', 332, 346, 396, 346, 18), ('c', 332, 384, 396, 384, 18)], CIRUELA, s + 7, orilla=0)


def fotos(X, s):
    P(X, [('o', 372, 190, 54, 54)], MOSTAZA, s + 1)
    P(X, [[(76, 420), (216, 220), (310, 352), (366, 284), (486, 424), (470, 486), (92, 486)]], BOTELLA, s + 2)
    P(X, [[(76, 470), (180, 380), (300, 470), (290, 492), (90, 492)]], CIRUELA, s + 3, orilla=0.3)


def mapa(X, s):
    P(X, [[(74, 330), (220, 300), (330, 380), (488, 330), (484, 400), (330, 452), (210, 372), (76, 404)]], BL, s + 1, orilla=0.1)
    P(X, [[(280, 430), (196, 276), (190, 200), (232, 142), (284, 128), (338, 146), (374, 200), (366, 278)]], BERM, s + 2)
    P(X, [[(232, 214), (284, 168), (336, 214), (318, 214), (318, 262), (250, 262), (250, 214)]], BL, s + 3, orilla=0)


def fiados(X, s):
    P(X, [[(152, 118), (420, 112), (428, 446), (148, 448)]], CIRUELA, s + 1)
    P(X, [[(196, 186), (382, 182), (380, 290), (198, 294)]], BL, s + 2, orilla=0.2)
    encima(X, lambda d, im: d.text((289, 238), 'debe', font=letra('shrikhand', 74), fill=BERM, anchor='mm'))
    for i, y in enumerate((150, 220, 290, 360, 424)):
        P(X, [('c', 124, y, 182, y - 4, 16)], MOSTAZA, s + 4 + i, orilla=0)


def clima(X, s):
    for i in range(10):
        a = i * math.pi / 5
        P(X, [('c', 226 + 96 * math.cos(a), 222 + 96 * math.sin(a), 226 + 134 * math.cos(a), 222 + 134 * math.sin(a), 24)], BERM, s + 2 + i, orilla=0)
    P(X, [('o', 226, 222, 84, 84)], MOSTAZA, s + 1)
    P(X, [('o', 238, 372, 84, 68), ('o', 330, 334, 96, 88), ('o', 406, 384, 68, 58), [(190, 380), (430, 380), (436, 440), (190, 438)]], BL, s + 14)


def camara(X, s):
    P(X, [[(120, 200), (204, 196), (232, 148), (338, 146), (362, 194), (440, 198), (444, 410), (118, 414)]], BL, s + 1)
    P(X, [('o', 282, 306, 92, 92)], CIRUELA, s + 2, orilla=0.2)
    P(X, [('o', 282, 306, 52, 52)], BERM, s + 3, orilla=0)
    P(X, [('o', 262, 286, 15, 15)], BL, s + 4, orilla=0)
    P(X, [('o', 404, 236, 14, 14)], MOSTAZA, s + 5, orilla=0)


def soma(X, s):
    P(X, [('o', 280, 280, 150, 150), ('x', 280, 280, 104, 104)], BL, s + 1, orilla=0)
    P(X, [('o', 280, 280, 52, 52)], BL, s + 2, orilla=0)


def cena(ya):
    """Su mesa y su familia. Con `ya`, él en su silla."""
    S.W, S.H = 780, 1688
    X = np.zeros((1688, 780, 3), np.float32)
    y = np.linspace(0, 1, 1688)[:, None, None]
    X[:] = np.array(CIRUELA) * (1 - y) + np.array((128, 34, 44)) * y
    X *= 1 + 0.03 * S.ruido(3, 3)[..., None]
    S.pieza(X, [[(60, 560), (720, 548), (728, 1420), (52, 1430)]], color=VINO, s=801, letra=0.18)  # la ventana
    S.pieza(X, [[(96, 598), (684, 588), (690, 1390), (90, 1396)]], color=DURAZNO, s=802, letra=0.25, orilla=0.3)
    S.pieza(X, [[(360, 590), (420, 590), (424, 660), (356, 660)], [(290, 660), (490, 656), (530, 750), (246, 756)]], color=BOTELLA, s=803, letra=0.1)
    yy, xx = np.mgrid[0:1688, 0:780]
    g = np.exp(-(((xx - 390) / 260) ** 2 + ((yy - 980) / 300) ** 2))[..., None]
    X[:] = X + (np.array((255, 226, 160)) - X) * g * (0.85 if ya else 0.55)
    for px, py, k, c, pelo in ((180, 1000, 1.0, BOTELLA, 1), (318, 1044, 0.76, BERM, 2), (430, 1062, 0.70, ROSA, 3)):
        S.pieza(X, [[(px - 92 * k, 1330), (px - 78 * k, py + 110 * k), (px, py + 76 * k), (px + 78 * k, py + 110 * k), (px + 92 * k, 1330)]], color=c, s=810 + pelo, letra=0.2)
        S.pieza(X, [('o', px, py, 54 * k, 66 * k)], color=PAPEL, s=820 + pelo, letra=0)
        if pelo == 1:
            S.pieza(X, [[(px - 62, py + 40), (px - 70, py - 30), (px - 30, py - 84), (px + 34, py - 82), (px + 68, py - 24), (px + 60, py + 36), (px + 38, py - 30), (px - 34, py - 34)], ('o', px + 6, py - 92, 30, 28)], color=CIRUELA, s=831, letra=0.1, orilla=0.6)
        else:
            S.pieza(X, [[(px - 44 * k, py - 20 * k), (px - 50 * k, py - 66 * k), (px, py - 92 * k), (px + 52 * k, py - 64 * k), (px + 46 * k, py - 16 * k), (px + 20 * k, py - 44 * k), (px - 20 * k, py - 44 * k)]], color=CIRUELA if pelo == 2 else VINO, s=832 + pelo, letra=0.1, orilla=0.6)
    S.pieza(X, [[(556, 1010), (580, 1006), (584, 1330), (560, 1330)], [(650, 1008), (674, 1010), (670, 1330), (646, 1330)], [(560, 1040), (668, 1036), (668, 1070), (562, 1074)], [(562, 1110), (666, 1106), (666, 1136), (562, 1140)], [(560, 1176), (668, 1172), (668, 1200), (560, 1204)]], color=CIRUELA, s=841, letra=0.1, orilla=0.7)  # su silla
    if ya:
        px, py = 618, 1000
        S.pieza(X, [[(px - 84, 1330), (px - 76, py + 112), (px, py + 78), (px + 76, py + 112), (px + 86, 1330)]], color=MOSTAZA, s=871, letra=0.2)
        S.pieza(X, [[(px - 42, 1330), (px - 36, py + 150), (px + 36, py + 150), (px + 44, 1330)], ('c', px - 34, py + 152, px - 44, py + 96, 12), ('c', px + 34, py + 152, px + 44, py + 96, 12)], color=BOTELLA, s=872, letra=0.1, orilla=0.5)
        S.pieza(X, [('o', px, py, 54, 66)], color=PAPEL, s=873, letra=0)
        S.pieza(X, [[(px - 92, py - 24), (px - 30, py - 40), (px + 30, py - 42), (px + 90, py - 30), (px + 60, py - 12), (px - 60, py - 8)], [(px - 52, py - 30), (px - 44, py - 104), (px + 4, py - 92), (px + 46, py - 106), (px + 50, py - 32)]], color=CIRUELA, s=874, letra=0.1)
        S.pieza(X, [[(px - 52, py - 36), (px - 50, py - 58), (px + 49, py - 60), (px + 51, py - 38)]], color=BERM, s=875, letra=0, orilla=0.1)
    S.pieza(X, [[(84, 1236), (700, 1222), (712, 1330), (74, 1342)]], color=PAPEL, s=842, letra=0.0)
    S.pieza(X, [[(84, 1300), (704, 1288), (716, 1420), (66, 1432)]], color=BERM, s=843, letra=0.15)
    S.pieza(X, [('o', 512, 1214, 62, 42), [(452, 1198), (572, 1194), (566, 1256), (460, 1260)]], color=SALVIA, s=844, letra=0.1)
    S.pieza(X, [('c', 444, 1196, 580, 1191, 18), ('o', 512, 1176, 14, 11)], color=VINO, s=845, letra=0)
    for i, x in enumerate((176, 318, 420, 634)):
        S.pieza(X, [('o', x, 1256, 56, 19)], color=BL, s=850 + i, letra=0, orilla=0.4)
    for i, (x, h) in enumerate(((494, 0), (522, 18)) if not ya else ((494, 0), (522, 18), (250, 20), (276, 2), (690, 10))):
        S.pieza(X, [('c', x, 1140 - h, x + 12, 1100 - h, 11), ('c', x + 12, 1100 - h, x - 4, 1064 - h, 11), ('c', x - 4, 1064 - h, x + 10, 1028 - h, 11)], color=BL, s=860 + i, letra=0, orilla=0)
    Image.fromarray(X.clip(0, 255).astype(np.uint8)).save(D + ('cena-ya' if ya else 'cena') + '.webp', quality=86)


if __name__ == '__main__':
    for i, (n, b, f) in enumerate((('mensajes', BOTELLA, mensajes), ('llamadas', SALVIA, llamadas), ('notas', BL, notas), ('caja', VINO, caja), ('reloj', CIRUELA, reloj), ('calcu', DURAZNO, calcu), ('fotos', ROSA, fotos), ('mapa', SALVIA, mapa), ('fiados', MOSTAZA, fiados), ('clima', DURAZNO, clima), ('camara', VINO, camara), ('soma', (28, 104, 255), soma))):
        if not os.path.exists(D + n + '.webp'):
            icono(n, b, f, 700 + i * 31)
    for ya in (False, True):
        cena(ya)
    o = Image.new('RGB', (232 * 6 + 400, 860), (60, 24, 50))
    for i, n in enumerate(('mensajes', 'llamadas', 'notas', 'caja', 'reloj', 'calcu', 'fotos', 'mapa', 'fiados', 'clima', 'camara', 'soma')):
        im = Image.open(D + n + '.webp'); o.paste(im, (i % 6 * 232, i // 6 * 240 + 20), im)
    c = Image.open(D + 'cena.webp').resize((397, 860)); o.paste(c, (232 * 6, 0)); o.save(D + '../hoja.png'); print('apps listas')
