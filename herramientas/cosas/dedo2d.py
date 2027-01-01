"""Revela los cuadros del gato que contesta al dedo, y deja el pedazo que se mueve en dedo/g/. dedo2d.py <ancho> f1,f2,…"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import json
import os
import sys

sys.path.insert(0, AQUI_R)
import numpy as np
from PIL import Image

import ratero2d as Q
import revelado as R

D = AQUI_R
E = D + '3d/dedo/'
W = int(sys.argv[1])
PRE, BASE = os.environ.get('PRE', 'd'), os.environ.get('BASE', 'base')
B, BU = Q.lee(E + BASE + '-000.exr')
h0 = B['Z'].shape[0]
for f in map(int, sys.argv[2].split(',')):
    sal = D + f'dedo/g/{f:03d}.webp'
    if os.environ.get('SIGUE') and os.path.exists(sal):
        continue
    r = E + f'{PRE}-{f:03d}' if f >= 0 else E + BASE + '-000'
    d = json.load(open(r + '.json'))
    k, uv = Q.lee(r + '.exr')
    y0 = round(h0 * d['recorte']) if 'recorte' in d else 0
    n = k['Z'].shape[0]
    if 'recorte' in d:
        K, U = {a: v.copy() for a, v in B.items()}, BU.copy()
        for a in K:
            K[a][y0:y0 + n] = k[a]
        U[y0:y0 + n] = uv
        k, uv = K, U
    X = Q.billetes(k, uv, W, d, R.revela(R.crece(dict(k), W), 0, foco=None, vin=0.7).astype(np.float32))
    im = Image.fromarray((X * 255).clip(0, 255).astype(np.uint8))
    H = im.height
    if f < 0:
        im.save(D + 'dedo/g/tienda.webp', quality=84, method=6)
        json.dump(dict(w=W, h=H, y=round(H * y0 / h0)), open(D + 'dedo/g/medidas.json', 'w'))
    else:
        a = round(H * 0.335)
        im.crop((0, a, W, round(H * 0.745))).save(sal, quality=74, method=6)
