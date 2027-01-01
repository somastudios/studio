"""Los objetos con chiste: el plato que es reloj, las latas de lo que le falta, los mensajes con su papel y su letra."""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import siluetas as S
from decorado import BERM, BOTELLA, CIRUELA, D, DURAZNO, MOSTAZA, PAPEL, ROSA, SALVIA, VINO, letra, recorte

q = np.random.default_rng(8)
MANO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src/web/letra/a-mano.woff2')


def mano(t):
    c = os.path.join(D, 'mano.ttf')
    if not os.path.exists(c):
        import subprocess
        subprocess.run([os.environ.get('BLENDER', 'python3'), '-c', f"from fontTools.ttLib import TTFont;f=TTFont('{MANO}');f.flavor=None;f.save('{c}')"], check=True)
    return ImageFont.truetype(c, t)


def encima(X, f):
    im = Image.fromarray(X.clip(0, 255).astype(np.uint8))
    f(ImageDraw.Draw(im), im)
    X[:] = np.asarray(im, np.float32)


# ── el reloj es un plato de peltre ──
N = 1000
im = Image.new('RGB', (N, N), BOTELLA)
d = ImageDraw.Draw(im)
for _ in range(900):
    a, r = q.uniform(0, 6.283), q.uniform(0.40, 0.5) * N
    x, y, t = N / 2 + r * math.cos(a), N / 2 + r * math.sin(a), q.uniform(1, 5)
    d.ellipse((x - t, y - t, x + t, y + t), fill=PAPEL)
d.ellipse((86, 86, N - 86, N - 86), fill=PAPEL)
for _ in range(260):
    a, r = q.uniform(0, 6.283), math.sqrt(q.uniform(0, 1)) * 0.40 * N
    x, y, t = N / 2 + r * math.cos(a), N / 2 + r * math.sin(a), q.uniform(1, 3.4)
    d.ellipse((x - t, y - t, x + t, y + t), fill=(196, 176, 150))
d.ellipse((214, 214, N - 214, N - 214), outline=(214, 196, 164), width=7)
for h in range(1, 13):
    a = h * math.pi / 6
    d.text((N / 2 + math.sin(a) * 340, N / 2 - math.cos(a) * 340), str(h), font=letra('abril-fatface', 112), fill=BERM if h == 8 else CIRUELA, anchor='mm')
a = 8 * math.pi / 6
cx, cy = N / 2 + math.sin(a) * 340, N / 2 - math.cos(a) * 340
for k in range(2):  # encerrado con plumón
    p = [(cx + (76 + 5 * k + 4 * math.sin(3 * t + k)) * math.cos(t), cy + (64 + 6 * k + 5 * math.cos(2 * t)) * math.sin(t)) for t in np.linspace(0.3 + k, 6.5 + k, 40)]
    d.line(p, fill=BERM, width=10, joint='curve')
im.save(os.path.join(D, 'plato.png'))

