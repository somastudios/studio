"""Alista el cierre (la planta y la guirnalda sobre las letras) para la página.

    python final_hojas.py <carpeta de los renders> public/web/final src/web/final.json"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

DE, A, DATOS = sys.argv[1:4]
os.makedirs(A, exist_ok=True)
sale, total = {}, 0


def guarda(im, nombre, **q):
    global total
    f = os.path.join(A, nombre + '.webp')
    im.save(f, method=6, **q)
    total += os.path.getsize(f)
    print(nombre, im.size, os.path.getsize(f) // 1024, 'KB')


for forma, carpeta, fin in (('ancha', 'final', ''), ('alta', 'final-alto', '-alta')):
    d = f'{DE}/{carpeta}/'
    p = Image.open(d + 'planta.png').convert('RGBA')
    guarda(p, 'planta' + fin, quality=86, alpha_quality=90)
    # la luz de los focos sobre el metal, y el resplandor de cada foco en el aire: se suman, así que van juntos
    W, H = p.width // 2, p.height // 2
    lum = np.asarray(Image.open(d + 'lumbre.png').convert('RGB').resize((W, H), Image.LANCZOS)).astype('f4') / 255
    q = np.asarray(p.resize((W, H), Image.LANCZOS)).astype('f4') / 255
    foco = np.clip((q[..., :3].min(-1) - 0.80) / 0.2, 0, 1) * q[..., 3]
    halo = np.zeros((H, W), 'f4')
    for r, k in ((W * 0.004, 1.5), (W * 0.011, 2.6), (W * 0.030, 5.5)):
        halo += k * gaussian_filter(foco, r)
    lum = 1 - (1 - lum) * (1 - np.clip(halo[..., None] * np.array([1.0, 0.56, 0.22]), 0, 0.9))
    guarda(Image.fromarray((lum * 255).round().astype('u1')), 'lumbre' + fin, quality=84)
    # rojo cuándo nace, verde qué tanto se mece, azul si es foco. Sin pérdida
    m = np.asarray(Image.open(d + 'planta-d.png').convert('RGB').resize((W, H), Image.NEAREST)).copy()
    m[..., 1] = (m[..., 1] // 8) * 8
    guarda(Image.fromarray(m), 'mapa' + fin, lossless=True)
    c = json.load(open(d + 'set.json'))
    sale[forma] = {'w': p.width, 'h': p.height, 'caja': c['caja']}
json.dump(sale, open(DATOS, 'w'), separators=(',', ':'))
print('todo', total // 1024, 'KB')
