"""Revela la tienda de «Pero te escribieron» y los pedazos que se mueven, todos sobre el mismo papel.
picos2d.py base | grano | s:va0,va1,… | t:t0,…"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import json
import os
import sys

D = AQUI_R
sys.path.insert(0, D)
import cv2
import numpy as np
from PIL import Image

import revelado as R

cv2.setNumThreads(int(os.environ.get('HILOS', 1)))
E, G = D + '3d/picos/', D + 'picos/web/g/'
CW, CH = 1080, 2337
que = sys.argv[1]
B = R.lee(E + 'base-va0.exr')
h0, w0 = B['Z'].shape
MW = round(CH * w0 / h0)
X0 = (MW - CW) // 2
P = R.Papel(MW, CH)
p = 6.4 * CW / 585  # los puntos, del tamaño que les toca en el celular
g = P.x * 0.7071 + P.y * 0.7071, -P.x * 0.7071 + P.y * 0.7071
P.trama = 0.5 + 0.25 * (np.cos(2 * np.pi * g[0] / p) + np.cos(2 * np.pi * g[1] / p))


def revela(k, v=None, **mas):
    """`v`: la ventana (x0, y0, x1, y1) que se revela, en la foto completa."""
    k = R.crece(k, MW)
    assert k['Z'].shape == (CH, MW), k['Z'].shape
    Q = P
    if v:
        x0, y0, x1, y1 = v
        k = {n: a[y0:y1, x0:x1] for n, a in k.items()}
        Q = R.Papel.__new__(R.Papel)
        for n, a in vars(P).items():
            setattr(Q, n, a[y0:y1, x0:x1] if isinstance(a, np.ndarray) else a)
    R._P[(k['Z'].shape[1], k['Z'].shape[0])] = Q
    return R.revela(k, 0, vin=0.55, marco=(CW, CH, X0, 0), **mas)


def guarda(X, n, q):
    Image.fromarray((np.clip(X, 0, 1) * 255 + 0.5).astype(np.uint8)).save(G + n + '.webp', quality=q, method=6)


if que == 'base':
    X = revela(B)
    guarda(X[:, X0:X0 + CW], 'base', 84)
    guarda(X[:, :X0], 'izq', 78); guarda(X[:, X0 + CW:X0 + CW + X0], 'der', 78)
    Image.fromarray((np.clip(X, 0, 1) * 255).astype(np.uint8)).resize((MW // 2, CH // 2)).save(D + 'picos/mega.png')
elif que == 'noche':
    X = revela(R.lee(E + 'noche-noche.exr'), foco=None, ref=0.27)
    guarda(X[:, X0:X0 + CW], 'noche', 80)
    guarda(X[:, :X0], 'noche-izq', 72); guarda(X[:, X0 + CW:X0 + CW + X0], 'noche-der', 72)
elif que == 'grano':
    a = lambda x, f: np.clip(0.5 + f * x[300:812, 300:812], 0, 1)
    Image.fromarray((np.dstack([a(P.relieve, 1.0), a(P.fino, 0.5), a(P.medio, 0.5)]) * 255).astype(np.uint8)).save(G + 'grano.webp', quality=78, method=6)
    m = json.load(open(G + 'medidas.json')) if os.path.exists(G + 'medidas.json') else {}
    for c, n in (('s', 'va0 va1 va2 va3 a0 a1 a2 b0 b1 b2 c0 c1 c2 d0 d1 d2 e1 f0 f1 f2 f3'), ('t', 't0 t1 t2'), ('g', 'g1 g2 g3 g4 h1 h2 h3')):
        x0, y0, x1, y1 = (v * CH / h0 for v in json.load(open(E + f'{c}-{c}.json'))['r'])
        r = [int(x0) + 4, int(y0) + 4, int(x1) - 4, int(y1) - 4]
        m[c] = dict(x=r[0] - X0, y=r[1], w=r[2] - r[0], h=r[3] - r[1], n=n.split())
    m['ala'], m['alaAlto'], m['caras'] = X0, CH, 'ojo lado abajo medio duerme oreja'.split()
    json.dump(m, open(G + 'medidas.json', 'w')); print(m)
else:
    c, n = que.split(':')
    m = json.load(open(G + 'medidas.json'))[c]
    a, b, x1, y1 = json.load(open(E + f'{c}-{c}.json'))['r']
    v = [max(0, m['x'] + X0 - 170), max(0, m['y'] - 300), min(MW, m['x'] + X0 + m['w'] + 170), min(CH, m['y'] + m['h'] + 170)]
    for f in n.split(','):
        k, z = {q: w.copy() for q, w in B.items()}, R.lee(E + f'{c}-{f}.exr')
        hh, ww = z['Z'].shape
        for q in k:
            k[q][b:b + hh, a:a + ww] = z[q]
        X = revela(k, v)
        y, x = m['y'] - v[1], m['x'] + X0 - v[0]
        guarda(X[y:y + m['h'], x:x + m['w']], f'{c}-{f}', 80)
print(que, 'listo')
