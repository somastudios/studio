"""El decorado de la tienda: recortes y etiquetas con las cuatro tintas."""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import siluetas as S

AQUI = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(AQUI, '3d', 'deco')
os.makedirs(D, exist_ok=True)
PAPEL, DURAZNO, MOSTAZA, BERM, VINO, BOTELLA, SALVIA, CIRUELA, ROSA = (244, 231, 203), (238, 178, 132), (230, 162, 48), (212, 54, 30), (112, 28, 42), (30, 90, 76), (136, 166, 138), (44, 17, 42), (234, 156, 138)
L = os.path.join(AQUI, 'letras/node_modules/@fontsource')


def letra(n, t):
    import glob
    from io import BytesIO
    f = [x for x in glob.glob(f'{L}/{n}/files/*-latin-400-normal.woff2')]
    c = os.path.join(D, n + '.ttf')
    if not os.path.exists(c):
        import subprocess
        subprocess.run([os.environ.get('BLENDER', 'python3'), '-c', f"from fontTools.ttLib import TTFont;f=TTFont('{f[0]}');f.flavor=None;f.save('{c}')"], check=True)
    return ImageFont.truetype(c, t)


def recorte(nombre, w, h, dibuja):
    """Se pinta sobre negro y sobre blanco, y de ahí sale su transparencia."""
    S.W, S.H = w, h
    r = []
    for f in (0, 255):
        X = np.zeros((h, w, 3), np.float32) + f
        dibuja(X)
        r.append(X)
    n, b = r
    al = np.clip(1 - (b - n).mean(2) / 255, 0, 1)
    rgb = np.where(al[..., None] > 0.01, n / np.maximum(al, 0.01)[..., None], 0)
    Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8)).save(os.path.join(D, nombre + '.png'))


def dormido(X):
    S.pieza(X, [('o', 330, 250, 250, 120), [(120, 300), (560, 300), (540, 366), (150, 368)]], color=CIRUELA, s=5, letra=0.25)
    S.pieza(X, [('o', 160, 262, 96, 80), [(84, 232), (90, 140), (142, 190)], [(176, 186), (226, 138), (238, 226)]], color=CIRUELA, s=7, letra=0.2)
    S.pieza(X, [[(560, 330), (500, 384), (330, 396), (236, 372), (236, 342), (340, 354), (480, 340), (530, 290)]], color=CIRUELA, s=9, letra=0.2)
    S.pieza(X, [('c', 112, 262, 146, 268, 8), ('c', 176, 268, 210, 260, 8)], color=MOSTAZA, s=11, letra=0, orilla=0)


def sabila(X):
    for i, a in enumerate((-62, -40, -20, 2, 22, 42, 64)):
        n = 330 + 50 * math.cos(math.radians(a * 1.3))
        S.pieza(X, [[(228, 420), (232, 300), (256, 420 - n), (284, 300), (290, 420)]], color=BOTELLA if i % 2 else SALVIA, gira_en=(259, 430), ang=a, s=20 + i, letra=0.25)
    S.pieza(X, [[(150, 420), (370, 420), (352, 640), (168, 640)]], color=MOSTAZA, s=31, letra=0.7)
    S.pieza(X, [[(146, 456), (374, 452), (372, 500), (148, 504)], [(250, 470), (200, 420), (190, 470), (200, 520)], [(266, 470), (320, 420), (330, 470), (316, 522)], [(244, 486), (226, 590), (252, 580)], [(270, 486), (292, 586), (264, 582)]], color=BERM, s=33, letra=0.15)


def familia(X):
    S.pieza(X, [[(20, 20), (620, 20), (620, 500), (20, 500)]], color=VINO, s=41, letra=0.2)
    S.pieza(X, [[(64, 64), (576, 64), (576, 456), (64, 456)]], color=DURAZNO, s=42, letra=0.3, orilla=0.4)
    for x, y, k, c in ((210, 250, 1.0, CIRUELA), (370, 262, 0.94, BOTELLA), (292, 352, 0.62, BERM), (470, 360, 0.56, MOSTAZA)):
        S.pieza(X, [[(x - 74 * k, 452), (x - 62 * k, y + 76 * k), (x, y + 52 * k), (x + 62 * k, y + 76 * k), (x + 74 * k, 452)]], color=c, s=int(x), letra=0.3, orilla=0.7)
        S.pieza(X, [('o', x, y, 40 * k, 50 * k)], color=PAPEL, s=int(x) + 1, letra=0.0, orilla=0.5)
    S.pieza(X, [[(140, 214), (280, 210), (276, 228), (144, 232)], [(172, 216), (180, 168), (242, 166), (250, 214)]], color=CIRUELA, s=49, letra=0, orilla=0.5)
    S.pieza(X, [[(326, 300), (322, 220), (370, 196), (416, 222), (414, 306), (398, 240), (344, 240)]], color=CIRUELA, s=50, letra=0, orilla=0.5)


