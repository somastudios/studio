"""El billete de cien del Banco de la Esquina. Está hecho como los de verdad: fondo de líneas finas con el color que cambia,
guilloches, retrato a buril, microtexto, folio que crece, hilo, ventana, tinta que cambia, holograma y marca de agua.
No copia a ninguno: el banco, el prócer y el gato son de la casa. Deja todo en 3d/deco/bill/ y los de cada folio."""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import glob
import math
import os
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, AQUI_R)
import buril as B

R = AQUI_R
D, L = R + '3d/deco/', R + 'letras/node_modules/@fontsource/'
S = D + 'bill/'
os.makedirs(S, exist_ok=True)
W, H = 2600, 5280
su = B.su
q = np.random.default_rng(300)
CIRUELA, GRANA, ROSA, DURAZNO, MOSTAZA, SALVIA, BOTELLA = (66, 12, 42), (176, 34, 48), (226, 104, 104), (240, 164, 112), (222, 158, 62), (124, 158, 132), (22, 84, 70)
y_, x_ = np.mgrid[0:H, 0:W].astype(np.float32)


def letra(n, t):
    c = D + n + '.ttf'
    if not os.path.exists(c):
        f = glob.glob(f'{L}{n}/files/*-latin-400-normal.woff2')[0]
        subprocess.run([os.environ.get('BLENDER', os.environ.get('BLENDER', 'python3')), '-c', f"from fontTools.ttLib import TTFont;f=TTFont('{f}');f.flavor=None;f.save('{c}')"], check=True)
    return ImageFont.truetype(c, round(t))


