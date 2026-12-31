"""Alista las fotos de los lugares para la página: la foto, su profundidad y dónde quedó la pantalla del celular.

    python lugares_hojas.py <carpeta de los renders> public/web src/web/lugares.json"""
import json
import os
import sys

import numpy as np
from PIL import Image

DE, A, DATOS = sys.argv[1:4]
IDS = ('taqueria', 'barberia', 'abarrotes', 'caja', 'buro')


def plano(z, esq):
    """Qué tan lejos está la pantalla en cada punto de la foto: z = a·x + b·y + c (1/z es una rampa pareja). Lo que
    está más cerca que eso, la tapa; así un reflejo en el vidrio no se confunde con algo que está enfrente."""
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = esq
    u, v = [q.ravel() for q in np.meshgrid(np.linspace(0.06, 0.94, 24), np.linspace(0.05, 0.95, 48))]
    x = (1 - v) * ((1 - u) * x0 + u * x1) + v * ((1 - u) * x3 + u * x2)
    y = (1 - v) * ((1 - u) * y0 + u * y1) + v * ((1 - u) * y3 + u * y2)
    H, W = z.shape
    d, A = z[np.clip((y * H).astype(int), 0, H - 1), np.clip((x * W).astype(int), 0, W - 1)], np.stack([x, y, np.ones_like(x)], 1)
    si = d <= np.median(d) + 0.06
    for _ in range(4):
        p = np.linalg.lstsq(A[si], d[si], rcond=None)[0]
        si = np.abs(A @ p - d) < 0.012
    return [round(float(q), 5) for q in p]


# en compu el texto va a la izquierda: lo que hay en la mesa y le puede quedar debajo (desde dónde, y de qué altura a cuál, en partes de la foto)
ESTORBO = {'abarrotes': (0.420, 0.135, 0.448), 'caja': (0.383, 0.362, 0.870)}

os.makedirs(os.path.join(A, 'lugares'), exist_ok=True)
sale, total = json.load(open(DATOS)) if os.path.exists(DATOS) else {}, 0  # lo que todavía no se renderiza se queda como estaba
for l in IDS:
    q = None
    sale.setdefault(l, {})
    for forma, fin in (('ancha', ''), ('alta', '-alto')):
        d = os.path.join(DE, l + fin)
        if not os.path.exists(d + '/foto-p.png') or not os.path.exists(d + '/set.json'):
            print(l, forma, 'se queda como estaba')
            continue
        im = Image.open(d + '/foto.png').convert('RGB')
        q = json.load(open(d + '/set.json'))
        p = q['planos']['pantalla']
        n = l + ('-alta' if fin else '')
        f = os.path.join(A, 'lugares', n + '.webp')
        im.save(f, quality=84, method=6)
        g = os.path.join(A, 'lugares', n + '-p.webp')
        z = Image.open(d + '/foto-p.png').convert('L')
        z.save(g, lossless=True, method=6)
        esq = [(p[i], p[i + 1]) for i in (0, 2, 4, 6)]
        pl = plano(np.asarray(z).astype('f4') / 255, esq)
        total += os.path.getsize(f) + os.path.getsize(g)
        sale[l][forma] = {'w': im.width, 'h': im.height, 'esq': [[round(p[i] * im.width, 1), round(p[i + 1] * im.height, 1)] for i in (0, 2, 4, 6)], 'foco': round(sum(pl[0] * x + pl[1] * y + pl[2] for x, y in esq) / 4, 4), 'pl': pl}
        if 'orilla' in q['planos']:  # a qué altura está la orilla de la mesa: el texto empieza abajo de ella
            sale[l][forma]['orilla'] = [round(q['planos']['orilla'][1] * im.height, 1), round(q['planos']['orilla'][5] * im.height, 1)]
        if l in ESTORBO and forma == 'ancha':
            x, y0, y1 = ESTORBO[l]; sale[l][forma]['estorbo'] = [round(x * im.width), round(y0 * im.height), round(y1 * im.height)]
        # lo que se mueve: el poste gira y el segundero camina
        for que in ('poste', 'reloj'):
            if que in q['planos']:
                v = q['planos'][que]
                sale[l][forma]['vivo'] = {'que': que, 'p': [[round(v[i] * im.width, 1), round(v[i + 1] * im.height, 1)] for i in (0, 2, 4, 6)]}
        print(n, im.size, os.path.getsize(f) // 1024, 'KB ·', os.path.getsize(g) // 1024, 'KB')
    if q: sale[l]['modelo'] = q['modelo']
json.dump(sale, open(DATOS, 'w'), separators=(',', ':'))
print('todo', total // 1024, 'KB')
