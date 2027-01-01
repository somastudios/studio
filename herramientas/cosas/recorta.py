"""La foto de Blender, recortada: le pone su orilla de papel rasgado a lo que importa y un grano muy leve. recorta.py <base sin extensión> <ancho> <salida> [grueso]"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import sys
sys.path.insert(0, AQUI_R)
import cv2
import numpy as np
import revelado as R
from PIL import Image


def orilla(X, ids, grueso=1.0, grupos=((1, 2),)):
    """`X` de 0 a 1. Cada grupo lleva su orilla por fuera, como cortado con tijera; los hoyos de adentro se quedan limpios."""
    H, W = X.shape[:2]
    P = R._P.setdefault((W, H), R.Papel(W, H))
    e = W / 1080
    Y = X.copy()
    for g in grupos:
        m = np.isin(ids, g).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((int(5 * e) | 1,) * 2, np.uint8))
        m = (cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6 * e) > 0.5).astype(np.uint8)
        c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        lleno = cv2.drawContours(np.zeros_like(m), c, -1, 1, -1)
        d = cv2.GaussianBlur(cv2.distanceTransform(1 - lleno, cv2.DIST_L2, 5), (0, 0), 1.2 * e)
        bor = (9.0 + 2.6 * P.grande + 0.9 * cv2.GaussianBlur(P.medio, (0, 0), 3 * e) + 0.35 * P.fino) * e * grueso
        b = R.su(0.8, -0.8, (d - bor) / max(e, 0.5)) * (1 - ((lleno > 0) & (m == 0)))
        som = cv2.GaussianBlur(np.roll(b, (int(7 * e), int(6 * e)), (0, 1)), (0, 0), 5 * e) * (1 - b)
        Y = Y * (1 - 0.34 * som[..., None])
        luz = 0.975 + 0.012 * P.medio - 0.07 * np.clip(1 - (bor - d) / (1.8 * e), 0, 1)
        pap = np.dstack([0.985 * luz, 0.955 * luz, 0.895 * luz])
        al = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.7 * e)
        Y = Y * (1 - b[..., None]) + b[..., None] * (pap * (1 - al[..., None]) + X * al[..., None])
    return Y


def resplandor(X, a=1.0):
    """Lo que arde se desborda tantito: nada más para la flama."""
    e = X.shape[1] / 1080
    m = np.clip((X.min(2) - 0.72) / 0.2, 0, 1)
    m = m * (cv2.GaussianBlur(m, (0, 0), 3 * e) > 0.25)
    g = sum(cv2.GaussianBlur(m, (0, 0), s * e) * p for s, p in ((9, 0.9), (30, 1.5), (95, 3.2)))
    return 1 - (1 - X) * (1 - np.clip(g[..., None] * a * np.array((1.0, 0.52, 0.20), np.float32), 0, 0.85))


def vivo(X, ids, k=1.26):
    """La luz deslava lo impreso: se le regresa el color, nomás a las cosas."""
    l = R.oklab(X.astype(np.float32))
    w = cv2.GaussianBlur((ids > 0).astype(np.float32), (0, 0), 1.0)[..., None]
    l[..., 1:] *= 1 + (k - 1) * w
    l[..., :1] -= 0.045 * w * np.sin(np.clip(l[..., :1], 0, 1) * np.pi)
    return R.rgb(l).clip(0, 1)


def naranja(X, ids, de=1):
    """La luz se lleva el naranja a salmón; se regresa, nomás en la pieza `de`."""
    l = R.oklab(X.astype(np.float32))
    L, a, b = l[..., 0], l[..., 1], l[..., 2]
    c, h = np.hypot(a, b), np.degrees(np.arctan2(b, a))
    w = R.su(0.52, 0.60, L) * R.su(20, 30, h) * (1 - R.su(58, 74, h)) * R.su(0.06, 0.10, c)
    w = cv2.GaussianBlur(w * (ids == de), (0, 0), 0.8)
    h2, c2 = np.radians(h + w * np.clip(60 - h, 0, 22)), c * (1 + 0.14 * w)
    return R.rgb(np.dstack([L, c2 * np.cos(h2), c2 * np.sin(h2)]).astype(np.float32)).clip(0, 1)


if __name__ == '__main__':
    f, W, sal = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    k = R.lee(f + '.exr')
    X = np.asarray(Image.open(f + '.png').convert('RGB'), np.float32) / 255
    H = round(X.shape[0] * W / X.shape[1])
    ids = cv2.resize(k['ID'].astype(np.float32), (W, H), interpolation=cv2.INTER_NEAREST).round().astype(int)
    X = cv2.resize(X, (W, H), interpolation=cv2.INTER_LANCZOS4).clip(0, 1)
    que = sys.argv[5:] 
    if 'naranja' in que:
        X = naranja(X, ids)
    if 'vivo' in que:
        X = vivo(X, ids)
    Y = orilla(X, ids, float(sys.argv[4]) if len(sys.argv) > 4 else 1.0)
    if 'flama' in que:
        y0, y1, x0, x1 = int(0.10 * H), int(0.42 * H), int(0.34 * W), int(0.68 * W)
        Z = np.zeros_like(Y); Z[y0:y1, x0:x1] = X[y0:y1, x0:x1]
        Y = 1 - (1 - Y) * (1 - resplandor(Z).clip(0, 1) * (1 - (Z.sum(2, keepdims=True) > 0)) - (resplandor(Z) - Z) * (Z.sum(2, keepdims=True) > 0))
    P = R._P[(W, H)]
    Y = Y * (1 + 0.012 * P.medio + 0.014 * P.fino)[..., None]  # apenas un grano
    Image.fromarray((Y.clip(0, 1) * 255).astype(np.uint8)).save(sal)
