"""Alista la vitrina de los trabajos para la página: apagada, prendida, su profundidad, y dónde quedó cada hueco y cada
pantalla.

    python vitrina_hojas.py <carpeta de los renders> public/web/vitrina src/web/vitrina.json"""
import json
import os
import sys

import numpy as np
from PIL import Image

DE, A, DATOS = sys.argv[1:4]


def plano(z, esq):
    """Qué tan lejos está una pantalla en cada punto de la foto: z = a·x + b·y + c. Lo que está más cerca, la tapa."""
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = esq
    u, v = [q.ravel() for q in np.meshgrid(np.linspace(0.06, 0.94, 24), np.linspace(0.05, 0.95, 48))]
    x = (1 - v) * ((1 - u) * x0 + u * x1) + v * ((1 - u) * x3 + u * x2)
    y = (1 - v) * ((1 - u) * y0 + u * y1) + v * ((1 - u) * y3 + u * y2)
    H, W = z.shape
    d, M = z[np.clip((y * H).astype(int), 0, H - 1), np.clip((x * W).astype(int), 0, W - 1)], np.stack([x, y, np.ones_like(x)], 1)
    si = d <= np.median(d) + 0.06
    for _ in range(4):
        p = np.linalg.lstsq(M[si], d[si], rcond=None)[0]
        si = np.abs(M @ p - d) < 0.012
    return [round(float(q), 5) for q in p]


os.makedirs(A, exist_ok=True)
sale, total = {}, 0
for forma, carpeta, fin in (('ancha', 'vitrina', ''), ('alta', 'vitrina-alto', '-alta')):
    d = os.path.join(DE, carpeta)
    q = json.load(open(d + '/set.json'))
    for nombre, calidad in (('apagada', 80), ('prendida', 86)):
        im = Image.open(f'{d}/{nombre}.png').convert('RGB')
        f = os.path.join(A, nombre + fin + '.webp')
        im.save(f, quality=calidad, method=6)
        total += os.path.getsize(f)
        print(nombre + fin, im.size, os.path.getsize(f) // 1024, 'KB')
    z = Image.open(d + '/apagada-p.png').convert('L')
    f = os.path.join(A, 'prof' + fin + '.webp')
    z.save(f, lossless=True, method=6)
    total += os.path.getsize(f)
    z = np.asarray(z).astype('f4') / 255
    ps = [[(q['planos'][f'p{i}'][k], q['planos'][f'p{i}'][k + 1]) for k in (0, 2, 4, 6)] for i in range(4)]
    pl = [plano(z, p) for p in ps]
    # a qué profundidad se queda quieta la imagen cuando se mueve el cursor: la de las pantallas
    foco = np.mean([sum(a * b for a, b in zip(c, (np.mean([e[0] for e in p]), np.mean([e[1] for e in p]), 1))) for c, p in zip(pl, ps)])
    sale[forma] = {'w': im.width, 'h': im.height, 'mueble': q['mueble'], 'cenefa': q['cenefa'], 'foco': round(float(foco), 4), 'huecos': q['huecos'],
                   'esq': [[[round(x * im.width, 1), round(y * im.height, 1)] for x, y in p] for p in ps], 'pl': pl}
json.dump(sale, open(DATOS, 'w'), separators=(',', ':'))
print('todo', total // 1024, 'KB')
