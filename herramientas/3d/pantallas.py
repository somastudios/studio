"""Poner en una foto lo que se ve en un celular, con su perspectiva y con los reflejos de su vidrio."""
import math

import numpy as np
from PIL import Image


def homografia(q):
    """De la pantalla (0 a 1) a la foto, y su inversa. `q`: arriba izq, arriba der, abajo der, abajo izq."""
    m, v = [], []
    for (u, w), (x, y) in zip(((0, 0), (1, 0), (1, 1), (0, 1)), q):
        m += [[u, w, 1, 0, 0, 0, -u * x, -w * x], [0, 0, 0, u, w, 1, -u * y, -w * y]]; v += [x, y]
    h = np.append(np.linalg.solve(np.array(m, 'f8'), np.array(v, 'f8')), 1).reshape(3, 3)
    return np.linalg.inv(h)


chicas = {}
def pantalla(im, ruta, q, tapa=False):
    """Pone la pantalla de `ruta` encima del vidrio con la misma cuenta que la página (motor/foto.js): se le siguen viendo los reflejos.
    `tapa`: lo que haya encima del vidrio (unas gotas) sí la tapa."""
    H, W = im.shape[:2]
    q = [(q[i] * W, q[i + 1] * H) for i in (0, 2, 4, 6)]
    an = math.dist(q[0], q[1])
    clave = (ruta, round(an / 24))
    if clave not in chicas:
        p = Image.open(ruta).convert('RGBA'); w = max(40, min(p.width, round(an * 1.15)))
        chicas[clave] = np.asarray(p.resize((w, round(p.height * w / p.width)), Image.LANCZOS)).astype('f4') / 255
    p = chicas[clave]; h, w = p.shape[:2]
    x0, x1, y0, y1 = max(0, int(min(v[0] for v in q)) - 2), min(W, int(max(v[0] for v in q)) + 3), max(0, int(min(v[1] for v in q)) - 2), min(H, int(max(v[1] for v in q)) + 3)
    if x1 <= x0 or y1 <= y0: return im
    yy, xx = np.mgrid[y0:y1, x0:x1].astype('f8'); I = homografia(q)
    z = I[2, 0] * (xx + .5) + I[2, 1] * (yy + .5) + I[2, 2]; u = (I[0, 0] * (xx + .5) + I[0, 1] * (yy + .5) + I[0, 2]) / z; v = (I[1, 0] * (xx + .5) + I[1, 1] * (yy + .5) + I[1, 2]) / z
    a, b = np.clip(u * w - .5, 0, w - 1.001), np.clip(v * h - .5, 0, h - 1.001); i, j = a.astype(int), b.astype(int); fa, fb = (a - i)[..., None], (b - j)[..., None]
    c = (p[j, i] * (1 - fa) + p[j, i + 1] * fa) * (1 - fb) + (p[j + 1, i] * (1 - fa) + p[j + 1, i + 1] * fa) * fb
    ala = np.clip(np.minimum.reduce([u, 1 - u]) * an + .5, 0, 1) * np.clip(np.minimum.reduce([v, 1 - v]) * an * h / w + .5, 0, 1)
    en = (c[..., 3] * ala)[..., None]; x = c[..., :3]; f = im[y0:y1, x0:x1]
    if tapa: en = en * (1 - np.clip((f.max(-1, keepdims=True) - .06) / .09, 0, 1))
    im[y0:y1, x0:x1] = f + (x + f * (1 - x) * .8 - f) * en
    return im
