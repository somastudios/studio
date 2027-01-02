"""Revela el retrato del gato y lo recorta con su orilla de papel y su sombra. cara2d.py <ancho final> nombre,…"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import json, os, sys
D = AQUI_R
sys.path.insert(0, D)
import cv2
import numpy as np
from PIL import Image
import revelado as R
cv2.setNumThreads(2)
AN = int(sys.argv[1]); L = sys.argv[2].split(',')
U = 232  # cuánto mide de ancho en la foto de la tienda
K = {n: R.lee(D + f'3d/cara/cara-{n}.exr') for n in L}
# el mismo recorte para todas: si no, la cabeza brinca entre una cara y otra
f = D + '3d/cara/recorte.json'
M = np.max([k['ID'] > 0 for k in K.values()], axis=0)
if len(L) > 1 or not os.path.exists(f):
    y, x = np.where(M); w = x.max() - x.min(); q = round(w * 0.055)
    json.dump([int(x.min() - q), int(y.min() - q), int(x.max() + q), int(y.max() + round(q * 1.5))], open(f, 'w'))
x0, y0, x1, y1 = json.load(open(f))
def corta(a):
    h, w = a.shape[:2]; p = [(max(0, -y0), max(0, y1 - h)), (max(0, -x0), max(0, x1 - w))] + [(0, 0)] * (a.ndim - 2)
    lejos = 1e3 if a.ndim == 2 and a.dtype != np.int32 else 0
    a = np.pad(a, p, constant_values=lejos); return a[max(0, y0):max(0, y0) + y1 - y0, max(0, x0):max(0, x0) + x1 - x0]
for n, k in K.items():
    k = {c: corta(a) for c, a in k.items()}
    k = R.crece(k, AN * 2) if k['Z'].shape[1] != AN * 2 else k
    H, W = k['Z'].shape; e = W / U * 0.80  # un pelito más fino que la tienda: esto se ve de cerca
    P = R.Papel(W, H); p = 11.8 * e; g = P.x * 0.7071 + P.y * 0.7071, -P.x * 0.7071 + P.y * 0.7071
    P.trama = 0.5 + 0.25 * (np.cos(2 * np.pi * g[0] / p) + np.cos(2 * np.pi * g[1] / p)); R._P[(W, H)] = P
    X = R.revela(k, 0, foco=None, vin=0, marco=(round(1080 * e), round(2337 * e), 0, 0), ref=float(os.environ.get('REF', 1.35)))
    m = (k['ID'] > 0).astype(np.uint8); d = cv2.distanceTransform(1 - m, cv2.DIST_L2, 5)
    a = np.clip((5.2 + 0.9 * P.medio) * e * 1.05 - d + 0.5, 0, 1); a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.0)
    an = np.clip(3.0 * e - d, 0, 1)[..., None]
    X = X * (d <= 0.5)[..., None] + (d > 0.5)[..., None] * (np.array([0.985, 0.945, 0.855]) * (1 + 0.25 * P.relieve[..., None]))  # la orilla, del mismo papel que las cajas
    so = cv2.GaussianBlur(np.roll(a, (int(8 * e), int(4 * e)), (0, 1)), (0, 0), 5 * e) * 0.62 * (1 - a)
    A = a + so * (1 - a); C = (X * a[..., None] + np.array([0.16, 0.03, 0.12]) * (so * (1 - a))[..., None]) / np.maximum(A, 1e-4)[..., None]
    o = np.dstack([np.clip(C, 0, 1), A]); o = cv2.resize((o * 255 + 0.5).astype(np.uint8), (AN, round(H * AN / W)), interpolation=cv2.INTER_AREA)
    i = Image.fromarray(o, 'RGBA'); i.save(D + f'3d/cara/{n}.png'); i.save(D + f'picos/web/g/cara-{n}.webp', quality=86, method=6); print(n, o.shape)
