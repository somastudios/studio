"""Graba a buril: la forma, la luz y el color de una escena de Blender se vuelven puras líneas, como en los billetes.
Cada línea es una rebanada del volumen, por eso le rodea la cara; y donde hay sombra engorda y se cruza con otra."""
import math

import cv2
import numpy as np

su = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def lee(f):
    import OpenEXR
    k = {}
    for p in OpenEXR.File(f).parts:
        for n, v in p.channels.items():
            k[n.split('.', 1)[1]] = np.nan_to_num(v.pixels.astype(np.float32))
    j = lambda n: np.dstack([k[f'{n}.{e}'] for e in 'XYZ'])
    return dict(C=k['Combined'][..., :3], a=k['Combined'][..., 3], A=k['Diffuse Color'], N=j('Normal'), P=j('Position'), Z=k['Depth.Z'], ID=np.round(k['Object Index.X']).astype(np.int32))


def pendiente(f, ID=None):
    """Cuántas líneas caben por pixel. En las orillas se queda con el lado que no brinca."""
    r = []
    for e in (0, 1):
        d = np.diff(f, axis=e)
        z = np.zeros((1, f.shape[1]) if e == 0 else (f.shape[0], 1), np.float32)
        a, b = np.abs(np.concatenate([d, z], e)), np.abs(np.concatenate([z, d], e))
        r.append(np.minimum(np.where(a == 0, b, a), np.where(b == 0, a, b)))
    return np.hypot(*r)


def lineas(f, cubre, g=None, minimo=0.55):
    """`f`: el campo (una línea por unidad). `cubre`: de 0 a 1, qué tan gorda va. Da tinta con orilla suave."""
    g = np.maximum(pendiente(f) if g is None else g, 1e-4)
    d = np.abs(f - np.floor(f) - 0.5)
    w = cubre / 2 / g  # media línea, en pixeles
    t = np.clip(w - d / g + 0.5, 0, 1) * np.clip(w / minimo, 0, 1)
    fina = su(0.30, 0.46, g)  # si ya no caben, se vuelve tono
    return t * (1 - fina) + cubre * fina


def ruido(h, w, celda, q):
    return cv2.resize(q.normal(size=(h // celda + 3, w // celda + 3)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)


def graba(T, P, ID, capas, q, pulso=0.03, enteras=()):
    """`capas`: por cada cosa (ID) una lista de (eje, paso, desde, hasta, tope): con tonos más oscuros que `desde` empieza,
    en `hasta` ya va completa. La primera lleva puntitos en lo claro, como los que mete el grabador para apagarse."""
    h, w = T.shape
    tinta = np.zeros((h, w), np.float32)
    temblor = ruido(h, w, 46, q) * pulso + ruido(h, w, 150, q) * pulso * 2
    for i, cs in capas.items():
        m = ID == i
        if not m.any():
            continue
        y, x = np.where(m)
        a, b, c, d = max(y.min() - 3, 0), y.max() + 4, max(x.min() - 3, 0), x.max() + 4
        t, p, mm = T[a:b, c:d], P[a:b, c:d], m[a:b, c:d]
        v = np.ones_like(t)
        for n, (eje, paso, desde, hasta, tope) in enumerate(cs):
            e = np.array(eje, np.float32) / np.linalg.norm(eje)
            f = (p @ e) / paso + temblor[a:b, c:d]
            cub = su(desde, hasta, t) * tope
            if n == 0 and i not in enteras:  # en lo claro la línea se corta en rayitas y puntos
                o = np.cross(e, (0.2, 1, 0.1))
                f2 = (p @ (o / np.linalg.norm(o))) / (paso * 2.4) + np.floor(f) * 0.5
                corta = 0.5 + 0.5 * np.cos(2 * np.pi * f2)
                cub = cub * np.clip(0.15 + 1.5 * corta + 3.2 * su(0.90, 0.62, t), 0, 1)
            v *= 1 - lineas(f, cub)
        tinta[a:b, c:d] = np.where(mm, 1 - v, tinta[a:b, c:d])
    return tinta


def filos(Z, ID, N, grueso=2.0, hondo=0.05):
    """El contorno: donde algo tapa a otra cosa, o dobla de golpe."""
    b = np.zeros_like(Z)
    for dx, dy in ((1, 0), (0, 1)):
        zz = np.roll(Z, (dy, dx), (0, 1))
        b = np.maximum(b, ((np.abs(Z - zz) > hondo) | (ID != np.roll(ID, (dy, dx), (0, 1)))).astype(np.float32))
    b[0], b[:, 0] = 0, 0
    d = cv2.distanceTransform((b < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    return np.clip(grueso / 2 - d + 0.9, 0, 1)


def alisa(P, m, s):
    """La forma sin arrugas: las líneas doblan suave. Nomás promedia lo de la misma cosa."""
    w = cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)
    r = cv2.GaussianBlur(P * m[..., None].astype(np.float32), (0, 0), s) / np.maximum(w, 1e-3)[..., None]
    return np.where(m[..., None], r, P)


def curva(p, n=40):
    p = np.array(p, float)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    s = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=i == len(q) - 3):
            s.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(s)


class Trazos:
    """Trazos de grosor variable, a cuatro veces el tamaño para que salgan limpios."""
    def __init__(s, w, h, k=3):
        s.k, s.m = k, np.zeros((h * k, w * k), np.uint8)

    def poli(s, p, v=255):
        cv2.fillPoly(s.m, [np.round(np.asarray(p) * s.k * 16).astype(np.int32)], v, cv2.LINE_AA, 4)

    def pelo(s, p, g, v=255, punta=0.9):
        p = np.asarray(p, float)
        d = np.gradient(p, axis=0)
        n = np.c_[-d[:, 1], d[:, 0]] / (np.linalg.norm(d, axis=1)[:, None] + 1e-9)
        t = np.linspace(0, 1, len(p))
        w = (np.sin(math.pi * (0.04 + 0.92 * t)) ** punta * np.asarray(g) / 2)[:, None]
        s.poli(np.vstack([p + n * w, (p - n * w)[::-1]]), v)

    def sale(s):
        h, w = s.m.shape
        return cv2.resize(s.m, (w // s.k, h // s.k), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