class Plana:
    """Un lado del billete: papel, y encima las tintas, que se multiplican."""
    def __init__(s):
        f = cv2.resize(q.normal(size=(H // 3, W // 3)).astype(np.float32), (W, H))
        n = cv2.resize(q.normal(size=(40, 20)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
        s.X = (np.array((250, 237, 220), np.float32) / 255)[None, None] * (1 + 0.012 * f + 0.010 * n)[..., None]
        s.talla = np.zeros((H, W), np.float32)  # la tinta que se siente con el dedo

    def tinta(s, c, color, a=1.0):
        c = np.clip(c, 0, 1)[..., None] * a
        k = np.array(color, np.float32) / 255 if not isinstance(color, np.ndarray) or color.ndim == 1 else color
        s.X *= 1 - c * (1 - k)

    def buril(s, c, color=CIRUELA, a=0.97):
        s.tinta(c, color, a)
        s.talla = np.maximum(s.talla, np.clip(c, 0, 1))


def hilos(f, k=2):
    """Curvas finitas con orilla limpia: `f(pinta)` recibe con qué trazarlas."""
    m = np.zeros((H * k, W * k), np.uint8)
    f(lambda p, g: cv2.polylines(m, [np.round(np.asarray(p) * k * 16).astype(np.int32)], False, 255, max(1, round(g * k)), cv2.LINE_AA, 4))
    return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def roseton(pinta, cx, cy, r, a, n, b=0, m=0, fases=18, g=1.6, ach=1.0, gira=0.0):
    """Un guilloche: la misma curva muchas veces, cada una tantito adelantada."""
    t = np.linspace(0, 2 * math.pi, 1500)
    for k in range(fases):
        p = 2 * math.pi * k / fases
        rr = r + a * np.cos(n * t + p + gira) + b * np.cos(m * t - 2 * p)
        pinta(np.c_[cx + rr * np.cos(t), cy + rr * ach * np.sin(t)], g)


def texto(t, f, x, y, ancla='mm', gira=0, arco=0.0, sep=0):
    """La máscara de un letrero. `arco`: cuánto se dobla, en pixeles en las orillas."""
    im = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(im)
    if sep:
        an = sum(f.getlength(c) + sep for c in t) - sep
        xx = x - an / 2
        for c in t:
            d.text((xx, y), c, font=f, fill=255, anchor='lm')
            xx += f.getlength(c) + sep
    else:
        d.text((x, y), t, font=f, fill=255, anchor=ancla)
    m = np.asarray(im, np.float32) / 255
    if gira:
        m = cv2.warpAffine(m, cv2.getRotationMatrix2D((x, y), gira, 1), (W, H))
    if arco:
        m = cv2.remap(m, x_, y_ - arco * ((x_ - x) / (W / 2)) ** 2 + 0, cv2.INTER_LINEAR)
    return m


def relieve(m, grueso=5, sombra=26, paso=9.0, claro=(0.25, 0.95), ang=0.0):
    """Letra grabada: contorno, adentro rayitas que engordan hacia abajo, y su sombra a 45 grados."""
    b = (m > 0.5).astype(np.uint8)
    dentro = cv2.distanceTransform(b, cv2.DIST_L2, 5)
    ys = np.where(b.any(1))[0]
    y0, y1 = ys.min(), ys.max()
    u = (y_ - y0) / max(1, y1 - y0)
    f = (y_ * math.cos(ang) + x_ * math.sin(ang)) / paso
    r = B.lineas(f, claro[0] + (claro[1] - claro[0]) * np.clip(u, 0, 1) ** 1.2, np.full_like(f, 1 / paso))
    c = np.maximum(r * np.clip(dentro - grueso * 1.9, 0, 1), np.clip(grueso + 0.5 - dentro, 0, 1) * np.clip(dentro, 0, 1)) * (b > 0)
    if sombra:
        so = np.zeros_like(m)
        for k in range(2, sombra, 3):
            so = np.maximum(so, np.roll(b, (k, k), (0, 1)).astype(np.float32))
        so *= (cv2.dilate(b, np.ones((9, 9), np.uint8)) == 0)
        c = np.maximum(c, B.lineas((x_ - y_) / 7.5, 0.55 * so, np.full_like(f, 0.1886)) * so)
    return c


def micro(frase, x0, x1, y, t, f=None):
    """Letra que solo se lee con lupa."""
    f = f or letra('old-standard-tt', t)
    im = Image.new('L', (W, int(t * 1.6)), 0)
    d, x = ImageDraw.Draw(im), x0
    n = f.getlength(frase)
    while x < x1:
        d.text((x, t * 0.8), frase, font=f, fill=255, anchor='lm')
        x += n
    a = np.asarray(im, np.float32) / 255
    a[:, :x0], a[:, x1:] = 0, 0
    m = np.zeros((H, W), np.float32)
    m[int(y):int(y) + a.shape[0]] = a
    return m


def trae(n, ancho, cx, arriba, voltea=False):
    """Un grabado, del ancho que se pida. Da su tinta y su silueta."""
    r = []
    for s in ('', '-m'):
        i = np.asarray(Image.open(D + f'grab-{n}{s}.png').convert('L'), np.float32)
        i = i if s else 255 - i
        k = ancho / i.shape[1]
        i = cv2.resize(i, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC) / 255
        m = np.zeros((H, W), np.float32)
        x0, y0 = int(cx - ancho / 2), int(arriba)
        a, b, c, d = max(y0, 0), min(y0 + i.shape[0], H), max(x0, 0), min(x0 + i.shape[1], W)
        m[a:b, c:d] = i[a - y0:b - y0, c - x0:d - x0]
        r.append(np.clip(m, 0, 1))
    return r


def iris(c0, c1, c2, eje=0):
    """La tinta que cambia de color sin que se note dónde, a lo ancho."""
    u = (x_ / W if eje == 0 else y_ / H)[..., None]
    a, b, c = (np.array(v, np.float32) / 255 for v in (c0, c1, c2))
    return np.where(u < 0.5, a + (b - a) * u * 2, b + (c - b) * (u - 0.5) * 2)


def fondo(P, cx, cy, semilla=0):
    """Las líneas finas de atrás, que hacen olas y se abultan alrededor de lo importante."""
    d = np.hypot((x_ - cx) / 1250, (y_ - cy) / 1500)
    bulto = np.exp(-(d / 0.62) ** 2)
    f1 = y_ / 15 + 2.2 * np.sin(x_ / 250 + 1.3 + semilla) + 1.1 * np.sin(x_ / 97 - y_ / 420) + 5.5 * bulto
    f2 = (x_ * 0.64 + y_ * 0.36) / 17 + 1.8 * np.sin(y_ / 310 + semilla) + 0.9 * np.sin((x_ + y_) / 130) - 4.5 * bulto
    gr = 0.5 + 0.5 * np.sin(y_ / 620 + x_ / 900 + semilla)
    P.tinta(B.lineas(f1, 0.17 + 0.17 * gr), iris(ROSA, DURAZNO, (214, 84, 96)), 0.62)
    P.tinta(B.lineas(f2, 0.13 + 0.14 * (1 - gr)), iris(DURAZNO, (232, 120, 104), MOSTAZA), 0.50)


def marco(P, m=74):
    """La cenefa de guilloche que le da toda la vuelta."""
    w, h, r = W - 2 * m, H - 2 * m, 90
    c = []
    for (ax, ay), a0 in (((W - m - r, m + r), -90), ((W - m - r, H - m - r), 0), ((m + r, H - m - r), 90), ((m + r, m + r), 180)):
        c += [(ax + r * math.cos(math.radians(a0 + v)), ay + r * math.sin(math.radians(a0 + v))) for v in np.linspace(0, 90, 24)]
    c = np.array(c + c[:1])
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    s = np.linspace(0, l[-1], 9000)
    p = np.c_[np.interp(s, l, c[:, 0]), np.interp(s, l, c[:, 1])]
    t = np.gradient(p, axis=0)
    n = np.c_[t[:, 1], -t[:, 0]] / np.linalg.norm(t, axis=1)[:, None]
    o = 2 * math.pi * s / l[-1]

    def f(pinta):
        for k in range(10):
            z = 2 * math.pi * k / 10
            pinta(p - n * (26 + 21 * np.sin(150 * o + z) + 9 * np.sin(450 * o - z))[:, None], 1.7)
    P.buril(hilos(f), GRANA, 0.90)
    P.buril(hilos(lambda pinta: [pinta(p + n * 12, 5), pinta(p - n * 64, 3), pinta(p - n * 74, 1.6)]), CIRUELA)


def folio(P, t, x, y, vertical=False):
    """Los números crecen de izquierda a derecha."""
    im = Image.new('L', (1300, 240), 0)
    d, xx = ImageDraw.Draw(im), 10
    for i, c in enumerate(t):
        f = letra('bowlby-one', 62 + 9.5 * i)
        d.text((xx, 200), c, font=f, fill=255, anchor='ls')
        xx += f.getlength(c) + 7
    a = np.asarray(im.crop((0, 0, int(xx) + 10, 240)), np.float32) / 255
    if vertical:
        a = np.rot90(a, 1)
    m = np.zeros((H, W), np.float32)
    y, x = int(y - a.shape[0] / 2), int(x - a.shape[1] / 2)
    m[y:y + a.shape[0], x:x + a.shape[1]] = a
    pica = 0.90 + 0.10 * np.clip(cv2.resize(q.normal(size=(H // 4, W // 4)).astype(np.float32), (W, H)) + 1, 0, 1)
    P.tinta(m * pica, BOTELLA, 0.96)


def huella(cx, cy, k, g=0):
    m = np.zeros((H, W), np.uint8)
    for x, y, a, b, r in ((0, 26, 44, 36, 0), (-54, -28, 19, 27, -24), (-20, -58, 19, 29, -8), (20, -58, 19, 29, 8), (54, -28, 19, 27, 24)):
        t = math.radians(g)
        cv2.ellipse(m, (round((cx + k * (x * math.cos(t) - y * math.sin(t))) * 16), round((cy + k * (x * math.sin(t) + y * math.cos(t))) * 16)), (round(a * k * 16), round(b * k * 16)), r + g, 0, 360, 255, -1, cv2.LINE_AA, 4)
    return m.astype(np.float32) / 255


HILO, VEN, HOL, AGUA = 2168, (350, 3600), (2130, 3560), (1750, 1160)  # dónde va cada seguro


def casita():
    """La ventana transparente: la casa a la que nomás quiere irse."""
    x, y = VEN
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.array([(x - 168, y - 20), (x, y - 180), (x + 168, y - 20), (x + 124, y - 20), (x + 124, y + 160), (x - 124, y + 160), (x - 124, y - 20)]) * 16], 255, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(m, (0, 0), 1.2).astype(np.float32) / 255


def holo(t=0.35):
    """El parche que cambia con la luz: derecho, el gato duerme; ladeado, abre el ojo. `t` de 0 a 1."""
    n = 520
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n * 2 - 1
    r, a = np.hypot(x, y), np.arctan2(y, x)
    cara = []
    for g in ('dormido', 'pillo'):
        i = np.asarray(Image.open(D + f'grab-gato-{g}-luz.png').convert('L'), np.float32)[70:650, 110:830] / 255
        i = cv2.resize(i, (430, 346), interpolation=cv2.INTER_AREA)
        c = np.zeros((n, n), np.float32)
        c[100:446, 45:475] = i
        cara.append(c)
    k = su(0.42, 0.58, t + 0.10 * y)  # cambia como estampita: de abajo para arriba
    c = cara[0] * (1 - k) + cara[1] * k
    sil = (cv2.GaussianBlur((c > 0.04).astype(np.float32), (0, 0), 3) > 0.5)
    f = r * 26 + 1.4 * np.sin(a * 12)
    h = (r * 1.15 + a / (2 * math.pi) * 2 + t * 2.4 + 0.10 * np.sin(f * 6.28)) % 1.0
    h = np.where(sil, (0.62 * c + 0.9 * t + 0.25 * y) % 1.0, h)
    hsv = np.dstack([h * 360, np.where(sil, 0.34, 0.46), np.clip(0.60 + 0.34 * np.sin(f * 6.28 + t * 9) * (~sil) + np.where(sil, 0.60 * c - 0.02, 0), 0, 1)]).astype(np.float32)
    rgb = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)
    return np.clip(rgb * (0.90 + 0.35 * np.exp(-((x * 0.7 + y * 0.7 - 1.6 * t + 0.8) / 0.22) ** 2))[..., None], 0, 1)


def reverso(cara):
    """Atrás está la verdad: el gato encima de los billetes, y él abajo, buscando para otro lado."""
    P = Plana()
    fondo(P, 1300, 2300, 2.1)
    limpio = (np.array((250, 237, 220), np.float32) / 255)[None, None]
    Y0, Y1, RE = 3950, 4440, 2590  # la banda y la repisa
    agua = np.hypot((x_ - (W - AGUA[0])) / 388, (y_ - AGUA[1]) / 540)
    lim = 1 - su(1.0, 0.90, agua)
    P.X = P.X * lim[..., None] + limpio * (1 - lim[..., None])
    av = su(0.86, 1.06, agua)
    gat, sg = trae('gato-dormido', 2230, 1330, RE - 838)
    sen, ss = trae('senor', 1760, 1270, 3090)
    ss, sen = ss * (y_ < Y0), sen * (y_ < Y0)
    tapa = np.clip(1 - np.maximum(sg, ss), 0, 1)
    C = (1300, 2240)
    h1 = hilos(lambda p: [roseton(p, *C, 1130, 96, 44, 32, 88, 16, 1.7), roseton(p, *C, 620, 90, 20, 34, 60, 14, 1.8)])
    h2 = hilos(lambda p: [roseton(p, *C, 880, 120, 30, 46, 90, 18, 1.7)])
    h3 = hilos(lambda p: [p(np.c_[C[0] + np.cos(a) * np.array((300, 1400)), C[1] + np.sin(a) * np.array((300, 1400))], 3.0 if i % 2 == 0 else 1.5) for i, a in enumerate(np.linspace(0, 2 * math.pi, 240, endpoint=False))])
    cien = texto('100', letra('abril-fatface', 520), 1830, 1060)
    z = tapa * av * (y_ < Y0) * (1 - 0.90 * np.clip(cv2.GaussianBlur(cv2.dilate(cien, np.ones((41, 41), np.uint8)), (0, 0), 26) * 1.2, 0, 1))
    P.tinta(h3 * z * (y_ < RE), (222, 120, 86), 0.62)
    P.tinta(h1 * z, iris(GRANA, MOSTAZA, GRANA), 0.84)
    P.tinta(h2 * z, SALVIA, 0.95)
    # la repisa, con su veta
    rep = su(RE - 1, RE + 1, y_) * su(RE + 131, RE + 129, y_) * su(150, 152, x_) * su(W - 150, W - 152, x_)
    sg2 = np.clip(1 - sg, 0, 1)
    P.X = P.X * (1 - (rep * sg2)[..., None] * 0.8) + limpio * (rep * sg2)[..., None] * 0.8
    veta = (y_ + 9 * np.sin(x_ / 190) + 5 * np.sin(x_ / 61 + 2)) / 9.5
    P.buril(B.lineas(veta, (0.24 + 0.46 * su(RE, RE + 130, y_)) * rep) * sg2, CIRUELA)
    for y, g in ((RE, 6), (RE + 130, 8)):
        P.buril(su(g / 2 + 0.6, g / 2 - 0.6, np.abs(y_ - y)) * su(150, 152, x_) * su(W - 150, W - 152, x_) * sg2, CIRUELA)
    # los tres, debajo de la panza: con su señor y todo, y en el reverso de esos, otro gato
    mini = cv2.resize(cara, (226, 459), interpolation=cv2.INTER_AREA)
    for x, g in ((1812, 19), (1626, 8), (1436, -5)):
        a = math.radians(-g)
        M = np.array([[math.cos(a), math.sin(a), 0], [-math.sin(a), math.cos(a), 0]], np.float32)
        M[:, 2] = np.array((x, RE - 130)) - M[:, :2] @ np.array((113, 0))
        im = cv2.warpAffine(mini, M, (W, H), flags=cv2.INTER_AREA)
        al = cv2.warpAffine(np.ones(mini.shape[:2], np.float32), M, (W, H)) * (y_ > RE + 2) * sg2
        so = cv2.GaussianBlur(np.roll(al, (16, 10), (0, 1)), (0, 0), 7)
        P.tinta(B.lineas((x_ - y_) / 8, 0.5 * so, np.full_like(al, 0.177)) * (1 - al) * sg2, CIRUELA, 0.8)
        P.X = P.X * (1 - al[..., None]) + im * al[..., None]
        P.buril(su(3, 1.4, np.abs(cv2.distanceTransform((al > 0.5).astype(np.uint8), cv2.DIST_L2, 5) - 2.5)) * (al > 0.5), CIRUELA)
    for ink, si in ((sen, ss), (gat, sg)):
        P.X = P.X * (1 - si[..., None] * 0.94) + limpio * si[..., None] * 0.94
        P.buril(ink, CIRUELA)
    P.buril(relieve(texto('BANCO DE LA', letra('diplomata-sc', 150), 1300, 330, arco=-46), 4, 20, 8.0), CIRUELA)
    P.buril(relieve(texto('ESQUINA', letra('diplomata-sc', 236), 1300, 560, arco=-46), 5, 30, 8.5), GRANA)
    P.buril(relieve(cien, 7, 38, 10.0, (0.35, 0.98), -0.4), GRANA)
    banda = su(Y0 - 1, Y0 + 1, y_) * su(Y1 + 1, Y1 - 1, y_) * su(150, 152, x_) * su(W - 150, W - 152, x_)
    P.X = P.X * (1 - banda[..., None] * 0.55) + limpio * banda[..., None] * 0.55
    P.tinta(B.lineas((x_ + 26 * np.sin(y_ / 46)) / 13, 0.34 * banda), iris(MOSTAZA, GRANA, MOSTAZA), 0.74)
    P.tinta(B.lineas((x_ - 26 * np.sin(y_ / 46)) / 13, 0.20 * banda), SALVIA, 0.9)
    for y, g in ((Y0, 7), (Y1, 7), (Y0 + 16, 2.4), (Y1 - 16, 2.4)):
        P.buril(su(g / 2 + 0.6, g / 2 - 0.6, np.abs(y_ - y)) * su(150, 152, x_) * su(W - 150, W - 152, x_), CIRUELA)
    P.buril(micro('AQUÍ NO HAY NADA · ', 160, W - 160, Y0 + 26, 27), CIRUELA)
    P.buril(micro('SIGA BUSCANDO · ', 160, W - 160, Y1 - 66, 27), CIRUELA)
    P.buril(relieve(texto('CIEN PESOS', letra('diplomata-sc', 176), 1290, (Y0 + Y1) / 2 + 4), 5, 28, 7.5), CIRUELA)
    f = letra('pinyon-script', 150)
    P.buril(texto('El que busca encuentra,', f, 1300, 4650), CIRUELA)
    P.buril(texto('menos aquí.', f, 1300, 4800), CIRUELA)
    P.buril(texto('IMPRESO EN LA ESQUINA, A LA VUELTA', letra('old-standard-tt', 42), 1300, 5010, sep=5), CIRUELA)
    ven = casita()[:, ::-1]
    P.X = P.X * (1 - ven[..., None]) + np.array((0.93, 0.95, 0.93), np.float32) * ven[..., None]
    P.tinta(su(4.5, 2.5, np.abs(cv2.distanceTransform((ven > 0.5).astype(np.uint8), cv2.DIST_L2, 5) - 9)) * (ven > 0.5), (150, 160, 150), 0.7)
    marco(P)
    return P


def frente():
    P = Plana()
    fondo(P, 1300, 2700)
    agua = np.hypot((x_ - AGUA[0]) / 388, (y_ - AGUA[1]) / 540)  # ahí no se imprime: es para la marca de agua
    lim = 1 - su(1.0, 0.90, agua)
    limpio = (np.array((250, 237, 220), np.float32) / 255)[None, None]
    P.X = P.X * lim[..., None] + limpio * (1 - lim[..., None]) * (1 + 0.010 * np.sin(x_ / 3.1 + y_ / 5.3))[..., None]
    Y0, Y1 = 3950, 4440  # la banda
    sen, sil = trae('senor', 2330, 1270, 1372)
    sil = sil * (y_ < Y0)
    # el halo: santo patrono de la tiendita
    C = (1290, 2590)
    halo = (1 - np.clip(sil, 0, 1)) * (y_ < Y0)
    h1 = hilos(lambda p: [roseton(p, *C, 1180, 92, 48, 34, 96, 16, 1.7), roseton(p, *C, 985, 84, 36, 26, 108, 14, 1.7)])
    h2 = hilos(lambda p: [roseton(p, *C, 800, 104, 24, 40, 72, 16, 1.8), roseton(p, *C, 1085, 30, 96, 12, 24, 8, 1.6)])
    h3 = hilos(lambda p: [p(np.c_[C[0] + np.cos(a) * np.array((860, 1290 - 54 * (i % 2))), C[1] + np.sin(a) * np.array((860, 1290 - 54 * (i % 2)))], 3.4 if i % 2 == 0 else 1.7) for i, a in enumerate(np.linspace(0, 2 * math.pi, 288, endpoint=False))])
    av = su(0.86, 1.06, agua)
    f = letra('pinyon-script', 104)
    ley = np.maximum(np.maximum(texto('Pagará a la vista', f, 700, 1428), texto('cien pesos al portador,', f, 700, 1530)), texto('cuando aparezcan.', f, 700, 1632))
    cien = texto('100', letra('abril-fatface', 590), 715, 1080)
    aire = np.maximum(np.maximum(ley, cien), ((np.abs(x_ - 2322) < 62) & (np.abs(y_ - 2420) < 440)).astype(np.float32))
    aire = np.clip(cv2.GaussianBlur(cv2.dilate(aire, np.ones((41, 41), np.uint8)), (0, 0), 26) * 1.2, 0, 1)
    halo = halo * (1 - 0.90 * aire)
    P.tinta(h1 * halo * av, GRANA, 0.84)
    P.tinta(h2 * halo * av, iris(SALVIA, MOSTAZA, SALVIA), 0.90)
    P.tinta(h3 * halo * av, (206, 78, 82), 0.66)
    # el prócer
    P.X = P.X * (1 - sil[..., None] * 0.86) + limpio * sil[..., None] * 0.86
    P.buril(sen * (y_ < Y0), CIRUELA)
    # el nombre del banco
    P.buril(relieve(texto('BANCO DE LA', letra('diplomata-sc', 150), 1300, 330, arco=-46), 4, 20, 8.0), CIRUELA)
    P.buril(relieve(texto('ESQUINA', letra('diplomata-sc', 236), 1300, 560, arco=-46), 5, 30, 8.5), GRANA)
    # el número que cambia de color
    foil = cien.copy()
    P.tinta(np.maximum(relieve(cien, 8, 40, 11.0, (0.62, 0.98), 0.5), 0), (176, 92, 34), 0.97)
    P.talla = np.maximum(P.talla, cien * 0.8)
    P.buril(ley, CIRUELA)
    # la banda de abajo
    y0, y1 = Y0, Y1
    banda = su(y0 - 1, y0 + 1, y_) * su(y1 + 1, y1 - 1, y_) * su(150, 152, x_) * su(W - 150, W - 152, x_)
    bf = (x_ + 26 * np.sin(y_ / 46)) / 13
    P.X = P.X * (1 - banda[..., None] * 0.55) + limpio * banda[..., None] * 0.55
    P.tinta(B.lineas(bf, 0.34 * banda), iris(GRANA, ROSA, GRANA), 0.74)
    P.tinta(B.lineas((x_ - 26 * np.sin(y_ / 46)) / 13, 0.20 * banda), DURAZNO, 0.8)
    for y, g in ((y0, 7), (y1, 7), (y0 + 16, 2.4), (y1 - 16, 2.4)):
        P.buril(su(g / 2 + 0.6, g / 2 - 0.6, np.abs(y_ - y)) * su(150, 152, x_) * su(W - 150, W - 152, x_), CIRUELA)
    P.buril(micro('¿YA BUSCÓ ABAJO DEL GATO? · ', 160, W - 160, y0 + 26, 27), CIRUELA)
    P.buril(micro('FALTAN TRESCIENTOS · ', 160, W - 160, y1 - 66, 27), CIRUELA)
    P.buril(relieve(texto('CIEN PESOS', letra('diplomata-sc', 176), 1290, (y0 + y1) / 2 + 4), 5, 28, 7.5), CIRUELA)
    # hasta abajo: quién firma, folio y otra vez el cien
    P.tinta(texto('Yo mero', letra('homemade-apple', 124), 560, 4590, gira=5), (30, 26, 64), 0.9)
    P.tinta(huella(1110, 4592, 1.30, 9), (30, 26, 64), 0.86)
    f = letra('old-standard-tt', 42)
    for x, t in ((560, 'EL CAJERO'), (1110, 'LA TESORERÍA')):
        P.buril(su(1.9, 0.9, np.abs(y_ - 4700)) * (np.abs(x_ - x) < 205), CIRUELA)
        P.buril(texto(t, f, x, 4738, sep=5), CIRUELA)
    P.buril(texto('SERIE DEL 31 DE DICIEMBRE, 8:05 P. M.', f, 835, 5052, sep=3), CIRUELA)
    P.buril(relieve(texto('100', letra('abril-fatface', 430), 1925, 4790), 6, 34, 9.0, (0.35, 0.98), -0.4), GRANA)
    # el holograma y la ventana: su base
    d = np.hypot(x_ - HOL[0], y_ - HOL[1])
    hol = su(232, 228, d)
    P.X = P.X * (1 - hol[..., None]) + np.array((0.80, 0.76, 0.70), np.float32) * hol[..., None]
    P.buril(hilos(lambda p: [roseton(p, *HOL, 252, 15, 40, 6, 80, 8, 1.8)]), GRANA, 0.9)
    ven = casita()
    P.X = P.X * (1 - ven[..., None]) + np.array((0.93, 0.95, 0.93), np.float32) * ven[..., None]
    P.tinta(su(4.5, 2.5, np.abs(cv2.distanceTransform((ven > 0.5).astype(np.uint8), cv2.DIST_L2, 5) - 9)) * (ven > 0.5), (150, 160, 150), 0.7)
    # el hilo: se mete y se sale del papel
    sale = (np.abs(x_ - HILO) < 15) * (np.sin((y_ - 200) * 2 * math.pi / 330) > 0.05) * (agua > 1.12)
    libre = (np.abs(HOL[1] - y_) > 290) * (np.abs(y_ - 4790) > 230) * ((y_ < Y0 - 30) | (y_ > Y1 + 30))
    hi = (sale * libre).astype(np.float32)
    P.X = P.X * (1 - hi[..., None]) + np.array((0.74, 0.20, 0.17), np.float32) * hi[..., None]
    for k in range(6):  # las rayitas que se sienten con el dedo
        for x in (256, W - 256):
            P.buril((np.abs(x_ - x - (y_ - 3000 - k * 46) * 0.5) < 5) * (np.abs(y_ - 3000 - k * 46) < 30) * (x == 256), CIRUELA)
    marco(P)
    return P, dict(foil=foil, hol=hol, ven=ven, hilo=hi)


def guarda(X, n, e=0.5):
    X = X if X.ndim == 3 else X[..., None].repeat(3, 2)
    a = cv2.resize(X.astype(np.float32), None, fx=e, fy=e, interpolation=cv2.INTER_AREA) if e != 1 else X
    Image.fromarray((a * 255).clip(0, 255).astype(np.uint8)).save(S + n + '.png')


if __name__ == '__main__':
    import time
    t0 = time.time()
    P, M = frente()
    hp = cv2.resize(holo(0.8), (460, 460), interpolation=cv2.INTER_AREA)
    X0, Y0 = HOL[0] - 230, HOL[1] - 230
    m = M['hol'][Y0:Y0 + 460, X0:X0 + 460][..., None]
    P.X[Y0:Y0 + 460, X0:X0 + 460] = P.X[Y0:Y0 + 460, X0:X0 + 460] * (1 - m) + hp * m
    base = P.X.copy()
    for n in (3, 2, 1):
        P.X = base.copy()
        folio(P, f'G030000{n}', 835, 4880)
        folio(P, f'G030000{n}', 2322, 2420, True)
        guarda(P.X, f'frente-{n}')
    guarda(P.X, 'frente-maestro', 1)
    Image.fromarray((cv2.resize(P.X.astype(np.float32), (560, 1137), interpolation=cv2.INTER_AREA) * 255).clip(0, 255).astype(np.uint8)).convert('RGBA').save(D + 'billete.png')  # y es el que trae el gato en la tienda
    F = P.X
    print('frente', round(time.time() - t0), flush=True)
    Q = reverso(F)
    guarda(Q.X, 'reverso-maestro', 1)
    guarda(Q.X, 'reverso')
    print('reverso', round(time.time() - t0), flush=True)
    # a contraluz: el papel, la marca de agua, el hilo completo y las dos caras encimadas
    i = np.asarray(Image.open(D + 'grab-gato-pillo-luz.png').convert('L'), np.float32)[60:660, 100:840] / 255
    i = cv2.resize(i, None, fx=1.10, fy=1.10, interpolation=cv2.INTER_CUBIC)
    wm = np.zeros((H, W), np.float32)
    a, b = AGUA[1] - i.shape[0] // 2, AGUA[0] - i.shape[1] // 2 + 29
    wm[a:a + i.shape[0], b:b + i.shape[1]] = i
    wm *= su(1.0, 0.86, np.hypot((x_ - AGUA[0] + 52) / 398, (y_ - AGUA[1] - 5) / 364))
    dentro = (wm > 0.03).astype(np.float32)
    wm = cv2.GaussianBlur(np.where(dentro > 0, wm * 1.25 - 0.62, 0), (0, 0), 3.2)
    fibra = cv2.resize(q.normal(size=(H // 9, W // 9)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    osc = lambda X: 1 - X.min(2)
    T = 0.80 * (1 + 0.045 * fibra) * (1 + 0.62 * wm) * (1 - 0.62 * np.clip(osc(F) - 0.10, 0, 1)) * (1 - 0.44 * cv2.GaussianBlur(np.clip(osc(Q.X)[:, ::-1] - 0.10, 0, 1), (0, 0), 3.0))
    hilo = su(17, 14, np.abs(x_ - HILO))
    im = Image.new('L', (H, 40), 0)
    d = ImageDraw.Draw(im)
    for x in range(0, H, 560):
        d.text((x, 20), 'CIEN · FALTAN 300 ·', font=letra('archivo-black', 27), fill=255, anchor='lm')
    le = np.rot90(np.asarray(im, np.float32) / 255, -1)
    lt = np.zeros((H, W), np.float32)
    lt[:, HILO - 20:HILO + 20] = le
    T *= 1 - hilo * (0.80 - 0.66 * lt)
    T = T * (1 - M['hol'] * 0.82)
    T = T * (1 - M['ven']) + M['ven'] * 1.0
    guarda(np.clip(T, 0, 1), 'luz')
    # y la misma, con los ojos cerrados: por si guiña
    j = np.asarray(Image.open(D + 'grab-gato-dormido-luz.png').convert('L'), np.float32)[60:660, 100:840] / 255
    j = cv2.resize(j, None, fx=1.10, fy=1.10, interpolation=cv2.INTER_CUBIC)
    w2 = np.zeros((H, W), np.float32)
    w2[a:a + j.shape[0], b:b + j.shape[1]] = j
    w2 *= su(1.0, 0.86, np.hypot((x_ - AGUA[0] + 52) / 398, (y_ - AGUA[1] - 5) / 364))
    w2 = cv2.GaussianBlur(np.where(w2 > 0.03, w2 * 1.25 - 0.62, 0), (0, 0), 3.2)
    guarda(np.clip(T * (1 + 0.62 * w2) / (1 + 0.62 * wm), 0, 1), 'luz-guino')
    guarda(cv2.GaussianBlur(P.talla, (0, 0), 1.1), 'alto-frente')
    guarda(cv2.GaussianBlur(Q.talla, (0, 0), 1.1), 'alto-reverso')
    guarda(np.dstack([M['foil'], M['hol'], M['hilo']]), 'tintas')
    guarda(M['ven'], 'ventana')
    for k in range(16):
        Image.fromarray((holo(k / 15) * 255).astype(np.uint8)).save(S + f'holo-{k:02d}.png')
    print('todo', round(time.time() - t0))