# ── lo que le falta a él ──
for n, t, a, b, fu in (('paciencia', 'Paciencia', MOSTAZA, CIRUELA, 'alfa-slab-one'), ('sueno', 'Sueño', CIRUELA, MOSTAZA, 'shrikhand'), ('domingos', 'Domingos', BERM, PAPEL, 'abril-fatface'), ('tiempo', 'Tiempo', SALVIA, CIRUELA, 'alfa-slab-one')):
    W, H = 640, 560
    im = Image.new('RGB', (W, H), a)
    d = ImageDraw.Draw(im)
    for k in range(26):  # rayitos atrás de la palabra
        g = k / 26 * 2 * math.pi
        if k % 2:
            d.polygon([(W / 2, H * 0.52), (W / 2 + 700 * math.cos(g), H * 0.52 + 700 * math.sin(g)), (W / 2 + 700 * math.cos(g + 0.242), H * 0.52 + 700 * math.sin(g + 0.242))], fill=tuple(int(v * 0.88 + 22) if sum(a) < 260 else int(v * 0.90) for v in a))
    d.rectangle((0, 0, W, 54), fill=b); d.rectangle((0, H - 54, W, H), fill=b)
    f = letra(fu, 100)
    tam = int(100 * 560 / f.getlength(t))
    d.rectangle((0, H * 0.52 - tam * 0.62, W, H * 0.52 + tam * 0.62), fill=b)
    d.text((W / 2, H * 0.52), t, font=letra(fu, tam), fill=a if sum(a) > 200 or n == 'sueno' else PAPEL, anchor='mm')
    if n == 'tiempo':
        z = Image.new('RGBA', (760, 112), (*PAPEL, 255))
        ImageDraw.Draw(z).text((380, 58), 'agotado', font=letra('shrikhand', 96), fill=BERM, anchor='mm')
        z = z.rotate(8, expand=True, resample=Image.BICUBIC)
        im.paste(z, (W // 2 - z.width // 2, int(H * 0.80) - z.height // 2), z)
    g = np.asarray(im, np.float32) * (1 + 0.05 * q.normal(size=(H, W, 1)).astype(np.float32))
    Image.fromarray(g.clip(0, 255).astype(np.uint8)).save(os.path.join(D, n + '.png'))


# ── cada mensaje, de alguien distinto ──
def cinta(X, x, y, s):
    S.pieza(X, [[(x - 62, y - 22), (x + 62, y - 26), (x + 60, y + 22), (x - 60, y + 26)]], color=(236, 206, 130), s=s, letra=0, orilla=0.0)


def hola(X):
    S.pieza(X, [[(26, 40), (474, 30), (480, 262), (30, 270)]], color=(250, 246, 232), s=101, letra=0, orilla=0.35)
    def f(d, im):
        for v in range(50, 470, 27):
            d.line((v, 52, v, 256), fill=(196, 214, 196), width=3)
        for v in range(60, 256, 27):
            d.line((44, v, 466, v), fill=(196, 214, 196), width=3)
        d.text((250, 158), '¿hola?', font=letra('homemade-apple', 112), fill=VINO, anchor='mm')
    encima(X, f); cinta(X, 250, 36, 102)


def tiene(X):
    S.pieza(X, [[(34, 30), (446, 30), (446, 236)] + [(446 - k * 20.6, 236 + (k % 2) * 16) for k in range(1, 20)] + [(34, 240)]], color=(252, 250, 244), s=111, letra=0, orilla=0.2)
    def f(d, im):
        d.text((240, 140), '¿Tiene?', font=letra('old-standard-tt', 116), fill=(60, 44, 58), anchor='mm')
        for x in range(60, 424, 22):
            d.line((x, 206, x + 12, 206), fill=(130, 110, 120), width=4)
    encima(X, f); cinta(X, 240, 34, 112)


def siguen(X):
    S.pieza(X, [[(24, 34), (796, 22), (790, 236), (400, 262), (30, 244)]], color=MOSTAZA, s=121, letra=0.25)
    encima(X, lambda d, im: d.text((408, 138), '¿Siguen abiertos?', font=letra('bowlby-one', 64), fill=CIRUELA, anchor='mm'))
    cinta(X, 130, 34, 122); cinta(X, 690, 28, 123)


def hooola(X):
    S.pieza(X, [[(20, 50), (90, 20), (330, 40), (606, 16), (640, 120), (620, 262), (300, 250), (40, 280)]], color=BERM, s=131, letra=0.15)
    encima(X, lambda d, im: d.text((326, 156), '¿HOOOLA?', font=letra('rubik-dirt', 98), fill=PAPEL, anchor='mm'))
    cinta(X, 330, 40, 132)


def cartulina(X):
    S.pieza(X, [[(22, 30), (700, 20), (706, 300), (400, 320), (30, 306)]], color=ROSA, s=141, letra=0)
    def f(d, im):
        d.text((364, 118), '¿tiene', font=letra('homemade-apple', 92), fill=CIRUELA, anchor='mm')
        d.text((370, 236), 'cartulina?', font=letra('homemade-apple', 100), fill=CIRUELA, anchor='mm')
    encima(X, f); cinta(X, 360, 28, 142)


for n, w, h, f in (('nota-hola', 510, 300, hola), ('nota-tiene', 480, 290, tiene), ('nota-siguen', 820, 290, siguen), ('nota-hooola', 660, 310, hooola), ('nota-cartulina', 730, 350, cartulina)):
    recorte(n, w, h, f)


def despierto(X):  # el gato, cuando le cae la avalancha a su dueño
    S.pieza(X, [('o', 330, 270, 236, 110), [(120, 320), (560, 320), (540, 380), (150, 382)]], color=CIRUELA, s=5, letra=0.25)
    S.pieza(X, [('o', 176, 196, 104, 88), [(92, 160), (88, 50), (154, 112)], [(196, 108), (262, 52), (268, 166)]], color=CIRUELA, s=7, letra=0.2)
    S.pieza(X, [('o', 140, 196, 30, 32), ('o', 214, 196, 30, 32)], color=MOSTAZA, s=11, letra=0, orilla=0.1)
    S.pieza(X, [('o', 144, 198, 9, 18), ('o', 216, 198, 9, 18)], color=CIRUELA, s=12, letra=0, orilla=0)


recorte('despierto', 620, 420, despierto)
# el banderín de la caja
im = Image.new('RGB', (520, 260), PAPEL)
d = ImageDraw.Draw(im)
d.rectangle((12, 12, 507, 247), outline=BERM, width=12)
d.text((260, 136), '−300', font=letra('abril-fatface', 190), fill=BERM, anchor='mm')
im.save(os.path.join(D, 'menos300.png'))
im = Image.new('RGB', (520, 260), PAPEL)
d = ImageDraw.Draw(im)
d.text((260, 140), 'Caja', font=letra('shrikhand', 200), fill=VINO, anchor='mm')
im.save(os.path.join(D, 'caja.png'))
o = Image.new('RGB', (2000, 1150), (120, 60, 70)); x = 10
for n, w in (('plato', 430), ('paciencia', 360), ('sueno', 360), ('domingos', 360), ('tiempo', 360)):
    i = Image.open(os.path.join(D, n + '.png')).convert('RGB'); i = i.resize((w, int(w * i.height / i.width))); o.paste(i, (x, 10)); x += w + 12
x = 10; y = 470
for n in ('nota-hola', 'nota-tiene', 'nota-siguen', 'nota-hooola', 'nota-cartulina', 'despierto', 'menos300', 'caja'):
    i = Image.open(os.path.join(D, n + '.png')).convert('RGBA'); i = i.resize((int(i.width * 0.8), int(i.height * 0.8)))
    if x + i.width > 1990: x = 10; y += 310
    o.paste(i, (x, y), i); x += i.width + 12
o.resize((1400, 805)).save(os.path.join(D, 'hoja2.png')); print('listo')
