"""«Sueño»: las pijamas de las letras, los cuadros de la colcha y las etiquetas de la lata."""
import math
import os

import numpy as np
from PIL import Image, ImageDraw

import siluetas as S
from decorado import BERM, BOTELLA, CIRUELA, D, DURAZNO, MOSTAZA, PAPEL, ROSA, SALVIA, VINO, letra, recorte
from decorado2 import encima

q = np.random.default_rng(21)
NOCHE = (64, 24, 62)
CREMA = (252, 244, 226)


def tela(nombre, base, dibuja=None, n=700, puntada=None):
    """Un pedazo de papel estampado como tela; `puntada` le cose la orilla."""
    K = 2
    im = Image.new('RGB', (n * K, n * K), base)
    d = ImageDraw.Draw(im)
    if dibuja:
        dibuja(d, n * K)
    if puntada:
        m, p = int(n * K * 0.055), int(n * K * 0.088)
        for lado in range(4):
            for i in range(11):
                a = m + i * p
                seg = [(a, m, a + p * 0.58, m), (a, n * K - m, a + p * 0.58, n * K - m), (m, a, m, a + p * 0.58), (n * K - m, a, n * K - m, a + p * 0.58)][lado]
                j = q.uniform(-4, 4, 4)
                d.line([seg[0] + j[0], seg[1] + j[1], seg[2] + j[2], seg[3] + j[3]], fill=puntada, width=int(n * K * 0.013))
    im = im.resize((n, n), Image.LANCZOS)
    g = np.asarray(im, np.float32)
    g *= 1 + 0.045 * q.normal(size=(n, n, 1)).astype(np.float32)
    Image.fromarray(g.clip(0, 255).astype(np.uint8)).save(os.path.join(D, nombre + '.png'))


def rayas(c, k, ancho=0.5, ang=0):
    def f(d, n):
        p = n / k
        for i in range(-k * 2, k * 3):
            x, s = i * p, math.tan(math.radians(ang)) * n
            d.polygon([(x, 0), (x + p * ancho, 0), (x + p * ancho + s, n), (x + s, n)], fill=c)
    return f


def bolitas(c, k, t=0.24):
    def f(d, n):
        p = n / k
        for j in range(k + 1):
            for i in range(k + 1):
                x, y = (i + 0.5 * (j % 2)) * p, (j + 0.5) * p
                d.ellipse((x - p * t, y - p * t, x + p * t, y + p * t), fill=c)
    return f


def cuadros(c, c2, k):
    def f(d, n):
        p = n / k
        for i in range(k):
            d.rectangle((i * p + p * 0.30, 0, i * p + p * 0.62, n), fill=c)
        for i in range(k):
            d.rectangle((0, i * p + p * 0.30, n, i * p + p * 0.62), fill=c)
        for i in range(k):
            for j in range(k):
                d.rectangle((i * p + p * 0.30, j * p + p * 0.30, i * p + p * 0.62, j * p + p * 0.62), fill=c2)
    return f


def flores(c, centro, k):
    def f(d, n):
        p = n / k
        for j in range(k + 1):
            for i in range(k + 1):
                x, y = (i + 0.5 * (j % 2)) * p, (j + 0.5) * p
                for a in range(5):
                    g = a * 2 * math.pi / 5 + i + j
                    u, v = x + p * 0.17 * math.cos(g), y + p * 0.17 * math.sin(g)
                    d.ellipse((u - p * 0.12, v - p * 0.12, u + p * 0.12, v + p * 0.12), fill=c)
                d.ellipse((x - p * 0.09, y - p * 0.09, x + p * 0.09, y + p * 0.09), fill=centro)
    return f


def picos(c, k):
    def f(d, n):
        p = n / k
        for j in range(k):
            for i in range(k + 1):
                d.polygon([(i * p, j * p + p * 0.9), (i * p + p * 0.5, j * p + p * 0.1), (i * p + p, j * p + p * 0.9)], fill=c)
    return f


tela('pij-S', CREMA, rayas(BERM, 7, 0.42))
tela('pij-u', MOSTAZA, bolitas(CIRUELA, 8, 0.17))
tela('pij-e', ROSA, cuadros((226, 104, 84), VINO, 6))
tela('pij-n', CREMA, flores(SALVIA, MOSTAZA, 6))
tela('pij-o', SALVIA, rayas(CREMA, 8, 0.40, 32))
for i, (a, f, c) in enumerate(((BERM, bolitas(CREMA, 5, 0.13), CREMA), (MOSTAZA, None, VINO), (BOTELLA, rayas(SALVIA, 6, 0.3), CREMA), (ROSA, cuadros((226, 104, 84), BERM, 4), CREMA), (CREMA, flores(BERM, MOSTAZA, 4), VINO), (VINO, picos(BERM, 4), ROSA), (SALVIA, None, CIRUELA), (DURAZNO, bolitas(VINO, 4, 0.16), VINO), (CIRUELA, picos(MOSTAZA, 5), MOSTAZA))):
    tela(f'col-{i}', a, f, 420, c)
tela('almohada', (142, 38, 44), rayas((196, 92, 84), 18, 0.16))
tela('sabana', CREMA, rayas(BERM, 30, 0.12))


