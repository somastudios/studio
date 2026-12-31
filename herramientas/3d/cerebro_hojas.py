"""Alista el cerebro y el aro para la página.

    python cerebro_hojas.py <carpeta de los renders> public/web/cerebro src/web/cerebro.json"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter

DE, A, DATOS = sys.argv[1:4]
os.makedirs(A, exist_ok=True)
total = 0


def sombra(im):
    """La sombra en el piso es puro negro con su transparencia: se alisa, y donde ya no se ve se quita. Pesa la mitad."""
    q = np.asarray(im).astype('f4').copy()
    piso = q[..., :3].max(-1) < 10
    a = gaussian_filter(q[..., 3], 3)
    q[..., 3] = np.where(piso, np.clip((a - 2.5) * 1.01, 0, 255), q[..., 3])
    q[..., :3][piso] = 0
    return Image.fromarray(q.round().astype('u1'))


def guarda(im, nombre, **q):
    global total
    f = os.path.join(A, nombre + '.webp')
    im.save(f, method=6, **q)
    total += os.path.getsize(f)
    print(nombre, im.size, os.path.getsize(f) // 1024, 'KB')


for set_, fotos in (('cerebro', ('frente', 'fondo')), ('aro', ('aro',))):
    for n in fotos:
        im = Image.open(f'{DE}/{set_}/{n}.png').convert('RGBA')
        guarda(sombra(im) if n == 'aro' else im, n, quality=88, alpha_quality=88)
        # el mapa va sin pérdida: rojo cuándo nace, verde qué tan al centro del cable cae
        d = np.asarray(Image.open(f'{DE}/{set_}/{n}-d.png').convert('RGBA').resize((im.width * 700 // max(im.size), im.height * 700 // max(im.size)), Image.NEAREST)).copy()
        d[d[..., 3] < 128] = 0
        cerca = d[..., 2].copy()
        d[..., 1] = (d[..., 1] // 8) * 8  # así pesa la mitad y no se nota
        d[..., 2] = 0
        guarda(Image.fromarray(d[..., :3]), n + '-d', lossless=True)
        if n != 'frente':
            continue
        # qué tan cerca está cada parte, muy suave: con eso voltea tantito a ver el cursor
        z = Image.fromarray(np.where(d[..., 0] + d[..., 1] > 0, cerca, 90).astype('u1')).resize((128, 154), Image.BOX).filter(ImageFilter.GaussianBlur(3))
        guarda(z, 'cerca', quality=90)
guarda(sombra(Image.open(f'{DE}/punto/punto.png').convert('RGBA')).resize((620, 620), Image.LANCZOS), 'punto', quality=88, alpha_quality=88)
# para el teléfono, más chicas: ahí se ven a la mitad y con mala señal es lo primero que hace falta
for n, w in (('frente', 760), ('fondo', 760), ('aro', 760), ('punto', 340)):
    im = Image.open(os.path.join(A, n + '.webp')).convert('RGBA').convert('RGBa')
    guarda(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert('RGBA'), n + '-t', quality=82, alpha_quality=80)
c, a = json.load(open(DE + '/cerebro/set.json')), json.load(open(DE + '/aro/set.json'))
json.dump({'cerebro': [c['ancho'], c['alto']], 'nace': round(c['nace'][0], 4), 'aro': [a['ancho'], a['alto']], 'ruta': a['ruta']}, open(DATOS, 'w'), separators=(',', ':'))
print('todo', total // 1024, 'KB')
