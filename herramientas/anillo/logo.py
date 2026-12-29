"""El logo de SOMA, reconstruido: sale en vector para la página y como mapa de distancias para el 3D.

    python logo.py <logo original.png o -> <src/web/logo.js> <public/web/logo.webp>

Las medidas son las del original (1024 × 585), con el centro de la O en (424.9, 279.8)."""
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

OX, OY, ARO, PUNTO, TA, T = 424.9, 279.8, 56.6, 22.4, 13.6, 15.6
S = [(300, 238), [(289.2, 230.2), (274.5, 224.3), (258.6, 224.3)], [(236, 224.3), (220.3, 234.2), (220.3, 252.2)], [(220.3, 270.4), (239.5, 275.2), (259.4, 278.9)], [(281.6, 283), (301, 288.4), (301, 306.9)], [(301, 325.8), (283.2, 335.4), (259.8, 335.4)], [(242, 335.4), (227.4, 329.6), (214.3, 318.9)]]
M = [(550.6, 219.6), (564.4, 219.6), (612.8, 293.2), (661.2, 219.6), (675, 219.6), (675, 340.4), (660.6, 340.4), (660.6, 246.4), (612.8, 316.8), (565, 246.4), (565, 340.4), (550.6, 340.4)]
A = [(781, 219.6), (794.2, 219.6), (843.4, 340.4), (827.8, 340.4), (787.4, 241.2), (747, 340.4), (731.6, 340.4)]


def eje(n=40):
    p, o = S[0], [S[0]]
    for c in S[1:]:
        for i in range(1, n + 1):
            t = i / n
            o.append(tuple((1 - t) ** 3 * p[k] + 3 * (1 - t) ** 2 * t * c[0][k] + 3 * (1 - t) * t * t * c[1][k] + t ** 3 * c[2][k] for k in (0, 1)))
        p = c[2]
    return o


def contorno_s():
    e = np.array(eje())
    d = np.gradient(e, axis=0)
    d /= np.hypot(*d.T)[:, None]
    n = np.stack([-d[:, 1], d[:, 0]], 1) * T / 2
    return [tuple(p) for p in np.concatenate([e + n, (e - n)[::-1]])]


def pinta(E, caja, todo=True):
    x0, y0, x1, y1 = caja
    im = Image.new('L', (round((x1 - x0) * E), round((y1 - y0) * E)))
    g = ImageDraw.Draw(im)
    q = lambda l: [((x - x0) * E, (y - y0) * E) for x, y in l]
    for l in (contorno_s(), M, A):
        g.polygon(q(l), fill=255)
    if todo:
        for r, c in ((ARO + TA / 2, 255), (ARO - TA / 2, 0), (PUNTO, 255)):
            g.ellipse([(OX - r - x0) * E, (OY - r - y0) * E, (OX + r - x0) * E, (OY + r - y0) * E], fill=c)
    return im


if __name__ == '__main__':
    orig, js, mapa = sys.argv[1:4]
    if orig != '-':
        a = np.asarray(Image.open(orig).convert('RGBA'))[..., 3] > 127
        b = np.asarray(pinta(4, (0, 0, 1024, 585)).resize((1024, 585), Image.LANCZOS)) > 127
        print(f'parecido con el original: {100 * (a & b).sum() / (a | b).sum():.1f} %')
    f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
    px = lambda p: f'{f(p[0] - 200)} {f(p[1] - 210)}'
    ds = f'M{px(S[0])}' + ''.join('C' + ' '.join(px(p) for p in c) for c in S[1:])
    dp = lambda l: 'M' + 'L'.join(px(p) for p in l) + 'Z'
    open(js, 'w').write(f'''// Sale de herramientas/anillo/logo.py. El logo de SOMA en vector, medido del original.
export const CAJA = '0 0 652 140'
export const TRAZO = {{ s: '{ds}', m: '{dp(M)}', a: '{dp(A)}', grueso: {T}, o: {{ x: {f(OX - 200)}, y: {f(OY - 210)}, r: {ARO}, grueso: {TA}, punto: {PUNTO} }} }}
/** El logo como dibujo: `aro` y `punto` llevan clase para poder moverlos. */
export const logo = (clase = 'logo') => `<svg class="${{clase}}" viewBox="${{CAJA}}" aria-hidden="true"><path class="lo-s" d="${{TRAZO.s}}" fill="none" stroke="currentColor" stroke-width="${{TRAZO.grueso}}"/><circle class="lo-aro" cx="${{TRAZO.o.x}}" cy="${{TRAZO.o.y}}" r="${{TRAZO.o.r}}" fill="none" stroke="currentColor" stroke-width="${{TRAZO.o.grueso}}"/><circle class="lo-punto" cx="${{TRAZO.o.x}}" cy="${{TRAZO.o.y}}" r="${{TRAZO.o.punto}}"/><path class="lo-m" d="${{TRAZO.m}}" fill="currentColor"/><path class="lo-a" d="${{TRAZO.a}}" fill="currentColor"/></svg>`
/** Dónde cae cada letra en el mundo del anillo: el centro de la O es el planeta y un punto del dibujo mide PX. */
export const MAPA = {{ caja: [200, 210, 852, 350], o: [{OX}, {OY}], aro: {ARO}, trazo: {TA}, punto: {PUNTO}, alcance: 16 }}
''')
    # el mapa de distancias de S, M y A (la O es el anillo de verdad): 0.5 es la orilla, y llega a 16 puntos
    E = 8
    m = np.asarray(pinta(E, (200, 210, 852, 350), False)) > 127
    d = (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) / E
    d = d.reshape(d.shape[0] // 4, 4, d.shape[1] // 4, 4).mean((1, 3))
    Image.fromarray((np.clip(d / 32 + 0.5, 0, 1) * 255 + 0.5).astype('u1')).save(mapa, lossless=True, exact=True, quality=100, method=6)
    import os
    print(d.shape, os.path.getsize(mapa) // 1024, 'KB')