def fia(X):
    S.pieza(X, [[(18, 18), (702, 26), (694, 420), (24, 410)]], color=PAPEL, s=61, letra=0)
    im = Image.fromarray(X.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    f1, f2 = letra('shrikhand', 128), letra('shrikhand', 76)
    d.rounded_rectangle((50, 54, 668, 384), 26, outline=BERM, width=8)
    d.text((360, 180), 'Hoy no', font=f1, fill=BERM, anchor='ms')
    d.text((360, 268), 'se fía.', font=f2, fill=CIRUELA, anchor='ms')
    d.text((360, 350), 'Mañana sí.', font=f2, fill=CIRUELA, anchor='ms')
    X[:] = np.asarray(im, np.float32)


def calendario(X):
    S.pieza(X, [[(20, 20), (400, 20), (396, 510), (24, 506)]], color=PAPEL, s=71, letra=0)
    S.pieza(X, [[(20, 20), (400, 20), (400, 122), (20, 126)]], color=BERM, s=72, letra=0.15)
    im = Image.fromarray(X.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.text((210, 92), 'jueves', font=letra('shrikhand', 62), fill=PAPEL, anchor='ms')
    d.text((210, 420), '31', font=letra('abril-fatface', 300), fill=CIRUELA, anchor='ms')
    X[:] = np.asarray(im, np.float32)


if __name__ == "__main__":
    for n, w, h, f in (('dormido', 620, 420, dormido), ('sabila', 520, 660, sabila), ('familia', 640, 520, familia), ('fia', 720, 440, fia), ('calendario', 420, 530, calendario)):
        recorte(n, w, h, f)

    # las etiquetas de latas y cajas: una franja de color, su palabra y un adorno
    q = np.random.default_rng(4)
    for i, (t, a, b, fu) in enumerate((('Tornillos', MOSTAZA, CIRUELA, 'anton'), ('Hilo', BERM, PAPEL, 'shrikhand'), ('Pintura', BOTELLA, PAPEL, 'alfa-slab-one'), ('Focos', PAPEL, BERM, 'abril-fatface'), ('Jabón', ROSA, CIRUELA, 'shrikhand'), ('Café', CIRUELA, MOSTAZA, 'abril-fatface'), ('Clavos', SALVIA, CIRUELA, 'anton'), ('Listón', DURAZNO, VINO, 'alfa-slab-one'))):
        W, H = 900, 420
        im = Image.new('RGB', (W, H), a)
        d = ImageDraw.Draw(im)
        for k in range(3):  # se repite alrededor de la lata
            x = W * (k + 0.5) / 3
            d.ellipse((x - 138, 46, x + 138, 374), fill=b)
            d.ellipse((x - 124, 60, x + 124, 360), outline=a, width=6)
            f = letra(fu, 30)
            tam = int(30 * 205 / f.getlength(t))
            d.text((x, 214), t, font=letra(fu, min(tam, 96)), fill=a, anchor='mm')
            for s in (-1, 1):
                d.rectangle((x - 62, 212 + s * 74 - 4, x + 62, 212 + s * 74 + 4), fill=a)
        for y in (0, H - 24):
            d.rectangle((0, y, W, y + 24), fill=b)
        g = np.asarray(im, np.float32) * (1 + 0.06 * q.normal(size=(H, W, 1)).astype(np.float32))
        Image.fromarray(g.clip(0, 255).astype(np.uint8)).save(os.path.join(D, f'eti-{i}.png'))
    o = Image.new('RGB', (2100, 900), (150, 90, 80))
    x = 10
    for n in ('dormido', 'sabila', 'familia', 'fia', 'calendario'):
        im = Image.open(os.path.join(D, n + '.png')).resize((400, int(400 * Image.open(os.path.join(D, n + '.png')).height / Image.open(os.path.join(D, n + '.png')).width)))
        o.paste(im, (x, 10), im); x += 415
    for i in range(8):
        o.paste(Image.open(os.path.join(D, f'eti-{i}.png')).resize((250, 117)), (10 + i * 258, 760))
    o.resize((1400, 600)).save(os.path.join(D, 'hoja.png')); print('decorado listo')
