"""Alista la libreta y su regreso para la página: las fotos (con lo que se ve en el celular), su profundidad, dónde quedó la
hoja y por dónde se riega la tinta hasta llenar la pantalla.

    python libreta_hojas.py <renders> <pantallas de cortos_pantallas.cjs> public/web src/web/libreta.json"""
import heapq
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

from pantallas import pantalla

DE, PANT, A, DATOS = sys.argv[1:5]
os.makedirs(os.path.join(A, 'libreta'), exist_ok=True)
sale, total = {'libreta': {}, 'cel': {}}, 0


def riega(foto, q):
    """Cuándo llega la tinta a cada punto: sale de las letras, llena lo mojado, y de ahí se va por todos lados con sus dedos."""
    W, H = 270, round(270 * foto.height / foto.width) if foto.height > foto.width else 150
    if foto.height <= foto.width: W = round(H * foto.width / foto.height)
    im = np.asarray(foto.resize((W, H), Image.LANCZOS)).astype('f4') / 255
    g = np.random.default_rng(12)
    n1 = zoom(g.random((max(4, H // 34), max(4, W // 34))), (H / max(4, H // 34), W / max(4, W // 34)), order=3)[:H, :W]
    n2 = zoom(g.random((max(8, H // 11), max(8, W // 11))), (H / max(8, H // 11), W / max(8, W // 11)), order=3)[:H, :W]
    azul = np.clip((im[..., 2] - im[..., 0] - 0.10) * 4, 0, 1); oscuro = np.clip((0.36 - im.max(-1)) * 6, 0, 1)
    vel = 0.42 + 0.85 * n1 + 0.55 * n2 + 1.3 * np.maximum(gaussian_filter(azul, 1.5), gaussian_filter(oscuro, 1.5))
    T = np.full((H, W), 1e9); pila = []
    for l in q['lineas']:
        xs, ys = [l[i] * W for i in (0, 2, 4, 6)], [l[i] * H for i in (1, 3, 5, 7)]
        for k in np.linspace(0.04, 0.72, 26):
            x, y = int(xs[0] + (xs[1] - xs[0]) * k), int((ys[0] + (ys[1] - ys[0]) * k + ys[3] + (ys[2] - ys[3]) * k) / 2)
            if 0 <= x < W and 0 <= y < H: T[y, x] = 0; pila.append((0.0, y, x))
    heapq.heapify(pila)
    vec = [(a, b, (a * a + b * b) ** .5) for a in range(-2, 3) for b in range(-2, 3) if (a or b) and not (a % 2 == 0 and b % 2 == 0)]
    while pila:
        t, j, i = heapq.heappop(pila)
        if t > T[j, i]: continue
        for a, b, l in vec:
            y, x = j + a, i + b
            if 0 <= y < H and 0 <= x < W and (s := t + l / vel[y, x]) < T[y, x]: T[y, x] = s; heapq.heappush(pila, (s, y, x))
    T = gaussian_filter(T, 0.8)
    # que avance parejo: que a la mitad del tiempo lleve la mitad de la pantalla
    o = np.sort(T.ravel()); r = np.searchsorted(o, T.ravel()).reshape(T.shape) / T.size
    return Image.fromarray((np.clip(r ** 0.62, 0, 1) * 255).round().astype('u1'))


for cual in ('libreta', 'cel'):
    for forma, fin in (('alta', '-alto'), ('ancha', '')):
        d = os.path.join(DE, cual + fin)
        if not os.path.exists(d + '/foto.png'): print(cual, forma, 'todavía no'); continue
        im, q, n = Image.open(d + '/foto.png').convert('RGB'), json.load(open(d + '/set.json')), cual + ('-alta' if fin else '')
        if cual == 'cel':
            f = np.asarray(im).astype('f4') / 255
            im = Image.fromarray((np.clip(pantalla(f.copy(), os.path.join(PANT, 'cel-1.png'), q['planos']['pantalla'][:8], tapa=True), 0, 1) * 255 + .5).astype('u1'))
        a = os.path.join(A, 'libreta', n + '.webp'); im.save(a, quality=84, method=6)
        z = os.path.join(A, 'libreta', n + '-p.webp'); Image.open(d + '/foto-p.png').convert('L').save(z, lossless=True, method=6)
        total += os.path.getsize(a) + os.path.getsize(z)
        p = q['planos']['hoja' if cual == 'libreta' else 'pantalla']
        s = sale[cual][forma] = {'w': im.width, 'h': im.height, 'esq': [[round(p[i] * im.width, 1), round(p[i + 1] * im.height, 1)] for i in (0, 2, 4, 6)]}
        zz = np.asarray(Image.open(z).convert('L')).astype('f4') / 255
        s['foco'] = round(float(np.median([zz[min(zz.shape[0] - 1, int(p[i + 1] * zz.shape[0])), min(zz.shape[1] - 1, int(p[i] * zz.shape[1]))] for i in (0, 2, 4, 6)])), 4)
        if cual == 'libreta':
            s['lineas'], s['palabras'] = q['lineas'], q['palabras']
            m = os.path.join(A, 'libreta', 'riega' + ('-alta' if fin else '') + '.webp'); riega(im, q).save(m, lossless=True, method=6); total += os.path.getsize(m)
            # de qué color es el papel donde le da la luz: de ahí se viene en la pantalla de la portada
            e, f = np.array(s['esq']), np.asarray(im).astype('f4')
            puntos = [((1 - v) * ((1 - u) * e[0] + u * e[1]) + v * ((1 - u) * e[3] + u * e[2])).astype(int) for u in np.linspace(0.42, 0.62, 9) for v in np.linspace(0.86, 0.95, 7)]
            s['papel'] = [round(float(q_), 4) for q_ in np.percentile(np.array([f[y, x] for x, y in puntos]), 70, axis=0) / 255]
        print(n, im.size, os.path.getsize(a) // 1024, 'KB ·', os.path.getsize(z) // 1024, 'KB', s.get('papel', ''))
json.dump(sale, open(DATOS, 'w'), separators=(',', ':'))
print('todo', total // 1024, 'KB')
