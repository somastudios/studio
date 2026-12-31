"""Poner en una foto lo que se ve en un celular, con su perspectiva y con los reflejos de su vidrio."""
import math

import numpy as np
from PIL import Image
from scipy import ndimage as nd


def homografia(q):
    """De la pantalla (0 a 1) a la foto, y su inversa. `q`: arriba izq, arriba der, abajo der, abajo izq."""
    m, v = [], []
    for (u, w), (x, y) in zip(((0, 0), (1, 0), (1, 1), (0, 1)), q):
        m += [[u, w, 1, 0, 0, 0, -u * x, -w * x], [0, 0, 0, u, w, 1, -u * y, -w * y]]; v += [x, y]
    h = np.append(np.linalg.solve(np.array(m, 'f8'), np.array(v, 'f8')), 1).reshape(3, 3)
    return np.linalg.inv(h)


def gotas(f, dentro, todo, an):
    """Las gotas de café que cayeron en el vidrio: dónde están y cuánta luz de la pantalla dejan pasar. En la orilla, donde
    son delgadas, se ven ámbar; en medio, café. Una gota es chica, café y no es el aro del celular ni la taza."""
    l = f.max(-1); aro = (f[..., 2] - f[..., 0] > .03) & (l > .05); aro = nd.binary_dilation(aro, iterations=1)  # el borde azul de la taza
    ancho = max(.7, an / 330); g, luz = np.zeros(l.shape, 'f4'), np.zeros(f.shape, 'f4')
    for u in (.05, .075, .10):  # si a una se le junta un reflejo del vidrio, con más luz se separan
        e, n = nd.label((l > u) & dentro & ~aro & (g < .5))
        for i, r in enumerate(nd.find_objects(e)):
            m = e[r] == i + 1; a = m.sum() / todo
            if not 2.4e-5 < a < 3e-3: continue
            c = f[r][m].mean(0)
            if not (.42 < c[1] / c[0] < .72 and .22 < c[2] / c[0] < .72 and c.max() < .30): continue
            r = tuple(slice(max(0, q.start - 4), min(l.shape[k], q.stop + 4)) for k, q in enumerate(r))
            m = nd.binary_fill_holes(nd.binary_dilation(e[r] == i + 1, iterations=max(1, round(an / 280)))) & ~aro[r]; d = nd.distance_transform_edt(m); d /= d.max()
            yy, xx = np.nonzero(m); cy, cx, k = yy.mean(), xx.mean(), max(1., np.sqrt(m.sum() / math.pi))
            yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]
            gordo = np.sqrt(np.clip(1 - (1 - d) ** 2, 0, 1)); lado = np.clip(1 + .45 * ((yy - cy) - (xx - cx)) / k, .55, 1.6)  # la luz entra por arriba a la derecha y se junta del otro lado
            q = np.exp(-gordo[..., None] * np.array([1.0, 2.1, 4.2])) * lado[..., None]; s = np.clip((nd.gaussian_filter(m.astype('f4'), ancho) - .5) * 1.7 + .5, 0, 1) * ~aro[r]
            luz[r] = np.where((s > g[r])[..., None], q, luz[r]); g[r] = np.maximum(g[r], s)
    return g[..., None], luz, aro[..., None]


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
    if tapa: g, luz, aro = gotas(f, (u > 0) & (u < 1) & (v > 0) & (v < 1), W * H, an); en = en * ~aro
    sale = f + (x + f * (1 - x) * .8 - f) * en
    if tapa:
        s = an / 60; sale = sale * (1 - g) + (f + nd.gaussian_filter(x, (s, s, 0)) * luz) * g
    im[y0:y1, x0:x1] = sale
    return im
