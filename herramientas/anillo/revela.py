"""Revela un cuadro: de luz lineal (EXR) a imagen, con el resplandor de un lente de verdad.

    python revela.py entra.exr sale.png [exposicion] [resplandor]"""
import sys

import numpy as np

import bpy  # nada más para abrir el EXR


def abre(ruta):
    im = bpy.data.images.load(ruta, check_existing=False)
    im.colorspace_settings.name = 'Non-Color'
    w, h = im.size
    a = np.empty(w * h * 4, 'f4')
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1].copy()


def _borra(a, s):
    from scipy.ndimage import gaussian_filter
    return np.stack([gaussian_filter(a[..., i], s, mode='constant', truncate=3.2) for i in range(3)], -1)


def resplandor(a, k=0.10):
    """Lo que un lente riega alrededor de lo brillante: una suma de campanas, cada vez más anchas y más tenues."""
    h, w = a.shape[:2]
    e = h / 900
    f = np.minimum(a, 24)
    out = np.zeros_like(a)
    t = 0
    for s, p, tinte in ((1.6, 0.42, (1, 1, 1)), (5, 0.26, (1, 1, 1)), (15, 0.16, (0.94, 0.98, 1.06)), (44, 0.10, (0.85, 0.95, 1.2)), (120, 0.06, (0.72, 0.9, 1.35))):
        d = max(1, int(s * e / 4))
        if d > 1:  # de lejos se calcula en chico
            hh, ww = (h // d) * d, (w // d) * d
            c = f[:hh, :ww].reshape(hh // d, d, ww // d, d, 3).mean((1, 3))
            b = _borra(c, s * e / d)
            from scipy.ndimage import zoom
            b = zoom(b, (h / b.shape[0], w / b.shape[1], 1), order=1)[:h, :w]
        else:
            b = _borra(f, s * e)
        out += b * p * np.array(tinte, 'f4')
        t += p
    return a * (1 - k) + out / t * k


def tono(x):
    """Una curva de película: respeta el color de las pantallas y no quema las nubes."""
    # se trabaja en luz, con un poco de cruce entre canales arriba para que lo muy brillante tire a blanco
    m = x.max(-1, keepdims=True)
    y = m / (1 + np.maximum(0, m - 0.55) / 0.62) if False else m
    lim, ini = 1.0, 0.62
    z = np.where(y > ini, ini + (lim - ini) * (1 - np.exp(-(y - ini) / (lim - ini))), y)
    c = x * (z / np.maximum(m, 1e-6))
    q = np.clip((m - 0.9) / 3.2, 0, 1) ** 0.8
    return c * (1 - q) + z * q


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def revela(a, exposicion=1.0, brillo=0.10, grano=0.010, semilla=1, vineta=0.42):
    """Devuelve color y transparencia, con el color ya multiplicado por ella."""
    al = a[..., 3:].clip(0, 1) if a.shape[-1] == 4 else None
    a = resplandor(a[..., :3] * exposicion, brillo)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype('f4')
    r2 = ((xx - w / 2) / w) ** 2 + ((yy - h / 2) / w) ** 2
    a *= (1 - vineta * np.clip(r2 / 0.36, 0, 1))[..., None]
    y = srgb(tono(a))
    g = np.random.default_rng(semilla).normal(0, 1, (h, w, 1)).astype('f4')
    y = y + g * grano * (0.35 + 0.65 * (1 - np.abs(2 * y.mean(-1, keepdims=True) - 0.75))) * (1 if al is None else al)
    y = np.clip(y, 0, 1)
    if al is not None:
        y = np.concatenate([y, np.maximum(al, 0)], -1)
    return (y * 255 + 0.5).astype('u1')


def guarda(y, ruta):
    """A PNG. Ahí la transparencia va sin multiplicar: lo que solo es luz se guarda con la transparencia que le toca."""
    from PIL import Image
    f = y.astype('f4') / 255
    if f.shape[-1] == 4:
        al = np.maximum(f[..., 3:], f[..., :3].max(-1, keepdims=True))
        f = np.concatenate([f[..., :3] / np.maximum(al, 1e-4), al], -1)
    Image.fromarray((np.clip(f, 0, 1) * 255 + 0.5).astype('u1')).save(ruta)


if __name__ == '__main__':
    a = abre(sys.argv[1])
    guarda(revela(a, *(float(x) for x in sys.argv[3:5])), sys.argv[2])
