"""Lo que se imprime sin Blender: las fotos en puntos de imprenta a 45 grados, la tinta del «ya» y el mapa de nubes.

Las fotos son pedazos de nuestros propios renders. fotos.py va antes de hojas.cjs; fotos.py tinta, después de recortes.cjs.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
SALE = os.path.join(AQUI, 'sale')
R = os.path.join(AQUI, '..', '..', 'public', 'web', '')
# archivo, recorte en fracciones, cuánto se aclara
F = {
    'caja': (R + 'lugar-3-v.webp', (0.0, 0.265, 0.56, 0.66), 1.25),
    'huevos': (R + 'lugar-2-v.webp', (0.0, 0.33, 0.47, 0.64), 1.05),
    'reloj': (R + 'lugar-4-v.webp', (0.0, 0.30, 0.47, 0.63), 1.5),
    'poste': (R + 'lugar-1-v.webp', (0.02, 0.10, 0.50, 0.64), 1.0),
    'campana': (R + 'mostrador-c.webp', (0.02, 0.42, 0.50, 0.68), 1.25),
}


def puntos(gris, celda, ang=45, suave=0.9):
    """De grises (0 negro, 1 blanco) a puntos de tinta. `celda` es cuánto mide cada punto, en pixeles."""
    h, w = gris.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    a = np.deg2rad(ang)
    u, v = (x * np.cos(a) + y * np.sin(a)) / celda, (-x * np.sin(a) + y * np.cos(a)) / celda
    trama = (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * v)) / 4 + 0.5
    return np.clip((gris - trama) * celda * suave + 0.5, 0, 1)


def tinta():
    """El «ya», de letra digital a tinta: sin picos, con la orilla que se corre y la pluma que a ratos se seca."""
    w, h = 3000, 2200
    r = np.random.default_rng(8)

    def nube(n, a):
        z = r.uniform(-1, 1, (n, int(n * w / h))).astype(np.float32)
        return np.asarray(Image.fromarray(z).resize((w, h), Image.BICUBIC)) * a

    im = Image.open(os.path.join(SALE, 'rec-ya.png')).convert('L').resize((w, h), Image.LANCZOS)
    g = 1 - np.asarray(im.filter(ImageFilter.GaussianBlur(17)), np.float32) / 255
    m = np.clip((g + nube(260, 0.035) + nube(620, 0.03) - 0.47) * 9 + 0.5, 0, 1)
    seca = np.clip(nube(9, 0.5) + nube(26, 0.35) + nube(900, 0.55) - 0.52, 0, 1) * 0.9
    t = m * (1 - np.clip(seca, 0, 0.55))
    Image.fromarray(((1 - t) * 255).astype(np.uint8)).convert('RGB').save(os.path.join(SALE, 'rec-ya2.png'))


if __name__ == '__main__':
    os.makedirs(SALE, exist_ok=True)
    if 'tinta' in sys.argv:
        tinta()
        raise SystemExit
    Image.open(R + 'nubes.webp').convert('L').save(os.path.join(SALE, 'nubes.png'))
    Image.new('RGB', (64, 64), (255, 255, 255)).save(os.path.join(SALE, 'blanco.png'))
    for k, (f, (x0, y0, x1, y1), claro) in F.items():
        im = Image.open(f).convert('L')
        w, h = im.size
        im = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
        im = im.resize((840, int(840 * im.height / im.width)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(6, 140, 2))
        g = np.asarray(im, np.float32) / 255
        lo, hi = np.percentile(g, 2), np.percentile(g, 98)
        g = np.clip((g - lo) / (hi - lo), 0, 1) ** (1 / claro)
        p = puntos(0.04 + g * 0.92, 12)
        Image.fromarray((p * 255).astype(np.uint8)).save(os.path.join(SALE, f'foto-{k}.png'))
        print(k, im.size)