def palitos(d, n):  # los borregos que lleva contados
    for j in range(8):
        for i in range(8):
            if q.random() < 0.06:
                continue
            x, y = n * (0.035 + i * 0.123), n * (0.03 + j * 0.123)
            for k in range(4):
                e = q.uniform(-5, 5, 2)
                d.line((x + k * n * 0.019 + e[0], y, x + k * n * 0.019 + e[1], y + n * 0.078), fill=(206, 168, 150), width=int(n * 0.0062))
            d.line((x - n * 0.012, y + n * 0.066, x + n * 0.072, y + n * 0.010), fill=(206, 168, 150), width=int(n * 0.0062))


tela('palitos', NOCHE, palitos, 1100)


def rollo():
    """La tapa enrollada: lo que alcanza a leerse de la marca."""
    W, H = 2200, 1400
    im = Image.new('RGB', (W, H), BERM)
    d = ImageDraw.Draw(im)
    for i in range(-30, 60):
        d.polygon([(i * 96, 0), (i * 96 + 44, 0), (i * 96 + 44 + 220, 250), (i * 96 + 220, 250)], fill=CREMA)
        d.polygon([(i * 96, H - 250), (i * 96 + 44, H - 250), (i * 96 + 44 - 220, H), (i * 96 - 220, H)], fill=CREMA)
    d.rectangle((0, 262, W, 282), fill=MOSTAZA); d.rectangle((0, H - 282, W, H - 262), fill=MOSTAZA)
    f = letra('shrikhand', 178)
    for dx, dy, c in ((10, 12, VINO), (0, 0, CREMA)):
        d.text((W / 2 + dx, H / 2 + dy), 'Borregos en su lana', font=f, fill=c, anchor='mm')
    g = np.asarray(im, np.float32) * (1 + 0.05 * q.normal(size=(H, W, 1)).astype(np.float32))
    Image.fromarray(g.clip(0, 255).astype(np.uint8)).save(os.path.join(D, 'rollo.png'))


rollo()


def raya_lapiz(d, p, c, w):
    for k in range(3):
        e = q.uniform(-5, 5, (len(p), 2))
        d.line([(x + a, y + b + k * 4) for (x, y), (a, b) in zip(p, e)], fill=c, width=w, joint='curve')


def neto(queda):
    def f(X):
        S.pieza(X, [[(24, 30), (1076, 18), (1084, 262), (560, 276), (18, 268)]], color=CREMA, s=301, letra=0)

        def g(d, im):
            d.rounded_rectangle((52, 50, 1050, 238), 24, outline=VINO, width=7)
            pl = lambda t, x, y, n: d.text((x, y), t, font=letra('homemade-apple', n), fill=BERM, anchor='mm', stroke_width=4, stroke_fill=BERM)
            d.text((84, 146), 'Cont. neto', font=letra('abril-fatface', 84), fill=CIRUELA, anchor='lm')
            d.text((566, 142), '8', font=letra('abril-fatface', 176), fill=CIRUELA, anchor='mm')
            raya_lapiz(d, [(498, 196), (566, 140), (636, 88)], BERM, 11)
            pl('4', 700, 138, 138)
            if queda == 3:
                raya_lapiz(d, [(648, 192), (700, 138), (756, 88)], BERM, 11)
                pl('3', 826, 146, 138)
            d.text((1026, 150), 'horas' if queda == 4 else 'hrs.', font=letra('abril-fatface', 84 if queda == 4 else 66), fill=CIRUELA, anchor='rm')
        encima(X, g)
    return f


def alcance(X):
    S.pieza(X, [[(24, 24), (1000, 32), (994, 356), (30, 346)]], color=MOSTAZA, s=311, letra=0.12)

    def g(d, im):
        d.ellipse((60, 76, 276, 292), fill=CREMA, outline=BERM, width=20)
        d.rounded_rectangle((130, 112, 206, 256), 16, fill=CIRUELA)
        d.rounded_rectangle((139, 128, 197, 236), 5, fill=DURAZNO)
        d.line((98, 116, 238, 254), fill=BERM, width=20)
        for i, t in enumerate(('Manténgase', 'fuera del alcance', 'del celular.')):
            d.text((312, 104 + i * 82), t, font=letra('abril-fatface', 74), fill=CIRUELA, anchor='lm')
    encima(X, g)


recorte('neto-4', 1104, 296, neto(4))
recorte('neto-3', 1104, 296, neto(3))
recorte('alcance', 1024, 386, alcance)
o = Image.new('RGB', (2100, 1010), (40, 70, 66)); x = 10
for n in ('pij-S', 'pij-u', 'pij-e', 'pij-n', 'pij-o', 'almohada', 'sabana', 'palitos'):
    o.paste(Image.open(os.path.join(D, n + '.png')).convert('RGB').resize((250, 250)), (x, 10)); x += 258
x = 10
for i in range(9):
    o.paste(Image.open(os.path.join(D, f'col-{i}.png')).convert('RGB').resize((222, 222)), (x, 270)); x += 230
o.paste(Image.open(os.path.join(D, 'rollo.png')).convert('RGB').resize((760, 484)), (10, 505))
for n, y, x in (('neto-4', 505, 790), ('neto-3', 690, 790), ('alcance', 505, 1480)):
    i = Image.open(os.path.join(D, n + '.png')); i = i.resize((int(i.width * 0.58), int(i.height * 0.58))); o.paste(i, (x, y), i)
o.resize((1470, 707)).save(os.path.join(D, 'hoja3.png')); print('telas listas')
