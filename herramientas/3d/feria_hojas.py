"""Alista los números de focos para la página: apagados, prendidos (con su resplandor), el orden en que prende cada foco
y qué tan lejos está cada cosa.

    python feria_hojas.py <carpeta del render> public/web/feria src/web/feria.json"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

DE, A, DATOS = sys.argv[1:4]
os.makedirs(A, exist_ok=True)
q, r = json.load(open(DE + '/set.json')), json.load(open(DE + '/set-p.json'))['prof']
no, si = Image.open(DE + '/apagada.png').convert('RGB'), Image.open(DE + '/prendida.png').convert('RGB')
W, H = no.size

# el resplandor que deja un foco en una foto de verdad
a = np.asarray(si).astype('f4') / 255
hi = np.clip((a.max(2, keepdims=True) - 0.80) / 0.20, 0, 1) * a * np.array((1.0, 0.72, 0.42))
halo = np.zeros_like(a)
for radio, fuerza in ((0.0035, 0.20), (0.014, 0.17), (0.045, 0.13)):
    b = Image.fromarray((np.clip(hi, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(radio * W))
    halo = halo + fuerza * np.asarray(b).astype('f4') / 255
si = Image.fromarray((np.clip(1 - (1 - a) * (1 - np.clip(halo, 0, 0.9)), 0, 1) * 255).round().astype('u1'))

# rojo: en qué momento prende el foco que le queda más cerca. Verde y azul: qué tanto es del 3 y qué tanto del 2
w, h = W // 8, H // 8
f = np.array([[n, x * w, y * h, o] for n, x, y, o in q['focos']], 'f4')
yy, xx = np.mgrid[0:h, 0:w].astype('f4') + 0.5
d = 1 / ((xx[..., None] - f[:, 1]) ** 2 + (yy[..., None] - f[:, 2]) ** 2 + 2.0) ** 2.2
t = d.sum(2)
# el orden sale solo de los focos del mismo número: si no, a la mitad de dos se revuelven
suyo = np.stack([(d * (f[:, 0] == n)).sum(2) for n in (3, 2, 1)], 2)
orden = sum((d * (f[:, 0] == n) * f[:, 3]).sum(2) / np.maximum(suyo[..., i], 1e-20) * suyo[..., i] / t for i, n in enumerate((3, 2, 1)))
mapa = np.stack([orden, suyo[..., 0] / t, suyo[..., 1] / t], 2)
Image.fromarray((np.clip(mapa, 0, 1) * 255).round().astype('u1')).save(A + '/orden.webp', lossless=True, method=6)
no.save(A + '/apagada.webp', quality=78, method=6)
si.save(A + '/prendida.webp', quality=80, method=6)
Image.open(DE + '/foto-p.png' if os.path.exists(DE + '/foto-p.png') else DE + '/apagada-p.png').convert('L').save(A + '/prof.webp', lossless=True, method=6)
foco = (1 / 25.6 - r['lejos']) / (r['cerca'] - r['lejos'])  # los números no se mueven; la cortina, atrás, sí
json.dump({'w': W, 'h': H, 'foco': round(float(np.clip(foco, 0, 1)), 4), 'numeros': q['numeros'], 'piso': round(max(y for _, _, y, _ in q['focos']), 4)}, open(DATOS, 'w'), separators=(',', ':'))
for n in ('apagada', 'prendida', 'orden', 'prof'):
    print(n, os.path.getsize(f'{A}/{n}.webp') // 1024, 'KB')
